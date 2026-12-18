# AI Code Review — Build Plan

## Timeline: 5 Weeks (20-40 hrs/week)

---

## Week 1: GitHub Action + Review Engine Core
**Goal:** `uses: yourname/claude-review@v1` posts real reviews on PRs

### Mon — GitHub App & Action Skeleton
- [ ] Create GitHub App (name: `claude-review`, homepage: your URL)
- [ ] Configure permissions: `contents: read`, `pull_requests: write`, `metadata: read`
- [ ] Create `action.yml` with inputs: `token`, `config-file`, `severity-threshold`
- [ ] TypeScript action entry point: `src/index.ts`
- [ ] Test: Install on test repo, open PR → action runs, posts "Hello from claude-review"

### Tue — Diff Fetching & Prompt Engineering
- [ ] Fetch PR diff via GitHub API (`/repos/{owner}/{repo}/pulls/{number}/files`)
- [ ] Filter: only changed lines, skip binary/lock files, limit to 3000 lines
- [ ] Build review prompt (see `prompts/review.md`)
- [ ] Call Anthropic API (your tokens) → parse JSON response
- [ ] Test: Run on 5 real PRs, inspect raw output

### Wed — Post Inline Comments
- [ ] Map AI issues → line numbers in diff
- [ ] Post review via `POST /repos/{owner}/{repo}/pulls/{number}/reviews`
- [ ] Body: summary + individual comments with `path`, `line`, `body`
- [ ] Handle: line not found (file changed), rate limits, large PRs
- [ ] Test: Verify comments appear correctly on GitHub PR

### Thu — Rule Categories & Configuration
- [ ] Parse `.claude-review.yml` from repo (optional)
- [ ] Implement severity filtering (error/warn/off per category)
- [ ] Add ignore patterns (globs)
- [ ] Add `// claude-review:ignore` comment support
- [ ] Test: Config overrides work, ignores work

