# Quickstart: validating the multi-state model

## Prerequisites
Node.js 22 and a browser (or the preinstalled headless Chromium). No install step.

## 1. Automated checks
```bash
node scripts/test-residency.mjs        # PF_RES: costs, eligibility, profile normalization, back-compat
node scripts/test-application.mjs      # backups v1/v2 still restore; profile.explore passes through
node scripts/validate-data.mjs         # US_STATES, STATE_LIST, REGIONAL_PROGRAMS, `regional` entries
node scripts/build-opportunities.mjs --check
node scripts/build-universities.mjs --check
```
Expected: every check passes. `test-residency` covers each row of the cost table in [data-model.md](data-model.md).

## 2. Browser scenarios (open `index.html`, desktop and 390px)
| # | Steps | Expected (spec ref) |
|---|---|---|
| A | Fresh profile → home state picker | 51 options in two groups, none disabled (FR-002) |
| B | Home = Ohio → Universities | National tier is the default scope; Texas available only via explore; no Texas content presented as theirs (US1, SC-001) |
| C | Home = Ohio → State guide, Rank checker, Application tips | "No Ohio guide yet" notice; no Texas rules (FR-004) |
| D | Home = Ohio, explore = TX → Universities → Texas | Every public card: official out-of-state cost, or "not listed"; private cards: single rate; no auto-admit badges (US2, SC-002) |
| E | Home = TX → Universities | Unchanged from today: in-state costs, auto-admit for residents |
| F | Restore `scripts/fixtures/backup-v1.json` | Home = the backup's state, explore = [], plan intact (SC-003) |
| G | Two tabs: change home state in one | The other tab updates |
| H | No console errors in any scenario | — |

## 3. Multi-pack check (test-only)
`test-residency.mjs` loads `scripts/fixtures/state-zz.js` (a fake pack "ZZ") next to TX and asserts:
- explore normalization drops the home state and unknown codes;
- ZZ publics show out-of-state costs to TX residents;
- the regional note appears only for member home states (fixture program with members `["ZZ", "TX"]`).

The fixture is never loaded by `index.html`.
