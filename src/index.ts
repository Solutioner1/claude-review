import * as core from '@actions/core'
import * as github from '@actions/github'
import { Octokit } from '@octokit/rest'
import {
  DEFAULT_CONFIG, filterReviews, parseConfig, ReviewFile, ReviewIssue,
  shouldFailBuild, summarizeReviews, validateReviewResponse,
} from './review-utils'

const MAX_FILES = 100
const MAX_PATCH_CHARS_PER_FILE = 35_000
const MAX_TOTAL_PATCH_CHARS = 300_000

async function run(): Promise<void> {
  core.setOutput('issues-found', '0')
  core.setOutput('critical-count', '0')
  core.setOutput('high-count', '0')
  try {
    const token = core.getInput('token', { required: true })
    const configFile = core.getInput('config-file') || '.claude-review.yml'
    const severityThreshold = core.getInput('severity-threshold') || 'medium'
    const apiUrl = new URL(core.getInput('api-url', { required: true }))
    const apiKey = core.getInput('api-key', { required: true })
    if (apiUrl.protocol !== 'https:') throw new Error('api-url must use HTTPS')
    if (!apiKey.trim()) throw new Error('api-key must not be empty')

    const context = github.context
    if (context.eventName !== 'pull_request') {
      core.info('Skipping unsupported event: ' + context.eventName)
      return
    }
    const pr = context.payload.pull_request
    if (!pr || !pr.number) throw new Error('Could not determine pull request number')

    const owner = context.repo.owner
    const repo = context.repo.repo
    const octokit = new Octokit({ auth: token })
    core.info('Reviewing PR #' + pr.number + ' in ' + owner + '/' + repo)

    // Never trust rules proposed by the PR being reviewed.
    const config = await fetchConfig(octokit, owner, repo, configFile, pr.base.sha)
    const files = await fetchPrDiff(octokit, owner, repo, pr.number)
    if (files.length === 0) {
      core.info('No reviewable changed lines found')
      return
    }

    const raw = await callReviewApi(apiUrl.toString().replace(/\/$/, ''), apiKey, {
      pr_title: pr.title || '',
      pr_body: pr.body || '',
      base_sha: pr.base.sha,
      head_sha: pr.head.sha,
      files,
    })
    const validated = validateReviewResponse(raw, files)
    const filtered = filterReviews(validated.reviews, config, severityThreshold)
    const summary = summarizeReviews(filtered)
    core.setOutput('issues-found', String(filtered.length))
    core.setOutput('critical-count', String(summary.critical))
    core.setOutput('high-count', String(summary.high))

    const blocking = shouldFailBuild(filtered, config)
    if (filtered.length > 0) {
      await postReview(octokit, owner, repo, pr.number, filtered, summary, blocking)
    } else {
      core.info('No actionable findings after validation and configuration filtering')
    }
    if (blocking) {
      core.setFailed('Claude Review found blocking findings (' + summary.critical + ' critical, ' + summary.high + ' high)')
    }
  } catch (error) {
    core.setFailed('Claude Review failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
  }
}

async function fetchPrDiff(octokit: Octokit, owner: string, repo: string, prNumber: number): Promise<ReviewFile[]> {
  const files = await octokit.paginate(octokit.pulls.listFiles, {
    owner, repo, pull_number: prNumber, per_page: 100,
  })
  if (files.length > MAX_FILES) throw new Error('PR exceeds the ' + MAX_FILES + ' changed-file limit')
  let total = 0
  const result: ReviewFile[] = []
  for (const file of files) {
    if (!file.patch || file.status === 'removed' || isBinaryFile(file.filename) || isLockFile(file.filename)) continue
    if (file.patch.length > MAX_PATCH_CHARS_PER_FILE) {
      throw new Error('Diff for ' + file.filename + ' exceeds the per-file size limit; split the PR')
    }
    total += file.patch.length
    if (total > MAX_TOTAL_PATCH_CHARS) throw new Error('PR diff exceeds the review size limit; split the PR')
    result.push({
      filename: file.filename, status: file.status, patch: file.patch,
      language: detectLanguage(file.filename),
    })
  }
  return result
}

function isBinaryFile(filename: string): boolean {
  return /\.(png|jpe?g|gif|ico|svg|woff2?|ttf|eot|pdf|zip|tar|gz|exe|dll|so|dylib)$/i.test(filename)
}

function isLockFile(filename: string): boolean {
  return ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'Cargo.lock', 'go.sum', 'composer.lock', 'poetry.lock', 'Pipfile.lock']
    .some(name => filename.endsWith(name))
}

