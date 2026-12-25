---
description: "Tasks for the multi-state data model (home state vs. states to explore)"
---

# Tasks: Multi-State Data Model (home state vs. states to explore)

**Input**: `specs/005-multi-state-model/` (spec, plan, research, data-model, contracts, quickstart) · Issue #13

**Tests**: Included. The plan requires unit tests for the residency rules (`scripts/test-residency.mjs`, research R7), because wrong costs mislead families.

**Format**: `- [ ] T### [P?] [US?] Description (file)`. `[P]` = can run in parallel (different file, no dependency on an incomplete task).

## Phase 1: Setup

- [ ] T001 Add `US_STATES` (50 states + `{ code: "DC", name: "District of Columbia" }`, sorted by name, `{ code, name }`) to `assets/data/common/registry.js`; keep `STATE_LIST` (live-pack flags) and comment that its codes must be a subset of `US_STATES`
- [ ] T002 [P] Add `REGIONAL_PROGRAMS` to `assets/data/common/content.js` with keys `WUE`, `MSEP`, `ACM`, each `{ name, members: [], discount, url, asOf }` (`ACM` also `perProgram: true`). Per research R6, ship `members: []` (hidden) because the official pages couldn't be verified in this environment; add a comment telling reviewers to copy members and discount from the official WICHE/MHEC/SREB pages and set `asOf`. Never fill from memory
- [ ] T003 [P] Create test-only pack `scripts/fixtures/state-zz.js` calling `registerState("ZZ", {...})` with `name: "Testland"`, two regions, one Public university with a matching entry in a test official map (has `tuitionIn`/`tuitionOut`/`coa`), one Public without official data, one Private, one university with `regional: [{ program: "TST", note: "≈ 150% of in-state tuition", url: "https://example.org/tst" }]`; it must never be referenced by `index.html`

## Phase 2: Foundational (blocks all stories)

- [ ] T004 Create pure module `assets/residency.js` (UMD-style global `PF_RES`, same wrapper as `assets/application.js`) exporting: `isResident(u, home)`; `costOf(u, home, official)` implementing every row of the cost table in `data-model.md` (resident pack → `{ tuition: u.tuition, coa, label: "in-state" }`; non-resident public with official `tuitionOut` → `{ tuition: o.tuitionOut, coa: o.coa + (o.tuitionOut − o.tuitionIn) for publics, label: "out-of-state", official: true }`; non-resident public national estimate → `{ tuition: u.tuitionOut, coa: u.coaOut, label: "out-of-state", approx: true }`; non-resident public with no out-of-state data → `{ tuition: null, coa: null, label: "out-of-state", notListed: true }`; Private → `{ label: "single" }`, preferring official figures only for national estimates, as spec 003 does); `fitSelectivity(u, home)` (non-resident publics one step harder, as spec 003 does); `regionalFor(u, home, programs)` (entries whose program has `home ∈ members` and `home ≠ u.state`); `normalizeProfile(profile, liveCodes, allCodes)` (drop `explore` codes that are unknown, not live, duplicated or equal to `state`; default `explore: []`); `noGuidePack(code, name)` → `{ code, name, noGuide: true, regions: [], rankRules: [], essentials: [], pathways: [], officialLinks: [], universities: [], appHints: [], roadmapExtras: {} }`
- [ ] T005 Load `assets/residency.js` in `index.html` before `assets/app.js`
- [ ] T006 Write `scripts/test-residency.mjs` (plain Node, `node:vm`, zero deps): load registry, `content.js`, the TX pack, `national.js`, `official.js`, the `state-zz.js` fixture and `residency.js`; cover each cost-table row, regional eligibility (member / non-member / same state), `normalizeProfile` (drops home, unknown, duplicate, non-live; keeps valid), and that a profile with no `explore` normalizes to `[]`. Print `✓ N residency tests passed`; exit 1 on failure
- [ ] T007 Run `node scripts/test-residency.mjs` in `.github/workflows/ci.yml` next to `test-application.mjs`
- [ ] T008 Replace the inline `isResident`, `costOf`, `officialCoaOut` and the selectivity step in `assets/app.js` with `PF_RES` calls, passing `profile.state` and the `OFFICIAL` map; keep the rendered output identical for a Texas home (quickstart scenario E)

