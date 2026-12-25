# Feature Specification: Multi-State Data Model (home state vs. states to explore)

**Feature Branch**: `claude/multi-state-model`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Multi-state data model, finishing GitHub issue #13 (parent epic #12). Most of #13 shipped already in specs/003-national-tier (residency-aware costs, national tier, rules only for residents) and specs/004-university-data-pipeline (official Scorecard in-state/out-of-state tuition). What remains, so a second state (California, #17) can go live: home state vs. states to explore; out-of-state cost for state-module universities; optional regional tuition-discount programs (WUE, MSEP, SREB Academic Common Market); state rules, badges, aid and tips only when the home state matches; existing profiles and backups keep working."

## Context

Today the profile has a single **state**, and only states with a published data pack ("live" states; currently Texas) can be chosen. That one value decides both *where the family lives* (residency: costs, admission rules, state aid) and *which state's content the app shows*. Two problems follow:

1. A family from a state without a pack (for example Ohio) cannot record where they live. The app falls back to Texas and shows them Texas **resident** tuition and Texas automatic-admission rules, which is wrong and could mislead them.
2. When a second state goes live, a family cannot browse it without pretending to live there, and a non-resident looking at a state's public universities sees no out-of-state cost.

This feature separates **home state** (residency) from **states to explore** (what to browse).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Families from any state get correct, honest costs and rules (Priority: P1)

A parent in Ohio, where no state pack exists yet, opens Pathfolio and selects Ohio as their home state. The app does not pretend they live in Texas. It shows the national tier with out-of-state costs (or in-state costs for any national entry located in Ohio), says plainly that an Ohio guide isn't available yet, and invites them to explore any live state. Texas automatic-admission rules, Texas aid and Texas application tips are not presented as applying to them.

**Why this priority**: This fixes a current accuracy and equity problem (Constitutional principles II and V) for every non-Texas visitor, even before a second state launches.

**Independent Test**: Set the home state to a state without a pack. Every displayed cost for a Texas public university is labelled out-of-state, no "auto-admit" badge appears, and no screen states or implies that the family is a Texas resident.

**Acceptance Scenarios**:

1. **Given** a new visitor, **When** they open the home-state picker, **Then** all 50 states and DC can be selected, and states with a guide are marked as such.
2. **Given** home state = Ohio, **When** they view universities, **Then** they see the national tier and any explore states they chose, with Ohio-located national entries at in-state cost and all others at out-of-state cost.
3. **Given** home state = Ohio, **When** they view Texas universities (as an explore state), **Then** Texas top-10%/auto-admit badges do not appear, and the admission note says the rule is for Texas residents.
4. **Given** home state = Ohio, **When** they open the state guide, admission rules, state aid or application tips sections, **Then** they see a short "No Ohio guide yet" message with a link to help add one, not Texas content presented as theirs.

---

### User Story 2 - Non-residents see out-of-state costs for state universities (Priority: P1)

A family exploring another live state's public universities sees the **out-of-state** tuition for each one, from official federal data, clearly labelled. If no official out-of-state figure exists, the card says "Out-of-state cost not listed: use the net price calculator" instead of showing the resident rate as if it were theirs. Private universities show their single published rate.

**Why this priority**: Showing a resident rate to a non-resident understates costs by tens of thousands of dollars a year, a trust-breaking error.

**Independent Test**: As a non-resident of Texas, view all 25 Texas universities: every public one shows an out-of-state label with an official figure or a "not listed" note, and none shows the resident rate unlabelled.

**Acceptance Scenarios**:

1. **Given** a non-resident viewing a public university that has an official out-of-state tuition, **When** the card renders, **Then** the cost shown is that figure, labelled "out-of-state", with its official-data marker.
2. **Given** a non-resident viewing a public university without an official out-of-state figure, **When** the card renders, **Then** no dollar amount is presented as their tuition, and a "not listed" note links to the net price calculator.
3. **Given** a resident viewing their own state's university, **When** the card renders, **Then** the curated in-state tuition remains primary, as today.
4. **Given** any viewer and a private university, **When** the card renders, **Then** a single rate is shown without an in-state/out-of-state label.

---

### User Story 3 - Families explore other live states (Priority: P2)

A Texas family sets Texas as home and adds California to "states to explore". The universities view lets them filter by Texas, California, national tier, or all. California universities show out-of-state costs and California-only rules are marked as for California residents. Their Texas guide, rules and aid stay as they are.

