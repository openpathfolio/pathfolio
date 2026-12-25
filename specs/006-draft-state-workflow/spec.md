# Feature Specification: "Draft a State" Workflow and State Captains

**Feature Branch**: `claude/draft-state-spec`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "\"Draft a state\" workflow and state-captain process, GitHub issue #15 (parent epic #12). Adding a state becomes a repeatable, reviewable process that takes days, not weeks: a research prompt with a citation for every rule and figure, a manually started workflow that seeds universities from the official College Scorecard baseline, has an AI researcher draft the state pack and research targets, keeps the state unpublished, runs validation and opens a draft PR for human review; a State captain issue template and per-state code owners; updated ADDING_A_STATE docs."

## Context

Pathfolio has one live state guide (Texas). Since spec 005, a family from any other state can choose it as their home state. They then see a "No <State> guide yet" notice, national universities and out-of-state costs. Each new guide still has to be written by hand, which took weeks for Texas. Each guide covers essentials, admission rules, state aid, regions, universities, pathways and official links. This feature turns that into a repeatable pipeline: an automated draft followed by a mandatory human review by someone who knows the state.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A maintainer drafts a new state in one run (Priority: P1)

A maintainer starts the "Draft a state" job for a state code, e.g. `CA`. The job does three things:
- **Seeds:** builds the university list and figures from the official federal baseline (College Scorecard).
- **Drafts:** has the AI researcher write the full state pack and its opportunity research targets, citing an official source for every rule and figure.
- **Opens a PR:** opens a draft pull request. The new state is **not** shown to families.

The PR lists every source used and every item the researcher could not confirm.

