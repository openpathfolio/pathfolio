# Data Model: Multi-State

## Profile (browser `localStorage`, `pathfolio:profile`; included in the backup `profile`)
| Field | Type | Rule |
|---|---|---|
| `state` | string (2-letter) | **Home state.** Must be in `US_STATES`. An invalid or missing value falls back to `"TX"` *only* when none is stored (first visit). An invalid stored value prompts the picker. |
| `explore` | string[] (optional) | Each code must be a live pack (`STATES[code]` exists and is available) and ≠ `state`; no duplicates. Unknown or stale codes are dropped by `PF_RES.normalizeProfile`. Default `[]`. |
| other existing fields | unchanged | `grade`, `gradYear`, `rank`, `region`… `region` only applies when the home pack exists. |

Backward compatibility: profiles and backups without `explore` behave as `explore: []`. The backup version stays 2.

## US_STATES (`assets/data/common/registry.js`)
`[{ code: "AL", name: "Alabama" }, … 50 states + { code: "DC", name: "District of Columbia" }]`, sorted by name.
`STATE_LIST` (live-pack flags) codes ⊂ `US_STATES` (CI).

## No-guide pack (runtime only, `PF_RES.noGuidePack(code)`)
`{ code, name, noGuide: true, regions: [], rankRules: [], essentials: [], pathways: [], officialLinks: [], universities: [], appHints: [], roadmapExtras: {} }`

## REGIONAL_PROGRAMS (`assets/data/common/content.js`)
```
{
  WUE:  { name: "Western Undergraduate Exchange", members: [codes], discount: "…as published…", url: "https://…", asOf: "YYYY-MM" },
  MSEP: { name: "Midwest Student Exchange Program", … },
  ACM:  { name: "SREB Academic Common Market", perProgram: true, … }
}
```
Rules (CI): `members` ⊂ `US_STATES` codes (an empty list is allowed: the program is hidden); `url` and `discount` are required; `url` is https.

## University (state pack or national), new optional field
| Field | Type | Rule |
|---|---|---|
| `regional` | `[{ program, note, url }]` | `program` ∈ `REGIONAL_PROGRAMS` keys; `note` ≤ 160 characters (e.g. "WUE rate for eligible majors: ≈ 150% of in-state"); `url` is an https link to the university's or program's official page. |

Existing fields used: `state` (set by `registerState`), `type` (`Public`/`Private`), `tuition` (resident, packs), `tuitionIn`/`tuitionOut` (national estimates), official `tuitionIn`/`tuitionOut`/`coa` via `officialOf(u)`.

## Cost view (`PF_RES.costOf(u, home, official)`) → object
| Case | Result |
|---|---|
| Resident (u.state = home) | Pack: `{ tuition: u.tuition, coa, label: "in-state" }`. National estimate: official in-state if available, else ≈ estimate (unchanged from spec 003). |
| Non-resident, public, official `tuitionOut` | `{ tuition: o.tuitionOut, coa: derived, label: "out-of-state", official: true }` |
| Non-resident, public, national estimate only | `{ tuition: u.tuitionOut, coa: u.coaOut, label: "out-of-state", approx: true }` (unchanged) |
| Non-resident, public, no out-of-state data | `{ tuition: null, coa: null, label: "out-of-state", notListed: true }` |
| Private (any viewer) | `{ tuition, coa, label: "single" }` (official figure preferred only for national estimates, as today) |

## Regional eligibility (`PF_RES.regionalFor(u, home, programs)`) → entries
Returns the `u.regional` entries whose program has `home ∈ members` and `home ≠ u.state`.
