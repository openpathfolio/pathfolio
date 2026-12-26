# Research: Draft-a-State Workflow

## R1. Seed deterministically before AI research
- **Decision:** A plain script, `seed-state.mjs`, queries the College Scorecard for the state's largest operating, predominantly bachelor's-granting public (ownership 1) and private nonprofit (ownership 2) universities, sorted by enrollment. It takes the top `count` and writes the skeleton:
  - from the Scorecard: id slug, name, city, type, tuition and coa, `links.home`, `links.netPrice`, and `sel` derived from the admission rate;
  - left for research: `TODO` text in `rankLabel`, `notable`, `aid` and `region`.
- **Rationale:** Identities and figures then come from the official dataset (FR-006) rather than from the model. The seed is reproducible and testable. The same query shape is already used by discovery in `fetch-scorecard.mjs`.
- **Alternatives:** Let the AI pick universities; rejected because it is non-reproducible and invites invented figures. Use `candidates.json`; rejected because it only covers live states and holds 15 entries.

## R2. Residency figures
- **Decision:** For public universities, `tuition` = Scorecard `tuitionIn` (the resident rate, per the pack convention) and `coa` = Scorecard `coa`. For private ones, `tuition` = `tuitionOut`. Each university gets `src: "https://collegescorecard.ed.gov/school/?<UNITID>"`.
- **Rationale:** This matches the meaning of pack fields and spec 005 (resident rate in the pack; out-of-state from official data).

## R3. Citation fields in packs
- **Decision:** An optional `src` (https) is added on `essentials[]`, `rankRules[]`, universities, `pathways[]` and `officialLinks[]` (which already carry a `url`).
  - **Drafts** (`available: false`): `src` is **required** on essentials, rankRules and universities.
  - **Live packs:** `src` is optional, so Texas keeps working. Backfilling Texas is a follow-up.
- **Rationale:** FR-002 requires a source for every rule and figure. A per-item `src` is the smallest change, and it reads naturally in review.
- **Alternatives:** A `sources` map per field; rejected as too heavy for reviewers and for the app.

## R4. TODO markers
- **Decision:** Any string value containing the token `TODO` counts as an open item. `draft-report.mjs` lists each one with its path (e.g. `universities[stanford].notable`). Validation errors if an **available** pack contains `TODO`.
- **Rationale:** It is simple, greppable and visible in review. It enforces FR-013 and SC-005.

## R5. Draft vs. live in validation
- **Decision:**
  - Registered, unavailable packs are allowed, but must **not** be loaded by `index.html`. Available packs must be loaded.
  - Drafts must have a `targets/<CODE>.json` with a target for each university.
  - `research-matrix` already uses only available scopes, so weekly research doesn't run on drafts.
- **Rationale:** This keeps drafts invisible (FR-008) while letting them merge and iterate.

## R6. Reuse the existing AI and PR actions
- **Decision:**
  - Use the same `claude-code-action@v1` inputs as `refresh-opportunities.yml` (OAuth token or API key).
  - Allowed tools: `WebSearch, WebFetch, Read, Write, Edit, Glob, Grep, Bash(node scripts/validate-data.mjs:*)`.
  - Open the draft PR with `peter-evans/create-pull-request@v7` (`draft: true`, branch `automation/draft-state-<code>`). A re-run force-updates the same branch and PR.
- **Rationale:** These are proven in the repo, and FR-009 and the duplicate-run edge case are covered.

## R7. CODEOWNERS without a global owner
- **Decision:** `.github/CODEOWNERS` lists per-state lines only (`assets/data/states/ca.js data/opportunities/targets/CA.json @captain`), added by a maintainer when a sign-up is accepted. There is no `*` owner.
- **Rationale:** A global owner would change today's review requests for every PR. Per-state lines satisfy FR-015 without side effects. Maintainers keep their authority through repository permissions.
