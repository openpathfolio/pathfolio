# Adding a new state

Each state is one data file. No code changes are needed beyond two small edits.

## 1. Create `assets/data/states/<code>.js`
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
- Use `≈` for approximate figures, and link official sources.

## 2. Load it
Add a script tag in `index.html` next to the Texas one:
```html
<script src="assets/data/states/ca.js"></script>
```

## 3. Turn it on in the picker
In `assets/data/common/registry.js`, set `available: true` for the state in `STATE_LIST`.

## 3b. Residency, home state and explore states (spec 005)
- Families choose a **home state** (any of the 50 states + DC, from `US_STATES`). It decides residency. Until your pack is live, families from your state see a "No <State> guide yet" notice, national universities, and out-of-state costs everywhere. Once you set `available: true`, they get your guide automatically.
- Families from other states can add your state under **States to explore**. They then browse your universities at **out-of-state** cost. No extra code is needed.
- Each university in your module automatically gets `state: "<CODE>"`. In-state costs, `autoPct`/`rankRules`, aid and `appHints` apply only to residents (`PF_RES` in `assets/residency.js`).
- Keep `tuition` as the **resident** rate. Out-of-state costs come from official College Scorecard data (`assets/data/official.js`, refreshed monthly). If none exists, the card says "not listed". **Never add a guessed out-of-state figure.**
- **Regional tuition discounts** (WUE, MSEP, SREB Academic Common Market): a university may add `regional: [{ program: "WUE", note: "…as published…", url: "https://…" }]`. The note shows only to families whose home state is a member (`REGIONAL_PROGRAMS` in `common/content.js`, maintained from the official program pages). CI requires an https source and a note of 160 characters or fewer.
- Some universities in your state may already be in `assets/data/national.js` (e.g., UC Berkeley when adding California). **Leave them there for now**, and don't reuse their `id` in your module (CI rejects duplicate ids).

## 4. Optional: local employers
In `assets/data/common/paths.js`, add the state to each path's `employers`, e.g. `employers: { TX: "...", CA: "..." }`. If the family's home state is missing, the page shows "Varies by region".

## 5. State-specific opportunities
Add entries to `data/opportunities/curated.json` with `"states": ["CA"]`, then run `node scripts/build-opportunities.mjs`.

## Checklist before opening a PR
- [ ] At least 10 universities across the state's regions, including affordable options
- [ ] Admission rules and financial-aid essentials, with sources
- [ ] App loads with the new state selected, with no console errors
- [ ] `node scripts/build-opportunities.mjs --check` passes
