# Contract: profile and per-section UI behaviour

## Profile controls (Profile / settings card)
- **Home state** `<select id="pState">`, with two `<optgroup>`s:
  - "States with a guide": live packs.
  - "All other states": the remaining codes from `US_STATES`, 50 + DC.
  - No option is disabled.
- **States to explore** (`#pExplore`): one checkbox per live pack other than the home state. The control is hidden when no other live pack exists, which is the case today with Texas only.
- **Region** (`#pRegion`): shown only when the home state has a pack.
- Changing the home state removes it from `explore` if present, re-renders all views, and persists. Changes propagate to other open tabs via the existing `storage` listener.

## Sections and what they show
| Section | Home state has a pack | Home state has no pack |
|---|---|---|
| State guide (essentials, pathways, official links) | That pack's content | Notice: "No {State} guide yet." Links: how to add a state (`docs/ADDING_A_STATE.md`) and open state-pack issues |
| Admission rules / rank checker | That pack's `rankRules` | Notice (as above) |
| Application tips: state notes | That pack's `appHints` | Hidden |
| Roadmap extras | That pack's `roadmapExtras` | None |
| Universities scope `#fScope` | `home` (the pack), `st:<CODE>` for each explore state, `national`, `all` | `st:<CODE>` for each explore state, `national` (default), `all` |
| University card cost | `PF_RES.costOf` (see data-model) | Same |
| University card auto-admit | Only when `u.state === home` | Never shown for pack schools (the note says "for {pack state} residents") |
| Regional note | `PF_RES.regionalFor` entries (program name, note, official link) | Same |
| Path page "{State} universities" | Home pack universities | Section replaced by the national picks plus a "No {State} guide yet" line |
| Opportunities default (Where = mine) | National + home state | National + home state (often national only) |

## Copy rules
- "No guide yet" wording is generic and lives in `app.js`/`content.js`; state names are interpolated with `esc()`.
- Never phrase another state's rules as "you" or "your" when `u.state !== home`.
