import {
  DEFAULT_CONFIG,
  extractAddedLineNumbers,
  filterReviews,
  matchPattern,
  parseConfig,
  shouldFailBuild,
  validateReviewResponse,
} from './review-utils'

declare const describe: (name: string, fn: () => void) => void
declare const test: (name: string, fn: () => void) => void
declare const expect: any

const patch = [
  'diff --git a/src/a.ts b/src/a.ts',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -1,2 +1,3 @@',
  ' const first = 1',
  '+const second = 2',
  ' const third = 3',
].join('\n')

describe('review utilities', () => {
  test('parses YAML comments, rule values, and ignore patterns', () => {
    const config = parseConfig('rules:\n  security: error # block security issues\n  style: off\nignore:\n  - "*.generated.ts"\n  - "migrations/**"')
    expect(config.rules.security).toBe('error')
    expect(config.rules.style).toBe('off')
    expect(config.ignore).toEqual(['*.generated.ts', 'migrations/**'])
  })

  test('rejects invalid configuration rather than silently accepting it', () => {
    expect(() => parseConfig('rules:\n  security: maybe')).toThrow('Invalid rule level')
    expect(() => parseConfig('ignore: not-a-list')).toThrow('ignore must be a list')
  })

  test('matches basename and nested glob patterns', () => {
    expect(matchPattern('src/a.generated.ts', '*.generated.ts')).toBe(true)
    expect(matchPattern('migrations/2026/init.sql', 'migrations/**')).toBe(true)
    expect(matchPattern('src/index.ts', '**/*.ts')).toBe(true)
    expect(matchPattern('src/index.ts', 'dist/**')).toBe(false)
  })

  test('extracts added line numbers from unified diff hunks', () => {
    expect([...extractAddedLineNumbers(patch)]).toEqual([2])
  })

  test('drops findings for invented files or unchanged lines', () => {
    const result = validateReviewResponse({
      reviews: [
        { file: 'src/a.ts', line: 2, severity: 'high', category: 'bugs', message: 'A real finding' },
        { file: 'src/a.ts', line: 1, severity: 'high', category: 'bugs', message: 'Context line' },
        { file: '../secret', line: 2, severity: 'critical', category: 'security', message: 'Invented path' },
      ],
    }, [{ filename: 'src/a.ts', status: 'modified', patch, language: 'typescript' }])
    expect(result.reviews).toHaveLength(1)
    expect(result.summary.high).toBe(1)
  })

  test('rejects malformed AI output', () => {
    expect(() => validateReviewResponse({ reviews: [{ file: 'src/a.ts', line: 2, severity: 'urgent', category: 'bugs', message: 'bad' }] },
      [{ filename: 'src/a.ts', status: 'modified', patch, language: 'typescript' }])).toThrow('invalid fields')
  })

  test('applies disabled categories, ignore patterns and blocking rules', () => {
    const config = parseConfig('rules:\n  security: error\n  bugs: warn\n  style: off\nignore:\n  - "dist/**"')
    const findings = validateReviewResponse({ reviews: [
      { file: 'src/a.ts', line: 2, severity: 'high', category: 'security', message: 'Security issue' },
      { file: 'src/a.ts', line: 2, severity: 'high', category: 'bugs', message: 'Bug' },
    ] }, [{ filename: 'src/a.ts', status: 'modified', patch, language: 'typescript' }]).reviews
    const filtered = filterReviews(findings, config, 'medium')
    expect(filtered).toHaveLength(2)
    expect(shouldFailBuild(filtered, config)).toBe(true)
    expect(DEFAULT_CONFIG.rules.performance).toBe('warn')
  })
})
