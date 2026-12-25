#!/usr/bin/env node
/**
 * Seed a DRAFT state pack from the College Scorecard (spec 006).
 *
 *   SCORECARD_API_KEY=... node scripts/seed-state.mjs <CODE> [--count 25] [--summary seed.json]
 *   node scripts/seed-state.mjs <CODE> --fixture rows.json        # offline: { "results": [...] }
 *
 * Writes:
 *   assets/data/states/<code>.js          skeleton pack (official identities + figures, TODO for research)
 *   data/opportunities/targets/<CODE>.json one university target per pack university
 *   data/universities/scorecard-ids.json  UNITID pins so the monthly refresh covers the draft
 *   assets/data/common/registry.js        STATE_LIST entry with available:false (if missing)
 * Never sets available:true and never edits index.html. Refuses to overwrite an existing pack.
 * The key is read from the environment only, sent as a header and never logged. Zero dependencies.
 * Behind an HTTPS proxy, run with NODE_USE_ENV_PROXY=1 (Node >= 22.21).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { API_BASE, FIELDS, stableStringify } from "./lib/scorecard.mjs";
import { seedUniversity, renderPack, renderTargets, findOverlaps, addToStateList } from "./lib/state-draft.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const die = msg => { console.error(`✖ ${msg} Nothing was changed.`); process.exit(1); };

const CODE = String(args[0] || "").toUpperCase();
const COUNT = Number(opt("count", 25));
const FIXTURE = opt("fixture", null);
const SUMMARY = opt("summary", null);

/* ---------- Guards ---------- */
const ctx = vm.createContext({});
const load = rel => vm.runInContext(readFileSync(join(ROOT, rel), "utf8"), ctx, { filename: rel });
load("assets/data/common/registry.js");
readdirSync(join(ROOT, "assets/data/states")).filter(f => f.endsWith(".js")).sort().forEach(f => load(`assets/data/states/${f}`));
load("assets/data/national.js");
const US_STATES = vm.runInContext("US_STATES", ctx), NATIONAL = vm.runInContext("NATIONAL", ctx), STATES = vm.runInContext("STATES", ctx);
const state = US_STATES.find(s => s.code === CODE);
if (!state) die(`"${args[0] || ""}" is not one of the 50 states + DC.`);
if (!Number.isInteger(COUNT) || COUNT < 5 || COUNT > 40) die("--count must be a whole number from 5 to 40.");
const packFile = join(ROOT, `assets/data/states/${CODE.toLowerCase()}.js`);
if (existsSync(packFile) || STATES[CODE]) die(`${state.name} already has a pack (${CODE.toLowerCase()}.js); edit it instead.`);

/* ---------- Fetch candidate universities ---------- */
const fields = [FIELDS.id, FIELDS.name, FIELDS.city, FIELDS.state, FIELDS.url, FIELDS.priceCalculatorUrl, FIELDS.ownership,
  FIELDS.admissionRate, FIELDS.size, FIELDS.tuitionIn, FIELDS.tuitionOut, FIELDS.coa].join(",");
let rows;
if (FIXTURE) rows = JSON.parse(readFileSync(FIXTURE, "utf8")).results || [];
else {
  const KEY = process.env.SCORECARD_API_KEY;
  if (!KEY) die("SCORECARD_API_KEY is not set (repository secret).");
  const qs = new URLSearchParams({ "school.state": CODE, "school.degrees_awarded.predominant": "3", "school.operating": "1",
    "school.ownership": "1,2", sort: "latest.student.size:desc", per_page: String(Math.min(100, COUNT * 2 + 10)), fields });
  const res = await fetch(`${API_BASE}?${qs}`, { headers: { "X-Api-Key": KEY, "User-Agent": "PathfolioBot/1.0 (+https://github.com/openpathfolio/pathfolio)" } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) die(`College Scorecard request failed (HTTP ${res.status}).`);
  rows = body.results || [];
}
rows = rows.filter(r => r[FIELDS.state] === CODE || FIXTURE);

/* ---------- Build the draft ---------- */
const idsFile = join(ROOT, "data/universities/scorecard-ids.json");
const pins = JSON.parse(readFileSync(idsFile, "utf8"));
const overlaps = findOverlaps(rows, NATIONAL.universities, pins);
const overlapIds = new Set(overlaps.map(o => String(o.unitid)));
const taken = new Set([...Object.values(STATES).flatMap(s => s.universities.map(u => u.id)), ...NATIONAL.universities.map(u => u.id), ...Object.keys(pins)]);
const skipped = [];
const universities = [];
for (const r of rows) {
  if (universities.length >= COUNT) break;
  if (overlapIds.has(String(r[FIELDS.id]))) continue;
  const u = seedUniversity(r, universities.length + 1, taken, CODE);
  if (u) universities.push(u); else skipped.push({ unitid: r[FIELDS.id], name: r[FIELDS.name], reason: "no official tuition, cost or website" });
}
if (!universities.length) die(`The College Scorecard returned no qualifying universities for ${state.name}.`);

const date = new Date().toISOString().slice(0, 10);
writeFileSync(packFile, renderPack({ code: CODE, name: state.name, date, universities, overlaps }));
writeFileSync(join(ROOT, `data/opportunities/targets/${CODE}.json`), JSON.stringify(renderTargets(CODE, universities), null, 2) + "\n");
for (const u of universities) pins[u.id] = { city: u.city, name: u.name, ours: u.name, quality: "strong", score: 1, state: CODE, unitid: u.unitid };
writeFileSync(idsFile, stableStringify(pins, 2) + "\n");
const regFile = join(ROOT, "assets/data/common/registry.js");
writeFileSync(regFile, addToStateList(readFileSync(regFile, "utf8"), CODE, state.name));

const summary = { state: CODE, name: state.name, date, requested: COUNT, seeded: universities.length,
  overlaps: overlaps.map(({ unitid, name, nationalId }) => ({ unitid, name, nationalId })), skipped };
if (SUMMARY) writeFileSync(SUMMARY, JSON.stringify(summary, null, 2) + "\n");
console.log(`✓ Seeded ${universities.length} ${state.name} universities from the College Scorecard` +
  (overlaps.length ? ` (${overlaps.length} already in the national list, kept there)` : "") +
  (universities.length < COUNT ? `; only ${universities.length} of ${COUNT} qualified` : "") + ".");
