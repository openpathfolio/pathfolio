# Implementation Plan: "Draft a State" Workflow and State Captains

**Branch**: `claude/draft-state-spec` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-draft-state-workflow/spec.md`

## Summary

A manual GitHub Actions workflow, `draft-state.yml`, turns a state code into a reviewable **draft PR**. It runs in four stages:

1. **Seed.** A deterministic script, `scripts/seed-state.mjs`, asks the College Scorecard API for the state's largest 4-year public and private nonprofit universities. It then writes:
   - a skeleton pack, `assets/data/states/<code>.js`, holding official identities and figures, with `TODO` for everything that needs research;
   - a skeleton research-target file, `data/opportunities/targets/<CODE>.json`;
   - federal ID pins in `scorecard-ids.json`;
   - a `STATE_LIST` entry with `available: false`.
2. **Research.** `anthropics/claude-code-action` follows `.github/prompts/draft-state.md`. It fills in each section with an official https `src`, and leaves anything unconfirmed as `TODO`.
3. **Validate.** `validate-data.mjs` and `build-universities.mjs` check the result.
4. **Publish as a draft.** `peter-evans/create-pull-request` opens a **draft** PR on `automation/draft-state-<code>`. Its body comes from `scripts/draft-report.mjs` and lists the sources, the TODOs, national-list overlaps and the validation output.

The draft pack is registered but **not loaded by `index.html`** and stays unavailable, so families keep seeing the spec 005 "no guide yet" notice.

Validation changes:
- **Drafts:** allow registered, unavailable packs, but require a `src` on cited items.
- **Publishing:** block a pack from being marked available while it contains `TODO`, and require `index.html` to load only available packs.

Supporting pieces: a "State captain" issue template, a `.github/CODEOWNERS` with per-state lines (no global owner), and updated docs.

## Technical Context

**Language/Version**: Node 20 (scripts and CI, zero dependencies); site unchanged (vanilla JS)

**Primary Dependencies**: none added. GitHub Actions reused from existing workflows: `actions/checkout`, `actions/setup-node`, `anthropics/claude-code-action@v1`, `peter-evans/create-pull-request@v7`.

**Storage**: repository files (state pack JS, targets JSON, `scorecard-ids.json`)

**Testing**: `node scripts/test-state-draft.mjs`, new unit tests for the pure seeding and report helpers, using the existing `scripts/fixtures/scorecard-sample.json`. Existing `validate-data`, `build-*` `--check` and other tests.

**Target Platform**: GitHub Actions (ubuntu-latest); local runs with `SCORECARD_API_KEY`

**Project Type**: static web app + data/automation scripts

**Performance Goals**: draft PR within 1 hour (SC-001). Seeding takes under 1 minute; research is capped by `--max-turns`, and the job timeout is 50 min.

**Constraints**:
- No site build or dependencies.
- Secrets live only in Actions secrets; the key is never logged.
- No push to main; draft PRs only.
- Official sources only.

**Scale/Scope**: one state per run; default 25 universities (input `count`, 5–40)

## Constitution Check

| Principle | How this plan complies |
|---|---|
| I. Privacy by Design | No student data is involved. The workflow touches only public institutional data. |
| II. Accuracy & Evidence | Identities and figures come from the Scorecard; every researched rule or figure needs an official https `src`; unknowns stay `TODO`; validation blocks publishing with `TODO`s; US News and College Board are banned as figure sources. |
| III. Static, Simple & Dependency-Free | Plain Node scripts, no npm packages, no site build. Reuses existing actions. |
| IV. Data-Driven & State-Pluggable | Output is a standard state pack plus targets. No `app.js` change is needed to add a state. |
| V. Equity & Inclusion | Every state can get a guide quickly. Seeding includes public and private nonprofit universities and HBCUs present in federal data, and the prompt asks for need-based aid and community-college pathways. |
| VI. Human-in-the-Loop Automation | Draft PR only, never `main`. The captain and maintainer review it, and publishing is a separate human change. |
| VII. Spec-Driven, Issue-Tracked | This spec folder; `Closes #15`. |

**Gate: PASS.** No violations, so Complexity Tracking is empty.

**Post-design re-check:** PASS. The seed script and workflow add no runtime code to the site; the validation changes only tighten rules for live packs.

## Project Structure

### Documentation (this feature)

```text
specs/006-draft-state-workflow/
├── spec.md
├── plan.md              # this file
├── research.md          # decisions R1–R7
├── data-model.md        # draft pack citations, TODO markers, targets, captain
├── quickstart.md        # validation scenarios
├── contracts/
│   ├── draft-workflow.md   # workflow inputs, stages, outputs, failure behaviour
│   └── pack-citations.md   # src fields, TODO rules, publish gate
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
.github/
├── workflows/draft-state.yml            # NEW manual workflow
├── prompts/draft-state.md               # NEW research checklist (AI + humans)
├── ISSUE_TEMPLATE/state-captain.md      # NEW sign-up template
└── CODEOWNERS                           # NEW per-state captain lines (no global owner)
scripts/
├── seed-state.mjs                       # NEW Scorecard → skeleton pack + targets + pins + STATE_LIST
├── draft-report.mjs                     # NEW PR body: sources, TODOs, overlaps, validation
├── lib/state-draft.mjs                  # NEW pure helpers (slug, sel, pack render, TODO/src scan)
├── test-state-draft.mjs                 # NEW unit tests (CI)
└── validate-data.mjs                    # CHANGED draft/publish rules, src checks
assets/data/common/registry.js           # touched only by seeding (STATE_LIST entry)
docs/ADDING_A_STATE.md                   # CHANGED workflow, captain role, review checklist, publish step
.github/workflows/ci.yml                 # CHANGED runs test-state-draft
CLAUDE.md                                # CHANGED repo map + commands
```

**Structure Decision**: The existing layout is kept. The new logic lives in `scripts/lib/state-draft.mjs`, so it can be unit-tested like `scripts/lib/scorecard.mjs`.

## Complexity Tracking

None.
