import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { verify } from 'hono/jwt'

type Bindings = {
  ANTHROPIC_API_KEY: string
  GITHUB_APP_PRIVATE_KEY: string
  GITHUB_APP_ID: string
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
  KV_CACHE: KVNamespace
}

type ReviewRequest = {
  pr_title: string
  pr_body: string
  base_sha: string
  head_sha: string
  files: Array<{
    filename: string
    status: string
    patch: string
    language: string
  }>
}

type ReviewIssue = {
  file: string
  line: number
  severity: 'critical' | 'high' | 'medium' | 'low'
  category: 'security' | 'bugs' | 'performance' | 'style'
  message: string
  suggestion: string
  rule_id: string
}

type ReviewResponse = {
  reviews: ReviewIssue[]
  summary: Record<string, number>
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('*', cors())

// Health check
app.get('/health', (c) => c.json({ ok: true, service: 'claude-review' }))

// Main review endpoint
app.post('/review', async (c) => {
  try {
    const auth = c.req.header('Authorization')
    if (!auth?.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    const apiKey = auth.slice(7)
    // In production: validate apiKey against stored keys
    // For MVP: accept any non-empty key
    if (!apiKey) return c.json({ error: 'Invalid API key' }, 401)

    const body = await c.req.json<ReviewRequest>()
    const { files, pr_title, pr_body } = body

    if (!files || files.length === 0) {
      return c.json({ reviews: [], summary: {} })
    }

    // Build prompt
    const prompt = buildReviewPrompt(pr_title, pr_body, files)

    // Call Anthropic API
    const reviewResult = await callAnthropic(c.env.ANTHROPIC_API_KEY, prompt)

    // Parse and validate response
    const parsed = parseReviewResponse(reviewResult)

    // Cache by head_sha
    const cacheKey = `review:${body.head_sha}`
    await c.env.KV_CACHE.put(cacheKey, JSON.stringify(parsed), { expirationTtl: 86400 })

    return c.json(parsed)
  } catch (error) {
    console.error('Review error:', error)
    return c.json({ error: 'Review failed' }, 500)
  }
})

// GitHub App webhook
app.post('/webhook', async (c) => {
  // Handle GitHub App events (installation, uninstallation, etc.)
  return c.json({ ok: true })
})

// GitHub OAuth callback
app.get('/callback', async (c) => {
  const code = c.req.query('code')
  if (!code) return c.text('Missing code', 400)

  // Exchange code for installation token
  // Redirect to dashboard with token
  return c.redirect('/dashboard?installed=true')
})

// Setup page after installation
app.get('/setup', async (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html>
    <head><title>Claude Review Setup</title></head>
    <body>
      <h1>Claude Review Installed!</h1>
      <p>Add this to your workflow:</p>
      <pre>
uses: yourusername/claude-review@v1
with:
  token: \${{ secrets.GITHUB_TOKEN }}
  api-url: https://your-worker.your-subdomain.workers.dev
  api-key: \${{ secrets.CLAUDE_REVIEW_API_KEY }}
      </pre>
    </body>
    </html>
  `)
})

function buildReviewPrompt(prTitle: string, prBody: string, files: ReviewRequest['files']): string {
  const fileDiffs = files.map(f => `=== FILE: ${f.filename} (${f.language}) ===\n${f.patch}`).join('\n\n')

  return `You are a senior software engineer performing a code review. Find real issues affecting correctness, security, performance, and maintainability.

PR Title: ${prTitle}
PR Description: ${prBody || '(none)'}

CHANGED FILES:
${fileDiffs}

Review Rules:

🔴 CRITICAL — Security
- SQL injection (string concatenation in queries)
- XSS (unescaped user input in HTML/JS)
- Path traversal (../ in file paths)
- Hardcoded secrets (API keys, passwords, tokens)
- Auth bypass (missing checks, logic flaws)
- Command injection (user input in shell commands)
- Insecure crypto (MD5, SHA1, ECB mode, hardcoded IVs)
- SSRF (user-controlled URLs in fetches)

🔴 HIGH — Bugs
- Null/undefined dereference
- Missing await on promises
- Off-by-one errors
- Type mismatches (TypeScript: any abuse, missing null checks)
- Race conditions (check-then-act, non-atomic operations)
- Resource leaks (unclosed connections, files, listeners)
- Incorrect error handling (swallowed errors, missing try/catch)
- Infinite loops / recursion without base case

🟡 MEDIUM — Performance
- N+1 database queries in loops
- Missing database indexes (filter on non-indexed columns)
- Inefficient algorithms (O(n²) where O(n) exists)
- Memory leaks (growing caches, unbounded arrays)
- Blocking sync operations in async context
- Unnecessary re-renders (React: missing memo, inline functions)
- Large bundle imports (import entire lodash vs. single function)

🟢 LOW — Style & Maintainability
- Inconsistent naming conventions
- Dead code (unused vars, functions, imports)
- Cyclomatic complexity >10
- Missing tests for critical paths
- Magic numbers/strings (should be constants)
- Long functions (>50 lines)
- Duplicate code (DRY violations)
- Inconsistent error message format

Output ONLY valid JSON:
{
  "reviews": [
    {
      "file": "src/auth/login.ts",
      "line": 47,
      "severity": "critical",
      "category": "security",
      "message": "SQL injection: user input directly concatenated into query. Use parameterized queries.",
      "suggestion": "const query = 'SELECT * FROM users WHERE email = $1'; await db.query(query, [email])",
      "rule_id": "sql-injection"
    }
  ],
  "summary": {
    "critical": 1,
    "high": 2,
    "medium": 3,
    "low": 5
  }
}

Rules:
- Only flag CHANGED lines (from the diff)
- One issue per review object
- Be specific: "line 47" not "the query function"
- No false positives — if unsure, don't flag
- Prefer suggestion — empty string if fix is obvious
- Max 20 issues per PR — prioritize by severity
- Ignore: test files, generated files, lock files`
}

async function callAnthropic(apiKey: string, prompt: string): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'max-tokens-3-5-sonnet-2024-07-15',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 8192,
      temperature: 0.1,
      system: 'You are a senior software engineer performing code reviews. Output ONLY valid JSON.',
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Anthropic API error: ${response.status} ${error}`)
  }

  const data = await response.json()
  return data.content[0].text
}

function parseReviewResponse(text: string): ReviewResponse {
  try {
    // Extract JSON from response (handle potential markdown code blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    const jsonStr = jsonMatch ? jsonMatch[0] : text
    const parsed = JSON.parse(jsonStr)

    // Validate structure
    if (!parsed.reviews || !Array.isArray(parsed.reviews)) {
      throw new Error('Invalid response: missing reviews array')
    }
    if (!parsed.summary || typeof parsed.summary !== 'object') {
      throw new Error('Invalid response: missing summary')
    }

    // Ensure all required fields
    for (const r of parsed.reviews) {
      r.severity = r.severity || 'medium'
      r.category = r.category || 'bugs'
      r.suggestion = r.suggestion || ''
      r.rule_id = r.rule_id || 'unknown'
    }

    return parsed
  } catch (error) {
    console.error('Parse error:', error, 'Raw:', text)
    return { reviews: [], summary: { critical: 0, high: 0, medium: 0, low: 0 } }
  }
}

export default app