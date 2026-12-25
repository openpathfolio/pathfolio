# Research: Multi-State Data Model

## R1. Where to store home and explore states
- **Decision**: Keep `profile.state` as the **home state**, and add optional `profile.explore: string[]`.
- **Rationale**: There is nothing to migrate. Every stored profile and v1/v2 backup already has `state`. Older copies of the app ignore `explore`, so new backups still restore there. `migrateBackup` already passes `profile` through unchanged, so the backup version stays 2 (FR-011).
- **Alternatives considered**: Rename to `homeState`. That needs a migration and a v3 backup, breaks restore in older tabs, and brings no user value.

## R2. Offering all states when most have no pack
- **Decision**: Add `US_STATES` (50 + DC, code and name) to `registry.js`. `STATE_LIST` keeps the live-pack flags. The picker shows two option groups: "States with a guide" and "All other states".
- **Rationale**: The home state is a residency fact and must be selectable for everyone (FR-002). Grouping keeps the live states easy to find.
- **Alternatives considered**: Free-text entry (invalid codes; no validation). Keep the "coming soon" disabled options (this is the bug).

## R3. Rendering state sections without a pack
- **Decision**: `ST()` returns the live pack, or a **no-guide pack** `{ code, name, noGuide: true, regions: [], rankRules: [], essentials: [], pathways: [], officialLinks: [], universities: [], appHints: [], roadmapExtras: {} }`. Sections check `noGuide` and render one shared notice linking to `docs/ADDING_A_STATE.md` and the state-pack issues.
- **Rationale**: This is the smallest change. Every existing `ST().x` call keeps working (empty lists render nothing), and the "no guide" wording is generic, not state-specific (FR-004, FR-013).
- **Alternatives considered**: Guard each of the ~15 call sites individually (more churn and easy to miss one). Hide whole views (confusing navigation).

## R4. Universities scope with explore states
- **Decision**: The scope options are `home` (only when the home state has a pack), `st:<CODE>` per explore state, `national`, and `all` (home + explore + national). Regions merge from the selected packs.
- **Rationale**: This scales to N packs with no per-state code (FR-007, SC-005). The existing `#fScope` values `state`/`national`/`all` map cleanly, with `state` aliased to `home` for saved links.
- **Alternatives considered**: A separate state dropdown next to the scope (two controls doing one job).

## R5. Out-of-state cost for pack universities
- **Decision**: For a non-resident and a **public** pack university:
  - If an official Scorecard `tuitionOut` exists: show it, labelled `out-of-state` and marked official. Cost of attendance (COA) is derived as `coa + (tuitionOut − tuitionIn)`, as for the national tier.
  - Otherwise: show no dollar figure as their tuition, and display "Out-of-state cost not listed" with the net price calculator link.
  - **Private** universities show a single rate, with no residency label.
- **Rationale**: FR-005/006. Official coverage today is 24 of 25 Texas universities. The one without data (`stedwards`) is private, so it shows its single published rate.
- **Alternatives considered**: Estimate out-of-state tuition as a multiple of in-state (an invented figure; violates constitution II).

## R6. Regional tuition-discount programs
- **Decision**: Define `REGIONAL_PROGRAMS` in `common/content.js`: `{ WUE: { name, members[], discount, url }, MSEP: {...}, ACM: {...} }`. Universities may add `regional: [{ program, note, url }]`. Eligibility is: home state ∈ program members, and home state ≠ university state. For ACM the note must say that eligibility is per degree program.
- **Member lists**: these MUST be copied from the official program pages (WICHE, MHEC, SREB) during implementation, with the source URL stored next to them. **Outcome (2026-12-25):** the official pages (wiche.edu, msep.mhec.org, sreb.org) couldn't be reached from the build environment, so all three programs ship with `members: []` and stay hidden until a reviewer copies the member lists from those pages in a PR. Lists are never filled from memory. The display logic and tests use a fixture program.
- **Rationale**: FR-009/010, constitution II. Membership changes over time (states join and leave), so storing the source enables the annual review.
- **Alternatives considered**: Hard-code eligibility in `app.js` (violates IV). Store members in each state pack (duplicated and inconsistent).

## R7. Testability
- **Decision**: Move the pure residency functions into `assets/residency.js` (UMD-style global `PF_RES`, like `PF_APP`). Unit-test them in `scripts/test-residency.mjs` with the real TX pack, the national data, the official data and a test pack `scripts/fixtures/state-zz.js`.
- **Rationale**: Wrong costs are the costliest bug class. The tests cover: resident in-state, non-resident official out-of-state, non-resident not-listed, private single rate, no-pack home, regional eligibility, explore normalization.
- **Alternatives considered**: Browser-only tests with Playwright (slow, not part of zero-dependency CI).

## R8. Opportunities and path pages
- **Decision**: No behaviour change. "My state" = home state. Explore states don't change the opportunities default (the spec's Assumptions). With no pack, the count line reads "national + Ohio", and Ohio-only listings appear if any exist.
- **Rationale**: Opportunities are already filtered per state and have a Where → All locations filter (PR #38).
