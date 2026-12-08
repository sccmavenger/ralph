# DD planner node fetch investigation

## Report and root cause

The reported production screenshot shows DD VII Mission 2 with "Failed to
fetch node detail". A read-only live game API probe reproduced HTTP 422
`PROHIBITED_VALUE`, field `nodeCombat`, for the service's room request with
`nodeCombat=full`. Changing `charInfo` did not resolve the error.

The room request without that option succeeds and returns combat ID
`insanity_070_02_12a92fea`. The dedicated nodeCombats endpoint returns its
enemy waves successfully. Both enemy intelligence and recommendations call
`fetchNode`, so the fix belongs in that shared service.

## Change

Fetch room metadata and requirements, then fetch the supplied combat ID with
full character information and normal difficulty. Preserve embedded combat
when supplied. Reject missing combat data and cache only completed responses.
Authentication failures propagate to the existing route refresh handling.
No database, configuration, infrastructure or deployment changes.

## Verification

Run from `msf-companion` on Windows with Node 22.22.0:

- `node node_modules/vitest/vitest.mjs run src/lib/dd-service.test.ts src/lib/dd-eligibility.test.ts src/lib/dd-recommendation.test.ts src/lib/dd-strategy.test.ts src/lib/dd-mode-evidence.test.ts src/app/api/msf/planner/dd/recommend/route.test.ts --maxWorkers=4`: 29 passed across six files. Baseline: 24 passed. New tests cover the prohibited query, separate combat lookup, cache/refresh, missing combat recovery and authentication propagation.
- `node node_modules/eslint/bin/eslint.js src/lib/dd-service.ts src/lib/dd-service.test.ts`: passed.
- `git diff --check`: passed.
- Executed the patched service against the live read-only game API using
  application credentials loaded only in memory. DD VII A3/Mission 2:
  four waves, 33 enemies. DD VII A2/Mission 1: six waves, 43 enemies.
  DD IX A2/Mission 1: five waves, 33 enemies. Requirements present in all three.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false`: blocked
  by missing generated Prisma client in the isolated worktree and resulting
  errors elsewhere in the application. No successful full typecheck claimed.

The initial attempt to run the live service with tsx failed because that runner
was absent from installed dependencies; the successful probe bundled the actual
service with the already-installed Functions esbuild instead.

## Limitations and next step

No signed-in browser end-to-end run, production deployment or production
application verification was performed. Live validation covers public game
data, not a player's roster. Review this bounded service change, then authorize
the normal web release and verify DD VII Mission 2 in the signed-in planner.
The original Executive Office checkout and its uncommitted edits are untouched.
