# Contract: Citations, TODOs and the Publish Gate (`validate-data.mjs`)

**Draft pack** = registered via `registerState`, with STATE_LIST `available: false`.
**Live pack** = STATE_LIST `available: true`.

| Check | Draft | Live |
|---|---|---|
| Pack loaded by `index.html` | must NOT be | must be |
| `targets/<CODE>.json` with a target per university | required | required (existing) |
| `src` on `essentials[]`, `rankRules[]`, `universities[]` | required, https | optional; https if present |
| Any string containing `TODO` | allowed | error: "remove TODOs before publishing" |
| Existing structural rules (ids, regions, areas, links, numbers, regional, appHints) | apply | apply |
| University id also in `NATIONAL` | error (existing duplicate-id rule) | same |

**Error message style:** `states/ca.js universities[stanford]: src is required for draft packs (official https source)`.

**Publish PR:** flips `available: true` and adds `<script src="assets/data/states/<code>.js">` to `index.html`. It passes only when no `TODO` remains.
