# Claude Review hardening patch

This branch contains the source-level hardening work prepared for the current public prototype.

## Scope
- Replace the hand-written YAML parser with js-yaml and validate supported configuration keys and values.
- Load configuration from the pull request base commit, not contributor-controlled PR content.
- Validate model findings and restrict inline comments to added lines in submitted changed files.
- Authenticate Worker requests using a configured shared API key; validate body and diff sizes; cache validated findings only.
- Build the GitHub Action as a composite action at runtime, so generated dist output does not need to be committed.
- Add unit tests and CI checks.
- Remove nonfunctional QR/payment redirects and unverified SaaS/trial claims from the landing page.

## Limitations
This is still a prototype. GitHub App webhook installation, OAuth, hosted dashboard, subscription billing, per-customer identities and quotas, and secure fork-PR automation are not implemented. The shared API key is suitable only for a controlled beta. Configure Cloudflare rate limiting before wider exposure.

## Verification
The changes have not yet been run through a full GitHub Actions build, live Anthropic request, Cloudflare deployment, or end-to-end PR test. Treat the branch as requiring CI and manual review before merge.
