#!/usr/bin/env node
/**
 * Unit + integration tests for the draft-a-state tooling (spec 006). No dependencies; no network.
 * Pure helpers (scripts/lib/state-draft.mjs) are tested directly. The seed script and the
 * validation gates run against a temporary copy of the repository, so real files are never touched.
 */
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import { slugify, selFromRate, seedUniversity, renderPack, renderTargets, findTodos, collectSources, findOverlaps, addToStateList, TODO } from "./lib/state-draft.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "scripts/fixtures/scorecard-state-rows.json");
const rows = JSON.parse(readFileSync(FIXTURE, "utf8")).results;
let passed = 0, failed = 0;
const test = (n, fn) => { try { fn(); passed++; } catch (e) { failed++; console.error(`✖ ${n}\n   ${e.message}`); } };

/* ---------- Pure helpers ---------- */
test("slugify drops filler words and stays unique", () => {
  const taken = new Set(["example-state"]);
  assert.equal(slugify("University of California-Berkeley", new Set()), "california-berkeley");
  assert.equal(slugify("Example State University", taken, "VT"), "example-state-vt");
  assert.equal(slugify("Example State University", taken, "VT"), "example-state-2");
});
test("selFromRate bands", () => {
  assert.equal(selFromRate(0.05), "highly"); assert.equal(selFromRate(0.3), "selective");
  assert.equal(selFromRate(0.6), "moderate"); assert.equal(selFromRate(0.9), "accessible"); assert.equal(selFromRate(null), "moderate");
});
test("seedUniversity: public uses resident tuition, official src, TODO for research", () => {
  const u = seedUniversity(rows[0], 1, new Set(), "VT");
  assert.equal(u.type, "Public"); assert.equal(u.tuition, 11000); assert.equal(u.coa, 28000);
  assert.equal(u.links.home, "https://www.example-state.edu/"); assert.equal(u.links.netPrice, "https://www.example-state.edu/npc");
  assert.equal(u.src, "https://collegescorecard.ed.gov/school/?900001");
  for (const k of ["region", "rankLabel", "notable", "aid"]) assert.equal(u[k], TODO);
  assert.equal(u.acceptance, "62% (College Scorecard)"); assert.equal(u.autoPct, null);
});
test("seedUniversity: private uses its single rate; missing cost → null", () => {
  assert.equal(seedUniversity(rows[2], 2, new Set(), "VT").tuition, 62000);
  assert.equal(seedUniversity(rows[4], 3, new Set(), "VT"), null);
  assert.equal(seedUniversity(rows[3], 4, new Set(), "VT").acceptance, TODO);
});
test("renderPack evaluates and registers a draft with no unitid leak", () => {
  const unis = [seedUniversity(rows[0], 1, new Set(), "VT"), seedUniversity(rows[2], 2, new Set(), "VT")];
  const src = renderPack({ code: "VT", name: "Vermont", date: "2026-12-25", universities: unis, overlaps: [{ name: "Big U" }] });
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(join(ROOT, "assets/data/common/registry.js"), "utf8"), ctx);
  vm.runInContext(src, ctx);
  const st = vm.runInContext("STATES.VT", ctx);
  assert.equal(st.universities.length, 2); assert.equal(st.universities[0].state, "VT");
  assert.ok(!("unitid" in st.universities[0])); assert.deepEqual([...st.regions], [TODO]);
  assert.match(src, /DRAFT, not published/); assert.match(src, /Already in the national list.*Big U/);
});
test("renderTargets: one university target per university", () => {
  const unis = [seedUniversity(rows[0], 1, new Set(), "VT")];
  const t = renderTargets("VT", unis);
  assert.equal(t.scope, "VT"); assert.equal(t.targets.length, 1);
  assert.equal(t.targets[0].universityId, unis[0].id); assert.equal(t.targets[0].kind, "university");
  assert.match(t.targets[0].searchHints[0], /^site:example-state\.edu /);
});
test("findTodos reports readable paths", () => {
  const t = findTodos({ regions: ["TODO"], universities: [{ id: "x", aid: "TODO: check", name: "X" }], essentials: [{ t: "ok", d: "fine" }] });
  assert.deepEqual(t.map(x => x.path), ["regions[0]", "universities[x].aid"]);
});
test("collectSources groups and dedupes https sources", () => {
  const s = collectSources({ essentials: [{ src: "https://a.gov/x" }, { src: "https://a.gov/x" }], universities: [{ src: "https://b.edu" }],
    officialLinks: [{ url: "https://c.gov" }], rankRules: [{ src: "http://insecure" }] });
  assert.deepEqual(s, { Essentials: ["https://a.gov/x"], Universities: ["https://b.edu"], "Official links": ["https://c.gov"] });
});
test("findOverlaps matches national universities by pin or name", () => {
  const national = [{ id: "uiuc", name: "University of Illinois Urbana-Champaign" }, { id: "other", name: "Other" }];
  assert.deepEqual(findOverlaps(rows, national).map(o => o.nationalId), ["uiuc"]);
  assert.deepEqual(findOverlaps(rows, national, { other: { unitid: 900003 } }).map(o => o.nationalId), ["uiuc", "other"]);
});
test("addToStateList appends once", () => {
  const src = 'const STATE_LIST = [\n  { code: "TX", name: "Texas", available: true }\n];\n';
  const once = addToStateList(src, "VT", "Vermont");
  assert.match(once, /\{ code: "TX", name: "Texas", available: true \},\n  \{ code: "VT", name: "Vermont", available: false \}\n\];/);
  assert.equal(addToStateList(once, "VT", "Vermont"), once);
});

