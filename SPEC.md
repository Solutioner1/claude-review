# AI Code Review — Micro-SaaS Spec

## One-Liner
GitHub Action that reviews every PR like a senior dev — catches bugs, security issues, performance problems — for $35/mo/seat.

---

## Problem
- **Solo devs & small teams ship bugs** — no code review process
- **Copilot writes code but doesn't review well** — misses obvious issues
- **Hiring senior dev = $150k/yr** — $35/mo = 0.3% of that
- **Devs feel this pain daily** — every commit, every deploy

---

## Solution
`claude-review` GitHub Action:
```yaml
uses: yourname/claude-review@v1
with:
  token: ${{ secrets.GITHUB_TOKEN }}
```

Posts inline comments on PR:
```
🔴 Line 47: SQL injection — use parameterized queries
🟡 Line 12: Missing await — promise not resolved
🟢 Line 89: Good: proper error handling
```

---

## Target User
- **Primary:** Solo devs, indie hackers, 2-5 person teams
- **Secondary:** Agencies, open source maintainers
- **Pain level:** 9/10 — they *know* they need review
- **Budget owner:** The dev themselves (personal card) or engineering manager

---

## Core Features (MVP)

### 1. Review Categories
| Category | Examples | Severity |
|----------|----------|----------|
| Security | SQLi, XSS, path traversal, hardcoded secrets, auth bypass | 🔴 Critical |
| Bugs | Null deref, missing await, off-by-one, type mismatch, race conditions | 🔴 High |
| Performance | N+1 queries, memory leaks, inefficient loops, missing indexes | 🟡 Medium |
| Style | Inconsistent naming, dead code, complexity, missing tests | 🟢 Low |

### 2. Output Format
- **Inline comments** on changed lines (GitHub PR review API)
- **Summary comment** with counts by severity
- **Auto-fix suggestions** as patch diffs (optional, v1.1)

### 3. Configuration
```yaml
# .claude-review.yml
rules:
  security: error
  bugs: error
  performance: warn
  style: off
ignore:
  - "*.generated.ts"
  - "migrations/**"
custom_rules:
  - pattern: "console\\.log"
    message: "Remove debug logging"
    severity: warn
```

### 4. Dashboard (Post-MVP)
- Usage stats (reviews/mo, issues caught)
- Team seats management
- Custom rule builder UI
- Billing portal (Stripe)

---

## Non-Goals (MVP)
- ❌ Self-hosted / on-prem
- ❌ Bitbucket/GitLab support
- ❌ PR auto-merge
- ❌ Code generation
- ❌ Multi-language beyond JS/TS/Python/Go (start with these 4)

---

## Technical Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  GitHub     │────▶│  Cloudflare │────▶│  Anthropic  │
│  Webhook    │     │  Worker     │     │  API        │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  GitHub API │
                    │  (comments) │
                    └─────────────┘
```

- **Trigger:** `pull_request` opened/synchronized
- **Runtime:** Cloudflare Workers (free tier: 100k req/day)
- **AI:** Claude 3.5 Sonnet via your tokens (~$0.01/review)
- **Auth:** GitHub App installation (OAuth)
- **Billing:** Stripe (seats-based)

---

## Pricing

| Plan | Price | Includes |
|------|-------|----------|
| **Free** | $0 | 10 reviews/mo, public repos only |
| **Pro** | $35/mo | Unlimited, private repos, custom rules |
| **Team** | $30/mo/seat | 5+ seats, SSO, audit logs, priority support |

---

## Success Metrics

| Metric | Target (Month 6) |
|--------|------------------|
| Paying seats | 120 |
| MRR | $4,200 |
| Churn | <5%/mo |
| Reviews/mo | 15,000 |
| False positive rate | <15% |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| False positives annoy users | Tunable severity, ignore comments, custom rules |
| AI cost spikes | Cache reviews, batch diffs, rate limit per install |
| GitHub copies feature | Move fast, build community, add workflow integrations |
| Competitors (CodeRabbit, etc.) | Cheaper (your tokens), simpler, dev-first UX |