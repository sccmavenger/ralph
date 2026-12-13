# Planner repair and system validation — 2026-12-07

## Scope and evidence

The Owner reported DD failures, then requested a wider functional check after
customer reports of Investment Planner errors. A connected support email
confirmed Planner and Dark Dimension errors after a Premium purchase; no
customer account details or credentials are included here.

The Owner tested `/planner` locally and confirmed it loaded and worked. The
Owner subsequently authorized production deployment after validation.

## Repairs

- DD room requests: remove the upstream-prohibited `nodeCombat=full` option;
  resolve enemy data using the returned combat ID. See the DD investigation.
- Investment Planner: fetch all detailed roster pages sequentially, 25 at a
  time, and replay the operation once after refreshing an upstream 401/403.
- Farming targets, gaps and recommendations, and Tower readiness/solver:
  use the shared complete-roster loader. Reject incomplete/duplicate pages
  instead of returning misleading readiness or treating owned heroes as absent.
- War/team roster analysis: reduce its existing sequential page size to 25.
- Build compatibility: use the required Request signature for Tower events;
  move the Advisor fallback helper out of its Next.js API route module.
- Repair stale Tower test fixtures: current game timestamp/map shapes, public
  room metadata fetched through the shared fetcher, and the existing empty
  unauthenticated history contract (with no private database query).
- Make the DD retry browser test independent of Strict Mode mount counts.

No new schema, migrations, infrastructure, email campaigns, subscription
changes, or production data writes are part of these repairs. The release
branch includes latest accepted `origin/main`, including the approved Node 24
runtime and already-merged Executive schema; no Executive migration is run.

## Validation

Windows checks, with final unit checks on the approved Node 24.21.0 runtime:

- `node node_modules/vitest/vitest.mjs run --exclude 'functions/**' --exclude
  'src/lib/wallet.test.ts' --maxWorkers=4`: **706 passed, 89 files**.
  Executive database suites are also excluded by the repository Vitest config.
  Initial baseline was 681 passed / 9 failed; the nine failures were stale
  Tower tests, separately repaired. Added tests cover complete pagination,
  malformed/truncated/duplicate responses, later-page characters, and token
  refresh/replay. Two obsolete room tests were replaced by current-contract
  assertions; the reduction is not described as new passing tests.
- Targeted ESLint for new helpers and modified planner/farming/readiness/
  Advisor files: passed. No repository-wide lint-clean claim.
- Prisma generate and validate: passed; these do not apply migrations.
- Production Next.js build and generated route type checks: passed initially
  on Node 22.22.0, then passed again on Node 24.21.0 after rebasing onto latest
  accepted main. All 70 static pages generated. The final standalone server
  on Node 24.21.0 passed all 56 browser checks again (38.2 seconds).
- **56 browser tests passed** against the production build: dashboard failure
  recovery, DD selection/intelligence/recommendations/retry, Investment Planner
  details/priorities/mobile layout, inventory filtering/error recovery, and
  shared navigation. Browser tests use synthetic sessions, mocked API data,
  dummy database settings, blocked external requests, and a separate server.
  The initial dev-server run had intermittent Next.js JSON parsing failures;
  these were absent from the production-build run. The one production test
  failure was the Strict Mode-dependent retry fixture, corrected and rerun.
- Read-only live game data: DD VII Mission 2 (4 waves/33 enemies), DD VII
  Mission 1 (6/43), DD IX Mission 1 (5/33); 40 active/upcoming events with 12
  exposing requirements; catalog, Tower definitions, and upgrade XP endpoints
  returned HTTP 200.
- Saved player credentials returned upstream 403, so automated live-account
  verification was unavailable. Owner's successful local planner test is the
  account-specific acceptance evidence, not a claim of testing every customer.

Browser harness and logs are retained locally in
`C:/GitHub_Projects/ralph-system-check`; its synthetic-session fixture intercepts
all browser APIs before feature-specific mocks, blocks outside hosts, and uses
a separate production server. Run `node node_modules/@playwright/test/cli.js
test --config playwright.safe.config.ts` there. It does not use the repository's
captured-token setup or port-3000-killing teardown.

## Release preflight

- Existing production target: `rg-msf-companion-prod`,
  `ca-web-47le33tuyu2mg`, westus. Existing environment is Succeeded and there is
  exactly one web-tagged Container App.
- Fresh AZD device authentication completed by the Owner after prior tokens
  were revoked. No credentials were committed.
- Resource-scoped AcrPull and Key Vault Secrets User verified for system
  identity `68b998fd-4548-4b38-9c3f-85405b3e2575`.
- Registry authentication remains managed identity; legacy Function is Stopped.
- Existing policy assignments inspected, including MFA write/delete rules and
  a West Europe restriction. This release targets the existing westus app.
- `azd package web --no-prompt`: passed (remote Docker build).
- Bicep compilation: passed with existing Cosmos secret-output warning.
  No provision/preview/up is permitted by repository production drift rules.
- Rollback revision: `ca-web-47le33tuyu2mg--azd-1789609307`.

## Production release and verification — completed 2026-12-08

- `azd deploy web --no-prompt` succeeded in 4m35s. ACR remote Linux/Alpine
  build `cf41` succeeded, using Node `24.21.0-alpine`; no build checks skipped.
- Deployed source commit: `1a55666cefc61d0c9c55541ba0b722881ed35598`.
  Subsequent commit updates this release record only.
- Image: `cr47le33tuyu2mg.azurecr.io/msf-companion/web-msf-companion-prod:azd-deploy-1796704816`.
  Digest: `sha256:adca51d6bdd9c4c54fb76cc4e743e76e6d288d4e40d9a6dce6599a0d4f1efec5`.
- New revision: `ca-web-47le33tuyu2mg--azd-1796705067`; active, Healthy,
  Running, Succeeded, latest-ready, with 100% ingress traffic.
- `azd show --output json` confirms the existing web endpoint. Both the
  direct endpoint and `https://themsftoolkit.com/` return 200; `/faq` returns
  200; `/planner` and `/analyze/dd-planner` return expected unauthenticated
  307 redirects; Planner gaps/priorities/DD APIs return 401 without a session.
- Before/after container environment comparison is identical. System identity
  is unchanged; ACR uses system identity; `database-url-kv` remains a system
  identity Key Vault reference. Both required resource-scoped roles remain.
- Legacy Function remains Stopped. No provisioning, migrations, billing
  operations, or email sends were performed.
- GitHub review: https://github.com/sccmavenger/ralph/pull/17. Production release
  was explicitly authorized; the PR has not been merged. Technical review-ready
  with the live-account and integration-test limits below.

## Limits

This is broad regression coverage, not proof that every customer workflow is
fault-free. Real purchases, bulk email delivery, database integration suites,
and every combination of live player/event data were not exercised. No charge,
email send, or migration is needed to verify these repairs.