**Why this priority**: This is the core of the issue. Without it, every state stays a weeks-long manual project, and the four queued state issues (#17–#21) stay blocked.

**Independent Test**: Run the job for one state that has no pack yet. A draft PR appears that:
- contains the state pack and research targets,
- passes the project's automated data validation,
- leaves the state unpublished,
- lists the sources and the open TODOs in the PR body.

**Acceptance Scenarios**:

1. **Given** a state with no pack, **When** a maintainer starts the job with its code, **Then** a draft PR adds that state's pack and research-target file, and automated validation passes on it.
2. **Given** the draft PR, **When** a reviewer reads any rule, figure or date in the pack, **Then** it carries an official https source link, or it is left empty and marked with a TODO and listed in the PR body.
3. **Given** the draft PR is merged as-is, **When** a family opens the site, **Then** the state still shows the "no guide yet" notice, because the pack goes live only when a person marks it available.
4. **Given** a state that already has a pack, **When** the job is started for it, **Then** the job stops with a clear message instead of overwriting the existing pack.
5. **Given** an invalid code (not one of the 50 states + DC), **When** the job is started, **Then** it stops before doing any research.

---

### User Story 2 - A state captain reviews and publishes their state (Priority: P1)

A volunteer who knows a state, such as a counselor or parent, signs up as that state's captain. Draft PRs that touch their state's files then automatically request their review. The captain follows a written review checklist and checks each citation against the official page. They fix or fill in the TODOs. When the pack is accurate, they (or a maintainer) mark the state available in a separate small change, and families from that state get the full guide.

**Why this priority**: Official-source accuracy and human review are binding project principles. An AI draft that nobody qualified checks must never go live.

**Independent Test**: File the State captain sign-up issue for a state. After a maintainer accepts it, the captain is automatically requested as reviewer on any PR that changes that state's pack or targets. The review checklist in the docs covers every section of a pack.

**Acceptance Scenarios**:

1. **Given** a volunteer, **When** they open a new issue, **Then** a "State captain" template asks for the state, their connection to it, and their agreement to check sources against official pages.
2. **Given** an accepted captain for a state, **When** a PR changes that state's pack or research targets, **Then** the captain is automatically requested as a reviewer.
3. **Given** a reviewed draft, **When** someone marks the state available, **Then** that change is a separate, small PR, and validation confirms the pack is complete enough to publish (no open TODOs, no missing sources).

---

### User Story 3 - The research instructions are reusable by people too (Priority: P2)

The research checklist that guides the AI researcher is a readable document in the repository. A human contributor can follow the same checklist to draft or refresh a state by hand. It lists every section a state pack needs, which official sources to prefer, and the rules: cite everything, never invent dates or numbers, and leave unknowns empty with a TODO.

**Why this priority**: The checklist makes drafts consistent whether a person or the automation writes them, and it doubles as the captain's review guide. It is useful without the workflow, but the workflow is what saves the most time.

**Independent Test**: A contributor can draft one section, such as state aid, using only the checklist. CI accepts the result, and every figure in it is cited.

**Acceptance Scenarios**:

1. **Given** the checklist, **When** a contributor reads it, **Then** it names every required and optional section of a state pack, with what each one needs and which kinds of official sources qualify.
2. **Given** the checklist, **When** a fact cannot be confirmed from an official source, **Then** the instructions say to leave it empty with a TODO, never to estimate it.

---

### Edge Cases

- **Not enough official universities.** The federal baseline may list fewer qualifying universities than requested. The draft includes those it has, and the PR says so.
- **No credentials.** If the AI researcher or the Scorecard key is not configured, the job stops early with a message naming the missing secret. It never opens an empty PR.
- **Validation fails.** If the researcher's output fails validation, the job still opens the draft PR with the failure output in the body, so a person can fix it. It does not discard the work silently.
- **Unreachable sources.** Official sites may block automated reading. The researcher leaves those facts as TODOs, and the PR lists the pages to check by hand.
- **Overlap with the national list.** A university may already be in the national list (e.g. UC Berkeley when drafting California). The draft must not reuse that university's id. The PR notes the overlap for the reviewer to decide.
- **Duplicate runs.** If the job runs twice for the same state before the first PR merges, the second run updates the same draft branch instead of opening a second PR.
- **Captain leaves.** If a captain steps down, removing their entry sends reviews back to the maintainers. A state with no captain still gets maintainer review.

## Requirements *(mandatory)*

### Functional Requirements

**Research checklist**
- **FR-001**: The repository MUST contain a research checklist covering every section of a state pack:
  - **Required:** essentials, admission rules (including any automatic-admission law), state aid and grants, application platform(s), regions, public and private universities, pathways and official links.
  - **Optional:** application hints and regional tuition-discount memberships.
- **FR-002**: The checklist MUST require an official https source for every rule, figure and date, and MUST forbid estimating or inventing dates, figures or member lists. An unconfirmed item is left empty with a visible TODO.
- **FR-003**: The checklist MUST say which sources qualify: state agencies and statutes, university and system pages, and federal data. It MUST exclude proprietary rankings sites as sources of figures (US News, College Board), apart from short, credited rank labels.

**Draft job**
- **FR-004**: Maintainers MUST be able to start the draft job manually with a state code and an optional number of universities to include. Other parameters have defaults.
- **FR-005**: The job MUST reject codes that are not one of the 50 states + DC, and MUST refuse to overwrite a state that already has a pack.
- **FR-006**: The job MUST seed the university list and official figures from the federal College Scorecard baseline before research. Each university's identity and federal figures then come from the official dataset, not from the researcher.
- **FR-007**: The job MUST produce the state's pack and its opportunity research-target file, with a target for every university in the pack, as the existing rules require.
- **FR-008**: The job MUST leave the state unpublished. It MUST NOT mark the state available or add it to the page families load.
- **FR-009**: The job MUST run the project's automated data validation on the result. It MUST open (or update) a **draft** pull request for human review and MUST NOT push to the main branch.
- **FR-010**: The PR body MUST list:
  - every source used,
  - every open TODO, with its location,
  - any universities that overlap the national list,
  - the validation result,
  - a reminder that publishing is a separate step.
- **FR-011**: The job MUST stop with a clear message, and open no PR, when a required secret (AI researcher credentials or Scorecard key) is missing.

**Validation of drafts**
- **FR-012**: Automated validation MUST accept a draft pack that is not yet available (today it rejects any registered pack that is unavailable). It MUST keep rejecting a draft that breaks structural rules: missing sources, bad links, unknown keys, or duplicate university ids.
- **FR-013**: Validation MUST block publishing (marking a state available) while that state's pack still contains open TODO markers.

**State captains**
- **FR-014**: The repository MUST offer a "State captain" issue template that asks for:
  - the state,
  - the volunteer's connection to it,
  - their agreement to check every source against official pages,
  - their agreement to follow the privacy rules.
- **FR-015**: Each state with an accepted captain MUST have a code-ownership entry, so the captain is automatically requested as reviewer on changes to that state's pack and research targets. Maintainers remain owners of everything.

**Docs**
- **FR-016**: The guide for adding a state MUST describe the draft job and the captain role, and MUST include a human review checklist that maps to every section of a pack. It MUST also describe the separate "publish" step.

### Key Entities

- **State pack (draft)**: A state's guide data (essentials, rules, aid, regions, universities, pathways, links). It exists in the repository but is not live. It carries sources and may carry TODO markers.
- **Research targets**: The official organizations and pages that the weekly opportunity research checks for a state. There is one per university, plus state agencies and programs.
- **Draft PR**: The reviewable output of one job run. It holds the pack, the targets, the source list, the TODO list and the validation result.
- **State captain**: A volunteer reviewer for one state, recorded through an accepted sign-up issue and a code-ownership entry.
- **Publish change**: A separate, small change that marks a reviewed state available. It is allowed only when the pack has no open TODOs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A maintainer can go from "start the job" to a reviewable draft PR for a new state in under 1 hour of wall time, with no manual data entry.
- **SC-002**: 100% of the rules, figures and dates in a drafted pack have an official source link or an explicit TODO. A reviewer can find zero uncited facts.
- **SC-003**: A drafted PR passes the project's automated validation on the first run in at least 4 of the first 5 states drafted.
- **SC-004**: From draft PR to published guide, a state captain's review takes days, not weeks: under 7 days for the first state reviewed with the checklist.
- **SC-005**: No drafted state becomes visible to families until a person explicitly publishes it. Zero accidental go-lives.
- **SC-006**: Each state with a captain gets that captain auto-requested as reviewer on 100% of PRs touching its files.

## Assumptions

- The existing AI research setup (the same credentials and action used by the weekly opportunity research) and the monthly Scorecard pipeline with its key are configured. This feature reuses both rather than adding new services.
- "Official source" follows the constitution and the existing opportunity prompts: government, statute, university or system, and federal data pages. Rank labels stay short and credited.
- Drafts start with a modest university count by default (around 25, similar to Texas), adjustable at run time.
- Families are unaffected until a state is published. Since spec 005, they already see a "no guide yet" notice and national options.
- Code ownership for captains is added by a maintainer when accepting a sign-up. Automatically editing ownership from issues is out of scope.
- Publishing (marking available and loading the pack in the page) stays a separate, human-made change, as in today's ADDING_A_STATE guide.
- Out of scope: the content of any specific state (that's #17–#21); employer lists per career path (an optional follow-up); state-specific opportunities beyond the research targets (the weekly research fills them).