function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
    py: 'python', go: 'go', rs: 'rust', java: 'java', cs: 'csharp', cpp: 'cpp', cc: 'cpp', cxx: 'cpp',
    h: 'cpp', hpp: 'cpp', rb: 'ruby', php: 'php', swift: 'swift', kt: 'kotlin', scala: 'scala',
    sh: 'bash', bash: 'bash', zsh: 'bash', sql: 'sql', yaml: 'yaml', yml: 'yaml', json: 'json',
    md: 'markdown', tf: 'terraform',
  }
  return map[ext] || (filename.toLowerCase() === 'dockerfile' ? 'dockerfile' : 'text')
}

async function fetchConfig(octokit: Octokit, owner: string, repo: string, path: string, baseSha: string) {
  try {
    const response = await octokit.repos.getContent({ owner, repo, path, ref: baseSha })
    const data = response.data
    if (Array.isArray(data) || !('content' in data) || data.encoding !== 'base64') {
      throw new Error('Configuration path is not a regular file: ' + path)
    }
    return parseConfig(Buffer.from(data.content, 'base64').toString('utf8'))
  } catch (error) {
    if ((error as { status?: number }).status === 404) {
      core.info('No ' + path + ' on base branch; using default rules')
      return { rules: { ...DEFAULT_CONFIG.rules }, ignore: [] }
    }
    throw error
  }
}

async function callReviewApi(apiUrl: string, apiKey: string, payload: unknown): Promise<unknown> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120_000)
  try {
    const response = await fetch(apiUrl + '/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      body: JSON.stringify(payload), signal: controller.signal,
    })
    if (!response.ok) throw new Error('Review API returned HTTP ' + response.status + ': ' + (await response.text()).slice(0, 500))
    return await response.json() as unknown
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('Review API timed out after 120 seconds')
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

async function postReview(
  octokit: Octokit, owner: string, repo: string, prNumber: number,
  reviews: ReviewIssue[], summary: Record<string, number>, blocking: boolean,
): Promise<void> {
  const byFile = new Map<string, ReviewIssue[]>()
  for (const review of reviews) {
    const list = byFile.get(review.file) || []
    list.push(review)
    byFile.set(review.file, list)
  }
  const lines = [
    '## 🤖 Claude Review', '',
    '**Findings:** ' + summary.critical + ' critical · ' + summary.high + ' high · ' +
      summary.medium + ' medium · ' + summary.low + ' low', '',
    '| File | Findings |', '|---|---:|',
  ]
  for (const [file, items] of byFile) lines.push('| ' + file + ' | ' + items.length + ' |')
  lines.push('', '---', '*Automated findings are suggestions; verify each finding before changing code.*')
  await octokit.pulls.createReview({
    owner, repo, pull_number: prNumber,
    event: blocking ? 'REQUEST_CHANGES' : 'COMMENT',
    body: lines.join('\n'),
    comments: reviews.map(review => ({
      path: review.file, line: review.line, side: 'RIGHT' as const,
      body: formatComment(review),
    })),
  })
}

function formatComment(review: ReviewIssue): string {
  const icon: Record<ReviewIssue['severity'], string> = {
    critical: '🔴', high: '🟠', medium: '🟡', low: '🟢',
  }
  let body = icon[review.severity] + ' **' + review.severity.toUpperCase() +
    ' (' + review.category + ')** — ' + review.message
  if (review.suggestion) body += '\n\nSuggestion:\n' + review.suggestion
  return body + '\n\nRule: ' + review.rule_id
}

void run()
