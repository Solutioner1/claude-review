# Claude Review — AI Code Review for GitHub

> An experimental GitHub Action that sends pull-request diffs to Claude for review and posts validated findings as inline PR comments.

**Status: prototype / self-hosted Worker required.** This repository is not yet a fully hosted SaaS. GitHub App installation, OAuth, user dashboard, subscription billing, per-installation API keys, and team features are not implemented. Do not rely on this project as your only security review.

## What works today

- GitHub Action fetches changed files from a pull request.
- A Cloudflare Worker authenticates requests with a configured shared API key and calls the Anthropic Messages API.
- Model findings are schema-checked and restricted to added lines in changed files before they are posted to GitHub.
- `.claude-review.yml` is read from the PR base commit, so a PR cannot loosen its own review rules.
- Configuration can turn categories off, set error/warn behavior, and ignore file globs.
- Worker caches validated findings for 24 hours.

## Requirements

- GitHub Actions with `contents: read` and `pull-requests: write` permissions.
- Node.js 20+ for local development.
- A Cloudflare account with Workers and a KV namespace.
- An Anthropic API key.
- A shared `CLAUDE_REVIEW_API_KEY` that you generate and configure on both the Worker and the calling repository.

## Deploy the Worker

1. Create a KV namespace and put its ID in `worker/wrangler.toml` under the `KV_CACHE` binding.
2. Install dependencies and configure secrets:

```bash
cd worker
npm ci
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put CLAUDE_REVIEW_API_KEY
npm run deploy
```

Use the same value for `CLAUDE_REVIEW_API_KEY` in the Worker and in each trusted caller repository's GitHub Actions secret. Keep both values private. The sample file `worker/.dev.vars.example` shows the local development variable names.

## Use the Action

After the Action has been merged to the default branch (or use the branch/ref you have reviewed), add this workflow to the repository you want reviewed:

```yaml
name: Claude Review

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    # Fork PRs do not receive repository secrets by default. This prototype
    # intentionally skips them until a GitHub App token flow is implemented.
    if: github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: Solutioner1/claude-review@main
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          api-url: ${{ vars.CLAUDE_REVIEW_API_URL }}
          api-key: ${{ secrets.CLAUDE_REVIEW_API_KEY }}
          config-file: .claude-review.yml
          severity-threshold: medium
```

Set these repository settings:

- Actions variable `CLAUDE_REVIEW_API_URL`: the HTTPS origin of your deployed Worker (for example, `https://your-worker.your-account.workers.dev`).
- Actions secret `CLAUDE_REVIEW_API_KEY`: the same shared key configured on the Worker.

The workflow deliberately skips fork-originated PRs because GitHub withholds secrets from those workflows. Do not remove that condition unless you have implemented and reviewed a secure GitHub App authentication flow.

## Configuration

Create `.claude-review.yml` in the **base branch** of the repository:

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

Supported rule levels are `error`, `warn`, and `off`. `error` causes the Action to fail for critical/high findings in that category; `warn` reports findings without failing; `off` disables the category. `ignore` accepts glob patterns. Invalid configuration fails the review rather than being silently ignored.

## Data handling and security notes

- The Worker does not persist raw diff text. It sends the diff to Anthropic for processing.
- Validated review findings are cached in Cloudflare KV for 24 hours. The cache key is a hash of the complete review request.
- Anthropic receives the submitted pull-request content; check the provider's current data-handling terms before sending private or sensitive code.
- The Worker API key is a shared prototype credential, not a per-customer identity system. Rotate it if it is exposed.
- Add Cloudflare rate limiting / abuse controls before allowing broad public use. This prototype does not yet provide robust per-user quotas or billing enforcement.
- Never expose the API key to untrusted PR code. The example workflow skips fork PRs, but same-repository contributors who can modify workflow files may still access repository secrets. Restrict who can trigger secret-bearing workflows and require maintainer review.
- AI results can be wrong or incomplete. Treat findings as review suggestions and keep human review in your process.

## Local development and tests

From the repository root:

```bash
npm ci
npm test
npm run build
```

Worker type-check:

```bash
cd worker
npm ci
npm run type-check
```

The CI workflow runs the Action tests/build and Worker type-check on pushes and pull requests.

## Project structure

```
.
├── src/
│   ├── index.ts              # GitHub Action entry point
│   ├── review-utils.ts       # YAML config, glob, and AI result validation
│   └── review-utils.test.ts  # Unit tests
├── worker/
│   ├── src/index.ts          # Authenticated review API
│   └── wrangler.toml
├── web/                      # Experimental landing page
├── prompts/review.md
├── .claude-review.yml
├── action.yml
└── README.md
```

## Planned, not yet available

GitHub App installation and OAuth, hosted dashboard, Stripe subscriptions, per-installation API keys and usage limits, SSO/audit logs, GitLab/Bitbucket support, and auto-fix PRs are future work. Pricing shown on the landing page is indicative only; checkout and billing are not active.

## License

The project currently describes itself as MIT-licensed. A root `LICENSE` file should be added before relying on that grant.