**Why this priority**: This is what makes a second live state useful to existing users. It matters only once a second state pack exists (California, #17), so it follows P1.

**Independent Test**: With a second (test) state pack present, add it as an explore state: its universities appear under the scope filter with non-resident costs and badges, and the home state's guide content is unchanged.

**Acceptance Scenarios**:

1. **Given** home = Texas and explore = [California], **When** they open the universities scope filter, **Then** the options include Texas, California, National, and All.
2. **Given** explore states chosen, **When** the family reloads or restores a backup, **Then** the explore states are kept.
3. **Given** an explore state equal to the home state, **When** saving the profile, **Then** it is ignored (no duplicate listings).
4. **Given** an explore state whose pack was later withdrawn, **When** the app loads, **Then** it is dropped silently and the app still works.

---

### User Story 4 - Regional tuition discounts shown to eligible residents (Priority: P3)

A family in Nevada sees that a participating public university in another Western state offers a reduced rate through the Western Undergraduate Exchange (WUE), with a link to the official program page. A Texas family does not see the WUE note for the same university.

**Why this priority**: These programs save eligible families real money, but they apply only to specific states and campuses and need sourced data, so they are valuable but not blocking.

**Independent Test**: Give a test university a sourced WUE entry: the note appears for a home state in the WUE region and does not appear for a home state outside it.

**Acceptance Scenarios**:

1. **Given** a university marked as participating in a regional program, **When** the home state belongs to that program's region and differs from the university's state, **Then** a note names the program, describes the discount as published (for example "≈ 150% of in-state tuition"), and links to the official source.
2. **Given** the same university, **When** the home state is outside that region, **Then** no regional note appears.
3. **Given** a regional-program entry without an https source link, **When** CI validates the data, **Then** validation fails.

---

### Edge Cases

- **Stored profile with only the old single state**: on first load, home state = old state, explore states = none. No data is lost and no prompt is shown.
- **Restoring a v1 or v2 backup** made before this feature: same mapping as above. Backups made after this feature still restore in older copies of the app (unknown fields are ignored).
- **Home state with a pack but no national entries in that state**: the national tier shows all out-of-state.
- **District of Columbia, and territories**: DC is selectable as a home state. Territories (PR, GU, etc.) are out of scope for now (see Assumptions).
- **Path pages and opportunities**: they use the home state for "my state" (for example "National + my state" opportunities). A family whose home state has no pack sees national items and is told no state-specific listings exist yet.
- **Opportunities listed for an explore state**: they appear under Where → All locations as today. Explore states do not change the opportunity default.
- **Two open tabs**: profile changes in one tab propagate to the other, as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The profile MUST distinguish a **home state** (where the family lives) from zero or more **states to explore** (live state packs to browse).
- **FR-002**: The home-state picker MUST offer all 50 states and DC, marking which have a guide. A state without a guide MUST be selectable and MUST NOT be silently replaced by another state.
- **FR-003**: Residency MUST be decided only by the home state: in-state costs, admission rules and automatic-admission badges, state aid, and application tips apply only to universities and content of the home state.
- **FR-004**: When the home state has no pack, the state-specific sections (guide, rules, aid, pathways, application tips) MUST show a clear "no guide yet" message with a link to how to contribute one, instead of another state's content.
- **FR-005**: For a non-resident viewing a public university from a state pack, the displayed tuition MUST be the official out-of-state figure when available, labelled "out-of-state" and marked as official data. Otherwise it MUST show a "not listed" note with the net price calculator link, and no dollar figure presented as the family's tuition.
- **FR-006**: Private universities MUST show one rate, with no in-state/out-of-state label.
- **FR-007**: The universities scope filter MUST offer the home state (when it has a pack), each explore state, the national tier, and all.
- **FR-008**: Explore states MUST be limited to live packs, MUST exclude the home state, and MUST drop any state whose pack no longer exists, without errors.
- **FR-009**: Universities MAY declare participation in regional tuition-discount programs (WUE, MSEP, SREB Academic Common Market). Each declaration MUST include a published description of the discount and an https link to an official source. Program regions (member states) MUST be defined once, in shared data, with a source.
- **FR-010**: A regional-discount note MUST appear only when the home state is a member of that program's region and differs from the university's state.
- **FR-011**: Existing stored profiles and v1/v2 backups MUST keep working: the old single state becomes the home state with no explore states. The backup format version MUST stay at 2 unless a structural change makes this impossible. New profile fields are optional.
- **FR-012**: Automated validation MUST check the new data: home/explore codes are valid, regional-discount entries name a known program and have https sources, and member-state lists use valid codes.
- **FR-013**: State-specific text MUST stay in state packs. Shared code and data may only hold program definitions (for example regional-discount regions) and generic "no guide yet" wording.
- **FR-014**: All profile data MUST stay in the family's browser (no new storage or transmission).

### Key Entities

- **Home state**: one two-letter code (50 states + DC). It decides residency for costs, rules, aid and tips. It may or may not have a pack.
- **Explore states**: a list of codes of live packs, excluding the home state, used to browse universities.
- **State pack**: existing per-state data (universities, rules, aid, pathways, links, application tips). "Live" means published and selectable.
- **University cost view**: the cost a given family sees for a university: in-state (resident), out-of-state (official or "not listed"), or single rate (private).
- **Regional discount program**: name, member states, short description, official source link. Universities reference programs, each with a published discount description and source.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a home state without a pack, 0 screens present Texas (or any other state's) resident costs, automatic-admission rules, aid or application tips as applying to the family.
- **SC-002**: For non-residents, 100% of state-pack public universities show either a labelled official out-of-state cost or a "not listed" note. 0 show an unlabelled resident rate. Today official out-of-state figures exist for 24 of 25 Texas universities.
- **SC-003**: 100% of existing saved profiles and v1/v2 backup fixtures load with the same home state and plan contents as before.
- **SC-004**: A family can set a home state and add an explore state in under 30 seconds from the profile screen.
- **SC-005**: Adding a second live state requires no shared-code changes beyond registering the pack and listing it as available.
- **SC-006**: 100% of regional-discount notes shown come with an official source link, and 0 are shown to non-eligible home states.

## Assumptions

- Territories (PR, GU, VI, AS, MP) are out of scope for the picker for now. They can be added later with the same model.
- The national tier stays visible to everyone, as today.
- Regional-discount participation data is curated by humans per state pack (or for national entries), with sources. This feature delivers the model, validation and display, plus the official region definitions, and does not need to populate every participating campus. Seeding the Texas pack is not expected: Texas is not in WUE or MSEP, and Academic Common Market eligibility is per degree program.
- Default for opportunities is unchanged: "National + my state" uses the home state. Explore states do not widen it.
- Rank-based fit calculations use the student's class rank only for home-state rules. For non-residents they continue to use the one-step-harder rule from spec 003.
- No new backup version is needed if new profile fields are optional additions to `profile`.
- The California pack itself (#17) is a separate effort. This feature only needs a test pack to verify multi-state behaviour.