**Checkpoint**: tests pass; the UI is unchanged for Texas families.

## Phase 3: User Story 1: families from any state get honest costs and rules (P1) 🎯 MVP

**Goal**: any of 51 home states can be chosen; with no pack, nothing from another state is presented as the family's.
**Independent test**: quickstart scenarios A, B, C; SC-001.

- [ ] T009 [US1] In `index.html`, keep `#pState` but render it from `US_STATES` as two `<optgroup>`s, "States with a guide" (live packs) and "All other states", with no disabled options (contract `profile-ui.md`)
- [ ] T010 [US1] In `assets/app.js`, change startup and restore so that an unknown home code falls back to `"TX"` only when no profile is stored; make `ST()` return `STATES[code]` when the pack is live, else `PF_RES.noGuidePack(code, name)`; run `PF_RES.normalizeProfile` on load, restore and the `storage` event
- [ ] T011 [US1] Add one shared "No {State} guide yet" notice renderer (generic copy, state name via `esc()`, links to `docs/ADDING_A_STATE.md` on GitHub and the open state-pack issues) in `assets/app.js`; show it in the state guide (essentials, pathways, official links), the rank checker and the path-page "{State} universities" section when `ST().noGuide`; hide the application-tips state notes and the `#pRegion` field when `ST().noGuide`
- [ ] T012 [US1] Universities view in `assets/app.js`: when the home state has no pack, default `#fScope` to `national` and drop the `home` option; adjust the count text ("out-of-state & national universities")
- [ ] T013 [US1] Make sure no card shows an auto-admit badge or "Top X% of {State} class" phrasing unless `u.state === profile.state`; non-residents see "For {pack state} residents only (holistic review for others)" in `assets/app.js`
- [ ] T014 [P] [US1] Extend `scripts/test-application.mjs`: a v2 backup whose profile has `explore: ["ZZ"]` keeps it through `migrateBackup`; the v1 fixture still restores with the same `state`

**Checkpoint**: a home state of Ohio shows no Texas content as Ohio's (SC-001).

## Phase 4: User Story 2: non-residents see out-of-state costs (P1)

**Goal**: every public pack university shows an official out-of-state cost or "not listed" to non-residents.
**Independent test**: quickstart scenario D; SC-002.

- [ ] T015 [US2] University card in `assets/app.js`: render `label: "out-of-state"` with the official marker; for `notListed`, show "Out-of-state cost not listed: use the net price calculator" linking `u.links.netPrice || u.links.admissions` (no dollar figure); for `label: "single"`, no residency label; the cost-of-attendance line follows the same rules
- [ ] T016 [US2] Apply the same cost rendering to `uniMini` (path pages) and the compare view in `assets/app.js`, so the residency labels match the cards
- [ ] T017 [P] [US2] Add TX-pack assertions to `scripts/test-residency.mjs`: for a non-TX home, every TX Public university returns `official: true` or `notListed: true`, never the resident `tuition`; Private returns `label: "single"`

**Checkpoint**: SC-002 holds for all 25 Texas universities.

## Phase 5: User Story 3: explore other live states (P2)

**Goal**: browse other live packs alongside home and national.
**Independent test**: with the ZZ fixture in tests, plus a manual check once a second pack exists; quickstart section 3.

