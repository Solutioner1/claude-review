# Claude Review — AI Code Review for GitHub

> **Code review for teams that don't have a senior dev.** Catches bugs, security issues, and performance problems on every PR. $35/mo. 2-minute install.

## Quick Start

### 1. Install the GitHub App
[Install Claude Review](https://github.com/apps/claude-review) on your repositories.

### 2. Add the Workflow
Create `.github/workflows/review.yml`:

```yaml
name: Code Review
on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: Solutioner1/claude-review@main
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          api-url: https://claude-review-worker.anshudewangan027.workers.dev
          api-key: ${{ secrets.CLAUDE_REVIEW_API_KEY }}
```

### 3. Add Secrets
In your repo settings → Secrets and variables → Actions:
- `CLAUDE_REVIEW_API_KEY` — Get from your [dashboard](https://claudereview.dev/dashboard)

### 4. Push Code
Open a PR. Get reviewed. Fix issues. Ship confidently.

---

## What It Catches

| Category | Examples | Default |
|----------|----------|---------|
| **Security** 🔴 | SQL injection, XSS, hardcoded secrets, auth bypass, path traversal | `error` |
| **Bugs** 🔴 | Null derefs, missing await, race conditions, off-by-one, resource leaks | `error` |
| **Performance** 🟡 | N+1 queries, memory leaks, inefficient algorithms, bundle bloat | `warn` |
| **Style** 🟢 | Dead code, complexity, naming, magic numbers | `off` |

---

## Configuration

Create `.claude-review.yml` in your repo root:

```yaml
rules:
  security: error
  bugs: error
  performance: warn
  style: off

ignore:
  - "*.generated.ts"
  - "migrations/**"
  - "dist/**"
  - "**/*.test.ts"
```

### Inline Ignore
```typescript
const query = `SELECT * FROM users WHERE id = ${id}` // claude-review:ignore sql-injection
```

---

## Pricing

| Plan | Price | Best For |
|------|-------|----------|
| **Free** | $0/mo | Open source, trying it out (10 reviews/mo, public repos) |
| **Pro** | $35/mo | Solo devs, indie hackers (unlimited, private repos, custom rules) |
| **Team** | $30/seat/mo | Teams 5+ (SSO, audit logs, team dashboard) |

**14-day free trial. No credit card. Cancel anytime.**

---

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│  GitHub     │────▶│  Cloudflare      │────▶│  Anthropic  │
│  Action     │     │  Worker          │     │  API        │
└─────────────┘     └──────────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  GitHub API │
                    │  (comments) │
                    └─────────────┘
```

- **Action:** Runs in GitHub Actions, posts reviews via GitHub API
- **Worker:** Cloudflare Workers (free tier: 100k req/day)
- **AI:** Claude 3.5 Sonnet (~$0.01/review)
- **Cache:** KV store (24hr by commit SHA)

---

## Development

### Prerequisites
- Node.js 20+
- Cloudflare account (Workers + KV)
- GitHub App credentials
- Anthropic API key

### Setup

```bash
# Action
cd action
npm install
npm run build

# Worker
cd worker
npm install
# Create KV namespaces: wrangler kv:namespace create KV_CACHE
# Update wrangler.toml with IDs
cp .env.example .dev.vars  # Add your secrets
npm run dev

# Web (landing page + dashboard)
cd web
npm install
npm run dev
```

### Deploy

```bash
# Worker
cd worker && npm run deploy

# Action: Push to main → GitHub Action publishes to marketplace
# Web: Deploy to Vercel
```

---

## Project Structure

```
claude-review/
├── action/                 # GitHub Action (TypeScript)
│   ├── src/index.ts       # Main entry point
│   ├── action.yml         # Action definition
│   └── package.json
├── worker/                 # Cloudflare Worker (Hono)
│   ├── src/index.ts       # API + webhook + OAuth
│   ├── wrangler.toml      # Worker config
│   └── package.json
├── web/                    # Next.js landing page + dashboard
│   ├── app/page.tsx       # Landing page
│   └── package.json
├── .github/workflows/     # Example workflow
├── prompts/review.md      # AI review prompt
├── SPEC.md                # Product spec
├── PLAN.md                # 5-week build plan
└── README.md
```

---

## Security

- **No code storage:** Diffs processed in memory, not persisted
- **Minimal permissions:** `contents:read`, `pull_requests:write`, `metadata:read`
- **Your API key:** Stored in GitHub Secrets, never logged
- **Open source:** Action code is public

---

## Roadmap

- [ ] GitLab / Bitbucket support
- [ ] Auto-fix PRs (create fix commits)
- [ ] Custom rule builder UI
- [ ] Team analytics dashboard
- [ ] IDE extension (VS Code, JetBrains)
- [ ] Self-hosted option

---

## License

MIT — Use freely, contribute back.

---

## Support

- **Docs:** [claudereview.dev/docs](https://claudereview.dev/docs)
- **Issues:** [GitHub Issues](https://github.com/Solutioner1/claude-review/issues)
- **Email:** support@claudereview.dev
- **Discord:** [Community Server](https://discord.gg/claudereview)

---

Built with ❤️ using Claude. Not affiliated with Anthropic or GitHub.
