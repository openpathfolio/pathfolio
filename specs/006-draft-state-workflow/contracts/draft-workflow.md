# Contract: `draft-state.yml`

**Trigger:** `workflow_dispatch` only.

| Input | Required | Default | Rule |
|---|---|---|---|
| `state` | yes | | 2 letters, uppercased; must be in `US_STATES` |
| `count` | no | `25` | integer 5–40 |
| `max_turns` | no | `80` | research turn cap |
| `replace` | no | `false` | required to overwrite an existing `automation/draft-state-<code>` branch (protects reviewer edits) |

**Secrets:** `SCORECARD_API_KEY`, plus `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY`. If either is missing, the workflow stops with `::error::` naming the missing secret and opens no PR.

**Permissions:** `contents: write`, `pull-requests: write`, `id-token: write`.

## Stages
1. **Guard:**
   - The code must be in `US_STATES`.
   - `assets/data/states/<code>.js` must not exist on `main`.
   - If `automation/draft-state-<code>` already exists, the run stops unless `replace` is true.
   - The secrets must be present.
2. **Seed:** `node scripts/seed-state.mjs <CODE> --count <n>` writes the pack skeleton, the targets skeleton, the pins and the STATE_LIST entry. It exits non-zero if the Scorecard returns 0 universities.
3. **Research:** claude-code-action with the prompt `Follow .github/prompts/draft-state.md. STATE=<CODE>. Edit only assets/data/states/<code>.js and data/opportunities/targets/<CODE>.json; run node scripts/validate-data.mjs until it passes or only TODO-related notes remain.`
4. **Validate:** `node scripts/validate-data.mjs` and `node scripts/build-universities.mjs`. The output is captured; a failure does **not** stop the PR (edge case: the failure is shown in the PR body).
5. **Report:** `node scripts/draft-report.mjs <CODE> --validation validation.txt > pr-body.md`.
6. **PR:** `peter-evans/create-pull-request@v7` with `draft: true`, `branch: automation/draft-state-<code>`, title `Draft <State> guide (not published)`, labels `state-draft`, and body `pr-body.md`.

## Guarantees
- The workflow never pushes to `main` and never sets `available: true`.
- It never edits `index.html`.
- A re-run with `replace` updates the same branch and PR. Without it, an existing draft is never overwritten.
