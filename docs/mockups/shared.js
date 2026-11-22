// Shared sample data and small SVG helpers for the static mockups.
// "Today" is fixed at 21 Nov 2026 so every mockup shows the same picture.

const TODAY = "2026-11-21";

const STAGES = [
  { key: "new", name: "New", color: "#118AB2", text: "#FFFFFF", prob: 10, open: true },
  { key: "qualified", name: "Qualified", color: "#FFC145", text: "#073B4C", prob: 20, open: true },
  { key: "proposal", name: "Proposal", color: "#F78C6B", text: "#073B4C", prob: 40, open: true },
  { key: "negotiation", name: "Negotiation", color: "#073B4C", text: "#FFFFFF", prob: 60, open: true },
  { key: "won", name: "Won", color: "#06D6A0", text: "#073B4C", prob: 100, open: false },
  { key: "lost", name: "Lost", color: "#CDD8DB", text: "#073B4C", prob: 0, open: false },
];

const DEALS = [
  ["Booking engine", "Seabrook Hotels", 77000, "new", "2027-03-20"],
  ["Shop floor sensors", "Keystone Manufacturing", 46000, "new", "2027-02-27"],
  ["POS analytics", "Brightline Retail", 32000, "new", "2027-02-15"],
  ["Patient portal audit", "Harbor Health", 24500, "new", "2026-11-08"],
  ["Fleet tracking pilot", "Northwind Logistics", 18000, "new", "2027-01-12"],
  ["Course catalog revamp", "Ridgeway College", 12500, "new", "2027-01-10"],
  ["Treasury reporting", "Alder Capital", 71000, "qualified", "2027-02-02"],
  ["Claims workflow", "Pinnacle Insurance", 64000, "qualified", "2027-01-22"],
  ["Warehouse WMS integration", "Northwind Logistics", 52000, "qualified", "2027-01-15"],
  ["Guest wifi analytics", "Seabrook Hotels", 42000, "qualified", "2026-12-19"],
  ["Loyalty app", "Brightline Retail", 41000, "qualified", "2026-11-18"],
  ["Quality dashboards", "Keystone Manufacturing", 38500, "qualified", "2027-01-30"],
  ["Donor CRM", "Open Hands Foundation", 9500, "qualified", "2026-11-14"],
  ["Supplier portal", "Keystone Manufacturing", 100000, "proposal", "2027-01-08"],
  ["Data warehouse", "Alder Capital", 92000, "proposal", "2026-12-30"],
  ["Telehealth scheduling", "Harbor Health", 88000, "proposal", "2026-12-18"],
  ["Student analytics", "Ridgeway College", 74000, "proposal", "2027-01-20"],
  ["Fleet tracking rollout", "Northwind Logistics", 48000, "proposal", "2026-12-12"],
  ["ERP rollout", "Harbor Health", 92500, "negotiation", "2026-11-03"],
  ["Policy admin migration", "Pinnacle Insurance", 85000, "negotiation", "2026-12-05"],
  ["Mobile ordering", "Brightline Retail", 67500, "negotiation", "2026-12-10"],
  ["Security review retainer", "Alder Capital", 65000, "negotiation", "2026-11-28"],
  ["Cloud migration", "Alder Capital", 88000, "won", "2026-11-18"],
  ["Inventory forecasting", "Brightline Retail", 46000, "won", "2026-11-14"],
  ["Clinic intranet", "Harbor Health", 32000, "won", "2026-11-06"],
  ["LMS integration", "Ridgeway College", 20000, "won", "2026-11-02"],
  ["Kiosk rollout", "Seabrook Hotels", 54000, "lost", "2026-11-10"],
  ["HR portal", "Pinnacle Insurance", 28000, "lost", "2026-10-28"],
  ["Freight API", "Northwind Logistics", 15000, "lost", "2026-10-19"],
].map(([name, org, value, stage, close], i) => {
  const s = STAGES.find((x) => x.key === stage);
  return {
    id: i + 1, name, org, value, stage, close, prob: s.prob,
    expected: Math.round((value * s.prob) / 100),
    late: s.open && close < TODAY,
  };
});

