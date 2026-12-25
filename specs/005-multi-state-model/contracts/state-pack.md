# Contract: state-pack and national-entry fields (additions)

A state pack (`assets/data/states/<code>.js`, via `registerState`) or a `NATIONAL` university MAY add:

```js
regional: [
  { program: "WUE", note: "WUE rate for eligible majors: ≈ 150% of in-state tuition", url: "https://<official page>" }
]
```

- `program`: a key of `REGIONAL_PROGRAMS` (`WUE` | `MSEP` | `ACM`).
- `note`: 160 characters or fewer, using the wording the institution publishes. Mark approximate figures with `≈`. For `ACM`, say it applies only to approved degree programs.
- `url`: https link to an official page (the university's or the program's).
- It is shown only to families whose **home state** is a member of the program and is not the university's state.

Packs need **no other changes** for this feature:
- `state` is still set automatically by `registerState`.
- `tuition` stays the resident rate. The out-of-state cost comes from official data (`assets/data/official.js`). If none exists, the card shows a "not listed" note; never add guessed out-of-state figures.
- State-specific rules (`rankRules`, `autoPct`, `essentials`, `appHints`, aid text) are shown as applying only to residents of that pack's state.

`REGIONAL_PROGRAMS` (shared, `assets/data/common/content.js`) are maintained by reviewers:
- copy `members` and `discount` from the official program page;
- set `url` to that page and `asOf` to the month checked;
- `members: []` hides the program.

CI (`scripts/validate-data.mjs`) rejects:
- unknown `program` keys;
- notes longer than 160 characters;
- non-https URLs;
- member codes not in `US_STATES`;
- `STATE_LIST` codes not in `US_STATES`.
