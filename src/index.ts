import * as core from '@actions/core'
import * as github from '@actions/github'
import { Octokit } from '@octokit/rest'

interface ReviewIssue {
  file: string
  line: number
  severity: 'critical' | 'high' | 'medium' | 'low'
  category: 'security' | 'bugs' | 'performance' | 'style'
  message: string
  suggestion: string
  rule_id: string
}

interface ReviewResponse {
  reviews: ReviewIssue[]
  summary: Record<string, number>
}

interface Config {
  rules?: {
    security?: 'error' | 'warn' | 'off'
    bugs?: 'error' | 'warn' | 'off'
    performance?: 'error' | 'warn' | 'off'
    style?: 'error' | 'warn' | 'off'
    [key: string]: 'error' | 'warn' | 'off' | undefined
  }
  ignore?: string[]
}

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

async function run() {
  try {
    // Inputs
    const token = core.getInput('token', { required: true })
    const configFile = core.getInput('config-file') || '.claude-review.yml'
    const severityThreshold = core.getInput('severity-threshold') || 'medium'
    const apiUrl = core.getInput('api-url', { required: true })
    const apiKey = core.getInput('api-key', { required: true })

    const octokit = new Octokit({ auth: token })
    const context = github.context

    // Only run on PR events
    if (context.eventName !== 'pull_request') {
      core.info('Not a pull_request event, skipping')
      return
    }

    const { owner, repo } = context.repo
    const prNumber = context.payload.pull_request?.number
    const pr = context.payload.pull_request

    if (!prNumber || !pr) {
      core.setFailed('Could not determine PR number or data')
      return
    }

    core.info(`Reviewing PR #${prNumber} in ${owner}/${repo}`)

    // Fetch PR diff
    const diff = await fetchPrDiff(octokit, owner, repo, prNumber)
    if (!diff || diff.length === 0) {
      core.info('No changes to review')
      return
    }

    // Fetch config
    const config = await fetchConfig(octokit, owner, repo, prNumber, configFile)

    // Call review API
    const reviewResult = await callReviewApi(apiUrl, apiKey, {
      pr_title: pr.title,
      pr_body: pr.body || '',
      base_sha: pr.base.sha,
      head_sha: pr.head.sha,
      files: diff,
    })

    // Filter by config and threshold
    const filteredReviews = filterReviews(reviewResult.reviews, config, severityThreshold)

    if (filteredReviews.length === 0) {
      core.info('No issues found after filtering')
      return
    }

    // Post review
    await postReview(octokit, owner, repo, prNumber, filteredReviews, reviewResult.summary)

    // Set output for workflow
    core.setOutput('issues-found', filteredReviews.length.toString())
    core.setOutput('critical-count', (reviewResult.summary.critical || 0).toString())
    core.setOutput('high-count', (reviewResult.summary.high || 0).toString())

    // Fail if critical/high issues found (based on config)
    const shouldFail = shouldFailBuild(filteredReviews, config)
    if (shouldFail) {
      core.setFailed(`Code review found ${filteredReviews.length} issues (${reviewResult.summary.critical || 0} critical, ${reviewResult.summary.high || 0} high)`)
    }

  } catch (error) {
    core.setFailed(`Action failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function fetchPrDiff(
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number
): Promise<Array<{ filename: string; status: string; patch: string; language: string }>> {
  const { data: files } = await octokit.pulls.listFiles({
    owner,
    repo,
    pull_number: prNumber,
    per_page: 100,
  })

  return files
    .filter(f => f.patch && f.status !== 'removed')
    .filter(f => !isBinaryFile(f.filename))
    .filter(f => !isLockFile(f.filename))
    .map(f => ({
      filename: f.filename,
      status: f.status,
      patch: truncatePatch(f.patch || '', 3000),
      language: detectLanguage(f.filename),
    }))
}

function isBinaryFile(filename: string): boolean {
  const binaryExts = ['.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.eot', '.pdf', '.zip', '.tar', '.gz', '.exe', '.dll', '.so', '.dylib']
  return binaryExts.some(ext => filename.toLowerCase().endsWith(ext))
}

function isLockFile(filename: string): boolean {
  const lockFiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'Cargo.lock', 'go.sum', 'composer.lock', 'poetry.lock', 'Pipfile.lock']
  return lockFiles.some(lf => filename.endsWith(lf))
}

function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase()
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'typescript',
    js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
    py: 'python',
    go: 'go',
    rs: 'rust',
    java: 'java',
    cs: 'csharp',
    cpp: 'cpp', cc: 'cpp', cxx: 'cpp', h: 'cpp', hpp: 'cpp',
    rb: 'ruby',
    php: 'php',
    swift: 'swift',
    kt: 'kotlin',
    scala: 'scala',
    sh: 'bash', bash: 'bash', zsh: 'bash',
    sql: 'sql',
    yaml: 'yaml', yml: 'yaml',
    json: 'json',
    md: 'markdown',
    dockerfile: 'dockerfile',
    tf: 'terraform',
  }
  return map[ext || ''] || 'text'
}

function truncatePatch(patch: string, maxLines: number): string {
  const lines = patch.split('\n')
  if (lines.length <= maxLines) return patch
  return lines.slice(0, maxLines).join('\n') + '\n... (truncated)'
}

async function fetchConfig(
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number,
  configFile: string
): Promise<Config> {
  try {
    const { data } = await octokit.repos.getContent({
      owner,
      repo,
      path: configFile,
      ref: (await octokit.pulls.get({ owner, repo, pull_number: prNumber })).data.head.sha,
    })

    if ('content' in data && data.encoding === 'base64') {
      const content = Buffer.from(data.content, 'base64').toString('utf-8')
      return parseYaml(content)
    }
  } catch {
    // Config file not found, use defaults
  }
  return {}
}

function parseYaml(content: string): Config {
  // Simple YAML parser for our config structure
  const config: Config = { rules: {}, ignore: [] }
  let currentSection = ''

  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    if (trimmed.endsWith(':')) {
      currentSection = trimmed.slice(0, -1)
      continue
    }

    const [key, ...valueParts] = trimmed.split(':').map(s => s.trim())
    const value = valueParts.join(':').replace(/^["']|["']$/g, '')

    if (currentSection === 'rules') {
      config.rules![key] = value as any
    } else if (currentSection === 'ignore') {
      if (key.startsWith('-')) {
        config.ignore!.push(value)
      }
    }
  }

  return config
}

async function callReviewApi(
  apiUrl: string,
  apiKey: string,
  payload: any
): Promise<ReviewResponse> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120000) // 2 min

  try {
    const response = await fetch(`${apiUrl}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`API error: ${response.status} ${error}`)
    }

    return await response.json() as ReviewResponse
  } catch (error) {
    clearTimeout(timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Review API timeout')
    }
    throw error
  }
}

