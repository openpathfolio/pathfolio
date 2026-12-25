#!/usr/bin/env node
/**
 * Unit tests for assets/residency.js (PF_RES). No dependencies; Node 18+.
 *   node scripts/test-residency.mjs
 * Spec: specs/005-multi-state-model/ (cost table in data-model.md)
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = vm.createContext({ Intl, console });
for (const f of ["assets/data/common/registry.js", "assets/data/common/content.js", "assets/data/states/tx.js",
  "scripts/fixtures/state-zz.js", "assets/data/national.js", "assets/data/official.js", "assets/residency.js"])
  vm.runInContext(readFileSync(join(ROOT, f), "utf8"), ctx, { filename: f });
const get = n => vm.runInContext(n, ctx);
const R = get("PF_RES"), STATES = get("STATES"), NATIONAL = get("NATIONAL"), OFFICIAL = get("OFFICIAL");
const US = get("US_STATES"), ZZO = get("ZZ_OFFICIAL"), ZZP = get("ZZ_PROGRAMS"), PROGRAMS = get("REGIONAL_PROGRAMS");
const OFF = { ...OFFICIAL.schools, ...ZZO };
const off = u => (OFF[u.id] && OFF[u.id].match !== "unresolved" ? OFF[u.id] : null);
const uni = id => [...Object.values(STATES).flatMap(s => s.universities), ...NATIONAL.universities].find(u => u.id === id);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; }
  catch (e) { failed++; console.error(`✖ ${name}\n   ${e.message}`); }
}
const clone = o => JSON.parse(JSON.stringify(o));
const same = (a, b, msg) => assert.deepStrictEqual(clone(a), clone(b), msg);

/* ---- cost table (data-model.md) ---- */
test("resident pack public → curated in-state tuition", () => {
  const u = uni("zz-pub-official");
  same(R.costOf(u, "ZZ", off(u)), { tuition: 10000, coa: 25000, label: "in-state", approx: false });
});
test("non-resident public with official tuitionOut → official out-of-state, derived COA", () => {
  const u = uni("zz-pub-official");
  same(R.costOf(u, "TX", off(u)), { tuition: 30500, coa: 26000 + 20000, label: "out-of-state", official: true, coaDerived: true });
});
test("non-resident public without out-of-state data → not listed, no dollar figure", () => {
  const c = R.costOf(uni("zz-pub-nodata"), "OH", null);
  assert.equal(c.notListed, true); assert.equal(c.tuition, null); assert.equal(c.coa, null); assert.equal(c.label, "out-of-state");
});
test("private → single rate for residents and non-residents", () => {
  const u = uni("zz-private");
  same(R.costOf(u, "ZZ", null), { tuition: 55000, coa: 75000, label: "single" });
  same(R.costOf(u, "TX", null), { tuition: 55000, coa: 75000, label: "single" });
});
test("national public estimate, non-resident, no official → ≈ out-of-state", () => {
  const u = { id: "x", type: "Public", state: "MI", tuitionIn: 18000, tuitionOut: 60000, coaOut: 80000 };
  same(R.costOf(u, "TX", null), { tuition: 60000, coa: 80000, label: "out-of-state", approx: true });
});
test("national public estimate, resident, official in-state preferred", () => {
  const u = { id: "x", type: "Public", state: "MI", tuitionIn: 18000, tuitionOut: 60000, coaOut: 80000 };
  same(R.costOf(u, "MI", { tuitionIn: 17500, coa: 35000 }), { tuition: 17500, coa: 35000, label: "in-state", official: true });
});
test("national private estimate prefers official figure, single rate", () => {
  const u = { id: "x", type: "Private", state: "MA", tuitionIn: 62000, tuitionOut: 62000, coaOut: 90000 };
  same(R.costOf(u, "TX", { tuitionOut: 61000, coa: 88000 }), { tuition: 61000, coa: 88000, label: "single", official: true });
  same(R.costOf(u, "TX", null), { tuition: 62000, coa: 90000, label: "single", approx: true });
});

/* ---- Texas pack for non-residents (SC-002) ---- */
test("every TX public shows official out-of-state or not-listed to a non-resident; never the resident rate", () => {
  for (const u of STATES.TX.universities.filter(u => u.type === "Public")) {
    const c = R.costOf(u, "OH", off(u));
    assert.ok(c.official || c.notListed, `${u.id} has neither official nor notListed`);
    assert.equal(c.label, "out-of-state", u.id);
    if (c.official) assert.notEqual(c.tuition, u.tuition, `${u.id} shows resident tuition`);
  }
});
test("every TX private shows a single rate", () => {
  for (const u of STATES.TX.universities.filter(u => u.type === "Private")) assert.equal(R.costOf(u, "OH", off(u)).label, "single", u.id);
});
test("Texas residents keep curated in-state tuition for TX publics", () => {
  for (const u of STATES.TX.universities.filter(u => u.type === "Public")) {
    const c = R.costOf(u, "TX", off(u));
    assert.equal(c.label, "in-state"); assert.equal(c.tuition, u.tuition, u.id);
  }
});

