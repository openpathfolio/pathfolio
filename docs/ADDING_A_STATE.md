# Adding a new state

Each state is one data file. No code changes are needed. A state goes through three steps:

1. **Draft:** the **Draft a state** workflow, or a person following the same checklist, writes the pack. It stays **unpublished**.
2. **Review:** a state captain or maintainer checks every source and fills in the TODOs.
3. **Publish:** a separate small PR turns the state on.

Since spec 005, families from a state without a published guide already see a "No <State> guide yet" notice, national universities and out-of-state costs, so a draft never changes what they see.

## 0. Draft with the workflow (recommended)
A maintainer opens **Actions → Draft a state → Run workflow** with:
- **state:** a 2-letter code, e.g. `CA`;
- **count:** universities to seed (5–40, default 25);
- **max_turns:** the research limit;
- **replace:** only to discard an existing draft branch.

The workflow (spec 006, `.github/workflows/draft-state.yml`):
1. **Seeds** the largest public and private nonprofit 4-year universities from the **College Scorecard** (`scripts/seed-state.mjs`). Names, cities, resident tuition, total cost, selectivity and the home and net-price links are official. Each university's `src` points to its Scorecard page.
2. **Researches** everything else with an AI researcher, following [`.github/prompts/draft-state.md`](../.github/prompts/draft-state.md). Every rule and figure gets an official `src`; anything unconfirmed stays `TODO: …`.
3. **Validates** with `validate-data.mjs`, then opens a **draft PR** on `automation/draft-state-<code>`. The PR body (`scripts/draft-report.mjs`) lists every source, every open TODO, universities already in the national list, and the validation output.

It needs the secrets `SCORECARD_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` (or `ANTHROPIC_API_KEY`). It never pushes to `main`, never sets `available: true` and never edits `index.html`.

**Draft rules (enforced by CI):**
- A draft pack is registered but has `available: false` in `STATE_LIST`, and must **not** be loaded by `index.html`.
- It needs a `src` (official https) on every `essentials`, `rankRules` and `universities` entry.
- It needs `data/opportunities/targets/<CODE>.json`, with one target per university.
- `TODO` text and `areas: ["TODO"]` are allowed in drafts only.

You can still draft by hand: follow the research checklist and the shape below.

## State captains
A **state captain** is a volunteer who knows the state (a counselor, parent or educator) and reviews its guide.
- They sign up with the **State captain sign-up** issue template.
- A maintainer accepts them by adding a line to [`.github/CODEOWNERS`](../.github/CODEOWNERS):
  ```
  assets/data/states/ca.js  data/opportunities/targets/CA.json  <captain-username>
  ```
  The captain is then automatically requested as a reviewer on every PR that changes those files. There is no global owner, so other review requests are unchanged.
- A state without a captain is reviewed by maintainers.

## Human review checklist
Use this checklist for every draft. A captain or maintainer opens each source and confirms the item.
- [ ] **Universities:** names, cities, public or private type and resident tuition match the Scorecard page in `src`. The list covers the state's regions and includes affordable options, HBCUs and minority-serving institutions where present.
- [ ] **Regions:** every university's `region` is one of `regions`, and the regions are ones families recognize.
- [ ] **`rankLabel`:** credited and short (e.g. `#25 National (US News 2026)`) or `Not ranked nationally`. No other US News or College Board figures.
- [ ] **`notable`, `aid`, `areas`:** match the university's own pages. `areas` uses `AREAS` keys for real programs.
- [ ] **Admission rules (`rankRules`, `autoPct`):** present only if a statute or official policy grants them, with that page as `src`. Otherwise both are empty or `null`.
- [ ] **Essentials:** each fact matches its `src`. Dates and dollar figures are current and appear on that page.
- [ ] **State aid and FAFSA rules:** taken from the state aid agency. No invented deadlines.
- [ ] **Pathways and official links:** official organizations, and the links open.
- [ ] **Regional programs (`regional`):** the program's official page lists the university.
- [ ] **Research targets:** one per university, plus state agencies and programs. Homepages are official.
- [ ] **No TODOs remain.** Each was filled in from an official source or removed.
- [ ] **No student personal data** anywhere.