// Closed columns show a few cards but report their full count and value (spec R-21).
const CLOSED_TOTALS = { won: { count: 22, value: 1100000 }, lost: { count: 13, value: 480000 } };

function stageSummary(key) {
  const deals = DEALS.filter((d) => d.stage === key);
  if (CLOSED_TOTALS[key]) return { deals, ...CLOSED_TOTALS[key], expected: null };
  return {
    deals,
    count: deals.length,
    value: deals.reduce((a, d) => a + d.value, 0),
    expected: deals.reduce((a, d) => a + d.expected, 0),
  };
}

function openTotals() {
  const open = DEALS.filter((d) => STAGES.find((s) => s.key === d.stage).open);
  return {
    count: open.length,
    value: open.reduce((a, d) => a + d.value, 0),
    expected: open.reduce((a, d) => a + d.expected, 0),
  };
}

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const REVENUE_WON = [62, 48, 75, 91, 58, 110, 84, 97, 132, 105, 148, 186].map((k) => k * 1000);
const DEALS_WON = [2, 1, 2, 3, 1, 3, 2, 2, 3, 2, 3, 4];
const DEALS_LOST = [1, 2, 1, 1, 2, 0, 1, 2, 1, 1, 1, 0];

const KPIS = {
  openValue: 1240000, openCount: 22, expected: openTotals().expected,
  wonMonth: 186000, wonLastMonth: 105000, dealsWonMonth: 4, winRate: 63,
};

// Value at each stage or later, leaving out Lost (spec 3.5).
function funnel() {
  const order = ["new", "qualified", "proposal", "negotiation", "won"];
  return order.map((key, i) => {
    const value = order.slice(i).reduce((a, k) => a + stageSummary(k).value, 0);
    const count = order.slice(i).reduce((a, k) => a + stageSummary(k).count, 0);
    return { ...STAGES.find((s) => s.key === key), value, count };
  });
}

const FOLLOW_UPS = {
  overdue: [
    ["Send revised quote", "ERP rollout", "deal", "3 days overdue"],
    ["Chase signed SOW", "Security review retainer", "deal", "2 days overdue"],
    ["Book demo with IT lead", "Marcus Lee", "contact", "5 days overdue"],
    ["Confirm budget owner", "Loyalty app", "deal", "1 day overdue"],
    ["Reply about data residency", "Priya Natarajan", "contact", "8 days overdue"],
  ],
  today: [
    ["Call to agree start date", "Policy admin migration", "deal", "Today"],
    ["Send case study", "Dana Whitfield", "contact", "Today"],
  ],
  upcoming: [
    ["Proposal walkthrough", "Telehealth scheduling", "deal", "Mon 23 Nov"],
    ["Check in after trial", "Owen Brooks", "contact", "Tue 24 Nov"],
    ["Pricing follow-up", "Data warehouse", "deal", "Thu 26 Nov"],
    ["Intro call", "Sofia Alvarez", "contact", "Mon 30 Nov"],
    ["Contract review", "Mobile ordering", "deal", "Wed 2 Dec"],
    ["Quarterly review", "Ridgeway College", "contact", "Fri 4 Dec"],
  ],
};

const RECENT = [
  ["stage", "Moved Policy admin migration from Proposal to Negotiation", "Policy admin migration", "2h ago"],
  ["call", "Walked Dana through the rollout plan. Wants a phased start.", "Dana Whitfield", "3h ago"],
  ["stage", "Moved Cloud migration from Negotiation to Won", "Cloud migration", "Yesterday"],
  ["email", "Sent the revised proposal with the 3-year option", "Data warehouse", "Yesterday"],
  ["note", "Procurement needs two references before sign-off", "Supplier portal", "2 days ago"],
  ["call", "Intro call. Interested in the analytics package.", "Sofia Alvarez", "3 days ago"],
];

// ---------- formatting ----------

