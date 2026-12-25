/* TEST-ONLY state pack for scripts/test-residency.mjs (spec 005). Never load from index.html.
   "ZZ" / Testland is fictional; figures are arbitrary test values. */
registerState("ZZ", {
  name: "Testland",
  regions: ["North", "South"],
  rankRules: [{ label: "ZZ top 10%", pct: 10, yes: "Eligible", no: "Holistic" }],
  essentials: [], pathways: [], officialLinks: [], appHints: [],
  universities: [
    { id: "zz-pub-official", name: "Testland State University", city: "Northtown", region: "North", type: "Public",
      rankSort: 50, rankLabel: "test", acceptance: "~50%", tuition: 10000, coa: 25000, sel: "moderate", autoPct: 10,
      areas: ["eng"], notable: "test", aid: "test", links: { home: "https://example.org/a" } },
    { id: "zz-pub-nodata", name: "Testland Tech", city: "Southtown", region: "South", type: "Public",
      rankSort: 80, rankLabel: "test", acceptance: "~70%", tuition: 9000, coa: 22000, sel: "accessible", autoPct: null,
      areas: ["cs"], notable: "test", aid: "test", links: { home: "https://example.org/b", netPrice: "https://example.org/b/npc" },
      regional: [{ program: "TST", note: "≈ 150% of in-state tuition", url: "https://example.org/tst" }] },
    { id: "zz-private", name: "Testland College", city: "Northtown", region: "North", type: "Private",
      rankSort: 30, rankLabel: "test", acceptance: "~20%", tuition: 55000, coa: 75000, sel: "selective", autoPct: null,
      areas: ["business"], notable: "test", aid: "test", links: { home: "https://example.org/c" } }
  ]
});
/* Official figures for the fixture (shape of OFFICIAL.schools entries) */
const ZZ_OFFICIAL = {
  "zz-pub-official": { match: "strong", ownership: "public", tuitionIn: 10500, tuitionOut: 30500, coa: 26000 }
};
/* Fixture regional program */
const ZZ_PROGRAMS = { TST: { name: "Test Exchange", members: ["ZZ", "TX", "OH"], discount: "test", url: "https://example.org/tst" }, EMPTY: { name: "Empty", members: [], discount: "x", url: "https://example.org/e" } };