## Publish (separate PR)
When the review is done and no `TODO` remains:
1. In `assets/data/common/registry.js`, set `available: true` for the state in `STATE_LIST`.
2. In `index.html`, add `<script src="assets/data/states/<code>.js"></script>` next to the Texas one.

CI blocks publishing while any `TODO` remains. After merging, check the site with the state selected, at desktop and phone widths.

## 1. Pack shape (manual drafting or reference)
Copy `assets/data/states/tx.js` as a template and keep the same shape:

```js
registerState("CA", {
  name: "California",
  abbr: "CA",
  rankRules: [            // optional: automatic/guaranteed admission by class rank
    { label: "University of California (ELC)", pct: 9, yes: "...", no: "..." }
  ],
  essentials: [ { t: "Title", d: "What families must know" } ],
  roadmapExtras: { "12th grade: fall": ["California: UC application due Nov 30"] },
  officialLinks: [ { title: "UC Admissions", url: "https://admission.universityofcalifornia.edu" } ],
  regions: ["Bay Area", "Los Angeles", "San Diego", "Central Valley", "Sacramento", "Northern California"],
  universities: [ { id: "...", name: "...", region: "Bay Area", type: "Public", rankSort: 15, rankLabel: "...",
                    acceptance: "...", tuition: 15000, coa: 40000, sel: "highly", autoPct: null,
                    areas: ["eng", "cs"], notable: "...", aid: "...", links: { home: "https://..." } } ],
  pathways: [ { name: "Community college transfer (TAG)", desc: "...", url: "https://..." } ]
});
```

Field notes:
- `sel`: `highly`, `selective`, `moderate` or `accessible`. This drives the Reach/Target/Likely labels.
- `autoPct`: the class-rank cutoff for automatic admission, or `null` if the state has none.
- `areas`: keys from `AREAS` in `assets/data/common/registry.js`.
- Add an official https `src` to each essential, rank rule and university (required for drafts). Never estimate figures; leave `TODO: …` instead.

## 2. Register it as a draft
If the workflow didn't do it, add `{ code: "CA", name: "California", available: false }` to `STATE_LIST` in `assets/data/common/registry.js`, and create `data/opportunities/targets/CA.json`. Do **not** load the file in `index.html` until you publish (see **Publish** above).

## 3. Residency, home state and explore states (spec 005)
- Families choose a **home state** (any of the 50 states + DC, from `US_STATES`). It decides residency. Until your pack is live, families from your state see a "No <State> guide yet" notice, national universities, and out-of-state costs everywhere. Once the pack is published, they get your guide automatically.
- Families from other states can add your state under **States to explore**. They then browse your universities at **out-of-state** cost. No extra code is needed.
- Each university in your module automatically gets `state: "<CODE>"`. In-state costs, `autoPct`/`rankRules`, aid and `appHints` apply only to residents (`PF_RES` in `assets/residency.js`).
- Keep `tuition` as the **resident** rate. Out-of-state costs come from official College Scorecard data (`assets/data/official.js`, refreshed monthly). If none exists, the card says "not listed". **Never add a guessed out-of-state figure.**
- **Regional tuition discounts** (WUE, MSEP, SREB Academic Common Market): a university may add `regional: [{ program: "WUE", note: "…as published…", url: "https://…" }]`. The note shows only to families whose home state is a member (`REGIONAL_PROGRAMS` in `common/content.js`, maintained from the official program pages). CI requires an https source and a note of 160 characters or fewer.
- Some universities in your state may already be in `assets/data/national.js` (e.g., UC Berkeley when adding California). **Leave them there for now**, and don't reuse their `id` in your module (CI rejects duplicate ids).

## 4. Optional: local employers
In `assets/data/common/paths.js`, add the state to each path's `employers`, e.g. `employers: { TX: "...", CA: "..." }`. If the family's home state is missing, the page shows "Varies by region".

## 5. State-specific opportunities
Add entries to `data/opportunities/curated.json` with `"states": ["CA"]`, then run `node scripts/build-opportunities.mjs`.

## Checks before opening a PR
- [ ] `node scripts/validate-data.mjs` passes (drafts may contain TODOs; published packs may not)
- [ ] `node scripts/build-opportunities.mjs --check` and `node scripts/build-universities.mjs --check` pass
- [ ] For a publish PR: the app loads with the new state as home state at desktop and 390px widths, with no console errors
