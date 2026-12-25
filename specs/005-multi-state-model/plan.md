# Implementation Plan: Multi-State Data Model (home state vs. states to explore)

**Branch**: `claude/multi-state-model` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-multi-state-model/spec.md` · Issue #13 (parent epic #12)

## Summary

Separate **residency** from **content** so families from any state get honest costs and rules, and so a second state pack (California, #17) can go live without shared-code changes.

- `profile.state` keeps its meaning and becomes the **home state**, now any of the 50 states + DC.
- A new optional `profile.explore[]` lists live packs to browse.
- `ST()` returns a neutral **no-guide pack** when the home state has no data, so state sections show a "no guide yet" notice instead of falling back to Texas.
- The residency logic (`costOf`, residency checks, fit adjustment, regional-discount eligibility) moves into a small, pure, unit-tested module (`assets/residency.js`, global `PF_RES`), following the existing `PF_APP` pattern.
- Non-residents see official out-of-state tuition, or a "not listed" note.
- Regional discount programs (WUE, MSEP, SREB Academic Common Market) are defined once in shared data with sources. Universities opt in with a sourced `regional` entry, and CI validates both.

## Technical Context

**Language/Version**: Vanilla JavaScript (ES2020) in the browser; Node.js 22 LTS for scripts and tests

**Primary Dependencies**: None (constitution III)

**Storage**: Browser `localStorage` (`pathfolio:profile`). The backup format stays at version 2; `profile.explore` is an optional field that `migrateBackup` passes through unchanged

**Testing**: `node scripts/test-residency.mjs` (new, plain-Node unit tests for `PF_RES`, run in CI), plus the existing `test-application.mjs` and `validate-data.mjs`. Manual or headless browser check at 1280px and 390px

**Target Platform**: Evergreen desktop and mobile browsers; GitHub Pages

**Project Type**: Static single-page web app with data modules

**Performance Goals**: No measurable change; the state list adds about 2 KB

**Constraints**: No build step; adding a state must not require `app.js` changes (constitution IV); state-specific text stays in packs; all data stays in the browser

**Scale/Scope**: 51 home-state options, 1 live pack today (TX), designed for N packs; about 60 universities across the TX pack and the national tier

## Constitution Check

*GATE: must pass before Phase 0 research, and again after Phase 1 design.*

| Principle | Assessment |
|---|---|
| I. Privacy by Design | ✅ Only adds an optional profile field kept in `localStorage` and backups the family controls. No transmission. |
| II. Accuracy & Evidence | ✅ This is the motivation: it stops showing Texas resident costs and rules to non-Texans. Out-of-state figures come from official Scorecard data or show "not listed". Regional-program membership and discounts carry official source URLs, and CI rejects entries without https sources. Member lists are verified against official pages (research R6). |
| III. Static, Simple, Dependency-Free | ✅ No dependencies or build. One new small script (`assets/residency.js`), justified in Complexity Tracking. |
| IV. Data-Driven & State-Pluggable | ✅ Adding a state stays "register the pack + mark it available". Explore states are generic and need no per-state code. Regional programs are data. New fields are validated in CI. |
| V. Equity & Inclusion | ✅ Families in the 49 states without a pack can now use the app honestly. Regional discounts surface savings to eligible families. |
| VI. Human-in-the-Loop Automation | ✅ No automation changes. Data still reaches `main` through reviewed PRs. |
| VII. Spec-Driven | ✅ This spec folder; PR `Closes #13`. |

**Result:** PASS (pre-design and post-design). No violations.

## Project Structure

### Documentation (this feature)

```text
specs/005-multi-state-model/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── state-pack.md    # optional new fields a state pack / national entry may use
│   └── profile-ui.md    # home/explore picker and per-section behaviour (UI contract)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
assets/data/common/registry.js   + US_STATES (50 + DC); STATE_LIST derives availability from it
assets/data/common/content.js    + REGIONAL_PROGRAMS (WUE, MSEP, ACM: members, description, source)
assets/residency.js              NEW pure module (global PF_RES): isResident, costOf, fitSelectivity,
                                 regionalFor, normalizeProfile (explore cleanup), noGuidePack
assets/app.js                    use PF_RES; ST() → pack or no-guide pack; profile picker (home + explore);
                                 universities scope options per explore state; "no guide yet" notices;
                                 regional-discount note on cards
index.html                       home-state <select> with optgroups, explore-state checkboxes, residency.js tag
scripts/test-residency.mjs       NEW unit tests (costs, eligibility, profile normalization, back-compat)
scripts/validate-data.mjs        validate US_STATES/STATE_LIST codes, REGIONAL_PROGRAMS, university `regional` entries
scripts/fixtures/state-zz.js     NEW test-only pack (never loaded by index.html) for multi-state tests
.github/workflows/ci.yml         run test-residency.mjs
docs/ADDING_A_STATE.md, CLAUDE.md   document home vs explore, `regional`, no-guide behaviour
```

**Structure Decision**: Keep the single-page layout. Pull the residency rules out of the `app.js` closure into `assets/residency.js` so they can be unit-tested in Node without a browser (the same approach as `assets/application.js` / `PF_APP`).

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| New script `assets/residency.js` | Residency and cost rules are the riskiest logic here (a wrong cost misleads families). They need unit tests across states, which can't be written while they live inside the `app.js` IIFE. | Testing only in the browser means manual checks across 51 home states × several packs; regressions would go unnoticed. |
| Test fixture pack `state-zz.js` | Multi-state behaviour (explore scopes, non-resident costs for pack publics) must be verified before a real second state exists. | Waiting for the California pack would couple this feature to #17 and leave the model untested. |