- [ ] T018 [US3] Add the "States to explore" checkbox group `#pExplore` to the profile card in `index.html`: one checkbox per live pack ≠ home; hide the group when there are none
- [ ] T019 [US3] In `assets/app.js`, persist `profile.explore` on change; remove the home state from `explore` when the home changes; re-render
- [ ] T020 [US3] Universities scope in `assets/app.js`: build `#fScope` options `home` (if the pack exists), `st:<CODE>` per explore state, `national`, `all` (home + explore + national); alias the old value `state` to `home` for saved links; `fillUniRegions` merges the regions of the selected packs
- [ ] T021 [P] [US3] Add tests to `scripts/test-residency.mjs` for scope pooling via a pure helper `PF_RES.universityPool(scope, home, explore, STATES, NATIONAL)` (add it to `assets/residency.js` and use it from `app.js`): `all` = home + explore + national with no duplicates; `st:ZZ` = ZZ only; an unknown `st:XX` → empty

## Phase 6: User Story 4: regional tuition discounts (P3)

**Goal**: eligible families see sourced regional-discount notes.
**Independent test**: fixture program `TST` in tests (members `["ZZ", "TX"]`); the note appears for member homes only.

- [ ] T022 [US4] Render `PF_RES.regionalFor(u, profile.state, REGIONAL_PROGRAMS)` on university cards in `assets/app.js`: program name, the entry's `note`, "Official details ↗" (`url`); for programs with `perProgram`, append "Applies only to approved degree programs"
- [ ] T023 [US4] Validate in `scripts/validate-data.mjs`: `STATE_LIST` codes ⊂ `US_STATES`; each `REGIONAL_PROGRAMS` entry has `name`, `discount`, an https `url`, and `members` ⊂ `US_STATES` codes (an empty list is allowed); every university `regional` entry (packs + `NATIONAL`) has a `program` that is a key of `REGIONAL_PROGRAMS`, a `note` of 160 characters or fewer, and an https `url`
- [ ] T024 [P] [US4] Add `regionalFor` tests to `scripts/test-residency.mjs` using the fixture program `TST`: member home → note; non-member home → none; same-state home → none; a program with `members: []` → never

## Phase 7: Polish & cross-cutting

- [ ] T025 [P] Update `docs/ADDING_A_STATE.md`: home vs. explore, the `regional` field, "no guide yet" behaviour, and that out-of-state costs come from official data (never guessed)
- [ ] T026 [P] Update `CLAUDE.md`: `assets/residency.js` (PF_RES) in the repository map, `test-residency.mjs` in Commands, and the convention "`profile.state` = home state (any of 50 + DC); `profile.explore` = live packs to browse"
- [ ] T027 Run all checks: `test-residency`, `test-application`, `test-universities`, `validate-data`, `build-opportunities --check`, `build-universities --check`, and `node --check` on all JS
- [ ] T028 Browser check, headless, at 1280px and 390px: quickstart scenarios A–H, with no console errors
- [ ] T029 PR to `main`: `Closes #13`, spec link, tasks completed; note that the regional member lists need a reviewer to fill them from the official pages

## Dependencies & execution order

- Setup (T001–T003) → Foundational (T004–T008) → stories.
- **US1** (T009–T014) and **US2** (T015–T017) both depend only on the foundational phase; they touch different parts of `app.js`, so they run sequentially in one file but can be reviewed independently.
- **US3** (T018–T021) depends on US1 (the picker and `ST()` changes).
- **US4** (T022–T024) depends on the foundational phase only.
- Polish runs last.

## Parallel examples

- Setup: T002 and T003, alongside T001.
- Foundational: write T006 (tests) while T004 is in progress, then T005/T007.
- Tests that touch only `scripts/`: T014, T017, T021, T024; docs: T025, T026.

## Implementation strategy

1. **MVP = Phases 1–4 (US1 + US2)**: fixes today's accuracy bug for every non-Texas visitor, with no second state needed.
2. Add US3 (explore) so the work is ready when California (#17) lands.
3. Add US4 (regional discounts): the model and validation ship now; the member data follows in a reviewed PR from the official pages.
