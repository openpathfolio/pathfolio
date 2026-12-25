# Data Model: Draft-a-State

## STATE_LIST entry (`assets/data/common/registry.js`)
`{ code, name, available }`. Seeding adds `{ code, name, available: false }` when the code is missing, and never changes `available`. Publishing flips it to `true` in a separate PR.

## State pack: draft additions (`assets/data/states/<code>.js`)
| Field | Draft rule | Live rule |
|---|---|---|
| `essentials[].src` | required https | optional https |
| `rankRules[].src` | required https | optional https |
| `universities[].src` | required https (Scorecard school page from seeding) | optional https |
| `pathways[].url`, `officialLinks[].url` | required https (existing) | same |
| `appHints[].url` | required https (existing) | same |
| `universities[].regional[]` | spec 005 rules | same |
| any string containing `TODO` | allowed; listed in the PR body | **error** (publish gate) |

Seeded university skeleton:
```js
{ id: "<slug>", name, city, region: "TODO", type: "Public"|"Private", sel, rankSort: <n>, rankLabel: "TODO",
  tuition, coa, autoPct: null, areas: ["stem"],
  acceptance: "<pct>% (Scorecard)", notable: "TODO", aid: "TODO",
  links: { home, netPrice? }, src: "https://collegescorecard.ed.gov/school/?<UNITID>" }
```
`areas` is seeded as `["stem"]` plus a `TODO` note in `notable`, because the area keys must validate. Research refines them.

## Research targets (`data/opportunities/targets/<CODE>.json`)
Same schema as `TX.json`: `{ scope, note, targets: [...] }`. Seeding writes one `university` target per pack university (name, home URL). Research adds state agencies and programs.

## Scorecard pins (`data/universities/scorecard-ids.json`)
Seeding writes `{ "<id>": { unitid, name, ours, quality: "strong", score: 1 } }`, so the monthly pipeline refreshes figures for draft universities.

## State captain
Recorded by an accepted `state-captain` issue plus a `.github/CODEOWNERS` line covering `assets/data/states/<code>.js` and `data/opportunities/targets/<CODE>.json`.

## Draft report (PR body)
Sections:
- **Summary**: state, count, Scorecard date.
- **Sources**: unique `src` and `url` values grouped by section.
- **Open TODOs**: path → text.
- **National-list overlaps**: unitid or name matches in `NATIONAL`.
- **Validation**: output of `validate-data` and `build-universities --check`.
- **Next steps**: captain review checklist link and the publish step.
