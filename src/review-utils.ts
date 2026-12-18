import { load as loadYaml } from 'js-yaml'

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type Category = 'security' | 'bugs' | 'performance' | 'style'
export type RuleLevel = 'error' | 'warn' | 'off'

export interface ReviewIssue {
  file: string
  line: number
  severity: Severity
  category: Category
  message: string
  suggestion: string
  rule_id: string
}
export interface ReviewFile {
  filename: string
  status: string
  patch: string
  language: string
}
export interface Config {
  rules: Record<Category, RuleLevel>
  ignore: string[]
}
export interface ReviewResponse {
  reviews: ReviewIssue[]
  summary: Record<Severity, number>
}

export const DEFAULT_CONFIG: Config = {
  rules: { security: 'error', bugs: 'error', performance: 'warn', style: 'off' },
  ignore: [],
}
const severityOrder: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }
const categories = new Set<Category>(['security', 'bugs', 'performance', 'style'])
const levels = new Set<RuleLevel>(['error', 'warn', 'off'])
const severities = new Set<Severity>(['critical', 'high', 'medium', 'low'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseConfig(source: string): Config {
  let parsed: unknown
  try {
    parsed = loadYaml(source)
  } catch (error) {
    throw new Error('Invalid .claude-review.yml: ' + (error instanceof Error ? error.message : 'YAML parse error'))
  }
  if (parsed === undefined || parsed === null) return { rules: { ...DEFAULT_CONFIG.rules }, ignore: [] }
  if (!isRecord(parsed)) throw new Error('Invalid .claude-review.yml: root must be an object')

  const rules = { ...DEFAULT_CONFIG.rules }
  if (parsed.rules !== undefined) {
    if (!isRecord(parsed.rules)) throw new Error('Invalid .claude-review.yml: rules must be an object')
    for (const [key, value] of Object.entries(parsed.rules)) {
      if (!categories.has(key as Category)) throw new Error('Invalid rule category: ' + key)
      if (!levels.has(value as RuleLevel)) throw new Error('Invalid rule level for ' + key + ': expected error, warn, or off')
      rules[key as Category] = value as RuleLevel
    }
  }
  const ignore = parsed.ignore === undefined ? [] : parsed.ignore
  if (!Array.isArray(ignore) || ignore.some(item => typeof item !== 'string' || item.trim() === '')) {
    throw new Error('Invalid .claude-review.yml: ignore must be a list of non-empty strings')
  }
  return { rules, ignore: ignore as string[] }
}

export function matchPattern(file: string, pattern: string): boolean {
  const normalized = file.replace(/\\/g, '/').replace(/^\.\/+/, '')
  const glob = pattern.replace(/\\/g, '/').replace(/^\.\/+/, '')
  const target = glob.includes('/') ? normalized : (normalized.split('/').pop() || normalized)
  let expression = '^'
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i]
    if (char === '*' && glob[i + 1] === '*') {
      i++
      if (glob[i + 1] === '/') {
        i++
        expression += '(?:.*/)?'
      } else {
        expression += '.*'
      }
    } else if (char === '*') {
      expression += '[^/]*'
    } else if (char === '?') {
      expression += '[^/]'
    } else {
      expression += '\\.^$+()[]{}|'.includes(char) ? '\\' + char : char
    }
  }
  return new RegExp(expression + '$').test(target)
}

export function extractAddedLineNumbers(patch: string): Set<number> {
  const added = new Set<number>()
  let current = 0
  for (const line of patch.split('\n')) {
    const hunk = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
    if (hunk) {
      current = Number(hunk[1])
      continue
    }
    if (line.startsWith('+++') || line.startsWith('---')) continue
    if (line.startsWith('+')) {
      if (current > 0) added.add(current)
      current++
    } else if (line.startsWith('-') || line.startsWith('\\')) {
      continue
    } else if (current > 0) {
      current++
    }
  }
  return added
}

export function summarizeReviews(reviews: ReviewIssue[]): Record<Severity, number> {
  const summary: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 }
  for (const review of reviews) summary[review.severity]++
  return summary
}

export function validateReviewResponse(value: unknown, files: ReviewFile[]): ReviewResponse {
  if (!isRecord(value) || !Array.isArray(value.reviews)) {
    throw new Error('Review API returned an invalid response: reviews must be an array')
  }
  if (value.reviews.length > 20) throw new Error('Review API returned more than 20 findings')
  const changed = new Map<string, Set<number>>()
  for (const file of files) changed.set(file.filename, extractAddedLineNumbers(file.patch))

  const reviews: ReviewIssue[] = []
  for (const item of value.reviews) {
    if (!isRecord(item)) throw new Error('Review API returned an invalid finding')
    const file = item.file
    const line = item.line
    const severity = item.severity
    const category = item.category
    const message = item.message
    const suggestion = item.suggestion === undefined ? '' : item.suggestion
    const ruleId = item.rule_id === undefined ? 'unknown' : item.rule_id
    if (typeof file !== 'string' || typeof line !== 'number' || !Number.isInteger(line) || line < 1 ||
      !severities.has(severity as Severity) || !categories.has(category as Category) ||
      typeof message !== 'string' || !message.trim() ||
      typeof suggestion !== 'string' || typeof ruleId !== 'string') {
      throw new Error('Review API returned a finding with invalid fields')
    }
    if (!changed.has(file) || !changed.get(file)!.has(line)) continue
    reviews.push({
      file, line, severity: severity as Severity, category: category as Category,
      message: message.slice(0, 1200), suggestion: suggestion.slice(0, 4000), rule_id: ruleId.slice(0, 100),
    })
  }
  return { reviews, summary: summarizeReviews(reviews) }
}

export function filterReviews(reviews: ReviewIssue[], config: Config, threshold: string): ReviewIssue[] {
  const max = severityOrder[threshold as Severity] ?? severityOrder.medium
  return reviews.filter(review =>
    severityOrder[review.severity] <= max &&
    config.rules[review.category] !== 'off' &&
    !config.ignore.some(pattern => matchPattern(review.file, pattern)),
  )
}

export function shouldFailBuild(reviews: ReviewIssue[], config: Config): boolean {
  return reviews.some(review =>
    config.rules[review.category] === 'error' &&
    (review.severity === 'critical' || review.severity === 'high'),
  )
}