function filterReviews(
  reviews: ReviewIssue[],
  config: Config,
  severityThreshold: string
): ReviewIssue[] {
  const thresholdLevel = SEVERITY_ORDER[severityThreshold as keyof typeof SEVERITY_ORDER] ?? 2

  return reviews.filter(r => {
    // Check severity threshold
    if (SEVERITY_ORDER[r.severity] > thresholdLevel) return false

    // Check category enabled
    const categoryRule = config.rules?.[r.category]
    if (categoryRule === 'off') return false

    // Check ignore patterns
    if (config.ignore?.some(pattern => matchPattern(r.file, pattern))) return false

    return true
  })
}

function matchPattern(file: string, pattern: string): boolean {
  // Simple glob matching
  const regex = pattern
    .replace(/\./g, '\\.')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*')
  return new RegExp(`^${regex}$`).test(file)
}

function shouldFailBuild(reviews: ReviewIssue[], config: Config): boolean {
  return reviews.some(r => {
    const categoryRule = config.rules?.[r.category]
    return categoryRule === 'error' && (r.severity === 'critical' || r.severity === 'high')
  })
}

async function postReview(
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number,
  reviews: ReviewIssue[],
  summary: Record<string, number>
): Promise<void> {
  // Group by file for summary
  const byFile = new Map<string, ReviewIssue[]>()
  for (const r of reviews) {
    if (!byFile.has(r.file)) byFile.set(r.file, [])
    byFile.get(r.file)!.push(r)
  }

  // Build summary comment
  const summaryLines = [
    '## 🤖 Claude Code Review',
    '',
    `**Summary:** ${summary.critical || 0} critical, ${summary.high || 0} high, ${summary.medium || 0} medium, ${summary.low || 0} low`,
    '',
    '| File | Issues |',
    '|------|--------|',
  ]

  for (const [file, issues] of byFile) {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 }
    for (const i of issues) counts[i.severity]++
    summaryLines.push(`| \`${file}\` | 🔴${counts.critical} 🟠${counts.high} 🟡${counts.medium} 🟢${counts.low} |`)
  }

  summaryLines.push('', '---', '*Fix issues and push to re-trigger review*')

  // Prepare review comments
  const comments = reviews.map(r => ({
    path: r.file,
    line: r.line,
    body: formatComment(r),
  }))

  // Post review
  await octokit.pulls.createReview({
    owner,
    repo,
    pull_number: prNumber,
    event: reviews.some(r => r.severity === 'critical' || r.severity === 'high') ? 'REQUEST_CHANGES' : 'COMMENT',
    body: summaryLines.join('\n'),
    comments,
  })
}

function formatComment(r: ReviewIssue): string {
  const icons = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' }
  const icon = icons[r.severity]

  let body = `${icon} **${r.severity.toUpperCase()}** (${r.category}): ${r.message}`
  if (r.suggestion) {
    body += `\n\n**Suggestion:**\n\`\`\`diff\n${r.suggestion}\n\`\`\``
  }
  body += `\n\n*Rule: \`${r.rule_id}\`*`
  return body
}

run()
