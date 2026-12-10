# December planner regression investigation

Status: in progress; not ready to deploy. Owner authorized repairs, production release, and broader regression testing. Account-specific verification awaits a fresh local login capture. No credentials or player payloads belong in this document.

## Confirmed live observations

- The game event catalog contains 129 events. Planner fetched only 50 and Tower only 100. Permanent unlock events occupy the beginning of the catalog.
- The live definition for MIGHTY TOWER: CYCLOPS is `survivaltower_cyclops`. The old family heuristic selects definitions containing `mighty` and excludes this exact definition.
- The combined public team-order analysis endpoint returns HTTP 200 with an empty object. Individual raids, arena, and war team-order requests return HTTP 500, including an arena request without pagination. War offense analysis is separately available. This does not establish the behavior of authenticated player requests.
- Planner normalization does not consult player completion. Permanent unlock events have end dates years in the future, so an expiry filter alone cannot remove completed events.
- Inventory uses strict entry and pagination validation; its specific live failure remains to be reproduced with fresh player credentials.

## Current changes and evidence

- Shared event pagination reads every page and rejects malformed, repeated, and incomplete catalogs.
- Planner uses complete event pagination and accepts numeric-string timestamps.
- Tower matches live definition names rather than guessing families or substituting arbitrary layouts. Unmatched active towers return an error rather than a false empty state.
- Live local `/api/tower/events` now returns HTTP 200, active true, `survivaltower_cyclops`, 20 rooms.
- Isolated Node 24.21.0 Vitest run: 24 tests passed across `msf-events.test.ts`, `planner-events.test.ts`, and Tower events `route.test.ts`. The isolated copy has no live environment files or player credentials. Initial harness execution lacked the Vitest alias configuration; copying the repository configuration resolved test discovery.

## Remaining release gates

1. Reproduce inventory and DD cross-mode with the owner's fresh session; fix verified contract and recovery failures.
2. Inspect live player progress and prevent completed events from affecting investment priorities without sharing private progress through the global cache.
3. Test authenticated inventory, planner, all DD goals, and Tower selection/readiness/solving against real responses, including refresh/retry and mobile navigation.
4. Run isolated web regression tests, production build, and browser checks. Keep database-writing wallet and Executive integration tests isolated.
5. Validate and deploy only `azd deploy web`; verify production health and the reported flows. No infrastructure provisioning, migrations, purchases, or outgoing messages are part of this repair.
6. Run the requested post-release battery and record additional findings separately from verified passes.
