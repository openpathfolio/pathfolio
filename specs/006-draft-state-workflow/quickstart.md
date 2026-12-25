# Quickstart: Validating the Draft-a-State Feature

## Prerequisites
Node 20+. For scenario B: `SCORECARD_API_KEY` (locally behind a proxy: `NODE_USE_ENV_PROXY=1`).

## A. Unit tests (no network)
```bash
node scripts/test-state-draft.mjs
```
Expected: all pass. The tests cover:
- slugs and `sel` from the admission rate;
- skeleton rendering that passes validation when loaded;
- the TODO scan and source scan;
- national-overlap detection, using `scripts/fixtures/scorecard-sample.json`.

## B. Seed locally (network)
```bash
SCORECARD_API_KEY=… node scripts/seed-state.mjs CA --count 10
node scripts/validate-data.mjs
node scripts/draft-report.mjs CA
```
Expected:
- `assets/data/states/ca.js` exists with 10 universities, each with a Scorecard `src`;
- `targets/CA.json` has 10 university targets;
- STATE_LIST has CA with `available: false`;
- validation passes (TODOs allowed in drafts);
- the report lists the TODOs.

Discard with `git checkout -- . && git clean -fd assets/data/states data/opportunities/targets`.

## C. Validation gates (no network)
1. Draft pack loaded in `index.html` → error.
2. Draft essential without `src` → error.
3. Flip a draft with a TODO to `available: true` (and load it) → error "remove TODOs before publishing".
4. Texas (live, no `src`) → still passes.

## D. Workflow (GitHub)
Run **Actions → Draft a state → state=CA, count=25**. Expected:
- a draft PR `Draft California guide (not published)` on `automation/draft-state-ca`;
- CI is green;
- the body lists sources, TODOs, overlaps and validation;
- the site is unchanged.

Re-run: the same PR updates. Start it for `TX`: the workflow stops in the guard step.

## E. Captain flow
1. Open **New issue → State captain**: the form asks for the state, connection and source and privacy agreements.
2. A maintainer adds a CODEOWNERS line.
3. The next PR touching `ca.js` requests the captain's review.
