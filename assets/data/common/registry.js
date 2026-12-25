/* ============================================================
   Pathfolio: shared registry
   ------------------------------------------------------------
   Each state lives in assets/data/states/<code>.js and calls
   registerState("<CODE>", {...}). See docs/ADDING_A_STATE.md.
   ============================================================ */

const STATES = {};
function registerState(code, data) {
  (data.universities || []).forEach(u => { if (!u.state) u.state = code; });   /* residency-aware costs & rules (spec 003) */
  STATES[code] = Object.assign({ code }, data);
}

/* Every home state a family can choose (50 states + DC). Residency (costs, rules, aid) follows the
   home state even when it has no data pack yet (spec 005). */
const US_STATES = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"],
  ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"],
  ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"],
  ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"],
  ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"],
  ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"],
  ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"],
  ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"]
].map(([code, name]) => ({ code, name }));

/* States with a data pack (a "guide"). available:false = pack not published yet.
   Codes must be a subset of US_STATES (checked in CI). */
const STATE_LIST = [
  { code: "TX", name: "Texas", available: true },
  { code: "CA", name: "California", available: false },
  { code: "FL", name: "Florida", available: false },
  { code: "NY", name: "New York", available: false },
  { code: "GA", name: "Georgia", available: false },
  { code: "IL", name: "Illinois", available: false },
  { code: "WA", name: "Washington", available: false }
];

/* Study areas shared by universities, career paths and opportunities */
const AREAS = {
  eng: "Engineering",
  cs: "Computer Science & IT",
  health: "Health & Pre-Med",
  nursing: "Nursing",
  business: "Business & Finance",
  law: "Law, Government & Public Service",
  psych: "Psychology & Social Sciences",
  education: "Education",
  arts: "Music & Performing Arts",
  design: "Design, Animation & Games",
  media: "Journalism, Media & Film",
  arch: "Architecture & Construction",
  ag: "Agriculture & Animal Science",
  env: "Environment & Energy",
  sci: "Natural Sciences & Math",
  aviation: "Aviation & Aerospace Ops",
  trades: "Skilled Trades & Technology"
};