/* ---------- Seed script + validation gates on a temp copy ---------- */
const tmp = mkdtempSync(join(tmpdir(), "pf-draft-"));
try {
  for (const p of ["index.html", "assets", "data", "scripts"]) cpSync(join(ROOT, p), join(tmp, p), { recursive: true });
  const run = (script, ...a) => spawnSync(process.execPath, [join(tmp, "scripts", script), ...a], { cwd: tmp, encoding: "utf8" });
  const validate = () => run("validate-data.mjs");
  const pack = join(tmp, "assets/data/states/vt.js");
  const reg = join(tmp, "assets/data/common/registry.js");

  test("seed rejects bad codes and existing packs", () => {
    assert.notEqual(run("seed-state.mjs", "XX", "--fixture", FIXTURE).status, 0);
    const tx = run("seed-state.mjs", "TX", "--fixture", FIXTURE);
    assert.notEqual(tx.status, 0); assert.match(tx.stderr, /already has a pack/);
  });
  test("seed writes a draft that passes validation, skipping overlaps and missing costs", () => {
    const r = run("seed-state.mjs", "VT", "--count", "5", "--fixture", FIXTURE, "--summary", join(tmp, "seed.json"));
    assert.equal(r.status, 0, r.stderr);
    const s = JSON.parse(readFileSync(join(tmp, "seed.json"), "utf8"));
    assert.equal(s.seeded, 5); assert.deepEqual(s.overlaps.map(o => o.nationalId), ["uiuc"]); assert.equal(s.skipped.length, 1);
    assert.ok(existsSync(join(tmp, "data/opportunities/targets/VT.json")));
    assert.match(readFileSync(reg, "utf8"), /\{ code: "VT", name: "Vermont", available: false \}/);
    assert.equal(JSON.parse(readFileSync(join(tmp, "data/universities/scorecard-ids.json"), "utf8"))["example-state"].unitid, 900001);
    const v = validate(); assert.equal(v.status, 0, v.stderr); assert.match(v.stdout, /targets for US, TX, VT/);
  });
  test("report lists TODOs, overlaps and next steps", () => {
    const r = run("draft-report.mjs", "VT", "--seed", join(tmp, "seed.json"));
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /not published/); assert.match(r.stdout, /Open TODOs \(\d+\)/);
    assert.match(r.stdout, /University of Illinois Urbana-Champaign \(`uiuc`\)/); assert.match(r.stdout, /available: true/);
  });
  test("gate: a draft essential without src is rejected", () => {
    const orig = readFileSync(pack, "utf8");
    writeFileSync(pack, orig.replace("essentials: [],", 'essentials: [{ t: "Fact", d: "No source" }],'));
    const v = validate(); assert.notEqual(v.status, 0); assert.match(v.stderr, /essentials\[0\]: src is required for draft packs/);
    writeFileSync(pack, orig);
  });
  test("gate: a draft loaded by index.html is rejected", () => {
    const html = join(tmp, "index.html"), orig = readFileSync(html, "utf8");
    writeFileSync(html, orig.replace('<script src="assets/data/states/tx.js"></script>', '<script src="assets/data/states/tx.js"></script>\n<script src="assets/data/states/vt.js"></script>'));
    const v = validate(); assert.notEqual(v.status, 0); assert.match(v.stderr, /loads draft state VT/);
    writeFileSync(html, orig);
  });
  test("gate: publishing with TODOs is rejected", () => {
    const html = join(tmp, "index.html"), origHtml = readFileSync(html, "utf8"), origReg = readFileSync(reg, "utf8");
    writeFileSync(reg, origReg.replace('{ code: "VT", name: "Vermont", available: false }', '{ code: "VT", name: "Vermont", available: true }'));
    writeFileSync(html, origHtml.replace('<script src="assets/data/states/tx.js"></script>', '<script src="assets/data/states/tx.js"></script>\n<script src="assets/data/states/vt.js"></script>'));
    const v = validate(); assert.notEqual(v.status, 0); assert.match(v.stderr, /remove TODOs before publishing \(regions\[0\]\)/);
    writeFileSync(reg, origReg); writeFileSync(html, origHtml);
  });
  /* Live Texas has no src fields: the passing validation in the seed test above covers "live packs need no src". */
} finally { rmSync(tmp, { recursive: true, force: true }); }

if (failed) { console.error(`\n✖ ${failed} failed, ${passed} passed`); process.exit(1); }
console.log(`✓ ${passed} state-draft tests passed`);