function money(v, short = false) {
  if (!short) return "$" + v.toLocaleString("en-US");
  if (v >= 1e6) return "$" + (v / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
  if (v >= 1e3) return "$" + (v / 1e3).toFixed(v % 1000 ? 1 : 0).replace(/\.0$/, "") + "k";
  return "$" + v;
}

function shortDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// ---------- icons (lucide outlines) ----------

const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pipeline: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
  deals: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 18V6"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  orgs: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  stage: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  up: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  deal: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 18V6"/>',
  contact: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
};

function icon(name, size = 18, extra = "") {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICON_PATHS[name]}</svg>`;
}

const NAV = [
  ["dashboard", "Dashboard"], ["pipeline", "Pipeline"], ["deals", "Deals"],
  ["contacts", "Contacts"], ["orgs", "Organizations"],
];

// ---------- charts ----------

function niceMax(v) {
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / step / 0.5) * 0.5 * step;
}

let chartSeq = 0;

function lineChart(o) {
  const { values, labels, w = 640, h = 240, color = "#06D6A0", stroke = color,
    axis = "#6E8A94", grid = "#E3EAEC", fillOpacity = 0.22, endLabel = true } = o;
  const p = { l: 52, r: 18, t: 18, b: 30 };
  const max = o.max || niceMax(Math.max(...values));
  const x = (i) => p.l + (i * (w - p.l - p.r)) / (values.length - 1);
  const y = (v) => p.t + (h - p.t - p.b) * (1 - v / max);
  const id = "g" + ++chartSeq;
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" ");
  const area = `${line} L${x(values.length - 1)} ${h - p.b} L${p.l} ${h - p.b} Z`;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Line chart">`;
  s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${fillOpacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i, yy = y(v);
    s += `<line x1="${p.l}" x2="${w - p.r}" y1="${yy}" y2="${yy}" stroke="${grid}" />`;
    s += `<text x="${p.l - 10}" y="${yy + 4}" text-anchor="end" class="axis" fill="${axis}">${money(v, true)}</text>`;
  }
  labels.forEach((l, i) => (s += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="axis" fill="${axis}">${l}</text>`));
  s += `<path d="${area}" fill="url(#${id})"/>`;
  s += `<path d="${line}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  const [lx, ly] = pts[pts.length - 1];
  s += `<circle cx="${lx}" cy="${ly}" r="5" fill="${stroke}" stroke="#fff" stroke-width="2"/>`;
  if (endLabel) s += `<text x="${lx - 10}" y="${ly - 12}" text-anchor="end" class="axis strong" fill="${o.labelColor || "#073B4C"}">${money(values[values.length - 1], true)}</text>`;
  return s + "</svg>";
}

function groupedBars(o) {
  const { a, b, labels, w = 640, h = 220, colorA = "#06D6A0", colorB = "#CDD8DB",
    axis = "#6E8A94", grid = "#E3EAEC" } = o;
  const p = { l: 32, r: 12, t: 14, b: 30 };
  const max = Math.max(...a, ...b) + 1;
  const band = (w - p.l - p.r) / labels.length;
  const bw = Math.min(14, band / 3);
  const y = (v) => p.t + (h - p.t - p.b) * (1 - v / max);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Bar chart">`;
  for (let v = 0; v <= max; v++) {
    s += `<line x1="${p.l}" x2="${w - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`;
    s += `<text x="${p.l - 8}" y="${y(v) + 4}" text-anchor="end" class="axis" fill="${axis}">${v}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = p.l + band * i + band / 2;
    s += `<rect x="${cx - bw - 1}" y="${y(a[i])}" width="${bw}" height="${y(0) - y(a[i])}" rx="3" fill="${colorA}"/>`;
    s += `<rect x="${cx + 1}" y="${y(b[i])}" width="${bw}" height="${y(0) - y(b[i])}" rx="3" fill="${colorB}"/>`;
    s += `<text x="${cx}" y="${h - 8}" text-anchor="middle" class="axis" fill="${axis}">${l}</text>`;
  });
  return s + "</svg>";
}

function fill(id, html) {
  document.getElementById(id).innerHTML = html;
}
