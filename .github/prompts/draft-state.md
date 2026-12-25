# Draft a state guide: research checklist

**For the automated researcher and for human contributors.** The **Draft a state** workflow (`.github/workflows/draft-state.yml`) gives these instructions to the AI researcher. People can follow the same checklist to draft or refresh a state by hand, and state captains use it to review a draft. Spec: `specs/006-draft-state-workflow/`.

You will be told **STATE** (2-letter code). The pack is `assets/data/states/<state>.js` (lowercase). The research targets are `data/opportunities/targets/<STATE>.json`. Both were seeded from the **College Scorecard** (U.S. Department of Education) by `scripts/seed-state.mjs`.

## The three rules
1. **Every rule, figure and date needs an official https source.** Put it in the item's `src` (`url` for links, app hints and regional entries). Official means:
   - state agencies and higher-education boards;
   - statutes and administrative code;
   - university and university-system pages;
   - federal data (College Scorecard, studentaid.gov, IPEDS).
2. **Never estimate or invent** dates, dollar figures, percentages, deadlines or member lists. If you cannot confirm something from an official page, leave the text as `TODO: <what is missing and where to look>`. A reviewer will finish it.
3. **US News and College Board are not sources for figures.** A short, credited rank label in `rankLabel` (e.g. `#25 National (US News 2026)`) is the only allowed use. Never scrape them.

## Keep what was seeded
The seed came from official federal data. Do not change these fields:
- `name`, `city` and `type`;
- `tuition` (the **resident** rate for public universities; private universities have one rate);
- `coa`, `sel`, the `acceptance` figure and `src`;
- `links.home` and `links.netPrice`.

You may *add* links (`admissions`, `aid`, `cost`) from the university's own site.

## Checklist, section by section
| Section | What it needs | Typical official sources |
|---|---|---|
| `essentials` (5–8) | The facts a family in this state must know. Each is `{ t, d, src }`. Cover:<br>• admission laws or guarantees<br>• graduation or curriculum requirements that affect admission<br>• the main state grant and merit aid<br>• FAFSA or state-aid rules and deadlines (only if published)<br>• tuition policies such as freezes or promise programs<br>• dual credit and early college | State higher-ed agency, department of education, statutes, state student-aid agency |
| `rankRules` | **Only** if the state has an automatic or assured admission rule based on class rank. Each is `{ label, pct, yes, no, src }`. Otherwise leave `[]`. Set `autoPct` on a public university **only** when a law or official policy grants it. | Statute, university admissions policy page |
| `regions` | 4–8 plain geographic regions families recognize. Every university's `region` must be one of them. | State or university-system maps |
| `universities[]` | Replace each `TODO`:<br>• `region`<br>• `rankLabel` (credited label or `"Not ranked nationally"`)<br>• `notable` (programs, from the university's site)<br>• `aid` (the institution's own aid promise or main scholarship, from its site)<br>• `areas` (keys from `AREAS` in `assets/data/common/registry.js` that match real programs) | University admissions, aid and program pages |
| `regional` (optional, per university) | WUE, MSEP or Academic Common Market participation, only if listed on the program's official page: `{ program, note ≤ 160 chars, url }`. The program must be a key of `REGIONAL_PROGRAMS`. | wiche.edu, msep.mhec.org, sreb.org |
| `pathways` | Low-cost routes: dual credit, community-college transfer guarantees, early college, state 529 or prepaid plans. Each is `{ name, desc, url }`. | State agencies, community-college system |
| `officialLinks` | The state application portal (if any), the state aid agency, the higher-ed board and the department of education: `{ title, url }`. | Those organizations' home pages |
| `appHints` (optional) | State-specific application tips (e.g. a state portal versus Common App): `{ t, d, url }`. | Portal or university pages |
| `roadmapExtras` (optional) | Grade-specific state notes, keyed by the roadmap phase labels in `assets/data/common/content.js`. | Same as essentials |
| `targets/<STATE>.json` | Keep one `university` target per university. Add state agencies, medical centers and statewide programs that run high-school opportunities: `{ id, org, kind, homepage, pages[], searchHints[] }`. | Official program pages |

## Spec 005 rules (residency)
- The pack describes the state **for its residents**. Out-of-state costs come from official data automatically; never add guessed out-of-state figures.
- State aid, `rankRules`, `autoPct` and `appHints` apply only to residents.
- If a university already appears in `assets/data/national.js`, do not add it again (ids must be unique). The PR lists those overlaps for the reviewer.

## What you may edit
Only `assets/data/states/<state>.js` and `data/opportunities/targets/<STATE>.json`. Do not touch:
- `index.html`;
- `available` in `STATE_LIST`;
- any other state's files.

Publishing is a separate, human step.

## Finish
Run `node scripts/validate-data.mjs` and fix every error. Remaining `TODO`s are allowed in a draft (it is not published), but each must say what is missing. Prefer a TODO over a guess.