/* ---- fit ---- */
test("non-resident publics are one selectivity step harder; residents and privates unchanged", () => {
  assert.equal(R.fitSelectivity(uni("zz-pub-official"), "TX"), "selective");
  assert.equal(R.fitSelectivity(uni("zz-pub-official"), "ZZ"), "moderate");
  assert.equal(R.fitSelectivity(uni("zz-private"), "TX"), "selective");
});

/* ---- regional discounts ---- */
test("regional note for a member home state only", () => {
  const u = uni("zz-pub-nodata");
  assert.equal(R.regionalFor(u, "OH", ZZP).length, 1);
  assert.equal(R.regionalFor(u, "OH", ZZP)[0].programName, "Test Exchange");
  assert.equal(R.regionalFor(u, "CA", ZZP).length, 0, "non-member");
  assert.equal(R.regionalFor(u, "ZZ", ZZP).length, 0, "same state");
});
test("program with no members never shows; unknown program ignored", () => {
  const u = { state: "ZZ", regional: [{ program: "EMPTY", note: "x", url: "https://e" }, { program: "NOPE", note: "x", url: "https://e" }] };
  assert.equal(R.regionalFor(u, "TX", ZZP).length, 0);
});
test("shipped REGIONAL_PROGRAMS stay hidden until reviewers add sourced members", () => {
  for (const [k, p] of Object.entries(PROGRAMS)) assert.ok(Array.isArray(p.members), k);
});

/* ---- profile normalization & back-compat ---- */
const ALL = US.map(s => s.code), LIVE = ["TX", "ZZ"];
test("US_STATES has 50 states + DC with unique codes", () => { assert.equal(US.length, 51); assert.equal(new Set(ALL).size, 51); assert.ok(ALL.includes("DC")); });
test("old profile without explore → explore []", () => { same(R.normalizeProfile({ state: "TX", grade: 11 }, LIVE, ALL).explore, []); });
test("explore drops home, unknown, non-live and duplicates", () => {
  same(R.normalizeProfile({ state: "TX", explore: ["TX", "ZZ", "ZZ", "CA", "XX", 5] }, LIVE, ALL).explore, ["ZZ"]);
});
test("home state without a pack is kept (no silent Texas fallback)", () => { assert.equal(R.normalizeProfile({ state: "OH" }, LIVE, ALL).state, "OH"); });
test("invalid home state falls back", () => { assert.equal(R.normalizeProfile({ state: "XX" }, LIVE, ALL).state, "TX"); assert.equal(R.normalizeProfile(null, LIVE, ALL).state, "TX"); });
test("noGuidePack has empty lists", () => {
  const p = R.noGuidePack("OH", "Ohio");
  assert.equal(p.noGuide, true); assert.equal(p.name, "Ohio");
  for (const k of ["regions", "rankRules", "essentials", "pathways", "officialLinks", "universities", "appHints"]) assert.equal(p[k].length, 0, k);
});

/* ---- university pools ---- */
test("pools: home, explore state, national, all (deduplicated)", () => {
  const tx = STATES.TX.universities.length, zz = STATES.ZZ.universities.length, nat = NATIONAL.universities.length;
  assert.equal(R.universityPool("home", "TX", [], STATES, NATIONAL).length, tx);
  assert.equal(R.universityPool("state", "TX", [], STATES, NATIONAL).length, tx, "legacy alias");
  assert.equal(R.universityPool("st:ZZ", "TX", ["ZZ"], STATES, NATIONAL).length, zz);
  assert.equal(R.universityPool("st:ZZ", "TX", [], STATES, NATIONAL).length, 0, "not explored");
  assert.equal(R.universityPool("st:XX", "TX", ["XX"], STATES, NATIONAL).length, 0, "unknown pack");
  assert.equal(R.universityPool("national", "OH", [], STATES, NATIONAL).length, nat);
  const all = R.universityPool("all", "TX", ["ZZ"], STATES, NATIONAL);
  assert.equal(all.length, new Set(all.map(u => u.id)).size, "no duplicates");
  assert.equal(all.length, tx + zz + nat);
  assert.equal(R.universityPool("home", "OH", [], STATES, NATIONAL).length, 0, "no pack → empty");
});

if (failed) { console.error(`\n${failed} failed, ${passed} passed`); process.exit(1); }
console.log(`✓ ${passed} residency tests passed`);