### Fri — Polish & Dogfood
- [ ] Install on 3 personal repos
- [ ] Run on 10+ PRs (yours + friends')
- [ ] Fix false positives, adjust prompt
- [ ] Add logging/observability (console.log → Workers logs)
- [ ] Document: README, action.yml inputs, config example

**Week 1 Done Criteria:** Action runs reliably, posts useful reviews, <20% false positives

---

## Week 2: Production Hardening + Landing Page
**Goal:** Reliable, fast, ready for beta users

### Mon-Tue — Reliability & Performance
- [ ] Cache reviews by commit SHA (KV store) — skip re-review on sync
- [ ] Batch large diffs (split by file, aggregate results)
- [ ] Rate limiting: max 50 reviews/hr per installation
- [ ] Error handling: API failures, timeouts, malformed diffs
- [ ] Metrics: review duration, token usage, error rate (Workers Analytics)

### Wed-Thu — Landing Page (Next.js + Tailwind)
- [ ] Hero: "Code review for teams that don't have a senior dev"
- [ ] Demo: Animated PR screenshot with inline comments
- [ ] Pricing table (Free/Pro/Team)
- [ ] Install button → GitHub App install flow
- [ ] Docs: Quickstart, Configuration, FAQ
- [ ] SEO: meta tags, sitemap, OG images

### Fri — Beta Onboarding
- [ ] Stripe test mode: Products (Pro, Team), Prices ($35, $30/seat)
- [ ] GitHub App → redirect to dashboard after install
- [ ] Dashboard skeleton: usage, billing link, settings
- [ ] Email capture for waitlist (Resend/SendGrid)

**Week 2 Done Criteria:** Action production-ready, landing page live, Stripe test works

---

## Week 3: Billing + Dashboard + Beta Launch
**Goal:** Paying users (even $1)

### Mon-Tue — Stripe Integration
- [ ] Webhook: `checkout.session.completed`, `customer.subscription.updated/deleted`
- [ ] Sync seats → GitHub App installation metadata
- [ ] Billing portal link in dashboard
- [ ] Trial: 14 days free, no card required
- [ ] Enforce limits: Free = 10 reviews/mo, public only

### Wed-Thu — Dashboard Features
- [ ] Usage chart: reviews/day, issues caught by category
- [ ] Team seats: invite, remove, role (admin/member)
- [ ] Custom rules UI (v1: JSON editor, v2: builder)
- [ ] Installation status: active, suspended, uninstalled

### Fri — Private Beta Launch
- [ ] Post in: r/sideproject, r/IndieDev, r/webdev, dev Discords
- [ ] "Free for 3 months, no card, tell me what sucks"
- [ ] Onboard 10-20 beta users manually
- [ ] Collect feedback: GitHub Issues / Discord / Form

**Week 3 Done Criteria:** 10+ beta users, billing works, feedback loop active

---

## Week 4: Iterate + Public Launch Prep
**Goal:** Polish from feedback, prepare launch

### Mon-Wed — Feedback Sprint
- [ ] Fix top 10 reported issues
- [ ] Improve prompt based on false positive patterns
- [ ] Add requested languages (Go, Rust, Java — one per day)
- [ ] Performance: <30s for typical PR

### Thu — Launch Assets
- [ ] Product Hunt page: screenshots, demo video, maker comment
- [ ] Launch tweet thread
- [ ] Blog post: "How I built an AI code reviewer for $0.01/review"
- [ ] SEO articles (3): "AI code review GitHub Action", "Automate code review", "CodeRabbit alternative"

### Fri — Soft Launch
- [ ] Product Hunt submit (schedule for Tuesday)
- [ ] Email waitlist
- [ ] Post in communities: "Launched!"
- [ ] Monitor: signups, errors, support

**Week 4 Done Criteria:** Launch assets ready, beta users happy, 0 critical bugs

---

## Week 5: Launch Week + Growth
**Goal:** First $100 MRR

### Mon-Tue — Launch Day
- [ ] Product Hunt live → engage all comments
- [ ] Twitter/X thread + replies
- [ ] Reddit posts (value-first, not promo)
- [ ] Discord announcements
- [ ] Track: signups, installs, conversions

### Wed-Fri — Growth Sprints
- [ ] Content: 2 SEO articles/week
- [ ] Partnerships: Reach to dev tool newsletters, YouTubers
- [ ] Referral: "Free month per referral"
- [ ] Enterprise: Cold email 20 agencies/week
- [ ] Feature: Most requested from launch feedback

**Week 5 Done Criteria:** 20+ paying seats, $700+ MRR, growth loops working

---

## Ongoing (Post-Launch)

| Cadence | Task |
|---------|------|
| Daily | Check errors, support, metrics |
| Weekly | Ship 1 improvement, write 1 article |
| Monthly | Price review, churn analysis, feature prioritization |
| Quarterly | Major version, new platform (GitLab), enterprise features |

---

## Time Budget (Per Week)

| Activity | Hours |
|----------|-------|
| Core dev | 12-20 |
| Landing/marketing | 4-8 |
| Support/feedback | 2-4 |
| Admin/ops | 2-4 |
| **Total** | **20-36** |

---

## Milestones & Go/No-Go

| Milestone | Date | Go Criteria | No-Go Action |
|-----------|------|-------------|--------------|
| Action works | End W1 | Posts useful reviews on 10 PRs | Pivot prompt/approach |
| Beta users | End W3 | 10+ active, <30% churn | Fix UX, re-recruit |
| Launch ready | End W4 | 0 critical bugs, assets done | Delay 1 week |
| $100 MRR | End W5 | 3+ paying seats | Extend beta, more feedback |
| $1k MRR | Month 2 | 30+ seats | Paid ads, partnerships |
| $5k MRR | Month 6 | 120+ seats | Hire contractor, scale |

---

## Risk Register

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| High false positives | High | High | Tunable rules, ignore comments, fast iteration |
| GitHub rate limits | Medium | High | Cache, batch, backoff, monitor |
| AI cost spike | Low | Medium | Per-install limits, cache, upgrade to Haiku for simple reviews |
| Competitor launches | Medium | Medium | Move fast, community, pricing moat |
| Burnout | Medium | High | Weekends off, ship small, celebrate wins |

---

## Definition of Done (Per Feature)

- [ ] Works on 3 test repos
- [ ] No console errors
- [ ] Documented in README
- [ ] Tested edge cases (empty PR, huge PR, binary files, renamed files)
- [ ] Deployed to staging → production