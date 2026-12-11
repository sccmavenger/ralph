# December planner reliability repairs

Status: validated for web deployment; release verification pending.
Owner authorized the four repairs, production release, and broader testing.

## Root causes and repairs

- **Inventory:** production logs repeatedly report `Inventory page repeated an item`.
  All 1,242 rows loaded on the owner's account, explaining why an owner-only smoke
  test missed the customer failure. Duplicate IDs no longer reject the whole
  inventory. Identical balances collapse without summing; conflicting balances
  become unknown. Pagination counts raw rows and still rejects repeated pages,
  changing totals and incomplete responses. UI explains unavailable balances.
- **Events and priorities:** the global catalog contains 129 events; planner read
  only 50 and Tower only 100. Complete pagination restores current events. Planner
  intersects public definitions with the player's full event catalog (10-row pages)
  and excludes known legendary unlock goals whose reward character is already seven
  stars. The player feed itself still lists maxed Iron Man. Account eligibility and
  roster filtering never enter the global cache. General campaign completion is not
  inferred from character stars because campaigns can award other rewards.
- **Tower:** the current Cyclops definition is `survivaltower_cyclops`, which the old
  `mighty` family heuristic excluded. Exact live-name matching returns its 20 rooms;
  unmatched events produce an error instead of silently using the wrong layout.
- **DD cross-mode:** live combined teamOrder returns an empty object; individual
  mode endpoints return 500 with application and player credentials. Recover working
  sources independently, including usage counts from War offense and Crucible
  defense. Display the actual available modes; never represent usage as wins.

## Validation

Node 24.21.0, isolated source copy without live env files or captured credentials:

- `npm run test:web`: 726 tests across 92 files passed. Includes new duplicate-row,
  conflicting-balance, event pagination, account isolation, maxed unlock, new Tower
  name and analysis-outage regression tests.
- `next build --webpack`: passed, including TypeScript and static generation.
  The initial Windows Turbopack build rejects the external node_modules junction;
  ACR's Linux build has no junction and remains the deployment build gate.
- Changed-source ESLint and `git diff --check`: passed.
- Isolated production-build Playwright: 56 passed across dashboard, inventory,
  investment planner, DD, and mobile navigation. The new inventory warning required
  updating its exact-text assertion. Browser fixture uses a synthetic session,
  blocks external calls and has no real commander ID or reachable database.
- Test discovery now excludes `.next/**`; otherwise a prior standalone build adds
  third-party dependency tests. `npm run test:web` excludes Functions and the
  database-writing wallet test. Executive DB suites retain their dedicated harness.
- New `web-regression.yml` checks unit/API regressions and a production build on
  pull requests with dummy environment values and no production credentials.

Live read-only owner checks before session expiry:

- Inventory: HTTP 200, 1,242 item types.
- Planner events/priorities/gaps: HTTP 200; maxed legendary goals absent, recent
  Grootmas and Doom events restored.
- DD VII A3 cross-mode: HTTP 200, five-character team, evidence from War and Crucible.
- Cyclops Tower: active, 20 rooms; authenticated readiness returns all 20 rooms.
- A later signed-in browser attempt encountered an expired session; refresh returned
  invalid_grant. A new login capture was requested. That attempt is not a pass.

Azure validation: approved existing production environment, system ACR and Key Vault
identities, resource-scoped roles, policies, web package and Bicep compilation checked.
Existing Cosmos secret-output lint warning is unchanged; no infrastructure applied.

## Release and remaining checks

Deploy only `azd deploy web --no-prompt`. Rollback revision before release:
`ca-web-47le33tuyu2mg--azd-1796705067`. No migrations, infrastructure changes, purchases,
campaign sends or legacy Function deployment.

Verify revision/traffic, then execute production smoke checks and signed-in browser
flows when the refreshed session is available. No claim of universal product health:
external analysis feeds still have outages, and unrelated commerce/email mutations
are excluded. Customer-specific duplicate inventory rows are covered by production
error evidence and regression fixtures, not access to that customer's credentials.

## Production release evidence

Deployed source: `df73d93`, ACR run `cf42` succeeded. Actual Node 24.21.0 Alpine
image built with `npm ci`, Prisma generation and `npm run build` successfully.
`azd deploy web --no-prompt` completed in 4m09s.

- Revision `ca-web-47le33tuyu2mg--azd-1796955699`: Healthy, Running, active, 100% traffic.
- Image `cr47le33tuyu2mg.azurecr.io/msf-companion/web-msf-companion-prod:azd-deploy-1796955476`.
- https://themsftoolkit.com and direct Azure web endpoint verified.
- 19 post-release public-page/API access-control checks passed, including the
  development token-capture endpoint remaining 404 in production.
- Production Tower events and rooms return the correct Cyclops tower and 20 rooms.
- Environment configuration unchanged; ACR and Key Vault secret references retain
  system identity. Legacy Function remains Stopped. No migrations/provisioning.
- Additional finding: `/api/tower/meta-teams` still returns 500 from the upstream
  team-order outage. Team Builder's empty-success path also needs recovery work;
  tracked separately on GitHub. This is not claimed fixed by the DD recovery.
- Signed-in production/browser and Tower solver checks remain pending renewed
  owner credentials. The earlier local live API checks passed; expired-session
  redirects and failed refresh are not counted as functional passes.
