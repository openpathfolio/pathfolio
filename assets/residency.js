/* ============================================================
   Pathfolio: residency rules (spec 005)
   Pure functions only: no DOM, no storage, no network.
   Loaded in the browser before app.js (global PF_RES) and unit-tested
   in CI by scripts/test-residency.mjs (node:vm).
   The HOME state (profile.state) decides residency for costs, rules and aid,
   whether or not it has a data pack. Data model: specs/005-multi-state-model/data-model.md
   ============================================================ */
(function (root) {
  "use strict";

  const isResident = (u, home) => u.state === home;

  /**
   * The cost a family with this home state sees for university `u`.
   * `o` is the university's official (College Scorecard) record, or null.
   * label: "in-state" | "out-of-state" | "single" (private: one rate for everyone)
   */
  function costOf(u, home, o) {
    const estimated = u.tuitionOut != null;   /* national-tier costs are ≈ estimates; prefer official figures */
    if (u.type === "Private") {
      if (estimated) {
        if (o && o.tuitionOut != null) return { tuition: o.tuitionOut, coa: o.coa ?? u.coaOut ?? null, label: "single", official: true };
        return { tuition: u.tuitionOut, coa: u.coaOut ?? null, label: "single", approx: true };
      }
      return { tuition: u.tuition, coa: u.coa ?? null, label: "single" };
    }
    if (isResident(u, home)) {
      if (estimated && o && o.tuitionIn != null) return { tuition: o.tuitionIn, coa: o.coa ?? null, label: "in-state", official: true };
      const tuition = u.tuitionIn ?? u.tuition;
      const coa = u.coa ?? (u.coaOut != null ? u.coaOut - ((u.tuitionOut ?? 0) - (u.tuitionIn ?? 0)) : null);
      return { tuition, coa, label: "in-state", approx: estimated };
    }
    /* Non-resident at a public university */
    if (o && o.tuitionOut != null) {
      /* Scorecard's cost of attendance uses in-state tuition at publics; derive the out-of-state total */
      const coa = o.coa == null ? (u.coaOut ?? null) : (o.tuitionIn != null ? o.coa + (o.tuitionOut - o.tuitionIn) : o.coa);
      return { tuition: o.tuitionOut, coa, label: "out-of-state", official: true, coaDerived: true };
    }
    if (estimated) return { tuition: u.tuitionOut, coa: u.coaOut ?? null, label: "out-of-state", approx: true };
    /* Never show the resident rate as a non-resident's cost (FR-005) */
    return { tuition: null, coa: null, label: "out-of-state", notListed: true };
  }

  /* Public universities admit non-residents at lower rates: treat them one selectivity level harder (spec 003) */
  const STEP = { accessible: "moderate", moderate: "selective", selective: "highly", highly: "highly" };
  const fitSelectivity = (u, home) => (u.type === "Public" && !isResident(u, home) ? STEP[u.sel] : u.sel);

  /** Regional-discount entries that apply to this family (home ∈ program members, home ≠ university state). */
  function regionalFor(u, home, programs) {
    if (!u.regional || !home || isResident(u, home)) return [];
    return u.regional.filter(r => { const p = programs && programs[r.program]; return !!(p && Array.isArray(p.members) && p.members.includes(home)); })
      .map(r => ({ ...r, programName: programs[r.program].name, perProgram: !!programs[r.program].perProgram }));
  }

  /** Clean a stored profile: valid home state; explore = unique live packs other than home. */
  function normalizeProfile(profile, liveCodes, allCodes, fallback) {
    const p = { ...(profile || {}) };
    if (!allCodes.includes(p.state)) p.state = fallback || "TX";
    const seen = new Set();
    p.explore = (Array.isArray(p.explore) ? p.explore : []).filter(c => {
      if (typeof c !== "string" || c === p.state || !liveCodes.includes(c) || seen.has(c)) return false;
      seen.add(c); return true;
    });
    return p;
  }

  /** Stand-in for a home state with no data pack: empty lists, so nothing from another state shows as theirs. */
  const noGuidePack = (code, name) => ({ code, name, noGuide: true, regions: [], rankRules: [], essentials: [], pathways: [], officialLinks: [], universities: [], appHints: [], roadmapExtras: {} });

  /** Universities for a scope: "home" (alias "state"), "st:<CODE>", "national", "all". */
  function universityPool(scope, home, explore, states, national) {
    const pack = c => (states[c] && states[c].universities) || [];
    const nat = (national && national.universities) || [];
    if (scope === "home" || scope === "state") return pack(home);
    if (scope === "national") return nat;
    if (typeof scope === "string" && scope.startsWith("st:")) { const c = scope.slice(3); return (explore || []).includes(c) ? pack(c) : []; }
    if (scope === "all") {
      const seen = new Set();
      return [...pack(home), ...(explore || []).flatMap(pack), ...nat].filter(u => !seen.has(u.id) && seen.add(u.id));
    }
    return [];
  }

  root.PF_RES = Object.freeze({ isResident, costOf, fitSelectivity, regionalFor, normalizeProfile, noGuidePack, universityPool });
})(typeof window !== "undefined" ? window : globalThis);
