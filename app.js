"use strict";

/* ===== Constants ===== */
const APP_VERSION = "1.23";
/* Version guard: index.html and app.js must be the same release. If an old cached index.html is paired with this app.js, purge caches and reload once. */
(function () {
  try {
    if (!document.querySelector('script[src^="app.js"]')) return;
    const m = document.querySelector('meta[name="app-version"]');
    if (m && m.content === APP_VERSION) { try { sessionStorage.removeItem("ml.vguard"); } catch (e) { /* ignore */ } return; }
    if (sessionStorage.getItem("ml.vguard") === "1") return;
    sessionStorage.setItem("ml.vguard", "1"); window.__stopInit = true;
    if (window.__mlReload) window.__mlReload(); else location.reload();
  } catch (e) { /* ignore */ }
})();
const SCHEMA = 5;
const APP_DATA_KEY = "myLedgerAppData";
const RATE_KEY = "myLedger.rates.v1";
const RATE_URL = "https://open.er-api.com/v6/latest/SGD";
const RATE_URL_2 = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-exchange-api@latest/v1/currencies/sgd.json";
const BUILTIN_DATE = "2026-11-01";
/* Approximate reference rates (1 SGD = x). Only a safety net: replaced by live rates, and records saved with them are re-calculated. */
const BUILTIN_RATES = { SGD: 1, USD: 0.77, EUR: 0.66, GBP: 0.58, JPY: 118, CNY: 5.5, HKD: 6, MYR: 3.3, AUD: 1.18, CAD: 1.08, CHF: 0.62, NZD: 1.33, KRW: 1100, THB: 25, IDR: 12700, INR: 68, TWD: 24, PHP: 45, VND: 20000, AED: 2.83, SAR: 2.89, BND: 1, MOP: 6.2, BRL: 4.1, MXN: 14, ZAR: 14, SEK: 7.3, NOK: 7.7, DKK: 4.9, TRY: 33 };
const DAY_MS = 864e5;
const RATE_HIDE_KEY = "myLedger.ratesBannerHidden", BACKUP_SNOOZE_KEY = "myLedger.backupSnooze";
const BACKUP_DAYS = { week: 7, fortnight: 14, month: 30 };
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const isEstRate = (code) => !(rates.real && rates.real[code] > 0);
const BASE = "SGD";
const GEN = "GEN";
const MASK = "••••";
const DEFAULT_CURRENCIES = [
  { id: "cur-sgd", code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { id: "cur-myr", code: "MYR", symbol: "RM", name: "Malaysian Ringgit" },
  { id: "cur-usd", code: "USD", symbol: "$", name: "US Dollar" },
  { id: "cur-cny", code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { id: "cur-gen", code: GEN, symbol: "$", name: "Generic (no conversion)", generic: true }
];
const DEFAULT_CATEGORIES = [
  { id: "cat-food", kind: "expense", name: "Food & Drink", icon: "🍽️", color: "#f97316", tags: ["Breakfast", "Lunch", "Dinner", "Snacks", "Coffee"] },
  { id: "cat-shopping", kind: "expense", name: "Shopping", icon: "🛍️", color: "#ec4899", tags: ["Household", "Accessories", "Digital", "Clothing"] },
  { id: "cat-transport", kind: "expense", name: "Transportation", icon: "🚌", color: "#3b82f6", tags: ["Public", "Taxi", "Fuel", "Parking"] },
  { id: "cat-housing", kind: "expense", name: "Housing", icon: "🏠", color: "#a16207", tags: ["Rent", "Utilities", "Maintenance"] },
  { id: "cat-salary", kind: "income", name: "Salary", icon: "💵", color: "#22c55e", tags: ["Monthly", "Bonus"] },
  { id: "cat-invest", kind: "income", name: "Investment", icon: "📈", color: "#14b8a6", tags: ["Dividend", "Interest"] }
];
const ACCENTS = ["#3478F6", "#0A84FF", "#2563EB", "#5AC8FA", "#22D3EE", "#06B6D4", "#00C7BE", "#14B8A6", "#10B981", "#34D399", "#6366F1", "#8B5CF6", "#A855F7", "#D946EF"];
const PALETTE = ["#3478F6", "#0A84FF", "#5AC8FA", "#32ADE6", "#00C7BE", "#30B0C7", "#34C759", "#30D158", "#A3D977", "#FFD60A", "#eab308", "#FF9F0A",
  "#FF9500", "#FF6B35", "#FF3B30", "#FF2D55", "#EC4899", "#BF5AF2", "#AF52DE", "#5856D6", "#6366F1", "#8E8E93", "#64748B", "#A2845E", "#0F766E", "#15803D", "#B91C1C", "#1E293B"];
const SKINS_COOL = [["classic", "#e5e5ea"], ["ocean", "#0ea5e9"], ["forest", "#22c55e"], ["sky", "#38bdf8"], ["lavender", "#8b5cf6"], ["slate", "#64748b"], ["ice", "#22d3ee"]];
const SKINS_WARM = [["sand", "#eab308"], ["peach", "#fb923c"], ["rose", "#f43f5e"], ["coral", "#f87171"], ["cream", "#d6a96a"], ["amber", "#f59e0b"]];
const SKINS = SKINS_COOL.concat(SKINS_WARM);
const ICONS = ["🍽️", "🛍️", "🚌", "🏠", "💵", "☕", "🍔", "🛒", "🎮", "🎬", "✈️", "🏥", "💊", "📚", "🎁", "👕", "💡", "📱", "🚗", "⛽", "🐶", "💼", "🏋️", "🎓", "🧾", "💳", "🏦", "🛠️", "🎵", "📈", "🏷️", "🎂"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const KINDS = ["recurring", "subscription", "installment"];
const FREQS = ["daily", "weekly", "monthly", "yearly"];
const FREQ_LABEL = { daily: "Daily", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };
const FREQ_UNIT = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };

/* ===== Utils ===== */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const makeId = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dim = (y, m) => new Date(y, m, 0).getDate();
const todayStr = () => { const d = new Date(); return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const parseYMD = (s) => { const [y, m, d] = s.split("-").map(Number); return { y, m, d }; };
const isYMD = (s) => { if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const { y, m, d } = parseYMD(s); return m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m); };
const addMonths = (y, m, k) => { const t = y * 12 + (m - 1) + k; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; };
const mkOf = (s) => s.slice(0, 7);
const addDays = (s, n) => { const { y, m, d } = parseYMD(s); const dt = new Date(y, m - 1, d + n); return ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); };
const toNum = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v))) ? null : Number(v);
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const fmtNum = (x) => Number(x).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtShort = (x) => { const a = Math.abs(x); return a >= 1e6 ? (x / 1e6).toFixed(1) + "M" : a >= 1e4 ? (x / 1e3).toFixed(1) + "k" : a >= 1000 ? Math.round(x) + "" : a === 0 ? "0" : String(round2(x)); };
const calParts = (x) => { const t = fmtShort(x), i = t.indexOf("."); return i < 0 ? [t, ""] : [t.slice(0, i), t.slice(i)]; };
const calAmts = (i, e) => `<span class="cal-amts"><span class="ci">${i[0]}${i[1]}</span><span class="ce">${e[0]}${e[1]}</span></span>`;
const monthLabel = (y, m) => MONTHS[m - 1] + " " + y;
const safeSymbol = (s) => String(s ?? "").replace(/[<>"'&]/g, "").slice(0, 4);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#8e8e93");
const clone = (o) => JSON.parse(JSON.stringify(o));
function fmtDate(s) {
  if (!isYMD(s)) return "—";
  const { y, m, d } = parseYMD(s), f = state.settings.dateFormat;
  return f === "YYYY-MM-DD" ? s : f === "MM/DD/YYYY" ? `${pad(m)}/${pad(d)}/${y}` : `${pad(d)}/${pad(m)}/${y}`;
}

/* ===== State ===== */
let state = null;
let recoveryMode = false;
let rawCorrupt = null;
let rates = { base: BASE, rates: { ...BUILTIN_RATES }, real: {}, date: BUILTIN_DATE, source: "builtin", fetchedAt: 0 };
const ui = { tab: "home", pages: [], assetId: null, assetFilter: "all", propView: "active", propOpen: {}, homeMonth: null, detailsMonth: null, statsMonth: null, homeScope: "month", statsScope: "month", view: "list", type: "all",
  search: "", from: "", to: "", fCat: "", fTag: "", fPhoto: "", catFilter: "expense", catEdit: false, homeEdit: false, ruleFilter: "active" };

function defaultSettings() {
  return { defaultCurrencyId: "cur-sgd", dateFormat: "DD/MM/YYYY", timeFormat: "24", appearanceMode: "system", skinColor: "classic", themeColor: "#3478F6",
    hideIncome: false, protectDelete: true, backupEvery: "week", lastBackupAt: "", removedCurrencies: [], userName: "Rek", userId: "", userAvatar: "", fontSize: "medium", fontFormat: "system", monthlyBudget: 1000,
    homeExpanded: { expense: true, income: false }, lock: { enabled: false, salt: "", hash: "", recSalt: "", recHash: "" } };
}
function createDefaultState() {
  return { version: APP_VERSION, schema: SCHEMA, categories: normalizeCategories(clone(DEFAULT_CATEGORIES)), currencies: clone(DEFAULT_CURRENCIES), records: [], assets: [], assetCats: clone(ASSET_CATS), assetRecords: [], recurringRules: [], quickTemplates: [], quarantine: [], settings: defaultSettings() };
}
function normalizeCategories(list) {
  const seen = new Set();
  return list.filter((c) => c && c.id && !seen.has(String(c.id)) && seen.add(String(c.id))).map((c, i) => {
    const names = new Set(), tags = [];
    (Array.isArray(c.tags) ? c.tags : []).forEach((t, j) => {
      const o = typeof t === "string" ? { name: t } : (t && typeof t === "object" ? t : null);
      const name = o ? String(o.name ?? "").trim() : "";
      if (!name || names.has(name.toLowerCase())) return;
      names.add(name.toLowerCase());
      tags.push({ id: o.id || makeId("tag"), name, order: toNum(o.order) ?? j, archived: !!o.archived });
    });
    return { id: String(c.id), kind: c.kind === "income" || c.kind === "expense" ? c.kind : null, name: String(c.name ?? "Untitled"), icon: typeof c.icon === "string" ? c.icon : "🏷️", color: c.color || "#3478F6", order: toNum(c.order) ?? i, archived: !!c.archived, tags };
  });
}
/* Category kind (Expense/Income) for legacy data: Salary is income, otherwise inferred from the records already filed under it. */
function inferKinds(cats, records) {
  cats.forEach((c) => {
    if (c.kind) return;
    if (c.id === "cat-salary") { c.kind = "income"; return; }
    let inc = 0, exp = 0;
    records.forEach((r) => { if (r.categoryId === c.id && !r.isRefund) { if (r.type === "income") inc++; else exp++; } });
    c.kind = inc > exp ? "income" : "expense";
  });
}

/* Non-destructive normalization: repairs fields, never drops a record (invalid ones are quarantined). */
function normalizeState(data) {
  const out = createDefaultState();
  if (!data || typeof data !== "object") return out;
  const sIn = data.settings && typeof data.settings === "object" ? data.settings : {};
  out.settings = { ...out.settings, ...sIn }; if (!(out.settings.backupEvery in BACKUP_DAYS) && out.settings.backupEvery !== "off") out.settings.backupEvery = "week";
  if (!["system", "light", "dark"].includes(out.settings.appearanceMode)) out.settings.appearanceMode = "system";
  if (!SKINS.some((s) => s[0] === out.settings.skinColor)) out.settings.skinColor = "classic";
  if (!/^#[0-9a-f]{6}$/i.test(out.settings.themeColor || "")) out.settings.themeColor = "#3478F6";
  if (!["small", "medium", "large"].includes(out.settings.fontSize)) out.settings.fontSize = "medium";
  if (!["system", "rounded", "serif", "mono", "script"].includes(out.settings.fontFormat)) out.settings.fontFormat = "system";
  const he = out.settings.homeExpanded; out.settings.homeExpanded = { expense: !(he && he.expense === false), income: !!(he && he.income) };
  const lk = out.settings.lock; out.settings.lock = { enabled: !!(lk && lk.enabled && lk.hash), salt: String(lk?.salt || ""), hash: String(lk?.hash || ""), recSalt: String(lk?.recSalt || ""), recHash: String(lk?.recHash || ""), bio: String(lk?.bio || "") };
  out.settings.userName = String(!out.settings.userName || out.settings.userName === "Alex" ? "Rek" : out.settings.userName).slice(0, 20); out.settings.userId = String(out.settings.userId || "").slice(0, 24);
  out.quarantine = Array.isArray(data.quarantine) ? data.quarantine.slice() : [];
  const rem = Array.isArray(out.settings.removedCurrencies) ? out.settings.removedCurrencies.filter((x) => typeof x === "string") : []; out.settings.removedCurrencies = rem;
  out.currencies = out.currencies.filter((c) => !rem.includes(c.code));
  if (!out.currencies.some((c) => c.id === out.settings.defaultCurrencyId)) out.settings.defaultCurrencyId = out.currencies.find((c) => !c.generic)?.id || "";
  if (Array.isArray(data.currencies)) {
    const extra = data.currencies.filter((c) => c && /^[A-Z]{3}$/.test(c.code || "") && !rem.includes(c.code) && !out.currencies.some((d) => d.code === c.code))
      .map((c) => ({ id: c.id || makeId("cur"), code: c.code, symbol: safeSymbol(c.symbol) || c.code, name: String(c.name || c.code).slice(0, 30), custom: true }));
    data.currencies.forEach((c) => { const d = out.currencies.find((x) => c && x.code === c.code); if (d && c.symbol) d.symbol = safeSymbol(c.symbol) || d.symbol; });
    out.currencies = out.currencies.concat(extra);
  }
  if (Array.isArray(data.categories)) out.categories = normalizeCategories(data.categories);
  const ids = new Set(), records = [];
  (Array.isArray(data.records) ? data.records : []).forEach((r) => {
    if (!r || typeof r !== "object") { out.quarantine.push({ reason: "not an object", raw: r }); return; }
    const amount = toNum(r.amount);
    if (amount === null || amount < 0 || !isYMD(r.date)) { out.quarantine.push({ reason: amount === null || amount < 0 ? "invalid amount" : "invalid date", raw: r }); return; }
    let id = String(r.id ?? ""); if (!id || ids.has(id)) id = makeId("rec"); ids.add(id);
    const code = /^[A-Z]{3}$/.test(r.currencyCode || "") ? r.currencyCode : BASE;
    let base = toNum(r.baseAmount);
    if (base === null || (base === 0 && amount > 0)) base = code === BASE ? amount : null; /* never turn null into 0 */
    const cat = out.categories.find((c) => c.id === r.categoryId);
    const isRefund = !!r.isRefund || !!r.originalRecordId, tag = String(r.tag ?? "");
    records.push({ ...r, id, type: isRefund || r.type === "income" ? "income" : "expense", amount, baseAmount: base, currencyCode: code,
      currencySymbol: safeSymbol(r.currencySymbol) || (out.currencies.find((c) => c.code === code)?.symbol || code), exchangeRate: toNum(r.exchangeRate),
      date: r.date, time: /^\d{2}:\d{2}$/.test(r.time || "") ? r.time : "00:00", note: String(r.note ?? ""),
      categoryNameSnapshot: r.categoryNameSnapshot || cat?.name || "Unassigned", tag, tagNameSnapshot: r.tagNameSnapshot || tag,
      tagId: r.tagId || cat?.tags.find((t) => t.name === tag)?.id || null, isRefund, isReimb: !!r.isReimb && isRefund, originalRecordId: r.originalRecordId || null });
  });
  out.records = records;
  out.assetCats = (Array.isArray(data.assetCats) && data.assetCats.length ? data.assetCats.filter((c) => c && c.id && typeof c.name === "string").map((c, i) => ({ ...c, id: String(c.id), name: c.name.slice(0, 30), icon: typeof c.icon === "string" && c.icon ? c.icon : "📁", order: Number.isFinite(c.order) ? c.order : i, archived: !!c.archived })) : clone(ASSET_CATS));
  if (!out.assetCats.length) out.assetCats = clone(ASSET_CATS);
  /* Default categories added in newer versions are appended once; a default the user deleted stays deleted (tracked in assetCatsSeen). */
  out.assetCatsSeen = [...new Set([...(Array.isArray(data.assetCatsSeen) ? data.assetCatsSeen.map(String) : ["acat-trading", "acat-realestate"]), ...out.assetCats.map((c) => c.id)])];
  ASSET_CATS.forEach((d) => { if (!out.assetCatsSeen.includes(d.id)) { out.assetCats.push(clone(d)); out.assetCatsSeen.push(d.id); } });
  const acids = new Set(out.assetCats.map((c) => c.id));
  out.assets = (Array.isArray(data.assets) ? data.assets : []).filter((a) => a && a.id && typeof a.name === "string").map((a, i) => ({ ...a, id: String(a.id), name: a.name.slice(0, 30) || "Asset", icon: typeof a.icon === "string" && a.icon ? a.icon.slice(0, 4) : "💼", catId: acids.has(a.catId) ? a.catId : out.assetCats[0].id, order: Number.isFinite(a.order) ? a.order : i, archived: !!a.archived, currency: /^[A-Z]{3}$/.test(a.currency || "") ? a.currency : "", owned: isYMD(a.owned) ? a.owned : "", sold: isYMD(a.sold) ? a.sold : "", deprUntil: isYMD(a.deprUntil) ? a.deprUntil : "", price: Math.max(0, toNum(a.price) || 0), residual: Math.max(0, toNum(a.residual) || 0) }));
  const aids = new Set(out.assets.map((a) => a.id)); out.assetRecords = [];
  (Array.isArray(data.assetRecords) ? data.assetRecords : []).forEach((x) => {
    const amt = x ? toNum(x.amount) : null;
    if (!x || !x.id || !aids.has(x.assetId) || !["in", "out", "loss"].includes(x.kind) || amt === null || amt < 0 || !isYMD(x.date)) { out.quarantine.push({ reason: "invalid property record", raw: x }); return; }
    const code = /^[A-Z]{3}$/.test(x.currencyCode || "") ? x.currencyCode : BASE; let b = toNum(x.baseAmount); if (b === null) b = code === BASE ? amt : null;
    out.assetRecords.push({ ...x, part: x.kind === "out" ? (x.part === "profit" ? "profit" : "principal") : undefined, id: String(x.id), amount: amt, currencyCode: code, baseAmount: b, exchangeRate: toNum(x.exchangeRate), time: /^\d{2}:\d{2}$/.test(x.time || "") ? x.time : "00:00", note: String(x.note ?? ""), purpose: PURPOSE_ALL.some((p) => p[0] === x.purpose) ? x.purpose : undefined });
  });
  out.assets.forEach((a) => { if (!a.currency) { const f = out.assetRecords.find((x) => x.assetId === a.id); a.currency = f ? f.currencyCode : BASE; } });
  out.assetRecords.forEach((x) => { const a = out.assets.find((y) => y.id === x.assetId), c = a.currency; if (x.currencyCode !== c && c === BASE && x.baseAmount !== null) { x.amount = round2(x.baseAmount); x.currencyCode = BASE; x.currencySymbol = symOf(BASE); } });
  inferKinds(out.categories, records);
  out.recurringRules = (Array.isArray(data.recurringRules) ? data.recurringRules : []).filter((r) => r && r.id).map((r, i) => {
    const kind = KINDS.includes(r.kind) ? r.kind : KINDS.includes(r.ruleType) ? r.ruleType : "recurring", freq = FREQS.includes(r.freq) ? r.freq : "monthly";
    const gen = new Set(Array.isArray(r.generatedMonths) ? r.generatedMonths : []);
    records.forEach((x) => { if (x.recurringRuleId === r.id) gen.add(x.ruleKey || (freq === "monthly" ? mkOf(x.date) : x.date)); }); /* marker rebuild: prevents duplicates */
    return { ...r, id: String(r.id), kind, freq, interval: Math.max(1, Math.min(99, Math.floor(toNum(r.interval) || 1))), installmentTotal: kind === "installment" ? Math.max(1, Math.floor(toNum(r.installmentTotal) || 12)) : null,
      type: r.type === "income" ? "income" : "expense", amount: toNum(r.amount) ?? 0, currencyCode: r.currencyCode || BASE,
      tag: String(r.tag ?? ""), tagId: r.tagId || null, note: String(r.note ?? ""), endDate: r.endDate || "", active: r.active !== false, archived: !!r.archived,
      generatedMonths: [...gen].sort(), history: Array.isArray(r.history) ? r.history : [], overrides: r.overrides && typeof r.overrides === "object" ? r.overrides : {},
      pausedRanges: Array.isArray(r.pausedRanges) ? r.pausedRanges : [], order: toNum(r.order) ?? i, ruleType: kind };
  });
  out.quickTemplates = (Array.isArray(data.quickTemplates) ? data.quickTemplates : []).filter((t) => t && t.id)
    .map((t) => ({ ...t, label: String(t.label ?? "Template"), type: t.type === "income" ? "income" : "expense", currencyCode: t.currencyCode || BASE, tag: String(t.tag ?? ""), note: String(t.note ?? "") }));
  out.version = APP_VERSION; out.schema = SCHEMA;
  return out;
}

function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(APP_DATA_KEY); } catch (e) { raw = null; }
  if (raw === null) return createDefaultState();
  let data;
  try { data = JSON.parse(raw); } catch (e) {
    recoveryMode = true; rawCorrupt = raw;
    try { localStorage.setItem(APP_DATA_KEY + "_corrupt_" + Date.now(), raw); } catch (e2) { /* ignore */ }
    return createDefaultState();
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) { recoveryMode = true; rawCorrupt = raw; return createDefaultState(); }
  if (data.schema !== SCHEMA) { try { localStorage.setItem(APP_DATA_KEY + "_premigrate_" + (data.schema || "v" + data.version), raw); } catch (e) { /* ignore */ } }
  return normalizeState(data);
}
/* Second copy in IndexedDB + a record-count sentinel, so "my data vanished" can be detected and offered for recovery instead of silently starting empty. */
const SENTINEL_KEY = "myLedger.sentinel.v1";
function idbOpen() { return new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error("no idb")); const q = indexedDB.open("myLedgerMirror", 1); q.onupgradeneeded = () => q.result.createObjectStore("kv"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbPut(v) { const db = await idbOpen(); await new Promise((res, rej) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, "state"); t.oncomplete = res; t.onerror = () => rej(t.error); }); db.close(); }
async function idbGet() { const db = await idbOpen(); const v = await new Promise((res, rej) => { const q = db.transaction("kv").objectStore("kv").get("state"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); db.close(); return v; }
let mirrorTimer = null;
function mirrorQueue(json) { clearTimeout(mirrorTimer); mirrorTimer = setTimeout(() => { idbPut({ at: Date.now(), n: state.records.length, json }).catch(() => {}); }, 800); }
async function dataGuard() {
  try {
    let sen = null; try { sen = JSON.parse(localStorage.getItem(SENTINEL_KEY)); } catch (e) { /* ignore */ }
    if (state.records.length > 0 || !sen || !(sen.n > 0)) return;
    const m = await idbGet(); if (!m || !m.json || !(m.n > 0)) return;
    showSheet(`Your saved data looks missing (${m.n} records were saved before). Restore the saved copy?`, [{ label: `Restore ${m.n} records`, run: () => { const inc = normalizeState(JSON.parse(m.json)); inc.settings.lock = clone(state.settings.lock); if (commit(() => { state = inc; })) { renderAll(); toast("Saved copy restored"); } } }]);
  } catch (e) { /* guard is best effort */ }
}
function pruneSafety() {
  try {
    const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(APP_DATA_KEY + "_")) ks.push(k); }
    ks.sort().reverse().slice(2).forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }
}
function saveState() {
  if (recoveryMode) { toast("Read-only recovery mode. Export raw data first."); return false; }
  try { const json = JSON.stringify(state); localStorage.setItem(APP_DATA_KEY, json); try { localStorage.setItem(SENTINEL_KEY, JSON.stringify({ n: state.records.length, at: Date.now() })); } catch (e2) { /* ignore */ } mirrorQueue(json); cloudQueue(); return true; } catch (e) { console.error(e); return false; }
}
/* ===== Cloud copy (artifact db capability; private per viewer, silently absent when unavailable) ===== */
const cloud = { col: null, timer: null, last: "", busy: false };
const CLOUD_CHUNK = 180000;
function cloudQueue() { if (!cloud.col || recoveryMode) return; clearTimeout(cloud.timer); cloud.timer = setTimeout(cloudPush, 1500); }
async function cloudPush() {
  if (!cloud.col || cloud.busy) return; cloud.busy = true;
  try {
    const raw = JSON.stringify(state), parts = []; for (let i = 0; i < raw.length; i += CLOUD_CHUNK) parts.push(raw.slice(i, i + CLOUD_CHUNK));
    for (let i = 0; i < parts.length; i++) await cloud.col.doc("ledger_" + i).set({ s: parts[i] });
    await cloud.col.doc("ledger_meta").set({ n: parts.length, at: new Date().toISOString(), records: state.records.length });
    cloud.last = new Date().toISOString(); if (state && ui.pages) renderSettings();
  } catch (e) { console.error("cloud push", e); }
  cloud.busy = false;
}
async function cloudPull() {
  const meta = await cloud.col.doc("ledger_meta").get(); if (!meta.exists) return null;
  const m = meta.data(); let raw = "";
  for (let i = 0; i < m.n; i++) { const d = await cloud.col.doc("ledger_" + i).get(); if (!d.exists) return null; raw += d.data().s; }
  return { raw, at: m.at, records: m.records };
}
async function cloudInit() {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); if (!db || !user) return;
    cloud.col = db.collection("data/users/" + (await user.id()));
    const empty = !state.records.length && !state.recurringRules.length;
    if (empty && !recoveryMode) { const c = await cloudPull(); if (c) { applyCloud(c); toast(`Restored ${c.records} record(s) from your cloud copy`); return; } }
    const meta = await cloud.col.doc("ledger_meta").get(); if (meta.exists) cloud.last = meta.data().at;
    if (!empty) cloudPush(); else renderSettings();
  } catch (e) { console.error("cloud init", e); }
}
function applyCloud(c) {
  try { state = normalizeState(JSON.parse(c.raw)); cloud.last = c.at; saveState(); runReconcile(); applyTheme(); renderAll(); } catch (e) { toast("Cloud copy could not be read."); }
}
function commit(fn) {
  hideUndo(); const snap = JSON.stringify(state);
  try { fn(); if (!saveState()) throw new Error("save failed"); return true; }
  catch (e) { state = JSON.parse(snap); toast("Could not save. Change rolled back."); console.error(e); return false; }
}

/* ===== Rates / currency ===== */
function loadRatesCache() {
  try {
    const c = JSON.parse(localStorage.getItem(RATE_KEY));
    if (c && c.rates && typeof c.rates === "object" && Number(c.rates[BASE]) === 1 && c.source !== "builtin") rates = { base: BASE, rates: { ...BUILTIN_RATES, ...c.rates }, real: c.rates, date: String(c.date || "cached"), source: "cache", fetchedAt: Number(c.fetchedAt) || 0 };
  } catch (e) { /* ignore corrupt cache */ }
}
async function getJson(url) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
  try { const res = await fetch(url, { signal: ctl.signal }); if (!res.ok) throw new Error("http " + res.status); return await res.json(); } finally { clearTimeout(timer); }
}
async function fetchRates(force) {
  const stale = !rates.fetchedAt || Date.now() - rates.fetchedAt > DAY_MS - 36e5 || rates.source === "builtin";
  if (!force && !stale) return;
  let got = null;
  try { const j = await getJson(RATE_URL); if (j && j.rates && Number(j.rates[BASE]) === 1) got = { rates: j.rates, date: String(j.time_last_update_utc || "").slice(5, 16) || todayStr(), src: "open.er-api.com" }; } catch (e) { /* try backup */ }
  if (!got) try { const j = await getJson(RATE_URL_2); const t = j && j.sgd; if (t && typeof t === "object") { const r = { SGD: 1 }; Object.keys(t).forEach((k) => { if (typeof t[k] === "number" && t[k] > 0) r[k.toUpperCase()] = t[k]; }); got = { rates: r, date: String(j.date || todayStr()), src: "currency-api (backup)" }; } } catch (e) { /* offline */ }
  if (got) {
    rates = { base: BASE, rates: { ...BUILTIN_RATES, ...got.rates }, real: got.rates, date: got.date, source: "live", src: got.src, fetchedAt: Date.now() };
    try { localStorage.setItem(RATE_KEY, JSON.stringify(rates)); } catch (e) { /* ignore */ }
    if (state) fixUnconverted();
  }
  if (state) renderAll();
}
function fixUnconverted() {
  const need = (r) => r.currencyCode !== GEN && r.currencyCode !== BASE && (baseOf(r) === null || (r.rateEst && !isEstRate(r.currencyCode)));
  const need2 = (r) => r.currencyCode !== GEN && r.currencyCode !== BASE && (arBase(r) === null || (r.rateEst && !isEstRate(r.currencyCode)));
  if (state.assetRecords.some(need2)) commit(() => state.assetRecords.forEach((r) => { if (!need2(r)) return; const rt = rateOf(r.currencyCode); if (!rt) return; r.baseAmount = r.amount / rt; r.exchangeRate = rt; if (isEstRate(r.currencyCode)) r.rateEst = true; else delete r.rateEst; }));
  if (state.records.some(need)) commit(() => state.records.forEach((r) => {
    if (!need(r)) return; const rt = rateOf(r.currencyCode); if (!rt) return;
    r.baseAmount = r.amount / rt; r.exchangeRate = rt; if (isEstRate(r.currencyCode)) r.rateEst = true; else delete r.rateEst;
  }));
  if (ui.pages.includes("currencies")) renderCurrenciesPage();
  if (ui.pages.includes("templates")) renderTemplatesPage();
  if (ui.pages.includes("quarantine")) renderQuarantine();
}
const curOf = (code) => state.currencies.find((c) => c.code === code);
const symOf = (code) => curOf(code)?.symbol || code;
const rateOf = (code) => { if (code === BASE) return 1; if (code === GEN) return null; const r = rates.rates[code]; return typeof r === "number" && r > 0 ? r : null; };
const baseOf = (r) => { if (r.currencyCode === GEN) return null; const b = toNum(r.baseAmount); return b !== null ? b : (r.currencyCode === BASE ? r.amount : null); };
const dispCode = () => { const c = state.currencies.find((x) => x.id === state.settings.defaultCurrencyId)?.code || BASE; return rateOf(c) ? c : BASE; };
const fmtBase = (b) => symOf(dispCode()) + fmtNum(b * rateOf(dispCode()));
const fmtBaseNum = (b) => fmtNum(b * rateOf(dispCode()));
const fmtRec = (r) => (r.currencySymbol || r.currencyCode) + fmtNum(r.amount);

/* ===== Queries / stats ===== */
const catOf = (id) => state.categories.find((c) => c.id === id);
const sortedCats = (kind, incArchived) => state.categories.filter((c) => (incArchived || !c.archived) && (!kind || c.kind === kind)).slice().sort((a, b) => a.order - b.order);
const activeTags = (cat) => (cat ? cat.tags.filter((t) => !t.archived).slice().sort((a, b) => a.order - b.order) : []);
const isHiddenInc = (r) => state.settings.hideIncome && r.type === "income" && !r.isRefund;
const shownRecords = () => state.records;
function sumRecords(list) {
  let inc = 0, exp = 0, ref = 0, unc = 0;
  for (const r of list) {
    if (r.currencyCode === GEN) continue;
    const b = baseOf(r); if (b === null) { unc++; continue; }
    if (r.isRefund) ref += b; else if (r.type === "income") inc += b; else exp += b;
  }
  return { inc, exp, ref, unc, net: Math.max(0, exp - ref) };
}
const inPeriod = (r, scope, mo) => scope === "all" || r.date.startsWith(scope === "year" ? mo.y + "-" : `${mo.y}-${pad(mo.m)}`);
const periodRecords = (scope, mo, list) => (list || shownRecords()).filter((r) => inPeriod(r, scope, mo));
function streakDays() {
  const days = new Set(state.records.map((r) => r.date)); let d = todayStr(); if (!days.has(d)) d = addDays(d, -1);
  let n = 0; while (days.has(d)) { n++; d = addDays(d, -1); } return n;
}
function tagUsed(catId, tag) {
  const hit = (r) => r.categoryId === catId && (r.tagId ? r.tagId === tag.id : r.tag === tag.name);
  return state.records.some(hit) || state.recurringRules.some(hit);
}
function catUsed(id) { return state.records.some((r) => r.categoryId === id) || state.recurringRules.some((r) => r.categoryId === id) || state.quickTemplates.some((t) => t.categoryId === id); }

/* ===== Recurring engine (kinds: recurring / subscription / installment · freq: daily / weekly / monthly / yearly) ===== */
const inPaused = (rule, date) => (rule.pausedRanges || []).some((p) => p && p.from <= date && (!p.to || date < p.to));
function occDate(rule, n) {
  const iv = Math.max(1, Math.floor(rule.interval) || 1), sp = parseYMD(rule.startDate);
  if (rule.freq === "daily") return addDays(rule.startDate, n * iv);
  if (rule.freq === "weekly") return addDays(rule.startDate, 7 * n * iv);
  const t = addMonths(sp.y, sp.m, n * iv * (rule.freq === "yearly" ? 12 : 1));
  return ymd(t.y, t.m, Math.min(sp.d, dim(t.y, t.m)));
}
const occKey = (rule, date) => (rule.freq === "monthly" ? mkOf(date) : date);
const occEnded = (rule, n, date) => (rule.endDate && date > rule.endDate) || (rule.kind === "installment" && rule.installmentTotal && n >= rule.installmentTotal);
function ruleFieldsAt(rule, key) {
  const f = { type: rule.type, amount: rule.amount, currencyCode: rule.currencyCode, categoryId: rule.categoryId, tag: rule.tag || "", tagId: rule.tagId || null, note: rule.note || "" };
  (rule.history || []).filter((h) => h && typeof h.from === "string" && h.fields && typeof h.fields === "object" && h.from <= key)
    .sort((a, b) => (a.from < b.from ? -1 : 1)).forEach((h) => Object.assign(f, h.fields));
  const o = (rule.overrides || {})[key]; if (o) Object.assign(f, o);
  return f;
}
function makeRuleRecord(rule, key, date, n) {
  const f = ruleFieldsAt(rule, key), cat = catOf(f.categoryId), rt = rateOf(f.currencyCode), now = new Date().toISOString();
  const tg = cat ? (cat.tags.find((t) => t.id === f.tagId) || cat.tags.find((t) => t.name === f.tag)) : null, tagName = tg ? tg.name : f.tag;
  return { id: makeId("rec"), type: f.type, amount: f.amount, currencyCode: f.currencyCode, currencySymbol: symOf(f.currencyCode), exchangeRate: rt,
    baseAmount: f.currencyCode === BASE ? f.amount : (rt ? f.amount / rt : null), categoryId: f.categoryId, categoryNameSnapshot: cat?.name || "Unassigned",
    tag: tagName, tagNameSnapshot: tagName, tagId: tg ? tg.id : null, date, time: "00:00", note: f.note, photo: "",
    recurringRuleId: rule.id, ruleKey: key, repeatKind: rule.kind, repeatFreq: rule.freq, installmentIndex: n + 1, installmentTotal: rule.installmentTotal || null,
    isRefund: false, originalRecordId: null, createdAt: now, updatedAt: now, ...(rt && f.currencyCode !== BASE && isEstRate(f.currencyCode) ? { rateEst: true } : {}) };
}
/* Idempotent: key = ruleId + occurrence key (generatedMonths). Never generates before start, clamps 29/30/31, endDate inclusive. */
function reconcileRecurring() {
  const today = todayStr(); let changed = false;
  for (const rule of state.recurringRules) {
    if (rule.archived || rule.active === false || !isYMD(rule.startDate)) continue;
    const gen = new Set(rule.generatedMonths || []); let made = 0;
    for (let n = 0; n < 6000 && made < 400; n++) {
      const date = occDate(rule, n);
      if (date > today || occEnded(rule, n, date)) break;
      const key = occKey(rule, date); if (gen.has(key)) continue;
      const ov = (rule.overrides || {})[key];
      if (!inPaused(rule, date) && !(ov && ov.skip)) { state.records.push(makeRuleRecord(rule, key, date, n)); made++; }
      gen.add(key); changed = true;
    }
    rule.generatedMonths = [...gen].sort();
  }
  return changed;
}
function runReconcile() {
  const snap = JSON.stringify(state);
  if (reconcileRecurring()) { if (JSON.stringify(state) !== snap) commit(() => {}); }
}
function nextOcc(rule) {
  if (!isYMD(rule.startDate)) return null;
  const gen = new Set(rule.generatedMonths || []);
  for (let n = 0; n < 6000; n++) {
    const date = occDate(rule, n); if (occEnded(rule, n, date)) return null;
    const key = occKey(rule, date); if (!gen.has(key)) return { n, date, key };
  }
  return null;
}

/* ===== Calculator state machine (+/− and ×/÷ are single toggle keys) ===== */
let calc = { left: "0", op: null, right: "" };
const OPS = { pm: ["+", "−"], md: ["×", "÷"] };
const calcReset = (v) => { calc = { left: v == null ? "0" : String(v), op: null, right: "" }; };
function calcDigit(k) {
  const key = calc.op ? "right" : "left"; let s = calc[key];
  if (k === ".") { if (s.includes(".")) return; s = s === "" ? "0." : s + "."; }
  else { if (s.includes(".") && s.split(".")[1].length >= 2) return; s = s === "0" ? k : s + k; }
  if (s.length > 12) return; calc[key] = s;
}
function calcOperator(group) {
  const g = OPS[group]; if (!g) return;
  if (calc.left === "0" && !calc.op) return;       /* ignore operator as first key */
  if (calc.op && calc.right === "") { calc.op = g.includes(calc.op) ? g[1 - g.indexOf(calc.op)] : g[0]; return; }
  if (calc.op && !calcEval()) return;
  calc.op = g[0];
}
function calcEval() {
  if (!calc.op) return true;
  if (calc.right === "") { calc.op = null; return true; }
  const a = Number(calc.left), b = Number(calc.right); let r;
  if (calc.op === "+") r = a + b; else if (calc.op === "−") r = a - b; else if (calc.op === "×") r = a * b; else { if (b === 0) { toast("Cannot divide by zero"); return false; } r = a / b; }
  if (r < 0) { toast("Amount cannot be negative"); return false; }
  calc = { left: String(round2(r)), op: null, right: "" }; return true;
}
function calcBackspace() {
  if (calc.op) { if (calc.right !== "") calc.right = calc.right.slice(0, -1); else calc.op = null; }
  else calc.left = calc.left.length > 1 ? calc.left.slice(0, -1) : "0";
}
const calcValue = () => Number(calc.op ? (calc.right || calc.left) : calc.left) || 0;

/* ===== UI infrastructure ===== */
let toastTimer = null, swipeGuard = 0, ctxItems = [], sheetItems = [];
const lastDialog = () => [...document.querySelectorAll("dialog[open]")].pop() || null;
const mount = (rootId) => { const r = $(rootId); (lastDialog() || document.body).appendChild(r); return r; };
const openDlg = (id) => { const d = $(id); if (d.open) return; try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } };
const closeDlg = (id) => { const d = $(id); if (d.open) d.close(); };
function toast(msg, ms = 2400) {
  const el = $("toast"); (lastDialog() || document.body).appendChild(el);
  el.textContent = msg; el.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), ms);
}
/* Undo: one-step. Every delete / archive keeps a snapshot of the state before the change; Undo puts it back. */
let undoSnap = null, undoTimer = 0;
function hideUndo() { clearTimeout(undoTimer); undoSnap = null; const el = $("undoBar"); if (el) el.classList.remove("show"); }
function showUndo(msg) { const el = $("undoBar"); (lastDialog() || document.body).appendChild(el); $("undoText").textContent = msg; el.classList.add("show"); clearTimeout(undoTimer); undoTimer = setTimeout(hideUndo, 6500); }
function commitU(msg, fn) { const before = JSON.stringify(state); if (!commit(fn)) return false; undoSnap = before; renderAll(); showUndo(msg); return true; }
function undoLast() {
  if (!undoSnap) return; const snap = undoSnap; hideUndo();
  try { state = normalizeState(JSON.parse(snap)); saveState(); runReconcile(); renderAll(); toast("Restored"); } catch (e) { toast("Could not undo."); }
}
function closeCtx() { $("ctxRoot").innerHTML = ""; ctxItems = []; }
function showCtx(x, y, items) {
  const root = mount("ctxRoot"); ctxItems = items;
  root.innerHTML = `<div class="ctx-menu">${items.map((it, i) => `<button type="button" class="ctx-item${it.danger ? " danger" : ""}" data-ctx="${i}">${esc(it.label)}</button>`).join("")}</div>`;
  const m = root.firstChild, w = m.offsetWidth || 200, h = m.offsetHeight || 150;
  m.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + "px"; m.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + "px";
}
function closeSheet() { $("sheetRoot").innerHTML = ""; sheetItems = []; }
function showSheet(title, items) {
  const root = mount("sheetRoot"); sheetItems = items;
  root.innerHTML = `<div class="sheet-backdrop" data-action="sheet-close"></div><div class="action-sheet"><div class="group">${title ? `<div class="row-hint">${esc(title)}</div>` : ""}${items.map((it, i) =>
    `<button type="button" class="ctx-item${it.danger ? " danger" : ""}" data-sheet="${i}">${esc(it.label)}</button>`).join("")}</div><button type="button" class="ctx-item cancel" data-action="sheet-close">Cancel</button></div>`;
}
function confirmSheet(title, label, run) { showSheet(title, [{ label, danger: true, run }]); }
const lum = (hex) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
function applyTheme() {
  const s = state.settings, b = document.body;
  b.dataset.skin = s.skinColor;
  const dark = s.appearanceMode === "dark" || (s.appearanceMode === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  b.classList.toggle("dark", !!dark);
  ["small", "medium", "large"].forEach((x) => b.classList.toggle("font-" + x, x === s.fontSize));
  ["system", "rounded", "serif", "mono", "script"].forEach((x) => b.classList.toggle("font-" + x, x === s.fontFormat));
  const c = safeColor(s.themeColor), st = document.documentElement.style;
  st.setProperty("--accent", c); st.setProperty("--accent-contrast", lum(c) > 0.55 ? "#111111" : "#ffffff");
}

/* ===== Swipe (left to reveal actions) ===== */
function closeSwipes(except) { document.querySelectorAll(".swipe-content.open").forEach((c) => { if (c !== except) { c.classList.remove("open"); c.style.transform = ""; } }); }
function enableSwipe(box) {
  let st = null;
  box.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".swipe-content"); if (!c || e.target.closest(".row-handle") || (e.pointerType === "mouse" && e.button !== 0)) return;
    const max = c.parentElement.querySelector(".swipe-actions")?.offsetWidth || 0;
    st = { c, x: e.clientX, y: e.clientY, base: c.classList.contains("open") ? -max : 0, max, moved: false, id: e.pointerId, cur: 0 };
  });
  box.addEventListener("pointermove", (e) => {
    if (!st || e.pointerId !== st.id) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.moved) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st = null; return; }
      if (Math.abs(dx) <= 8) return;
      st.moved = true; st.c.classList.add("dragging"); closeSwipes(st.c);
      try { st.c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    st.cur = Math.max(-st.max, Math.min(0, st.base + dx)); st.c.style.transform = `translateX(${st.cur}px)`;
  });
  const end = (e) => {
    if (!st || e.pointerId !== st.id) return; const s = st; st = null; s.c.classList.remove("dragging");
    if (!s.moved) return; swipeGuard = Date.now();
    const open = s.cur < -s.max / 2; s.c.classList.toggle("open", open); s.c.style.transform = open ? `translateX(${-s.max}px)` : "";
  };
  box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
}

/* ===== Drag to reorder (handle mode or immediate mode) ===== */
function startDrag(box, it, e, sel, onDone, needMove) {
  const r = it.getBoundingClientRect(), gx = e.clientX - r.left, gy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY;
  let active = false, moved = false;
  const place = (cx, cy) => { it.style.transform = ""; const b = it.getBoundingClientRect(); it.style.transform = `translate(${cx - gx - b.left}px,${cy - gy - b.top}px)`; };
  const begin = () => { active = true; it.classList.add("dragging"); if (navigator.vibrate) navigator.vibrate(10); };
  if (!needMove) begin();
  const mv = (ev) => {
    if (!active) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) begin(); else return; }
    ev.preventDefault(); place(ev.clientX, ev.clientY);
    for (const s of box.querySelectorAll(sel)) {
      if (s === it) continue; const sr = s.getBoundingClientRect();
      if (ev.clientX >= sr.left && ev.clientX <= sr.right && ev.clientY >= sr.top && ev.clientY <= sr.bottom) {
        if (it.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) s.after(it); else s.before(it);
        moved = true; place(ev.clientX, ev.clientY); break;
      }
    }
    const sc = box.closest(".sub-content");
    if (ev.clientY < 70) (sc || window).scrollBy(0, -12); else if (ev.clientY > window.innerHeight - 70) (sc || window).scrollBy(0, 12);
  };
  const up = () => {
    document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
    if (!active) return; it.classList.remove("dragging"); it.style.transform = ""; swipeGuard = Date.now();
    if (moved) onDone([...box.querySelectorAll(sel)].map((el) => el.dataset.id));
  };
  document.addEventListener("pointermove", mv, { passive: false }); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
}
function makeSortable(box, sel, handle, onDone, immediate) {
  box.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const it = e.target.closest(sel); if (!it || !box.contains(it)) return;
    if (handle) { if (!e.target.closest(handle)) return; e.preventDefault(); startDrag(box, it, e, sel, onDone, false); }
    else if (immediate && immediate()) startDrag(box, it, e, sel, onDone, true);
  });
}
function applyOrder(list, ids) {
  const sorted = list.slice().sort((a, b) => a.order - b.order), full = sorted.map((x) => x.id);
  const slots = full.map((id, i) => (ids.includes(id) ? i : -1)).filter((i) => i >= 0);
  slots.forEach((slot, k) => { full[slot] = ids[k]; });
  full.forEach((id, i) => { const o = list.find((x) => x.id === id); if (o) o.order = i; });
}

/* ===== Unified DatePicker (the only calendar; optional time row + Done) ===== */
const DP = { o: null, y: 2026, m: 1, view: "day", yb: 2020 };
function openDatePicker(o) {
  const p = parseYMD(isYMD(o.value) ? o.value : todayStr());
  Object.assign(DP, { o, y: p.y, m: p.m, view: o.mode === "month" ? "month" : "day", yb: p.y - 4 });
  const wt = o.time !== undefined;
  $("dpHeading").textContent = o.title || (o.mode === "month" ? "Select Month" : "Select Date");
  $("dpClearBtn").classList.toggle("hidden", !o.allowClear); $("dpTimeRow").classList.toggle("hidden", !wt); $("dpDoneBtn").classList.toggle("hidden", !wt);
  if (wt) { $("dpTime").value = o.time || "00:00"; fillWheel(); }
  renderDP(); openDlg("datePickerDialog"); if (wt) setTimeout(() => setWheel($("dpTime").value), 30);
}
const is12 = () => state.settings.timeFormat === "12";
function fmtTime(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); if (!m) return String(t || "");
  if (!is12()) return pad(+m[1]) + ":" + m[2];
  const h = +m[1]; return (h % 12 || 12) + ":" + m[2] + " " + (h < 12 ? "AM" : "PM");
}
let wheelBound = false;
const WREP = 7, WMID = 3; /* looping wheels: items repeated, re-centred after each settle so scrolling never stops at 0 or 23 */
const wheelN = (id) => (id === "whM" ? 60 : id === "whP" ? 2 : is12() ? 12 : 24);
const wheelIdx = (id) => { const n = wheelN(id); return ((Math.round($(id).scrollTop / 36) % n) + n) % n; };
function readWheel() {
  const m = wheelIdx("whM"); let h;
  if (is12()) { const hh = wheelIdx("whH") + 1, pm = wheelIdx("whP") === 1; h = (hh % 12) + (pm ? 12 : 0); } else h = wheelIdx("whH");
  $("dpTime").value = pad(h) + ":" + pad(m);
}
function recenter(id) { if (id === "whP") return; const n = wheelN(id), raw = Math.round($(id).scrollTop / 36); if (raw < n * 2 || raw >= n * (WMID + 1)) $(id).scrollTop = (n * WMID + wheelIdx(id)) * 36; }
function fillWheel() {
  const f = is12() ? "12" : "24"; $("wheel").classList.toggle("w12", f === "12");
  if ($("wheel").dataset.f !== f) {
    $("wheel").dataset.f = f;
    const lab = (id, n, fn) => { $(id).innerHTML = Array.from({ length: n * WREP }, (_, i) => `<div>${fn(i % n)}</div>`).join(""); };
    lab("whH", wheelN("whH"), (i) => (f === "12" ? String(i + 1) : pad(i))); lab("whM", 60, pad); $("whP").innerHTML = "<div>AM</div><div>PM</div>";
  }
  if (wheelBound) return; wheelBound = true; const tm = {};
  ["whH", "whM", "whP"].forEach((id) => $(id).addEventListener("scroll", () => { clearTimeout(tm[id]); tm[id] = setTimeout(() => { recenter(id); readWheel(); }, 90); }));
}
function setWheel(v) {
  const [h, m] = String(v || "00:00").split(":").map(Number), hh = h || 0;
  $("whH").scrollTop = (wheelN("whH") * WMID + (is12() ? ((hh % 12) || 12) - 1 : hh)) * 36; $("whM").scrollTop = (60 * WMID + (m || 0)) * 36; $("whP").scrollTop = hh >= 12 ? 36 : 0;
}

function renderDP() {
  const { y, m, view, o } = DP, sel = isYMD(o.value) ? parseYMD(o.value) : null, today = todayStr();
  $("dpDayView").classList.toggle("hidden", view !== "day"); $("dpMonthGrid").classList.toggle("hidden", view !== "month"); $("dpYearGrid").classList.toggle("hidden", view !== "year");
  if (view === "day") {
    $("dpTitle").textContent = monthLabel(y, m);
    const first = new Date(y, m - 1, 1).getDay(), days = dim(y, m), has = new Set(state.records.filter((r) => mkOf(r.date) === `${y}-${pad(m)}`).map((r) => r.date));
    let h = ""; for (let i = 0; i < first; i++) h += `<span></span>`;
    for (let d = 1; d <= days; d++) {
      const ds = ymd(y, m, d), off = (o.min && ds < o.min) || (o.max && ds > o.max);
      h += `<button type="button" class="dp-day${ds === o.value ? " selected" : ""}${ds === today ? " today" : ""}${has.has(ds) ? " has-data" : ""}${off ? " muted" : ""}" data-dp-day="${ds}"${off ? " disabled" : ""}>${d}</button>`;
    }
    $("dpGrid").innerHTML = h;
  } else if (view === "month") {
    $("dpTitle").textContent = String(y);
    $("dpMonthGrid").innerHTML = MONTHS.map((n, i) => `<button type="button" class="dp-cell${sel && sel.y === y && sel.m === i + 1 ? " selected" : ""}" data-dp-month="${i + 1}">${n.slice(0, 3)}</button>`).join("");
  } else {
    $("dpTitle").textContent = `${DP.yb} – ${DP.yb + 11}`;
    $("dpYearGrid").innerHTML = Array.from({ length: 12 }, (_, i) => DP.yb + i).map((yy) => `<button type="button" class="dp-cell${sel && sel.y === yy ? " selected" : ""}" data-dp-year="${yy}">${yy}</button>`).join("");
  }
}
function dpFinish(v, t) { closeDlg("datePickerDialog"); const cb = DP.o && DP.o.onSelect; if (cb) cb(v, t); }
function dpPick(ds) { if (DP.o.time !== undefined) { DP.o.value = ds; renderDP(); } else dpFinish(ds); }
function dpNav(k) {
  if (DP.view === "day") { const n = addMonths(DP.y, DP.m, k); DP.y = n.y; DP.m = n.m; } else if (DP.view === "month") DP.y += k; else DP.yb += 12 * k;
  renderDP();
}

/* ===== Rendering ===== */
function renderAll() {
  if (!state) return;
  applyTheme(); renderBanners(); renderAvatar(); renderHome(); renderDetails(); renderStats(); renderProperty(); renderSettings(); $("protectSelect").value = prot() ? "on" : "off";
  if (ui.pages.includes("asset")) renderAssetPage();
  if (ui.pages.includes("profile")) renderSecurity();
  if (ui.pages.includes("categories")) renderCategoriesPage();
  if (ui.pages.includes("categoryEdit")) renderCategoryEdit();
  if (ui.pages.includes("recurring")) renderRecurringPage();
  if (ui.pages.includes("currencies")) renderCurrenciesPage();
  if (ui.pages.includes("templates")) renderTemplatesPage();
  if (ui.pages.includes("quarantine")) renderQuarantine();
}
function renderBanners() {
  $("recoveryBanner").classList.toggle("hidden", !recoveryMode);
  const n = state.records.filter((r) => r.currencyCode !== GEN && baseOf(r) === null).length;
  const staleRates = rates.source === "builtin" || (rates.fetchedAt && Date.now() - rates.fetchedAt > 3 * DAY_MS);
  const hideRates = Number(lsGet(RATE_HIDE_KEY)) > Date.now() - DAY_MS;
  $("ratesBanner").classList.toggle("hidden", !staleRates || hideRates);
  if (staleRates) { $("ratesBannerText").textContent = rates.source === "builtin" ? "Live exchange rates could not be loaded. Using built-in estimates; records will be corrected automatically once live rates arrive." : `Exchange rates are out of date (last update ${rates.date}).`;
    $("ratesReport").href = "mailto:rek9090@gmail.com?subject=" + encodeURIComponent("My Ledger: exchange rate source problem") + "&body=" + encodeURIComponent(`Rates could not be refreshed.\nLast update: ${rates.date} (${rates.source})\nApp v${APP_VERSION}\n${navigator.userAgent}`); }
  $("unconvertedBanner").classList.toggle("hidden", n === 0 || ui.hideUnconv);
  const every = BACKUP_DAYS[state.settings.backupEvery], last = state.settings.lastBackupAt ? Date.parse(state.settings.lastBackupAt) : NaN, age = Number.isFinite(last) ? Math.floor((Date.now() - last) / DAY_MS) : null;
  const due = !!every && state.records.length > 0 && (age === null || age >= every) && !(Number(lsGet(BACKUP_SNOOZE_KEY)) > Date.now() - DAY_MS);
  $("backupBanner").classList.toggle("hidden", !due);
  if (due) $("backupBannerText").textContent = age === null ? "You have not backed up your records yet." : `Last backup was ${age} day${age === 1 ? "" : "s"} ago.`;
  if (n) $("unconvertedText").textContent = `${n} record(s) are waiting for an exchange rate. They are saved and will be converted automatically when online.`;
}
function renderAvatar() {
  const s = state.settings, has = typeof s.userAvatar === "string" && s.userAvatar.startsWith("data:image/"), ch = (s.userName || "A").trim().charAt(0).toUpperCase() || "A";
  [["avatarImg", "avatarFallback"], ["profileAvatarBig", "profileAvatarFallback"]].forEach(([i, f]) => {
    const im = $(i); if (has) im.src = s.userAvatar; im.classList.toggle("hidden", !has); $(f).classList.toggle("hidden", has); $(f).textContent = ch;
  });
  $("profileName").textContent = s.userName || "User";
}
const eyeSync = () => ["homeEye", "detailsEye"].forEach((id) => { $(id).classList.toggle("off", !!state.settings.hideIncome); $(id).setAttribute("aria-pressed", String(!!state.settings.hideIncome)); });
const moOf = (scope, key) => ui[key];
const periodLabel = (scope, mo) => (scope === "all" ? "All time" : scope === "year" ? String(mo.y) : monthLabel(mo.y, mo.m));
const setSeg = (id, attr, val) => document.querySelectorAll(`#${id} .segment`).forEach((b) => b.classList.toggle("active", b.dataset[attr] === val));

function renderHome() {
  const s = state.settings, sc = ui.homeScope, mo = ui.homeMonth, recs = periodRecords(sc, mo), tot = sumRecords(recs), hide = s.hideIncome;
  $("homeLabel").textContent = periodLabel(sc, mo); setSeg("homeScope", "scope", sc); eyeSync();
  $("homeExpense").textContent = fmtBase(tot.net); $("homeIncome").textContent = hide ? MASK : fmtBase(tot.inc);
  const kx = rateOf(dispCode()) || 1, budget = (toNum(s.monthlyBudget) || 0) * (sc === "year" ? 12 : 1), pct = budget > 0 ? Math.round((tot.net * kx / budget) * 100) : 0, fill = $("homeBudgetFill");
  fill.style.width = Math.min(100, pct) + "%"; fill.className = "budget-bar-fill" + (pct > 100 ? " over" : pct >= 80 ? " warn" : "");
  const tpls = state.quickTemplates.slice(0, 6);
  $("quickTemplates").innerHTML = tpls.map((t) => `<button type="button" class="template-btn" data-action="use-template" data-id="${esc(t.id)}"><span class="t-icon">${esc(catOf(t.categoryId)?.icon || "⚡")}</span><span class="t-label">${esc(t.label)}</span></button>`).join("") +
    (tpls.length < 6 ? `<button type="button" class="template-btn template-add-btn" data-action="add-template" aria-label="Add template"><span class="t-label">+ Template</span></button>` : "");
  $("homeEditDoneBtn").classList.toggle("hidden", !ui.homeEdit);
  ["expense", "income"].forEach((g) => {
    const open = !!s.homeExpanded[g];
    $(g + "Group").classList.toggle("open", open); $(g + "Grid").classList.toggle("hidden", !open);
    $(g + "Group").querySelector("[data-group]").setAttribute("aria-expanded", String(open));
    const grid = $(g + "Grid"); grid.classList.toggle("edit-mode", ui.homeEdit);
    grid.innerHTML = sortedCats(g).map((c) => {
      const t = sumRecords(recs.filter((r) => r.categoryId === c.id)), v = g === "expense" ? t.net : t.inc, col = safeColor(c.color);
      return `<button type="button" class="category-card" data-action="cat-tap" data-id="${esc(c.id)}"${ui.homeEdit ? ' style="touch-action:none"' : ""}><span class="category-icon" style="background:${col}33">${esc(c.icon)}</span><span class="category-name">${esc(c.name)}</span><span class="category-total">${g === "income" && hide ? MASK : fmtBase(v)}</span></button>`;
    }).join("") || `<p class="muted">No ${g} categories. Add one in Settings → Categories.</p>`;
  });
}

function filteredRecords(ignoreType) {
  let list = shownRecords(); const rangeOk = !(ui.from && ui.to && ui.from > ui.to);
  if ((ui.from || ui.to) && rangeOk) list = list.filter((r) => (!ui.from || r.date >= ui.from) && (!ui.to || r.date <= ui.to));
  else if (!ui.search.trim() && !ui.fCat && !ui.fTag && !ui.fPhoto && ui.type === "all") list = periodRecords("month", ui.detailsMonth, list); /* search / category / type filters look through all records unless a date range is set */ /* searching looks through all records unless a date range is set */
  if (ui.fPhoto) list = list.filter((r) => (ui.fPhoto === "with") === !!r.photo);
  if (ui.fCat) list = list.filter((r) => r.categoryId === ui.fCat);
  if (ui.fTag) list = list.filter((r) => r.tagId === ui.fTag || (!r.tagId && r.tag === (catOf(ui.fCat)?.tags.find((t) => t.id === ui.fTag)?.name)));
  const q = ui.search.trim().toLowerCase();
  if (q) list = list.filter((r) => [r.note, r.categoryNameSnapshot, catOf(r.categoryId)?.name, r.tag, isHiddenInc(r) ? "" : String(r.amount)].some((v) => String(v ?? "").toLowerCase().includes(q)));
  if (!ignoreType && ui.type !== "all") list = list.filter((r) => ui.type === "refund" ? r.isRefund : (r.type === ui.type && !r.isRefund));
  return list;
}
function repeatBadge(r) {
  if (r.isReimb) return { t: "Reimb.", c: "b-refund" };
  if (r.isRefund) return { t: "Refund", c: "b-refund" };
  let kind = r.repeatKind, freq = r.repeatFreq;
  if (!kind && r.recurringRuleId) { const ru = state.recurringRules.find((x) => x.id === r.recurringRuleId); kind = ru ? ru.kind : "recurring"; freq = ru ? ru.freq : "monthly"; }
  if (!kind) return null;
  if (kind === "subscription") return { t: "Subscription", c: "b-subscription" };
  if (kind === "installment") return { t: `Installment ${r.installmentIndex || "?"}/${r.installmentTotal || "?"}`, c: "b-installment" };
  return { t: FREQ_LABEL[freq] || "Monthly", c: "b-recurring" };
}
function recordRow(r) {
  const cat = catOf(r.categoryId), col = safeColor(cat?.color), cls = r.isRefund ? "refund-amount" : r.type === "income" ? "income-amount" : "expense-amount";
  const sign = r.type === "income" && !r.isRefund ? "+" : r.isRefund ? "↩" : "−", b = baseOf(r);
  const foreign = r.currencyCode !== GEN && r.currencyCode !== dispCode() && b !== null; /* foreign records show the base-currency amount on top, the original smaller below */
  const conv = r.currencyCode === GEN ? `<span class="record-tag">Not counted</span>` : r.currencyCode === dispCode() ? "" : (b === null ? `<span class="flag-badge">No rate</span>` : `<span class="record-tag">${esc(fmtRec(r))}</span>`);
  const btns = [`<button type="button" class="swipe-btn edit" data-action="rec-edit" data-id="${esc(r.id)}">Edit</button>`];
  if (r.type === "expense" && !r.isRefund) btns.push(`<button type="button" class="swipe-btn refund" data-action="rec-refund" data-id="${esc(r.id)}">Payback</button>`);
  btns.push(`<button type="button" class="swipe-btn copy" data-action="rec-copy" data-id="${esc(r.id)}">Copy</button>`, `<button type="button" class="swipe-btn delete" data-action="rec-delete" data-id="${esc(r.id)}">Delete</button>`);
  const bd = repeatBadge(r), head = r.categoryNameSnapshot + (r.tagNameSnapshot ? " - " + r.tagNameSnapshot : "");
  return `<div class="swipe-container"><div class="swipe-actions">${btns.join("")}</div><div class="swipe-content" data-action="open-detail" data-id="${esc(r.id)}">` +
    `<span class="record-icon" style="background:${col}33">${esc(cat?.icon || "🏷️")}</span><div class="record-main"><div class="record-title"><span class="t-text">${esc(head)}</span>${r.photo ? `<span class="clip-ico" aria-label="Has attachment">📎</span>` : ""}${bd ? `<span class="flag-badge ${bd.c}">${esc(bd.t)}</span>` : ""}</div>` +
    `<div class="record-subtitle">${r.note ? esc(r.note) + " · " : ""}${esc(fmtTime(r.time))}</div></div>` +
    `<div class="record-side"><span class="record-amount ${cls}">${isHiddenInc(r) ? MASK : sign + esc(foreign ? fmtBase(b) : fmtRec(r))}</span>${isHiddenInc(r) ? "" : conv}</div></div></div>`;
}
function renderDetails() {
  const mo = ui.detailsMonth, hide = state.settings.hideIncome; $("detailsLabel").textContent = (ui.search.trim() || ui.fCat || ui.fTag || ui.fPhoto || ui.type !== "all") && !(ui.from || ui.to) ? "All records" : monthLabel(mo.y, mo.m); eyeSync();
  setSeg("viewSeg", "view", ui.view); $("calendarView").classList.toggle("hidden", ui.view !== "calendar"); $("listView").classList.toggle("hidden", ui.view !== "list");
  const s = sumRecords(ui.view === "calendar" ? periodRecords("month", mo) : filteredRecords(true));
  $("monthIncome").textContent = hide ? MASK : fmtBase(s.inc); $("monthExpense").textContent = fmtBase(s.net);
  const bal = s.inc - s.net, be = $("monthBalance"); be.textContent = hide ? MASK : fmtBase(bal); be.className = "summary-value " + (hide ? "" : bal < 0 ? "negative" : "positive");
  if (ui.view === "calendar") { renderCalendar(mo); return; }
  const fc = $("filterCategory"); fc.innerHTML = `<option value="">All</option>` + sortedCats(null, true).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(""); fc.value = ui.fCat;
  const cat = catOf(ui.fCat), ft = $("filterTag");
  ft.innerHTML = `<option value="">All</option>` + (cat ? cat.tags.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("") : ""); ft.value = ui.fTag; ft.disabled = !cat;
  $("filterFromBtn").textContent = ui.from ? fmtDate(ui.from) : "Any"; $("filterToBtn").textContent = ui.to ? fmtDate(ui.to) : "Any";
  const bad = ui.from && ui.to && ui.from > ui.to; $("filterError").classList.toggle("hidden", !bad); if (bad) $("filterError").textContent = "From date must not be after To date.";
  document.querySelectorAll("#typeChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.type === ui.type));
  $("filterPhoto").value = ui.fPhoto;
  $("filterToggleBtn").textContent = ui.from || ui.to || ui.fCat || ui.fTag || ui.fPhoto ? "Filter •" : "Filter";
  const list = filteredRecords(false).sort((a, b) => (a.date === b.date ? (a.time < b.time ? 1 : -1) : a.date < b.date ? 1 : -1));
  let h = "", last = "";
  list.forEach((r) => { if (r.date !== last) { last = r.date; h += `<div class="record-day-heading" data-day="${esc(r.date)}">${esc(fmtDate(r.date))}</div>`; } h += recordRow(r); });
  $("recordList").innerHTML = h || `<div class="empty-state">No records</div>`;
}
function renderCalendar(mo) {
  const recs = periodRecords("month", mo), days = dim(mo.y, mo.m), first = new Date(mo.y, mo.m - 1, 1).getDay(), today = todayStr(), by = {};
  recs.forEach((r) => { const t = (by[r.date] = by[r.date] || []); t.push(r); });
  let h = ""; for (let i = 0; i < first; i++) h += `<span class="cal-day empty"></span>`;
  for (let d = 1; d <= days; d++) {
    const ds = ymd(mo.y, mo.m, d), s = sumRecords(by[ds] || []), exp = s.net;
    h += `<button type="button" class="cal-day${ds === today ? " today" : ""}" data-action="cal-day" data-date="${ds}"><span class="n">${d}</span>${calAmts(s.inc > 0 ? (state.settings.hideIncome ? ["•••", ""] : calParts(s.inc)) : ["", ""], exp > 0 ? calParts(exp) : ["", ""])}</button>`;
  }
  $("calGrid").innerHTML = h;
}
function jumpToDay(ds) {
  const p = parseYMD(ds); ui.detailsMonth = { y: p.y, m: p.m }; ui.from = ui.to = ""; ui.type = "all"; ui.fCat = ui.fTag = ""; ui.search = ""; $("searchInput").value = ""; ui.view = "list"; renderAll();
  const el = document.querySelector(`.record-day-heading[data-day="${ds}"]`);
  if (!el) return toast("No records on this day");
  if (el.scrollIntoView) el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1600);
}

function bars(vals, labels, colors) {
  const n = labels.length, w = 300, bw = Math.max(3, Math.floor(w / n) - 3), mx = Math.max(1, ...vals.flat()), k = vals.length, sw = Math.max(2, Math.floor(bw / k) - 2);
  let h = `<svg viewBox="0 0 ${w} 120" width="100%" role="img" aria-label="Chart">`;
  labels.forEach((l, i) => {
    vals.forEach((series, j) => { const bh = Math.round((series[i] / mx) * 88), x = i * (w / n) + 2 + j * sw; h += `<rect x="${x.toFixed(1)}" y="${100 - bh}" width="${sw - 1}" height="${bh}" rx="2" fill="${colors[j]}"/>`; });
    if (l !== "") h += `<text x="${(i * (w / n) + (w / n) / 2).toFixed(1)}" y="115" text-anchor="middle" font-size="8" fill="var(--muted)">${l}</text>`;
  });
  return h + "</svg>";
}
function renderStats() {
  const sc = ui.statsScope, mo = ui.statsMonth, hide = state.settings.hideIncome, recs = periodRecords(sc, mo), tot = sumRecords(recs), isY = sc === "year", isA = sc === "all";
  document.querySelectorAll("#page-stats .period-bar .icon-button").forEach((b) => { b.style.visibility = isA ? "hidden" : ""; });
  $("statsLabel").textContent = periodLabel(sc, mo); setSeg("statsScope", "scope", sc);
  const kx = rateOf(dispCode()) || 1, used = tot.net * kx, firstD = state.records.map((r) => r.date).sort()[0], nowD = new Date(), spanM = firstD ? Math.max(1, (nowD.getFullYear() - +firstD.slice(0, 4)) * 12 + nowD.getMonth() + 1 - +firstD.slice(5, 7) + 1) : 1, budget = (toNum(state.settings.monthlyBudget) || 0) * (isA ? spanM : isY ? 12 : 1), pct = budget > 0 ? Math.round((used / budget) * 100) : 0, left = budget - used;
  $("budgetCard").querySelector(".eyebrow").textContent = isA ? `Budget (monthly × ${spanM})` : isY ? "Yearly Budget (monthly × 12)" : "Monthly Budget";
  $("budgetUsed").textContent = fmtNum(used); $("budgetTotal").textContent = budget > 0 ? fmtNum(budget) : "Set budget";
  const fill = $("budgetBarFill"); fill.style.width = Math.min(100, pct) + "%"; fill.className = "budget-bar-fill" + (pct > 100 ? " over" : pct >= 80 ? " warn" : "");
  $("budgetPercent").textContent = budget > 0 ? `${pct}% Used` : "Tap the amount to set a budget";
  const bl = $("budgetLeft"); bl.className = "budget-left" + (left < 0 ? " over" : ""); bl.textContent = budget > 0 ? (left < 0 ? `Over by ${fmtNum(-left)}` : `${fmtNum(left)} Left`) : "";
  const now = new Date(), cur = isY ? mo.y === now.getFullYear() : (mo.y === now.getFullYear() && mo.m === now.getMonth() + 1);
  const total = isY ? ((mo.y % 4 === 0 && mo.y % 100 !== 0) || mo.y % 400 === 0 ? 366 : 365) : dim(mo.y, mo.m);
  const dayN = isA ? (firstD ? Math.floor((new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()) - new Date(+firstD.slice(0, 4), +firstD.slice(5, 7) - 1, +firstD.slice(8, 10))) / 864e5) + 1 : 1) : cur ? (isY ? Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(mo.y, 0, 1)) / 864e5) + 1 : now.getDate()) : total;
  { const n = streakDays(); $("kpiStreak").textContent = `Streak ${n} ${n === 1 ? "day" : "days"}`; } $("kpiRecords").textContent = `${recs.length} / ${state.records.length}`; $("kpiRecLabel").textContent = isA ? "All time" : (isY ? "Year" : "Month") + " / All records"; $("kpiAvg").textContent = fmtBaseNum(tot.net / Math.max(1, dayN));
  const net = tot.inc - tot.net, kn = $("kpiNet"); kn.textContent = hide ? MASK : fmtBaseNum(net); kn.className = hide ? "" : net < 0 ? "negative" : "positive";
  const by = {}; recs.forEach((r) => { if (r.type !== "expense" || r.isRefund || r.currencyCode === GEN) return; const b = baseOf(r); if (b === null) return; const k = r.categoryId || r.categoryNameSnapshot; (by[k] = by[k] || { name: r.categoryNameSnapshot, col: catOf(r.categoryId)?.color, v: 0 }).v += b; });
  const rows = Object.values(by).sort((a, b) => b.v - a.v), sum = rows.reduce((s, x) => s + x.v, 0);
  $("statsCategory").innerHTML = rows.map((x) => `<div class="mb"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${esc(x.name)}</span><b>${esc(fmtBase(x.v))} · ${Math.round((x.v / sum) * 100)}%</b></div><div class="budget-bar" style="margin:4px 0 0"><div class="budget-bar-fill" style="width:${((x.v / sum) * 100).toFixed(1)}%;background:${safeColor(x.col)}"></div></div></div>`).join("") || `<div class="empty-state">No spending in this period</div>`;
  {
    const k = rateOf(dispCode()) || 1, all = shownRecords(), e = [], inc = [], labels = [];
    if (!isY && !isA) for (let m = 1; m <= 12; m++) { const s = sumRecords(periodRecords("month", { y: mo.y, m }, all)); e.push(s.net * k); inc.push(s.inc * k); labels.push(MONTHS[m - 1].slice(0, 3)); }
    else for (let y = (isA ? nowD.getFullYear() : mo.y) - 4; y <= (isA ? nowD.getFullYear() : mo.y); y++) { const s = sumRecords(periodRecords("year", { y, m: 1 }, all)); e.push(s.net * k); inc.push(s.inc * k); labels.push(String(y)); }
    const un = isY || isA ? "Yearly" : "Monthly"; $("statsTrendTitle").textContent = hide ? un + " Spending" : un + " Income vs Expense";
    $("statsTrend").innerHTML = bars(hide ? [e] : [inc, e], labels, hide ? ["var(--accent)"] : ["var(--positive)", "var(--negative)"]);
  }
}
function renderSwatches(id, colors, selected) {
  $(id).innerHTML = colors.map((c) => { const v = Array.isArray(c) ? c[0] : c, col = Array.isArray(c) ? c[1] : c;
    return `<button type="button" class="swatch${String(v).toLowerCase() === String(selected).toLowerCase() ? " selected" : ""}" style="background:${col}" data-value="${esc(v)}" aria-label="${esc(v)}"></button>`; }).join("");
}
function renderSettings() {
  const s = state.settings;
  $("appearanceMode").value = s.appearanceMode === "system" ? "auto" : s.appearanceMode; $("fontSizeSelect").value = s.fontSize; $("fontFormatSelect").value = s.fontFormat; $("backupEverySelect").value = s.backupEvery in BACKUP_DAYS ? s.backupEvery : "off"; $("backupStatus").textContent = s.lastBackupAt && Number.isFinite(Date.parse(s.lastBackupAt)) ? (() => { const d = new Date(s.lastBackupAt); return "Last backup " + fmtDate(ymd(d.getFullYear(), d.getMonth() + 1, d.getDate())) + " " + fmtTime(pad(d.getHours()) + ":" + pad(d.getMinutes())); })() : "Never backed up"; $("backupBody").classList.toggle("hidden", !ui.backupOpen); $("backupHead").setAttribute("aria-expanded", String(!!ui.backupOpen));
  $("dateFormatSelect").value = s.dateFormat; $("timeFormatSelect").value = s.timeFormat === "12" ? "12" : "24";
  renderSwatches("accentSwatches", ACCENTS, s.themeColor); renderSwatches("skinCool", SKINS_COOL, s.skinColor); renderSwatches("skinWarm", SKINS_WARM, s.skinColor);
  $("accentPreview").style.background = safeColor(s.themeColor); $("skinPreview").style.background = (SKINS.find((k) => k[0] === s.skinColor) || SKINS[0])[1];
  $("profileSummary").textContent = [s.userName, s.userId && "@" + s.userId].filter(Boolean).join(" · "); $("quarantineCount").textContent = state.quarantine.length ? `${state.quarantine.length} item(s)` : "None";
  $("cloudStatus").textContent = !cloud.col ? "Not available in this view" : cloud.last ? "Last synced " + cloud.last.slice(0, 16).replace("T", " ") : "Waiting for first save";
  $("versionLabel").textContent = `My Ledger v${APP_VERSION}`; try { if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { $("versionLabel").textContent = `My Ledger v${APP_VERSION} · ${state.records.length} records · storage ${p ? "protected" : "standard"}`; }); } catch (e) { /* ignore */ }
}
function renderSecurity() {
  const lk = state.settings.lock; $("lockToggle").checked = lk.enabled; $("lockState").textContent = lk.enabled ? "On · PIN required on launch" : "Off"; $("changePinRow").classList.toggle("hidden", !lk.enabled); $("bioRow").classList.toggle("hidden", !lk.enabled); $("bioToggle").checked = !!lk.bio; $("bioState").textContent = lk.bio ? "On · unlock with Face ID" : bioSupported() ? "Off" : "Not available in this browser";
}

/* ----- Categories page ----- */
function renderCategoriesPage() {
  $("categoriesEditBtn").textContent = ui.catEdit ? "Done" : "Edit"; setSeg("categoriesSegment", "filter", ui.catFilter);
  const list = sortedCats(null, true).filter((c) => (ui.catFilter === "archived" ? c.archived : !c.archived && c.kind === ui.catFilter));
  $("categoriesList").innerHTML = list.map((c) => `<div class="row${c.archived ? " archived" : ""}" data-id="${esc(c.id)}" data-action="edit-category">` +
    (ui.catEdit && !c.archived ? `<button type="button" class="row-minus" data-action="cat-minus" data-id="${esc(c.id)}" aria-label="Delete">−</button>` : "") +
    `<span class="row-icon" style="background:${safeColor(c.color)}33">${esc(c.icon)}</span><span class="row-label">${esc(c.name)}<small>${c.tags.filter((t) => !t.archived).length} subcategories${c.archived ? " · Archived · " + c.kind : ""}</small></span>` +
    (c.archived ? `<button type="button" class="button button-secondary" data-action="cat-restore" data-id="${esc(c.id)}">Restore</button>` : "") +
    (c.archived ? "" : `<span class="row-handle" aria-label="Reorder">≡</span>`) + `</div>`).join("") || `<p class="row-hint">Nothing here.</p>`;
}
let catDraft = null;
function openCategoryEdit(id) {
  const c = id ? catOf(id) : null;
  catDraft = c ? { ...clone(c), isNew: false } : { id: makeId("cat"), isNew: true, kind: ui.catFilter === "income" ? "income" : "expense", name: "", icon: "🏷️", color: PALETTE[state.categories.length % PALETTE.length], order: state.categories.length, archived: false, tags: [] };
  $("categoryEditTitle").textContent = c ? "Edit Category" : "New Category"; $("categoryDangerGroup").classList.toggle("hidden", !c);
  $("catNameInput").value = catDraft.name; showPage("categoryEdit"); renderCategoryEdit();
}
function renderCategoryEdit() {
  const d = catDraft; if (!d) return;
  setSeg("catKindSeg", "kind", d.kind);
  $("catIconPreview").textContent = d.icon; $("catIconPreview").style.background = safeColor(d.color) + "33"; $("catColorPreview").style.background = safeColor(d.color);
  renderSwatches("catColorSwatches", PALETTE, d.color);
  const act = d.tags.filter((t) => !t.archived).sort((a, b) => a.order - b.order), arc = d.tags.filter((t) => t.archived);
  $("tagList").innerHTML = act.map((t) => `<div class="row" data-id="${esc(t.id)}"><button type="button" class="row-minus" data-action="tag-minus" data-id="${esc(t.id)}" aria-label="Remove">−</button>` +
    `<input class="row-input tag-name" style="text-align:left;color:var(--text)" data-id="${esc(t.id)}" value="${esc(t.name)}" maxlength="12" placeholder="Subcategory name" aria-label="Subcategory name"><span class="row-handle" aria-label="Reorder">≡</span></div>`).join("") +
    arc.map((t) => `<div class="row archived"><span class="row-label">${esc(t.name)}<small>Archived (used by records)</small></span><button type="button" class="button button-secondary" data-action="tag-restore" data-id="${esc(t.id)}">Restore</button></div>`).join("") ||
    `<p class="row-hint">No subcategories yet.</p>`;
}

/* ----- Currencies / templates / recurring / quarantine pages ----- */
function renderCurrenciesPage() {
  $("currencyList").innerHTML = state.currencies.map((c) => { const rt = rateOf(c.code), isDef = c.id === state.settings.defaultCurrencyId;
    const btns = (!c.generic && !isDef ? `<button type="button" class="swipe-btn copy" data-action="currency-default" data-code="${esc(c.code)}">Default</button>` : "") + `<button type="button" class="swipe-btn delete" data-action="currency-delete" data-code="${esc(c.code)}">Delete</button>`;
    return `<div class="swipe-container" data-id="${esc(c.id)}"><div class="swipe-actions">${btns}</div><div class="swipe-content"><span class="record-icon" style="background:var(--surface-soft)">${esc(c.symbol)}</span><div class="record-main"><div class="record-title"><span class="t-text">${esc(c.code)}</span>${isDef ? `<span class="flag-badge b-recurring">Default</span>` : ""}</div><div class="record-subtitle">${c.generic ? "no conversion, not counted in totals" : rt ? "1 SGD = " + rt.toFixed(4) + " " + esc(c.code) : "rate unavailable"}</div></div><span class="row-handle" aria-label="Reorder">≡</span></div></div>`; }).join("") || `<p class="row-hint">No currencies. Tap + to add one.</p>`;
  $("ratesInfo").textContent = rates.source === "builtin" ? `Rates: built-in estimates (${BUILTIN_DATE}) — live rates not loaded yet. Base currency: ${BASE}.` : `Rates updated: ${rates.date} · ${rates.src || "saved copy"}. Refreshes once a day. Base currency: ${BASE}. Rates By Exchange Rate API.`;
}
function renderTemplatesPage() {
  $("templateList").innerHTML = state.quickTemplates.map((t) => `<div class="swipe-container" data-id="${esc(t.id)}"><div class="swipe-actions"><button type="button" class="swipe-btn edit" data-action="edit-template" data-id="${esc(t.id)}">Edit</button><button type="button" class="swipe-btn delete" data-action="tpl-delete" data-id="${esc(t.id)}">Delete</button></div>` +
    `<div class="swipe-content" data-action="edit-template" data-id="${esc(t.id)}"><span class="record-icon" style="background:var(--surface-soft)">${esc(catOf(t.categoryId)?.icon || "⚡")}</span><div class="record-main"><div class="record-title"><span class="t-text">${esc(t.label)}</span></div><div class="record-subtitle">${esc(catOf(t.categoryId)?.name || "No category")}${t.tag ? " - " + esc(t.tag) : ""}${toNum(t.amount) ? " · " + esc(symOf(t.currencyCode) + fmtNum(t.amount)) : ""}</div></div><span class="row-handle" aria-label="Reorder">≡</span></div></div>`).join("") || `<p class="row-hint">No templates yet. The first 6 appear on Home.</p>`;
}
function ruleRow(r) {
  const nx = r.archived ? null : nextOcc(r), f = ruleFieldsAt(r, nx ? nx.key : "9999"), cat = catOf(f.categoryId), sign = f.type === "income" ? "+" : "−";
  const btns = r.archived ? `<button type="button" class="swipe-btn edit" data-action="rule-restore" data-id="${esc(r.id)}">Restore</button><button type="button" class="swipe-btn delete" data-action="rule-delete" data-id="${esc(r.id)}">Delete</button>`
    : `<button type="button" class="swipe-btn edit" data-action="rule-edit" data-id="${esc(r.id)}">Edit</button><button type="button" class="swipe-btn copy" data-action="rule-archive" data-id="${esc(r.id)}">Archive</button>`;
  const every = `${r.kind[0].toUpperCase() + r.kind.slice(1)} · ${r.interval > 1 ? "every " + r.interval + " " + FREQ_UNIT[r.freq] + "s" : FREQ_LABEL[r.freq]}`;
  const prog = r.kind === "installment" ? ` · ${(r.generatedMonths || []).length}/${r.installmentTotal}` : "";
  return `<div class="swipe-container" data-id="${esc(r.id)}"><div class="swipe-actions">${btns}</div><div class="swipe-content" data-action="rule-edit" data-id="${esc(r.id)}">` +
    `<span class="record-icon" style="background:${safeColor(cat?.color)}33">${esc(cat?.icon || "🏷️")}</span><div class="record-main"><div class="record-title"><span class="t-text">${esc(f.note || cat?.name || "Rule")}</span></div>` +
    `<div class="record-subtitle">${esc(every)}${prog} · ${r.archived ? "Archived" : nx ? "next " + esc(fmtDate(nx.date)) : "Ended"}</div></div>` +
    `<div class="record-side"><span class="record-amount ${f.type === "income" ? "income-amount" : "expense-amount"}">${sign}${esc(symOf(f.currencyCode) + fmtNum(f.amount))}</span></div>${r.archived ? "" : `<span class="row-handle" aria-label="Reorder">≡</span>`}</div></div>`;
}
function renderRecurringPage() {
  setSeg("recurringSegment", "filter", ui.ruleFilter);
  const list = state.recurringRules.filter((r) => (ui.ruleFilter === "archived") === !!r.archived).sort((a, b) => a.order - b.order);
  $("recurringList").innerHTML = list.map(ruleRow).join("") || `<div class="empty-state">No ${ui.ruleFilter} rules</div>`;
}
function renderQuarantine() {
  $("quarantineList").innerHTML = state.quarantine.map((q) => `<div class="row"><span class="row-label">${esc(q.reason)}<small>${esc(JSON.stringify(q.raw).slice(0, 140))}</small></span></div>`).join("") || `<p class="row-hint">Nothing quarantined.</p>`;
}

/* ===== Property (assets): Invest / Withdraw (principal or profit) / Loss. Each asset has its own currency; no conversion. Separate from the Ledger and Stats. ===== */
const ASSET_CATS = [{ id: "acat-trading", name: "Trading", icon: "📈", order: 0, archived: false }, { id: "acat-realestate", name: "Real Estate", icon: "🏠", order: 1, archived: false, own: true }, { id: "acat-vehicle", name: "Vehicle", icon: "🚗", order: 2, archived: false, own: true }, { id: "acat-savings", name: "Savings / Deposits", icon: "🏦", order: 3, archived: false }];
const ASSET_ICONS = [["📈", "Trading"], ["🥇", "Gold"], ["💱", "Forex"], ["📊", "Stocks"], ["₿", "Crypto"], ["🛢️", "Oil"], ["🏠", "House"], ["🚗", "Car"], ["🏍️", "Motor"], ["🏢", "Apartment"], ["🏘️", "Property"], ["🏦", "Bank"], ["💵", "Cash"], ["💼", "Other"]];
const arKey = (a) => a.date + " " + a.time;
const acode = (a) => (a && /^[A-Z]{3}$/.test(a.currency || "") ? a.currency : BASE);
const afmt = (code, n) => symOf(code) + fmtNum(n);
const asg = (code, n) => (Math.abs(n) < 0.005 ? "" : n < 0 ? "−" : "+") + afmt(code, Math.abs(n));
const plCls = (v) => (v > 0.004 ? "pos" : v < -0.004 ? "neg" : "");
const assetCat = (a) => state.assetCats.find((c) => c.id === a.catId) || state.assetCats[0];
const OWN_IDS = new Set(["acat-realestate", "acat-vehicle"]);
const catOwn = (c) => !!c && (c.own === true || (c.own === undefined && OWN_IDS.has(c.id)));
const ownable = (a) => catOwn(assetCat(a));
const PURPOSES = [["deposit", "Deposit"], ["instalment", "Instalment"], ["cashback", "Cashback"], ["fee", "Fee"], ["insurance", "Insurance"], ["other", "Other"]];
const PURPOSE_ALL = [...PURPOSES, ["settlement", "Settlement"], ["sale", "Sale"]];
const purposeLabel = (k) => { const p = PURPOSE_ALL.find((x) => x[0] === k); return p ? p[1] : ""; };
const daysBetween = (f, t) => { const p = parseYMD(f), q = parseYMD(t); return Math.round((Date.UTC(q.y, q.m - 1, q.d) - Date.UTC(p.y, p.m - 1, p.d)) / 864e5); };
function ymdDiff(from, to) {
  if (!isYMD(from) || !isYMD(to) || to < from) return { y: 0, m: 0, d: 0 };
  const a = parseYMD(from), b = parseYMD(to); let y = b.y - a.y, m = b.m - a.m, d = b.d - a.d;
  if (d < 0) { m--; const pm = b.m === 1 ? 12 : b.m - 1, py = b.m === 1 ? b.y - 1 : b.y; d += dim(py, pm); }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
}
const durText = (o) => { const p = []; if (o.y) p.push(o.y + "y"); if (o.y || o.m) p.push(o.m + "m"); p.push(o.d + "d"); return p.join(" "); };
function assetStats(asset) {
  const recs = state.assetRecords.filter((x) => x.assetId === asset.id).sort((a, b) => (arKey(a) < arKey(b) ? -1 : arKey(a) > arKey(b) ? 1 : 0));
  let inn = 0, outP = 0, outPr = 0, loss = 0;
  recs.forEach((x) => { if (x.kind === "in") inn += x.amount; else if (x.kind === "loss") loss += x.amount; else if (x.part === "profit") outPr += x.amount; else outP += x.amount; });
  return { recs, code: acode(asset), inn, loss, principal: inn - outP - loss, profit: outPr - loss };
}
/* Owned since defaults to the first Invest date; Sold on is explicit (Sell button / Edit asset) or, for house/car types, the date of the last record once Principal is back to 0. */
function assetLife(a, s) {
  const firstIn = s.recs.find((x) => x.kind === "in");
  const owned = a.owned || (firstIn ? firstIn.date : "");
  let sold = a.sold || "";
  if (!sold && ownable(a) && s.inn > 0 && s.principal <= 0.005 && s.recs.length) sold = s.recs[s.recs.length - 1].date;
  if (sold && owned && sold < owned) sold = "";
  return { owned, sold };
}
const isSoldAsset = (a) => ownable(a) && !!assetLife(a, assetStats(a)).sold;
function buyStats(a, s) {
  const price = a.price || 0; if (!(price > 0)) return null;
  let paid = 0, cb = 0, extra = 0;
  s.recs.forEach((x) => { if (x.kind === "in") { if (x.purpose === "fee" || x.purpose === "insurance" || x.purpose === "other") extra += x.amount; else paid += x.amount; } else if (x.kind === "out" && x.purpose === "cashback") cb += x.amount; });
  return { price, paid, remain: Math.max(0, round2(price - paid)), cb, extra, net: round2(price - cb) };
}
function estValue(a, B, L) {
  if (!B || !a.deprUntil || !isYMD(L.owned) || L.sold || a.deprUntil <= L.owned) return null;
  const total = daysBetween(L.owned, a.deprUntil), el = Math.min(total, Math.max(0, daysBetween(L.owned, todayStr())));
  const res = Math.min(a.residual || 0, B.net), val = round2(res + (B.net - res) * (1 - el / total));
  return { val, dep: round2(val - B.net), until: a.deprUntil };
}
function ownLine(a, s) {
  if (!ownable(a)) return ""; const L = assetLife(a, s); if (!isYMD(L.owned)) return "";
  const t = durText(ymdDiff(L.owned, L.sold || todayStr()));
  return L.sold ? `<div class="own-line sold"><i></i>Sold · ${t}</div>` : `<div class="own-line ok"><i></i>Owned · ${t}</div>`;
}
function curBox(label, m, key, signed, colored) {
  const codes = [...m.keys()].sort(), lines = codes.map((c) => { const v = m.get(c)[key]; return `<b class="${colored ? plCls(v) : ""}">${esc(signed ? asg(c, v) || afmt(c, 0) : afmt(c, v))}</b>`; });
  return `<div class="kpi"><span class="kpi-label">${label}</span>${lines.join("") || `<b>${esc(afmt(BASE, 0))}</b>`}</div>`;
}
const prot = () => state.settings.protectDelete !== false;
const recCount = (a) => state.assetRecords.filter((x) => x.assetId === a.id).length;
const liveAssets = (c) => state.assets.filter((a) => assetCat(a).id === c.id && !a.archived);
const sb = (cls, label, act, id, locked) => `<button type="button" class="swipe-btn ${cls}${locked ? " locked" : ""}" data-action="${act}" data-id="${esc(id)}">${label}${locked ? " 🔒" : ""}</button>`;
function renderProperty() {
  const view = ui.propView, st = new Map(state.assets.map((a) => [a.id, assetStats(a)])), tot = new Map(), arch = new Map();
  const bucket = (m, c) => { if (!m.has(c)) m.set(c, { inn: 0, principal: 0, profit: 0 }); return m.get(c); };
  const isLive = (a) => !a.archived && !assetCat(a).archived;
  /* Top totals = active assets only. Archived assets are left out; their realized Profit / Loss is summed on the Archived tab. */
  state.assets.forEach((a) => { const s = st.get(a.id); if (isLive(a)) { const t = bucket(tot, s.code); t.inn += s.inn; t.principal += s.principal; t.profit += s.profit; } else if (s.recs.length) bucket(arch, s.code).profit += s.profit; });
  [...tot.keys()].forEach((c) => { const t = tot.get(c); if (!t.inn && !t.principal && Math.abs(t.profit) < 0.005) tot.delete(c); });
  [...arch.keys()].forEach((c) => { if (Math.abs(arch.get(c).profit) < 0.005) arch.delete(c); });
  setSeg("propViewSeg", "view", view);
  $("propKpi").innerHTML = curBox("Invested", tot, "inn", false, false) + curBox("Principal", tot, "principal", false, false) + curBox("Profit", tot, "profit", true, true);
  const sum = $("propArchSum"), showSum = view === "archived" && arch.size > 0; sum.classList.toggle("hidden", !showSum);
  sum.innerHTML = showSum ? `<div class="row-hint">Archived result (realized Profit / Loss)</div>` + [...arch.keys()].sort().map((k) => `<div class="arch-line"><span>${esc(k)}</span><b class="${plCls(arch.get(k).profit)}">${esc(asg(k, arch.get(k).profit))}</b></div>`).join("") : "";
  const cats = state.assetCats.slice().sort((a, b) => a.order - b.order), out = [];
  cats.forEach((c) => {
    const all = state.assets.filter((a) => assetCat(a).id === c.id).sort((a, b) => a.order - b.order);
    const rows = view === "active" ? (c.archived ? [] : all.filter((a) => !a.archived)) : (c.archived ? all : all.filter((a) => a.archived));
    if (view === "archived" && !rows.length && !c.archived) return;
    if (view === "active" && c.archived) return;
    const g = new Map(); all.forEach((a) => { if ((view === "active") !== isLive(a)) return; const s = st.get(a.id), t = bucket(g, s.code); t.principal += s.principal; t.profit += s.profit; });
    const hideZ = c.id === "acat-vehicle", has = (t) => Math.abs(t.profit) >= 0.005;
    const keys = [...g.keys()].sort().filter((k) => g.get(k).principal || has(g.get(k)));
    const anyP = !hideZ || keys.some((k) => has(g.get(k)));
    const gl = keys.map((k) => { const t = g.get(k); return `<div>${esc(afmt(k, t.principal))}${!hideZ || has(t) ? ` · <b class="${plCls(t.profit)}">${esc(asg(k, t.profit) || afmt(k, 0))}</b>` : ""}</div>`; }).join("");
    const live = liveAssets(c).length, open = !!ui.propOpen[view + c.id];
    const act = view === "active" ? sb("edit", "Edit", "cat-edit", c.id) + sb("copy", "Archive", "cat-archive", c.id, live > 0) + sb("delete", "Delete", "cat-delete", c.id, prot() || live > 0)
      : (c.archived ? sb("edit", "Restore", "cat-restore", c.id) + sb("delete", "Delete", "cat-purge", c.id, prot() || all.length > 0) : "");
    const head = `<div class="swipe-container"><div class="swipe-actions">${act}</div><div class="swipe-content group-head" data-action="prop-toggle" data-id="${esc(c.id)}"><div class="a-main"><span class="a-title">${esc(c.icon)} ${esc(c.name)}</span></div><div class="a-side-inline">${gl ? `<div class="gh-cap">${anyP ? "Principal · Profit" : "Principal"}</div>${gl}` : ""}</div><span class="chev">${open ? "⌄" : "›"}</span></div></div>`;
    const body = open ? rows.map((a) => { const s = st.get(a.id), p = s.profit, n = recCount(a), L = assetLife(a, s), sold = ownable(a) && !!L.sold, E = estValue(a, buyStats(a, s), L), canArch = n === 0 || sold;
      const btns = view === "active" ? sb("edit", "Edit", "asset-edit-row", a.id) + sb("copy", "Archive", "asset-archive", a.id, !canArch) + sb("delete", "Delete", "asset-delete-row", a.id, prot() || !canArch)
        : sb("edit", "Restore", "asset-restore", a.id) + sb("delete", "Delete", "asset-purge", a.id, prot() || n > 0);
      const showP = !(c.id === "acat-vehicle" && !sold && Math.abs(p) < 0.005);
      return `<div class="swipe-container"><div class="swipe-actions">${btns}</div><div class="swipe-content asset-row" data-action="open-asset" data-id="${esc(a.id)}"><span class="record-icon" style="background:#F59E0B33">${esc(a.icon)}</span><div class="a-main"><div class="a-title">${esc(a.name)}</div>${ownLine(a, s)}<div class="a-grid"><span>Invest</span><span>${esc(afmt(s.code, s.inn))}</span><span>Principal</span><span>${esc(afmt(s.code, s.principal))}</span>${E ? `<span>Est. value</span><span>≈ ${esc(afmt(s.code, E.val))}</span>` : ""}</div></div><div class="a-side a-side-col"><small class="cur-chip">${esc(s.code)}</small>${showP ? `<b class="${plCls(p)}">${esc(asg(s.code, p) || afmt(s.code, 0))}</b>` : ""}</div></div></div>`; }).join("") : "";
    out.push(`<div class="panel prop-group">${head}${body}</div>`);
  });
  $("propList").innerHTML = out.join("") || `<div class="empty-state">${view === "active" ? "No assets yet. Tap ＋ to add one." : "Nothing archived"}</div>`;
}
const AR_KIND = { in: "INVEST", out: "WITHDRAW", loss: "LOSS" };
function renderAssetPage() {
  const a = state.assets.find((x) => x.id === ui.assetId); if (!a) return;
  const s = assetStats(a), c = s.code, own = ownable(a), L = assetLife(a, s), sold = own && !!L.sold, B = own ? buyStats(a, s) : null, E = estValue(a, B, L);
  $("assetTitle").textContent = `${a.icon} ${a.name}`; setSeg("assetFilterSeg", "filter", ui.assetFilter);
  $("assetHead").innerHTML = `<span class="record-icon" style="background:#F59E0B33">${esc(a.icon)}</span><div class="a-main"><div class="a-title">${esc(a.name)}</div>${ownLine(a, s)}<div class="a-sub">${esc(assetCat(a).icon)} ${esc(assetCat(a).name)} · ${esc(c)}${isYMD(L.owned) && own ? " · since " + esc(fmtDate(L.owned)) : ""}${a.archived ? " · Archived" : ""}</div></div><button type="button" class="asset-edit-btn" data-action="asset-edit">Edit</button>`;
  $("assetKpi").innerHTML = `<div class="kpi"><span class="kpi-label">Invested</span><b>${esc(afmt(c, s.inn))}</b></div><div class="kpi"><span class="kpi-label">Principal</span><b>${esc(afmt(c, s.principal))}</b></div><div class="kpi"><span class="kpi-label">Profit</span><b class="${plCls(s.profit)}">${esc(asg(c, s.profit) || afmt(c, 0))}</b></div>`;
  const row = (l, v, cls) => `<div class="l"><span>${l}</span><b class="${cls || ""}">${esc(v)}</b></div>`;
  let own_html = "";
  if (B) own_html += `<div class="panel pcard">${row("Purchase price", afmt(c, B.price))}<div class="pbar"><i style="width:${Math.min(100, Math.round((B.paid / B.price) * 100))}%"></i></div>${row("Paid", afmt(c, B.paid))}${row("Remaining to pay", afmt(c, B.remain))}${B.cb ? row("Cashback received", "+" + afmt(c, B.cb), "pos") : ""}${B.extra ? row("Fees & other costs", afmt(c, B.extra)) : ""}${row("Net cost (asset value)", afmt(c, B.net))}</div>`;
  if (E) own_html += `<div class="panel pcard">${row(`Est. value · until ${esc(fmtDate(E.until))}`, "≈ " + afmt(c, E.val))}${row("Est. depreciation", "≈ " + (asg(c, E.dep) || afmt(c, 0)), plCls(E.dep))}</div>`;
  if (own && !sold && !a.archived && s.recs.length) own_html += `<button type="button" class="button button-secondary sell-btn" data-action="sell-open">💰 Sell</button>`;
  $("assetOwn").innerHTML = own_html;
  const present = own ? PURPOSE_ALL.filter((p) => s.recs.some((x) => x.purpose === p[0])) : [];
  if (ui.assetPurpose && ui.assetPurpose !== "all" && !present.some((p) => p[0] === ui.assetPurpose)) ui.assetPurpose = "all";
  const pf = ui.assetPurpose || "all", ps = $("assetPurposeSeg"); ps.classList.toggle("hidden", !present.length);
  ps.innerHTML = present.length ? `<button type="button" class="pchip${pf === "all" ? " on" : ""}" data-action="asset-purpose" data-p="all">All</button>` + present.map((p) => `<button type="button" class="pchip${pf === p[0] ? " on" : ""}" data-action="asset-purpose" data-p="${p[0]}">${p[1]}</button>`).join("") : "";
  const list = s.recs.filter((x) => (ui.assetFilter === "all" || x.kind === ui.assetFilter) && (pf === "all" || x.purpose === pf)).reverse();
  $("assetRecList").innerHTML = list.map((x) => { const sign = x.kind === "out" ? "+" : x.kind === "loss" ? "−" : "", part = x.kind === "out" ? (x.part === "profit" ? "Profit" : "Principal") : "";
    const btns = sb("edit", "Edit", "asset-rec-edit", x.id) + sb("move", "Move", "asset-rec-move", x.id) + sb("delete", "Delete", "asset-rec-delete", x.id);
    return `<div class="swipe-container"><div class="swipe-actions">${btns}</div><div class="swipe-content asset-row" data-action="asset-rec-edit" data-id="${esc(x.id)}"><span class="ar-tag ${x.kind}">${AR_KIND[x.kind]}</span><div class="a-main"><div class="a-title">${esc(x.note || (x.kind === "in" ? "Invest" : x.kind === "out" ? "Withdraw" : "Loss"))}</div><div class="a-sub">${esc(fmtDate(x.date))} ${esc(fmtTime(x.time))}${x.purpose ? ` <span class="record-tag">${esc(purposeLabel(x.purpose))}</span>` : ""}</div></div><div class="a-side"><b class="ar-amt ${x.kind}">${sign}${esc(afmt(c, x.amount))}</b>${part ? `<span class="record-tag">${part}</span>` : ""}</div></div></div>`; }).join("") || `<div class="empty-state">No records yet</div>`;
}
/* Property record entry reuses the Ledger calculator form (fm.mode === "asset"); currency is fixed by the asset. */
function principalLeft(assetId) { const a = state.assets.find((x) => x.id === assetId); return a ? assetStats(a).principal : 0; }
function openAssetForm(o = {}) {
  const ex = o.id ? state.assetRecords.find((x) => x.id === o.id) || null : null;
  const live = state.assets.filter((a) => !a.archived && !assetCat(a).archived).sort((a, b) => a.order - b.order);
  const assetId = ex ? ex.assetId : (o.assetId && state.assets.some((a) => a.id === o.assetId) ? o.assetId : live[0] && live[0].id);
  if (!assetId) return toast("Add an asset first.");
  Object.assign(fm, { catOpen: false, mode: "asset", ex, type: "expense", reimb: false, currency: acode(state.assets.find((a) => a.id === assetId)), catId: null, subId: "", legacy: "", photo: "", refundOf: null, date: ex ? ex.date : todayStr(), time: ex ? ex.time : nowTime(), panel: ex && ex.note ? "note" : "", typeLocked: false,
    rep: { on: false, kind: "recurring", interval: 1, freq: "monthly", total: "", end: "" }, kind: ex ? ex.kind : "in", part: ex && ex.part ? ex.part : "principal", purpose: ex && ex.purpose ? ex.purpose : "", assetId });
  $("formNote").value = ex ? ex.note : ""; $("formName").value = ""; $("formTitle").textContent = ex ? "Edit Property Record" : "Add Property Record";
  $("opPM").textContent = "+/−"; $("opMD").textContent = "×/÷"; $("formError").classList.add("hidden"); calcReset(ex ? ex.amount : 0); renderForm(); openDlg("formDialog");
}
function assetFormSync() {
  $("formTypeSeg").innerHTML = '<button type="button" class="segment" data-type="in">Invest</button><button type="button" class="segment" data-type="out">Withdraw</button><button type="button" class="segment" data-type="loss">Loss</button>';
  setSeg("formTypeSeg", "type", fm.kind); $("formTypeSeg").classList.remove("locked");
  $("formPartSeg").classList.toggle("hidden", fm.kind !== "out"); setSeg("formPartSeg", "part", fm.part);
  const a = state.assets.find((x) => x.id === fm.assetId); $("formCatBtn").innerHTML = a ? `<span>${esc(a.icon)}</span><span>${esc(a.name)}</span>` : "Choose asset"; $("formCatBtn").disabled = !!fm.ex;
  $("currencyBtn").disabled = true; $("formSubs").innerHTML = ""; $("formNameRow").classList.add("hidden");
  const ao = !!a && ownable(a); if (!ao) fm.purpose = "";
  $("formPurposeRow").classList.toggle("hidden", !ao);
  if (ao) { const list = PURPOSES.concat(fm.purpose === "settlement" || fm.purpose === "sale" ? [PURPOSE_ALL.find((p) => p[0] === fm.purpose)] : []); $("formPurpose").innerHTML = list.map(([k, l]) => `<button type="button" class="pchip${fm.purpose === k ? " on" : ""}" data-action="purpose-pick" data-p="${k}">${l}</button>`).join(""); }
}
function pickAsset() {
  const live = state.assets.filter((a) => !a.archived && !assetCat(a).archived).sort((a, b) => a.order - b.order);
  showSheet("Choose asset", live.map((a) => ({ label: `${a.icon} ${a.name} · ${acode(a)}`, run: () => { fm.assetId = a.id; fm.currency = acode(a); if (fm.kind === "out" && !fm.ex) fm.part = principalLeft(a.id) > 0 ? "principal" : "profit"; renderForm(); } })));
}
function saveAssetRec() {
  const amount = round2(calcValue()), ex = fm.ex, a = state.assets.find((x) => x.id === fm.assetId);
  if (!a) return formErr("Choose an asset."); if (!(amount > 0)) return formErr("Enter an amount greater than 0."); if (!isYMD(fm.date)) return formErr("Choose a date.");
  const code = acode(a), rec = { ...(ex || {}), id: ex ? ex.id : makeId("ar"), assetId: a.id, kind: fm.kind, amount, currencyCode: code, currencySymbol: symOf(code), exchangeRate: null, baseAmount: null, date: fm.date, time: fm.time || "00:00", note: $("formNote").value.trim().slice(0, 120) };
  if (fm.kind === "out") rec.part = fm.part; else delete rec.part;
  if (fm.purpose) rec.purpose = fm.purpose; else delete rec.purpose;
  delete rec.rateEst;
  if (!commit(() => { if (ex) state.assetRecords[state.assetRecords.findIndex((x) => x.id === ex.id)] = rec; else state.assetRecords.push(rec); })) return;
  ui.assetId = a.id; closeDlg("formDialog"); renderAll(); toast(ex ? "Record updated" : "Record saved");
}
const asForm = { id: null };
function setAssetIcon(ic) { $("asIcon").value = ic; $("asIconBtn").textContent = ic; }
function openAssetEdit(id) {
  const ex = id ? state.assets.find((a) => a.id === id) : null; asForm.id = ex ? ex.id : null;
  if (!ex && !state.assetCats.some((c) => !c.archived)) return toast("Add a category first (＋ Category).");
  $("asCat").innerHTML = state.assetCats.filter((c) => !c.archived || (ex && assetCat(ex).id === c.id)).map((c) => `<option value="${esc(c.id)}">${esc(c.icon + " " + c.name)}</option>`).join("");
  $("asCat").value = ex ? assetCat(ex).id : state.assetCats.find((c) => !c.archived)?.id || state.assetCats[0].id;
  const codes = state.currencies.map((c) => c.code); const cur = ex ? acode(ex) : (codes.includes("USD") ? "USD" : dispCode()); if (!codes.includes(cur)) codes.push(cur);
  $("asCur").innerHTML = codes.map((c) => `<option value="${esc(c)}">${esc(c)}${curOf(c) && curOf(c).name ? " · " + esc(curOf(c).name) : ""}</option>`).join(""); $("asCur").value = cur;
  const locked = !!(ex && recCount(ex)); $("asCat").disabled = locked; $("asCatHint").textContent = locked ? "Category can't change while this asset has records. Move the records to another asset first." : "";
  $("asName").value = ex ? ex.name : ""; setAssetIcon(ex ? ex.icon : "💼");
  $("asOwned").value = ex ? ex.owned || "" : ""; $("asSold").value = ex ? ex.sold || "" : ""; $("asPrice").value = ex && ex.price ? ex.price : ""; $("asUntil").value = ex ? ex.deprUntil || "" : ""; $("asResidual").value = ex && ex.residual ? ex.residual : ""; asOwnToggle(); $("asError").textContent = ""; $("assetDialogTitle").textContent = ex ? "Edit Asset" : "New Asset"; $("asDelete").classList.toggle("hidden", !ex); openDlg("assetDialog");
}
function asOwnToggle() { $("asOwnBox").classList.toggle("hidden", !catOwn(state.assetCats.find((c) => c.id === $("asCat").value))); }
function pickAssetIcon(cb = setAssetIcon) { showSheet("Choose icon", ASSET_ICONS.map(([ic, n]) => ({ label: `${ic} ${n}`, run: () => cb(ic) }))); }
function saveAsset() {
  const name = $("asName").value.trim().slice(0, 30), icon = ($("asIcon").value.trim() || "💼").slice(0, 4), catId = $("asCat").value, cur = $("asCur").value;
  if (!name) { $("asError").textContent = "Enter a name."; return; }
  const ownBox = !$("asOwnBox").classList.contains("hidden"), ov = { owned: "", sold: "", price: 0, deprUntil: "", residual: 0 };
  if (ownBox) {
    ov.owned = $("asOwned").value; ov.sold = $("asSold").value; ov.deprUntil = $("asUntil").value; ov.price = round2(Math.max(0, toNum($("asPrice").value) || 0)); ov.residual = round2(Math.max(0, toNum($("asResidual").value) || 0));
    if ((ov.owned && !isYMD(ov.owned)) || (ov.sold && !isYMD(ov.sold)) || (ov.deprUntil && !isYMD(ov.deprUntil))) { $("asError").textContent = "Check the dates."; return; }
    if (ov.owned && ov.sold && ov.sold < ov.owned) { $("asError").textContent = "Sold date can't be before the owned date."; return; }
    if (ov.deprUntil && ov.owned && ov.deprUntil <= ov.owned) { $("asError").textContent = "Depreciate-until must be after the owned date."; return; }
    if (ov.price && ov.residual > ov.price) { $("asError").textContent = "Residual value can't exceed the purchase price."; return; }
  }
  const ok = commit(() => {
    if (asForm.id) { const a = state.assets.find((x) => x.id === asForm.id); if (a) { a.name = name; a.icon = icon; a.catId = catId; if (ownBox) Object.assign(a, ov);
      if (acode(a) !== cur) { a.currency = cur; state.assetRecords.forEach((x) => { if (x.assetId === a.id) { x.currencyCode = cur; x.currencySymbol = symOf(cur); x.exchangeRate = null; x.baseAmount = null; } }); } else a.currency = cur; } }
    else { const a = { id: makeId("as"), name, icon, catId, currency: cur, order: state.assets.length, archived: false, ...(ownBox ? ov : {}) }; state.assets.push(a); ui.assetId = a.id; ui.propOpen["active" + catId] = true; }
  });
  if (ok) { closeDlg("assetDialog"); renderAll(); }
}
/* Delete rules: an asset with records can be neither archived nor deleted; a category with active assets can be neither archived nor deleted.
   "Delete" in the Active view archives; only the Archived view deletes for good. Protect deletions (Settings) locks every Delete. */
function lockedMsg() { toast("Locked 🔒 Turn off Protect deletions in Settings to delete.", 3600); return false; }
function assetGuard(a, what) { const n = recCount(a); if (n) { toast(`"${a.name}" still has ${n} record${n > 1 ? "s" : ""}, so it can't be ${what}. Move or delete the records first.`, 4800); return false; } return true; }
function archiveAsset(id, isDelete) {
  const a = state.assets.find((x) => x.id === id); if (!a) return false;
  if (isDelete && prot()) return lockedMsg();
  if (!isSoldAsset(a) && !assetGuard(a, isDelete ? "deleted" : "archived")) return false;
  const ok = commitU(isDelete ? `"${a.name}" deleted · moved to Archived` : `"${a.name}" archived`, () => { state.assets.find((x) => x.id === id).archived = true; });
  if (ok && isDelete && ui.pages.includes("asset") && ui.assetId === id) goBack();
  return ok;
}
function purgeAsset(id) {
  const a = state.assets.find((x) => x.id === id); if (!a) return;
  if (prot()) return lockedMsg(); if (!assetGuard(a, "deleted")) return;
  commitU(`"${a.name}" permanently deleted`, () => { state.assets = state.assets.filter((x) => x.id !== id); });
}
function archiveCat(id, isDelete) {
  const c = state.assetCats.find((x) => x.id === id); if (!c) return;
  if (isDelete && prot()) return lockedMsg();
  const n = liveAssets(c).length;
  if (n) return toast(`"${c.name}" still has ${n} active asset${n > 1 ? "s" : ""}. Archive or delete ${n > 1 ? "them" : "it"} first (after moving the records).`, 4800);
  commitU(isDelete ? `"${c.name}" deleted · moved to Archived` : `"${c.name}" archived`, () => { state.assetCats.find((x) => x.id === id).archived = true; });
}
function purgeCat(id) {
  const c = state.assetCats.find((x) => x.id === id); if (!c) return;
  if (prot()) return lockedMsg();
  const n = state.assets.filter((a) => assetCat(a).id === id).length;
  if (n) return toast(`"${c.name}" still has ${n} asset${n > 1 ? "s" : ""} (archived ones count). Delete ${n > 1 ? "them" : "it"} from Archived first.`, 4800);
  commitU(`"${c.name}" permanently deleted`, () => { state.assetCats = state.assetCats.filter((x) => x.id !== id); });
}
/* Sell: settles any unpaid purchase balance from the sale, withdraws the proceeds and books the rest as a Loss (or Profit). Result = sale price − net cost. */
const sellS = { id: null };
function sellCalc() {
  const a = state.assets.find((x) => x.id === sellS.id); if (!a) return null;
  const s = assetStats(a), B = buyStats(a, s), sale = round2(Math.max(0, toNum($("sellPrice").value) || 0)), settle = B ? B.remain : 0, basis = round2(s.principal + settle);
  return { a, s, B, sale, settle, basis, result: round2(sale - basis), short: Math.max(0, round2(settle - sale)) };
}
function sellRender() {
  const q = sellCalc(); if (!q) return; const c = q.s.code, row = (l, v, cls) => `<div class="l"><span>${l}</span><b class="${cls || ""}">${esc(v)}</b></div>`;
  $("sellInfo").innerHTML = row("Net cost", afmt(c, q.basis)) + row("Sale price", afmt(c, q.sale)) + row("Result", q.sale > 0 ? asg(c, q.result) || afmt(c, 0) : "—", q.sale > 0 ? plCls(q.result) : "")
    + (q.settle > 0.004 ? `<p class="row-hint">The unpaid ${esc(afmt(c, q.settle))} is settled from the sale${q.short > 0.004 ? `; you cover the ${esc(afmt(c, q.short))} shortfall` : ""}. It is recorded as a Settlement Invest.</p>` : "");
}
function openSell() {
  const a = state.assets.find((x) => x.id === ui.assetId); if (!a) return; sellS.id = a.id;
  $("sellTitle").textContent = `Sell · ${a.name}`; $("sellPrice").value = ""; $("sellDate").value = todayStr(); $("sellError").textContent = ""; sellRender(); openDlg("sellDialog");
}
function saveSell() {
  const q = sellCalc(); if (!q) return; const { a, s, sale, settle, basis } = q, date = $("sellDate").value, code = s.code, time = nowTime();
  if (!(sale > 0)) { $("sellError").textContent = "Enter the sale price."; return; }
  if (!isYMD(date)) { $("sellError").textContent = "Choose the sale date."; return; }
  const L = assetLife(a, s); if (L.owned && date < L.owned) { $("sellError").textContent = "Sale date can't be before the owned date."; return; }
  const ok = commitU(`"${a.name}" sold`, () => {
    const mk = (kind, amount, part, note, purpose) => { const r = { id: makeId("ar"), assetId: a.id, kind, amount: round2(amount), currencyCode: code, currencySymbol: symOf(code), exchangeRate: null, baseAmount: null, date, time, note, purpose }; if (kind === "out") r.part = part; state.assetRecords.push(r); };
    if (settle > 0.004) mk("in", settle, null, "Loan settlement", "settlement");
    if (sale >= basis) { if (basis > 0.004) mk("out", basis, "principal", "Sold", "sale"); if (sale - basis > 0.004) mk("out", sale - basis, "profit", "Sold · gain", "sale"); }
    else { mk("out", sale, "principal", "Sold", "sale"); mk("loss", basis - sale, null, "Loss on sale", "sale"); }
    state.assets.find((x) => x.id === a.id).sold = date;
  });
  if (ok) { closeDlg("sellDialog"); renderAll(); }
}
function moveAssetRec(id) {
  const x = state.assetRecords.find((r) => r.id === id); if (!x) return;
  const others = state.assets.filter((b) => b.id !== x.assetId && !b.archived && !assetCat(b).archived).sort((a, b) => a.order - b.order);
  if (!others.length) return toast("There is no other asset to move this record to.");
  showSheet(`Move this ${x.currencyCode} record to…`, others.map((b) => ({ label: `${b.icon} ${b.name} · ${acode(b)}`, run: () => {
    if (acode(b) !== x.currencyCode) return toast(`Can't move: this record is in ${x.currencyCode} but "${b.name}" uses ${acode(b)}. Records can only move to an asset with the same currency.`, 5600);
    if (commit(() => { state.assetRecords.find((r) => r.id === id).assetId = b.id; })) { renderAll(); toast(`Moved to ${b.name}`); }
  } })));
}
const acForm = { id: null };
function setCatIcon(ic) { $("acIcon").value = ic; $("acIconBtn").textContent = ic; }
function openAssetCatEdit(id) {
  const c = id ? state.assetCats.find((x) => x.id === id) : null; acForm.id = c ? c.id : null;
  $("acName").value = c ? c.name : ""; $("acOwn").checked = c ? catOwn(c) : false; setCatIcon(c ? c.icon : "📁"); $("acError").textContent = ""; $("acTitle").textContent = c ? "Edit Category" : "New Category"; openDlg("assetCatDialog");
}
function saveAssetCat() {
  const name = $("acName").value.trim().slice(0, 30), icon = ($("acIcon").value.trim() || "📁").slice(0, 4);
  if (!name) { $("acError").textContent = "Enter a name."; return; }
  if (state.assetCats.some((c) => c.id !== acForm.id && c.name.toLowerCase() === name.toLowerCase())) { $("acError").textContent = "A category with this name already exists."; return; }
  const ok = commit(() => {
    if (acForm.id) { const c = state.assetCats.find((x) => x.id === acForm.id); if (c) { c.name = name; c.icon = icon; c.own = $("acOwn").checked; } }
    else { const c = { id: makeId("acat"), name, icon, order: Math.max(-1, ...state.assetCats.map((x) => x.order)) + 1, archived: false, own: $("acOwn").checked }; state.assetCats.push(c); ui.propOpen["active" + c.id] = true; }
  });
  if (ok) { closeDlg("assetCatDialog"); renderAll(); }
}

/* ===== Page navigation ===== */
function setTab(t) {
  ui.tab = t; closeSwipes();
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + t));
  document.querySelectorAll(".tab-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === t));
  renderAll();
}
function showPage(name) { $("sub-" + name).classList.remove("hidden"); if (!ui.pages.includes(name)) ui.pages.push(name); }
let prof = { avatar: null };
function openPage(name) {
  if (name === "profile") { prof = { avatar: null }; $("profileNameInput").value = state.settings.userName || ""; $("profileIdInput").value = state.settings.userId || ""; }
  showPage(name); renderAll();
}
function goBack() {
  const n = ui.pages.pop(); if (!n) return; $("sub-" + n).classList.add("hidden");
  if (n === "categoryEdit") catDraft = null; if (n === "categories") ui.catEdit = false; renderAll();
}

/* ===== Unified form: Record · Template · Recurring Rule ===== */
const fm = { mode: "record", ex: null, type: "expense", reimb: false, currency: BASE, date: "", time: "", photo: "", refundOf: null, catId: null, subId: "", legacy: "", panel: "", typeLocked: false,
  rep: { on: false, kind: "recurring", interval: 1, freq: "monthly", total: "", end: "" } };
function refundsOf(id, skipId) { return state.records.filter((r) => r.isRefund && r.originalRecordId === id && r.id !== skipId); }
function resolveSub(catId, cur) {
  const cat = catOf(catId); if (!cat || !cur || !(cur.tagId || cur.tag)) return { subId: "", legacy: "" };
  const tags = activeTags(cat), m = tags.find((t) => t.id === cur.tagId) || tags.find((t) => t.name === cur.tag);
  return m ? { subId: m.id, legacy: "" } : { subId: "legacy", legacy: cur.tag || cur.tagNameSnapshot || "" };
}
function openForm(o = {}) {
  const mode = o.mode || "record"; let ex = null, base = null, orig = null;
  if (mode === "record") { ex = o.id ? state.records.find((r) => r.id === o.id) || null : null; base = ex || (o.copyOf ? state.records.find((r) => r.id === o.copyOf) : null) || o.tpl || null; orig = o.refundOf ? state.records.find((r) => r.id === o.refundOf) : null; }
  else if (mode === "template") { ex = o.id ? state.quickTemplates.find((t) => t.id === o.id) || null : null; base = ex; }
  else { ex = o.id ? state.recurringRules.find((r) => r.id === o.id) || null : null; if (ex) { const nx = nextOcc(ex); base = ruleFieldsAt(ex, nx ? nx.key : "9999"); } }
  const preCat = o.categoryId ? catOf(o.categoryId) : null;
  const type = orig ? "income" : base ? (base.isReimb ? "expense" : base.type) : preCat ? preCat.kind : (o.type || "expense");
  let amt = base && toNum(base.amount) ? base.amount : 0, catId = orig ? orig.categoryId : base ? base.categoryId : preCat ? preCat.id : sortedCats(type)[0]?.id || null;
  if (orig) amt = round2(orig.amount - refundsOf(orig.id, null).reduce((s, r) => s + r.amount, 0));
  const sub = resolveSub(catId, orig ? { tag: orig.tag, tagId: orig.tagId } : base && base.categoryId === catId ? base : null);
  Object.assign(fm, { catOpen: false, mode, ex, type, reimb: mode === "record" && (ex ? !!ex.isReimb : !!(orig && o.reimb)), currency: orig ? orig.currencyCode : base ? base.currencyCode : dispCode(), catId, subId: sub.subId, legacy: sub.legacy, photo: base && base.photo ? base.photo : "", refundOf: orig ? orig.id : (ex && ex.isRefund ? ex.originalRecordId : null),
    date: mode === "record" ? (ex ? ex.date : todayStr()) : mode === "rule" ? (ex ? ex.startDate : todayStr()) : todayStr(), time: mode === "record" && ex ? ex.time : nowTime(), panel: "", typeLocked: !!orig || (mode === "record" && !!ex && !!ex.isRefund) || (mode === "rule" && !!ex),
    rep: ex && mode === "rule" ? { on: true, kind: ex.kind, interval: ex.interval, freq: ex.freq, total: ex.installmentTotal || "", end: ex.endDate || "" } : { on: false, kind: "recurring", interval: 1, freq: "monthly", total: "", end: "" } });
  $("formNote").value = orig ? "" : base && base.note ? base.note : ""; if ($("formNote").value) fm.panel = "note";
  $("formName").value = mode === "template" && ex ? ex.label : "";
  $("formTitle").textContent = mode === "template" ? (ex ? "Edit Template" : "New Template") : mode === "rule" ? (ex ? "Edit Recurring" : "New Recurring") : ex ? "Edit Record" : orig ? (o.reimb ? "Reimbursement" : "Refund") : o.copyOf ? "Copy Record" : "Add Record";
  $("opPM").textContent = "+/−"; $("opMD").textContent = "×/÷"; $("formError").classList.add("hidden");
  calcReset(amt > 0 ? amt : 0); renderForm(); openDlg("formDialog");
}
function renderForm() {
  if (fm.mode === "asset") {
    assetFormSync(); ["toolPhoto", "toolRepeat"].forEach((i) => $(i).classList.add("hidden")); $("toolDate").classList.remove("hidden"); $("toolNote").classList.toggle("on", !!$("formNote").value.trim());
    $("toolInfo").textContent = `${fmtDate(fm.date)} ${fmtTime(fm.time)}`; $("notePanel").classList.toggle("hidden", fm.panel !== "note"); $("photoPanel").classList.add("hidden"); $("repeatPanel").classList.add("hidden"); return updateNumpad();
  }
  $("formPartSeg").classList.add("hidden"); $("formPurposeRow").classList.add("hidden"); $("currencyBtn").disabled = false;
  const isRec = fm.mode === "record", isTpl = fm.mode === "template", isRule = fm.mode === "rule", rp = fm.rep, ex = fm.ex;
  $("formNameRow").classList.toggle("hidden", !isTpl); const pbMode = isRec && (!!fm.refundOf || !!(ex && ex.isRefund));
  $("formTypeSeg").innerHTML = pbMode ? '<button type="button" class="segment" data-type="refund">Refund</button><button type="button" class="segment" data-type="reimb">Reimburse</button>' : '<button type="button" class="segment" data-type="expense">Expense</button><button type="button" class="segment" data-type="income">Income</button>';
  setSeg("formTypeSeg", "type", pbMode ? (fm.reimb ? "reimb" : "refund") : fm.type); $("formTypeSeg").classList.toggle("locked", !pbMode && fm.typeLocked);
  if (pbMode) $("formTitle").textContent = ex ? (fm.reimb ? "Edit Reimbursement" : "Edit Refund") : (fm.reimb ? "Reimbursement" : "Refund");
  $("toolDate").classList.toggle("hidden", isTpl); $("toolPhoto").classList.toggle("hidden", !isRec); $("toolRepeat").classList.toggle("hidden", !(isRec && !fm.refundOf && !fm.reimb && !(ex && (ex.isRefund || ex.recurringRuleId))));
  $("toolNote").classList.toggle("on", !!$("formNote").value.trim()); $("toolPhoto").classList.toggle("on", !!fm.photo); $("toolRepeat").classList.toggle("on", rp.on && !isRule);
  $("toolInfo").textContent = isRec ? `${fmtDate(fm.date)} ${fmtTime(fm.time)}` : isRule ? "Starts " + fmtDate(fm.date) : "";
  $("notePanel").classList.toggle("hidden", fm.panel !== "note"); $("photoPanel").classList.toggle("hidden", fm.panel !== "photo"); $("repeatPanel").classList.toggle("hidden", !(isRule || (fm.panel === "repeat" && rp.on)));
  $("photoPreview").classList.toggle("hidden", !fm.photo); $("photoPreview").src = fm.photo.startsWith("data:image/") ? fm.photo : ""; $("photoRemove").classList.toggle("hidden", !fm.photo);
  const lockStruct = isRule && ex && (ex.generatedMonths || []).length > 0;
  setSeg("repeatKind", "kind", rp.kind); $("repeatKind").classList.toggle("locked", !!lockStruct);
  $("repeatInterval").value = rp.interval; $("repeatFreq").value = rp.freq; $("repeatTotal").value = rp.total;
  $("repeatInterval").disabled = $("repeatFreq").disabled = !!lockStruct; $("repeatTotalWrap").classList.toggle("hidden", rp.kind !== "installment");
  $("repeatEndBtn").classList.toggle("hidden", rp.kind === "installment"); $("repeatEndBtn").textContent = "End: " + (rp.end ? fmtDate(rp.end) : "None");
  const cur = catOf(fm.catId), pill = $("formCatBtn"); pill.innerHTML = cur ? `<span>${esc(cur.icon)}</span><span>${esc(cur.name)}</span>` : "Choose category"; pill.disabled = !!fm.refundOf;
  const subs = activeTags(cur).slice(0, 8);
  $("formSubs").innerHTML = subs.map((t) => `<button type="button" class="chip label-chip${t.id === fm.subId ? " active" : ""}" data-sub="${esc(t.id)}">${esc(t.name)}</button>`).join("") +
    (fm.subId === "legacy" ? `<button type="button" class="chip label-chip active" data-sub="legacy">${esc(fm.legacy)}</button>` : "") + (cur ? `<button type="button" class="chip gear" data-action="form-subs" aria-label="Manage subcategories">⚙</button>` : "");
  updateNumpad();
}
function updateNumpad() {
  $("numpadAmount").textContent = calc.op ? (calc.right || calc.left) : calc.left; $("numpadExpression").textContent = calc.op ? `${calc.left} ${calc.op} ${calc.right}` : "";
  $("currencyBtn").textContent = fm.currency;
  const mk = $("numpadMainKey"), rt = rateOf(fm.currency), gen = fm.currency === GEN; mk.textContent = calc.op ? "=" : "✓"; mk.setAttribute("aria-label", calc.op ? "Equals" : "Save");
  mk.classList.toggle("eq-key", !!calc.op); mk.classList.toggle("save-key", !calc.op);
  let hint = ""; if (gen) hint = "No conversion · not counted in totals"; else if (fm.currency !== BASE) hint = rt ? `≈ ${symOf(BASE)}${fmtNum(calcValue() / rt)} (1 SGD = ${rt.toFixed(4)} ${fm.currency})` : "No exchange rate yet — saved now, converted automatically when online";
  $("conversionHint").textContent = hint; mk.disabled = false;
}
const formErr = (m) => { $("formError").textContent = m; $("formError").classList.remove("hidden"); };
function subFields(cat, ex) {
  const sel = fm.subId; let tag = "", tagId = null, snap = "";
  if (sel === "legacy") { tag = fm.legacy || (ex && ex.tag) || ""; tagId = ex ? ex.tagId || null : null; snap = (ex && ex.tagNameSnapshot) || tag; }
  else if (sel) { const t = cat.tags.find((x) => x.id === sel); if (t) { tag = t.name; tagId = t.id; snap = t.name; } }
  if (ex && tagId && ex.tagId === tagId && ex.tagNameSnapshot) { snap = ex.tagNameSnapshot; tag = ex.tag || tag; } /* keep history names */
  return { tag, tagId, snap };
}
function saveForm() {
  if (fm.mode === "asset") return saveAssetRec();
  const amount = round2(calcValue()), cat = catOf(fm.catId);
  if (fm.mode === "template") return saveTemplateForm(amount, cat);
  if (!(amount > 0)) return formErr("Enter an amount greater than 0.");
  if (!cat) return formErr("Choose a category.");
  if (fm.mode === "rule") return saveRuleForm(amount, cat);
  const ex = fm.ex, code = fm.currency, note = $("formNote").value.trim(), sf = subFields(cat, ex), rp = fm.rep, repeat = rp.on && !fm.refundOf && !fm.reimb && !(ex && (ex.isRefund || ex.recurringRuleId));
  if (!isYMD(fm.date)) return formErr("Choose a date.");
  let rate = rateOf(code), base, est = false;
  if (code === BASE) { rate = 1; base = amount; }
  else if (code === GEN) { rate = null; base = null; }
  else if (ex && ex.currencyCode === code && ex.amount === amount && toNum(ex.exchangeRate) > 0 && baseOf(ex) !== null) { rate = ex.exchangeRate; base = baseOf(ex); est = !!ex.rateEst; }
  else if (rate) { base = amount / rate; est = isEstRate(code); } else { rate = null; base = null; } /* saved without rate; filled in automatically when rates arrive */
  if (fm.refundOf) {
    const o = state.records.find((r) => r.id === fm.refundOf), others = refundsOf(fm.refundOf, ex ? ex.id : null).reduce((s, r) => s + r.amount, 0);
    if (o && o.currencyCode === code && amount + others > o.amount + 1e-9) return formErr(`Refund exceeds the original amount (${fmtRec(o)}).`);
  }
  let rule = null;
  if (repeat) {
    const total = Math.floor(toNum(rp.total) || 0), end = rp.kind === "installment" ? "" : rp.end;
    if (rp.kind === "installment" && total < 2) return formErr("Enter the total number of payments (2 or more).");
    if (end && end < fm.date) return formErr("End date must not be before the date.");
    rule = { id: makeId("rule"), type: fm.type, amount, currencyCode: code, currencySymbol: symOf(code), categoryId: cat.id, tag: sf.tag, tagId: sf.tagId, note, kind: rp.kind, freq: rp.freq, interval: Math.max(1, Math.floor(toNum(rp.interval) || 1)),
      installmentTotal: rp.kind === "installment" ? total : null, startDate: fm.date, endDate: end, active: true, archived: false, ruleType: rp.kind, generatedMonths: [], history: [], overrides: {}, pausedRanges: [], order: state.recurringRules.length };
    rule.generatedMonths = [occKey(rule, fm.date)];
  }
  const now = new Date().toISOString(), same = ex && ex.categoryId === cat.id;
  const rec = { ...(ex || { createdAt: now, recurringRuleId: null }), id: ex ? ex.id : makeId("rec"), type: fm.refundOf || fm.reimb || (ex && ex.isRefund) ? "income" : fm.type, amount, currencyCode: code,
    currencySymbol: ex && ex.currencyCode === code && ex.currencySymbol ? ex.currencySymbol : symOf(code), exchangeRate: rate, baseAmount: base, categoryId: cat.id,
    categoryNameSnapshot: same && ex.categoryNameSnapshot ? ex.categoryNameSnapshot : cat.name, tag: sf.tag, tagId: sf.tagId, tagNameSnapshot: sf.snap, date: fm.date, time: fm.time || "00:00",
    note, photo: fm.photo || "", isRefund: !!fm.refundOf || (ex ? !!ex.isRefund : false), isReimb: !!fm.reimb && (!!fm.refundOf || !!(ex && ex.isRefund)), originalRecordId: ex ? ex.originalRecordId || null : (fm.refundOf || null), updatedAt: now };
  if (est) rec.rateEst = true; else delete rec.rateEst;
  if (rule) Object.assign(rec, { recurringRuleId: rule.id, ruleKey: rule.generatedMonths[0], repeatKind: rule.kind, repeatFreq: rule.freq, installmentIndex: 1, installmentTotal: rule.installmentTotal });
  const finish = (updateRule) => {
    const ok = commit(() => {
      if (rule) state.recurringRules.push(rule);
      if (ex) { const i = state.records.findIndex((r) => r.id === ex.id); state.records[i] = rec; }
      else state.records.push(rec);
      if (updateRule) { const ru = state.recurringRules.find((x) => x.id === ex.recurringRuleId); if (ru) ru.history.push({ from: ex.ruleKey || ex.date, fields: { type: rec.type, amount: rec.amount, currencyCode: rec.currencyCode, categoryId: rec.categoryId, tag: rec.tag, tagId: rec.tagId, note: rec.note } }); }
    });
    if (!ok) return;
    closeDlg("formDialog"); closeSwipes(); if (rule || updateRule) runReconcile(); renderAll();
    toast(ex ? (updateRule ? "Record and recurring rule updated" : "Record updated") : rule ? "Record saved with repeat" : "Record saved");
  };
  const ru0 = ex && ex.recurringRuleId && !ex.isRefund ? state.recurringRules.find((x) => x.id === ex.recurringRuleId) : null;
  if (ru0 && ["categoryId", "tagId", "amount", "currencyCode", "note", "type"].some((k) => (ex[k] ?? "") !== (rec[k] ?? ""))) {
    showSheet("This record belongs to a recurring rule. Apply the change to future records too?", [{ label: "This record only", run: () => finish(false) }, { label: "This and future (update the rule)", run: () => finish(true) }]);
    return;
  }
  finish(false);
}
function saveTemplateForm(amount, cat) {
  const label = $("formName").value.trim(), ex = fm.ex;
  if (!label) return formErr("Enter a template name."); if (!cat) return formErr("Choose a category.");
  const sf = subFields(cat, null), obj = { id: ex ? ex.id : makeId("tpl"), label, type: fm.type, amount: amount > 0 ? amount : null, currencyCode: fm.currency, categoryId: cat.id, tag: sf.tag, tagId: sf.tagId, note: $("formNote").value.trim() };
  commit(() => { const i = state.quickTemplates.findIndex((x) => x.id === obj.id); if (i >= 0) state.quickTemplates[i] = { ...state.quickTemplates[i], ...obj }; else state.quickTemplates.push(obj); });
  closeDlg("formDialog"); renderAll(); toast("Template saved");
}
function saveRuleForm(amount, cat) {
  const ex = fm.ex, rp = fm.rep, sf = subFields(cat, ex), note = $("formNote").value.trim(), gens = ex ? (ex.generatedMonths || []).length : 0;
  const total = Math.floor(toNum(rp.total) || 0), end = rp.kind === "installment" ? "" : rp.end, interval = Math.max(1, Math.floor(toNum(rp.interval) || 1));
  if (!isYMD(fm.date)) return formErr("Choose a start date."); if (end && end < fm.date) return formErr("End date must not be before the start date.");
  if (rp.kind === "installment" && (total < 2 || total < gens)) return formErr(gens > 2 ? `Total payments must be at least ${gens} (already generated).` : "Enter the total number of payments (2 or more).");
  const fields = { amount, currencyCode: fm.currency, categoryId: cat.id, tag: sf.tag, tagId: sf.tagId, note }, struct = { kind: rp.kind, ruleType: rp.kind, freq: rp.freq, interval, startDate: fm.date, currencySymbol: symOf(fm.currency) };
  const tot = rp.kind === "installment" ? total : null;
  if (!ex) {
    commit(() => state.recurringRules.push({ id: makeId("rule"), type: fm.type, ...fields, ...struct, installmentTotal: tot, endDate: end, active: true, archived: false, generatedMonths: [], history: [], overrides: {}, pausedRanges: [], order: state.recurringRules.length }));
    closeDlg("formDialog"); runReconcile(); renderAll(); toast("Recurring saved"); return;
  }
  if (!gens) { commit(() => { Object.assign(ex, fields, struct, { installmentTotal: tot, endDate: end }); }); closeDlg("formDialog"); runReconcile(); renderAll(); toast("Recurring saved"); return; }
  fm.pending = { fields, end, tot }; openDlg("scopeDialog");
}
function applyRuleScope(scope) {
  const p = fm.pending, ex = fm.ex; if (!p || !ex) return;
  commit(() => {
    const rule = state.recurringRules.find((r) => r.id === ex.id), nx = nextOcc(rule), key = nx ? nx.key : "9999";
    if (scope === "future") { rule.history.push({ from: key, fields: p.fields }); rule.endDate = p.end; if (rule.kind === "installment") rule.installmentTotal = p.tot; } else rule.overrides[key] = { ...p.fields };
  });
  fm.pending = null; closeDlg("scopeDialog"); closeDlg("formDialog"); runReconcile(); renderAll(); toast("Recurring updated");
}

/* ===== Photo viewer: full screen, pinch / double-tap zoom, drag, save or share ===== */
const pv = { src: "", s: 1, x: 0, y: 0, pts: new Map(), d0: 0, s0: 1, last: 0 };
function pvApply() { const im = $("pvImg"); if (pv.s <= 1.001) { pv.s = 1; pv.x = pv.y = 0; } im.style.transform = `translate(${pv.x}px, ${pv.y}px) scale(${pv.s})`; }
function viewPhoto(src) {
  if (!src || !src.startsWith("data:image/")) return;
  pv.src = src; pv.s = 1; pv.x = pv.y = 0; pv.pts.clear(); $("pvImg").src = src; pvApply(); openDlg("photoViewer");
}
function wirePhotoViewer() {
  const st = $("pvStage"), dist = () => { const p = [...pv.pts.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
  st.addEventListener("pointerdown", (e) => { st.setPointerCapture(e.pointerId); pv.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pv.pts.size === 2) { pv.d0 = dist(); pv.s0 = pv.s; }
    else if (pv.pts.size === 1) { const t = Date.now(); if (t - pv.last < 300) { pv.s = pv.s > 1.01 ? 1 : 2.5; pv.x = pv.y = 0; pvApply(); } pv.last = t; } });
  st.addEventListener("pointermove", (e) => { const p = pv.pts.get(e.pointerId); if (!p) return;
    if (pv.pts.size === 2) { p.x = e.clientX; p.y = e.clientY; pv.s = Math.min(6, Math.max(1, pv.s0 * dist() / (pv.d0 || 1))); pvApply(); }
    else if (pv.s > 1) { pv.x += e.clientX - p.x; pv.y += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; pvApply(); } });
  const up = (e) => { pv.pts.delete(e.pointerId); if (pv.pts.size === 1) { const p = [...pv.pts.values()][0]; p.x = p.x; } };
  st.addEventListener("pointerup", up); st.addEventListener("pointercancel", up);
  st.addEventListener("wheel", (e) => { e.preventDefault(); pv.s = Math.min(6, Math.max(1, pv.s * (e.deltaY < 0 ? 1.15 : 0.87))); pvApply(); }, { passive: false });
}
async function savePhoto() {
  try {
    const blob = await (await fetch(pv.src)).blob(), ext = ((blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg")), file = new File([blob], `my-ledger-photo.${ext}`, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { if (e && e.name === "AbortError") return; toast("Could not save the photo"); }
}

/* ===== Detail / delete ===== */
function openDetail(id) {
  const r = state.records.find((x) => x.id === id); if (!r) return; const b = baseOf(r), cat = catOf(r.categoryId), bd = repeatBadge(r);
  const row = (l, v) => `<div class="row"><span class="row-label">${esc(l)}</span><span class="row-value">${esc(v)}</span></div>`;
  const orig = r.originalRecordId ? state.records.find((x) => x.id === r.originalRecordId) : null, rf = refundsOf(r.id, null);
  let h = `<div class="group inset">${row("Amount", isHiddenInc(r) ? MASK : (r.type === "income" && !r.isRefund ? "+" : "−") + fmtRec(r))}${r.currencyCode !== BASE && r.currencyCode !== GEN && !isHiddenInc(r) ? row("In SGD", b === null ? "Rate unavailable" : symOf(BASE) + fmtNum(b)) : ""}${r.currencyCode === GEN ? row("Totals", "Not counted (generic currency)") : ""}` +
    row("Type", r.isReimb ? "Reimbursement" : r.isRefund ? "Refund" : r.type === "income" ? "Income" : "Expense") + row("Category", r.categoryNameSnapshot + (cat && cat.name !== r.categoryNameSnapshot ? ` (now ${cat.name})` : "")) +
    (r.tagNameSnapshot ? row("Subcategory", r.tagNameSnapshot) : "") + row("Date", fmtDate(r.date) + " " + fmtTime(r.time)) + (r.note ? row("Note", r.note) : "") +
    (bd && !r.isRefund ? row("Repeat", bd.t) : "") + (rf.length ? row("Refunded", symOf(r.currencyCode) + fmtNum(rf.reduce((s, x) => s + x.amount, 0))) : "") + `</div>`;
  const link = (l, x) => `<button type="button" class="row" data-action="rec-open" data-id="${esc(x.id)}"><span class="row-label">${esc(l)}</span><span class="row-value">${esc(fmtRec(x) + " · " + fmtDate(x.date))} ›</span></button>`;
  if (orig || rf.length) h += `<div class="group inset">${orig ? link(r.isReimb ? "Reimbursed (view original)" : "Refund of (view original)", orig) : ""}${rf.map((x) => link(x.isReimb ? "Reimbursement" : "Refund", x)).join("")}</div>`;
  if (r.photo && r.photo.startsWith("data:image/")) h += `<div class="group inset"><button type="button" class="photo-row" data-action="photo-view" data-id="${esc(r.id)}"><img class="photo-thumb" src="${esc(r.photo)}" alt="Attachment"><span class="photo-row-text"><b>Attachment</b><small>Tap to view full screen</small></span><span class="chev">›</span></button></div>`;
  h += `<div class="dialog-actions" style="flex-wrap:wrap"><button type="button" class="button button-secondary" data-action="rec-edit" data-id="${esc(r.id)}">Edit</button>` +
    (r.type === "expense" && !r.isRefund ? `<button type="button" class="button button-secondary" data-action="rec-refund" data-id="${esc(r.id)}">Payback</button>` : "") +
    `<button type="button" class="button button-secondary" data-action="rec-copy" data-id="${esc(r.id)}">Copy</button><button type="button" class="button button-danger" data-action="rec-delete" data-id="${esc(r.id)}">Delete</button></div>`;
  $("detailBody").innerHTML = h; openDlg("detailDialog");
}
function deleteRecord(id) {
  const rec = state.records.find((r) => r.id === id), rule = rec && rec.recurringRuleId ? state.recurringRules.find((x) => x.id === rec.recurringRuleId) : null;
  if (rule) {
    showSheet("This record repeats. Delete which?", [
      { label: "This record only", danger: true, run: () => { commit(() => { state.records = state.records.filter((r) => r.id !== id); }); renderAll(); toast("Deleted"); } },
      { label: "This and future (archive the rule)", danger: true, run: () => { commit(() => {
        state.records = state.records.filter((r) => !(r.id === id || (r.recurringRuleId === rule.id && r.date >= rec.date)));
        rule.archived = true; rule.active = false; rule.pausedRanges = (rule.pausedRanges || []).concat([{ from: rec.date, to: null }]);
      }); renderAll(); toast("Deleted · rule archived"); } }]);
    return;
  }
  const n = refundsOf(id, null).length;
  commitU(n ? `Record deleted · its ${n} refund(s) are kept` : "Record deleted", () => { state.records = state.records.filter((r) => r.id !== id); });
}

/* ===== Currencies / images / backup ===== */
const curSym = (code) => { try { const p = new Intl.NumberFormat("en", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((x) => x.type === "currency"); return safeSymbol(p ? p.value : code) || code; } catch (e) { return code; } };
const curName = (code) => { try { return new Intl.DisplayNames(["en"], { type: "currency" }).of(code) || code; } catch (e) { return code; } };
function renderCurrencyAddList() {
  const q = $("curSearch").value.trim().toLowerCase();
  const codes = Object.keys(rates.rates).filter((c) => /^[A-Z]{3}$/.test(c) && !curOf(c) && (!q || c.toLowerCase().includes(q) || curName(c).toLowerCase().includes(q))).sort();
  $("curAddList").innerHTML = codes.map((c) => `<button type="button" class="row" data-action="currency-pick" data-code="${esc(c)}"><span class="row-icon" style="background:var(--surface-soft)">${esc(curSym(c))}</span><span class="row-label">${esc(c)}<small>${esc(curName(c))}</small></span></button>`).join("") || `<p class="row-hint">No matching currency.</p>`;
}
function openCurrencyAdd() { $("curSearch").value = ""; renderCurrencyAddList(); openDlg("currencyEditDialog"); }
function readImage(file, max, q, cb) {
  const fr = new FileReader();
  fr.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", q)); }; img.onerror = () => toast("Could not read this image"); img.src = fr.result; };
  fr.readAsDataURL(file);
}
function download(name, text, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function validateBackup(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return "This file is not a My Ledger backup.";
  if (!Array.isArray(o.records) || !Array.isArray(o.categories)) return "Backup is missing records or categories.";
  if (o.settings !== undefined && (typeof o.settings !== "object" || o.settings === null)) return "Backup settings are invalid.";
  return null;
}
let pendingRestore = null, pendingMerge = null;
/* Additive import: match categories by name+kind and subcategories by name, add what is missing, skip records already imported (srcId). Never removes anything. */
function planMerge(inc) {
  const cur = clone(state), catMap = {}, tagMap = {}; let newCats = 0, newTags = 0, newCur = 0, added = 0, skipped = 0;
  const have = new Set(cur.records.map((r) => r.srcId).filter(Boolean));
  inc.categories.forEach((c) => {
    let m = cur.categories.find((x) => x.kind === c.kind && x.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    if (!m) { m = { ...c, id: makeId("cat"), order: cur.categories.length, tags: [] }; cur.categories.push(m); newCats++; }
    catMap[c.id] = m.id;
    c.tags.forEach((t) => {
      let mt = m.tags.find((x) => x.name.trim().toLowerCase() === t.name.trim().toLowerCase());
      if (!mt) { mt = { id: makeId("tag"), name: t.name, order: m.tags.length, archived: false }; m.tags.push(mt); newTags++; }
      tagMap[t.id] = mt.id;
    });
  });
  const used = new Set(inc.records.map((r) => r.currencyCode));
  inc.currencies.forEach((c) => { if (used.has(c.code) && !cur.currencies.some((x) => x.code === c.code)) { cur.settings.removedCurrencies = (cur.settings.removedCurrencies || []).filter((x) => x !== c.code); cur.currencies.push({ ...c, id: "cur-" + c.code.toLowerCase(), order: cur.currencies.length }); newCur++; } });
  inc.records.forEach((r) => {
    if (r.srcId && have.has(r.srcId)) { skipped++; return; }
    cur.records.push({ ...r, id: makeId("rec"), categoryId: catMap[r.categoryId] || r.categoryId, tagId: r.tagId ? (tagMap[r.tagId] || null) : null }); added++;
  });
  return { cur, newCats, newTags, newCur, added, skipped };
}
function handleRestoreFile(file) { const fr = new FileReader(); fr.onload = () => previewRestore(String(fr.result)); fr.readAsText(file); }
function previewRestore(text) {
  {
    let o; try { o = JSON.parse(text); } catch (e) { toast("Not a valid backup. Nothing changed."); return; }
    const bad = validateBackup(o); if (bad) { toast(bad + " Nothing changed."); return; }
    if (o.mergeImport) {
      const inc = normalizeState(o), pl = planMerge(inc); pendingMerge = pl.cur; pendingRestore = null;
      $("restorePreviewBody").innerHTML = `<p><b>Merge import</b> (nothing is removed)<br>New records: <b>${pl.added}</b> · already imported: <b>${pl.skipped}</b><br>New categories: <b>${pl.newCats}</b> · new subcategories: <b>${pl.newTags}</b><br>New currencies: <b>${pl.newCur}</b></p><p class="muted">Your current ${state.records.length} records stay. A safety copy is saved first.</p>`;
      openDlg("restorePreviewDialog"); return;
    }
    pendingMerge = null; pendingRestore = normalizeState(o); const dates = pendingRestore.records.map((r) => r.date).sort();
    $("restorePreviewBody").innerHTML = `<p>Records: <b>${pendingRestore.records.length}</b><br>Categories: <b>${pendingRestore.categories.length}</b><br>Recurring rules: <b>${pendingRestore.recurringRules.length}</b><br>` +
      `Date range: <b>${esc(dates[0] || "—")} → ${esc(dates[dates.length - 1] || "—")}</b><br>Needs review: <b>${pendingRestore.quarantine.length}</b></p><p class="muted">Current data (${state.records.length} records) will be replaced. A safety copy is saved first. Your PIN settings are kept.</p>`;
    openDlg("restorePreviewDialog");
  }
}
function confirmRestore() {
  if (pendingMerge) {
    try { localStorage.setItem(APP_DATA_KEY + "_premerge_" + Date.now(), JSON.stringify(state)); } catch (e) { toast("Cannot create safety copy. Import cancelled."); return; }
    const m = pendingMerge; pendingMerge = null; m.settings.tidy108 = false;
    if (commit(() => { state = normalizeState(m); })) { tidy108(); closeDlg("restorePreviewDialog"); runReconcile(); renderAll(); toast("Import complete"); } return;
  }
  if (!pendingRestore) return;
  try { localStorage.setItem(APP_DATA_KEY + "_prerestore_" + Date.now(), JSON.stringify(state)); } catch (e) { toast("Cannot create safety copy. Restore cancelled."); return; }
  const incoming = pendingRestore; pendingRestore = null; incoming.settings.lock = clone(state.settings.lock);
  if (commit(() => { state = incoming; })) { closeDlg("restorePreviewDialog"); runReconcile(); renderAll(); toast("Backup restored"); }
}
function markBackup() { commit(() => { state.settings.lastBackupAt = new Date().toISOString(); }); renderBanners(); if (ui.pages) renderSettings(); }
const backupJSON = () => JSON.stringify({ ...state, settings: { ...state.settings, lock: { enabled: false, salt: "", hash: "", recSalt: "", recHash: "" } } }, null, 2);
function csvCell(v) { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function exportCSV() {
  const rows = [["Date", "Time", "Type", "Label", "Category", "Subcategory", "Note", "Amount", "Currency", "Amount SGD"].join(",")];
  state.records.slice().sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)).forEach((r) => {
    const b = baseOf(r), bd = repeatBadge(r); rows.push([r.date, r.time, r.type, csvCell(bd ? bd.t : ""), csvCell(r.categoryNameSnapshot), csvCell(r.tagNameSnapshot), csvCell(r.note), r.amount, r.currencyCode, b === null ? "" : round2(b)].join(","));
  });
  download(`my-ledger-${todayStr()}.csv`, "﻿" + rows.join("\r\n"), "text/csv;charset=utf-8");
}

/* ===== Category helpers ===== */
function deleteOrArchive(id, after) {
  const c = catOf(id); if (!c) return;
  if (prot()) return lockedMsg();
  if (catUsed(id)) commitU(`"${c.name}" archived (history kept)`, () => { catOf(id).archived = true; });
  else commitU(`"${c.name}" deleted`, () => { state.categories = state.categories.filter((x) => x.id !== id); });
  if (after) after();
}
function saveCategory() {
  const d = catDraft; if (!d) return; const name = $("catNameInput").value.trim();
  if (!name) return toast("Enter a category name.");
  const tags = d.tags.filter((t) => t.archived || t.name.trim()).map((t) => ({ ...t, name: t.name.trim() })), seen = new Set();
  for (const t of tags) { const k = t.name.toLowerCase(); if (seen.has(k)) return toast(`Duplicate subcategory: ${t.name}`); seen.add(k); }
  const act = tags.filter((t) => !t.archived).sort((a, b) => a.order - b.order); act.forEach((t, i) => { t.order = i; });
  commit(() => {
    if (d.isNew) state.categories.push({ id: d.id, kind: d.kind, name, icon: d.icon, color: d.color, order: state.categories.length, archived: false, tags });
    else Object.assign(catOf(d.id), { kind: d.kind, name, icon: d.icon, color: d.color, tags });
  });
  goBack(); toast("Category saved");
}

/* ===== App lock (PIN only; Log out = lock, never deletes data) ===== */
async function sha(text) {
  try { if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); } } catch (e) { /* fall through */ }
  let h = 5381; for (const c of text) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "f" + h.toString(16);
}
let lk = { mode: "unlock", buf: "", first: "", after: null };
function renderDots() { $("lockDots").innerHTML = [0, 1, 2, 3].map((i) => `<i class="${i < lk.buf.length ? "on" : ""}"></i>`).join(""); }
function showLock(mode, title, after) {
  lk = { mode, buf: "", first: "", after: after || null }; $("lockTitle").textContent = title; $("lockMsg").textContent = "";
  $("lockCancel").classList.toggle("hidden", mode === "unlock"); $("lockRecovery").classList.toggle("hidden", mode !== "unlock"); $("lockBio").classList.toggle("hidden", !(mode === "unlock" && state.settings.lock.bio && bioSupported())); $("lockScreen").classList.remove("hidden"); renderDots();
}
/* Face ID / Touch ID via WebAuthn platform authenticator: a convenience unlock only (PIN remains the fallback). */
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))), unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const bioSupported = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.isSecureContext);
async function bioEnroll() {
  if (!bioSupported()) return toast("Face ID is not available in this browser.");
  try {
    const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "My Ledger" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "my-ledger", displayName: "My Ledger" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" }, timeout: 60000 } });
    if (!cred) throw new Error("no credential");
    commit(() => { state.settings.lock.bio = b64(cred.rawId); }); renderAll(); toast("Face ID turned on.");
  } catch (e) { renderAll(); toast("Face ID setup failed: " + (e && e.name ? e.name : "error")); }
}
async function bioUnlock() {
  const L = state.settings.lock; if (!L.enabled || !L.bio || !bioSupported()) return;
  try {
    const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: "public-key", id: unb64(L.bio) }], userVerification: "required", timeout: 60000 } });
    if (r && lk.mode === "unlock") { hideLock(); renderAll(); }
  } catch (e) { $("lockMsg").textContent = "Face ID did not work. Enter your PIN."; }
}
const hideLock = () => { $("lockScreen").classList.add("hidden"); lk.buf = ""; };
async function lockKey(k) {
  if (k === "del") lk.buf = lk.buf.slice(0, -1); else if (lk.buf.length < 4) lk.buf += k;
  renderDots(); if (lk.buf.length < 4) return;
  const pin = lk.buf, L = state.settings.lock; lk.buf = "";
  if (lk.mode === "unlock" || lk.mode === "verify") {
    if ((await sha(L.salt + pin)) === L.hash) { const a = lk.after; hideLock(); if (a) a(); } else { $("lockMsg").textContent = "Wrong PIN. Try again."; renderDots(); }
  } else if (lk.mode === "set1") { lk.first = pin; lk.mode = "set2"; $("lockTitle").textContent = "Confirm PIN"; $("lockMsg").textContent = ""; renderDots(); }
  else if (lk.mode === "set2") {
    if (pin !== lk.first) { lk.mode = "set1"; $("lockTitle").textContent = "Create a 4-digit PIN"; $("lockMsg").textContent = "PINs did not match."; renderDots(); } else await savePin(pin);
  }
}
async function savePin(pin) {
  const salt = makeId("s"), recSalt = makeId("r"), alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let code = "";
  for (let i = 0; i < 8; i++) code += alpha[Math.floor(Math.random() * alpha.length)];
  const hash = await sha(salt + pin), recHash = await sha(recSalt + code);
  commit(() => { state.settings.lock = { enabled: true, salt, hash, recSalt, recHash }; });
  hideLock(); renderAll(); showSheet(`Recovery code: ${code.slice(0, 4)}-${code.slice(4)}. Write it down; it is shown only once.`, [{ label: "I saved it", run: () => {} }]);
}
async function recoverPin() {
  const code = (window.prompt ? window.prompt("Enter your recovery code") : "") || "", L = state.settings.lock;
  if (!code) return;
  if ((await sha(L.recSalt + code.toUpperCase().replace(/[^A-Z0-9]/g, ""))) === L.recHash) {
    commit(() => { state.settings.lock = { enabled: false, salt: "", hash: "", recSalt: "", recHash: "" }; }); hideLock(); renderAll(); toast("Lock removed. Your data is untouched. Set a new PIN in Profile.");
  } else $("lockMsg").textContent = "Recovery code did not match.";
}

/* ===== Event handling ===== */
let lpTimer = null, lpFired = 0;
const shiftPeriod = (key, scopeKey, k) => { if (ui[scopeKey] === "all") return; const mo = ui[key]; ui[key] = ui[scopeKey] === "year" ? { y: mo.y + k, m: mo.m } : addMonths(mo.y, mo.m, k); renderAll(); };
const setSetting = (k, v) => { commit(() => { state.settings[k] = v; }); renderAll(); };
const pickMonth = (key) => openDatePicker({ mode: "month", value: ymd(ui[key].y, ui[key].m, 1), onSelect: (d) => { const p = parseYMD(d); ui[key] = { y: p.y, m: p.m }; renderAll(); } });
const recId = (el) => el.dataset.id;
function endBudget(save) {
  const i = $("budgetInput"); if (i.classList.contains("hidden")) return;
  if (save) { const v = toNum(i.value); commit(() => { state.settings.monthlyBudget = v !== null && v >= 0 ? v : 0; }); }
  i.classList.add("hidden"); $("budgetTotal").classList.remove("hidden"); renderAll();
}
const A = {
  "recovery-export": () => { download("my-ledger-raw-data.txt", rawCorrupt || "", "text/plain"); recoveryMode = false; renderAll(); toast("Raw data exported. A fresh ledger was started."); },
  "retry-rates": () => { fetchRates(true); toast("Updating rates…"); },
  "home-prev": () => shiftPeriod("homeMonth", "homeScope", -1), "home-next": () => shiftPeriod("homeMonth", "homeScope", 1),
  "details-prev": () => shiftPeriod("detailsMonth", "x", -1), "details-next": () => shiftPeriod("detailsMonth", "x", 1),
  "stats-prev": () => shiftPeriod("statsMonth", "statsScope", -1), "stats-next": () => shiftPeriod("statsMonth", "statsScope", 1),
  "open-month-picker": (el) => ui[el.dataset.target + "Scope"] === "all" ? null : pickMonth(el.dataset.target + "Month"),
  "home-edit-done": () => { ui.homeEdit = false; renderAll(); },
  "toggle-group": (el) => { const g = el.dataset.group, h = state.settings.homeExpanded; commit(() => { state.settings.homeExpanded = { ...h, [g]: !h[g] }; }); renderAll(); },
  "toggle-backup": () => { ui.backupOpen = !ui.backupOpen; renderSettings(); },
  "toggle-hide-income": () => setSetting("hideIncome", !state.settings.hideIncome),
  "edit-budget": () => { if (ui.statsScope !== "month") return toast("Edit the budget in Month view"); const i = $("budgetInput"); i.value = state.settings.monthlyBudget || ""; $("budgetTotal").classList.add("hidden"); i.classList.remove("hidden"); i.focus(); },
  "cal-day": (el) => jumpToDay(el.dataset.date),
  "toggle-filter": (el) => { const p = $("filterPanel"); p.classList.toggle("hidden"); el.setAttribute("aria-expanded", String(!p.classList.contains("hidden"))); },
  "clear-filter": () => { ui.from = ui.to = ui.fCat = ui.fTag = ui.fPhoto = ""; renderAll(); },
  "photo-view": (el) => { const r = el.dataset.id ? state.records.find((x) => x.id === el.dataset.id) : null; viewPhoto(r ? r.photo : fm.photo); },
  "photo-save": () => savePhoto(), "photo-close": () => closeDlg("photoViewer"),
  "pick-date": (el) => {
    const t = el.dataset.target;
    if (t === "form") { if (fm.mode === "rule" && fm.ex && (fm.ex.generatedMonths || []).length) return toast("Start date is locked once records exist."); openDatePicker({ value: fm.date, time: fm.mode === "record" ? fm.time : undefined, title: fm.mode === "rule" ? "Start date" : "Date & time", onSelect: (d, tm) => { fm.date = d; if (tm) fm.time = tm; renderForm(); } }); }
    else if (t === "filterFrom") openDatePicker({ value: ui.from, allowClear: true, title: "From date", onSelect: (d) => { ui.from = d; renderAll(); } });
    else if (t === "filterTo") openDatePicker({ value: ui.to, allowClear: true, title: "To date", onSelect: (d) => { ui.to = d; renderAll(); } });
    else if (t === "ruleEnd") openDatePicker({ value: fm.rep.end || fm.date, min: fm.date, allowClear: true, title: "End date", onSelect: (d) => { fm.rep.end = d; renderForm(); } });
  },
  "toggle-accordion": (el) => { const a = el.closest(".accordion"), was = a.classList.contains("open"); a.classList.toggle("open", !was); el.setAttribute("aria-expanded", String(!was)); },
  "toggle-swatches": (el) => { const g = $(el.dataset.target); g.classList.toggle("hidden"); el.setAttribute("aria-expanded", String(!g.classList.contains("hidden"))); },
  "open-page": (el) => openPage(el.dataset.page),
  "goto-settings": () => setTab("settings"), "asset-add": () => openAssetEdit(null), "prop-plus": () => showSheet("Add", [{ label: "📁  New Category", run: () => openAssetCatEdit(null) }, { label: "💼  New Asset", run: () => openAssetEdit(null) }]), "sell-open": () => openSell(), "sell-save": () => saveSell(), "asset-purpose": (el) => { ui.assetPurpose = el.dataset.p; renderAssetPage(); }, "purpose-pick": (el) => { fm.purpose = fm.purpose === el.dataset.p ? "" : el.dataset.p; renderForm(); }, "open-asset": (el) => { ui.assetId = el.dataset.id; ui.assetFilter = "all"; ui.assetPurpose = "all"; showPage("asset"); renderAll(); },
  "asset-edit": () => openAssetEdit(ui.assetId), "asset-edit-row": (el) => { closeSwipes(); openAssetEdit(el.dataset.id); }, "asset-save": () => saveAsset(),
  "asset-delete": () => { const id = asForm.id; if (archiveAsset(id, true)) closeDlg("assetDialog"); }, "asset-delete-row": (el) => { closeSwipes(); archiveAsset(el.dataset.id, true); },
  "asset-archive": (el) => { closeSwipes(); archiveAsset(el.dataset.id, false); }, "asset-purge": (el) => { closeSwipes(); purgeAsset(el.dataset.id); },
  "as-icon-pick": () => pickAssetIcon(), "ac-icon-pick": () => pickAssetIcon(setCatIcon), "acat-add": () => openAssetCatEdit(null), "cat-edit": (el) => { closeSwipes(); openAssetCatEdit(el.dataset.id); }, "ac-save": () => saveAssetCat(),
  "asset-restore": (el) => { closeSwipes(); commit(() => { const a = state.assets.find((x) => x.id === el.dataset.id); if (a) { a.archived = false; assetCat(a).archived = false; } }); renderAll(); toast("Restored"); },
  "cat-archive": (el) => { closeSwipes(); archiveCat(el.dataset.id, false); }, "cat-delete": (el) => { closeSwipes(); archiveCat(el.dataset.id, true); }, "cat-purge": (el) => { closeSwipes(); purgeCat(el.dataset.id); },
  "cat-restore": (el) => { closeSwipes(); commit(() => { const c = state.assetCats.find((x) => x.id === el.dataset.id); if (c) c.archived = false; }); renderAll(); toast("Restored"); },
  "prop-toggle": (el) => { const k = ui.propView + el.dataset.id; ui.propOpen[k] = !ui.propOpen[k]; renderProperty(); },
  "asset-rec-add": () => openAssetForm({ assetId: ui.assetId }), "asset-rec-edit": (el) => { closeSwipes(); openAssetForm({ id: el.dataset.id }); }, "asset-rec-move": (el) => { closeSwipes(); moveAssetRec(el.dataset.id); },
  "asset-rec-delete": (el) => { closeSwipes(); const id = el.dataset.id; commitU("Record deleted", () => { state.assetRecords = state.assetRecords.filter((x) => x.id !== id); }); },
  "undo": () => undoLast(), "undo-close": () => hideUndo(),
  "backup": async () => { const name = `my-ledger-backup-${todayStr()}.json`, text = backupJSON();
    try { const f = new File([text], name, { type: "application/json" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "My Ledger backup" }); markBackup(); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    download(name, text, "application/json"); markBackup(); },
  "copy-backup": async () => { const text = backupJSON(); let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { try { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); ok = document.execCommand("copy"); t.remove(); } catch (e2) { ok = false; } }
    if (ok) markBackup();
    toast(ok ? `Backup copied (${state.records.length} records). Paste it into Notes to keep it.` : "Could not copy. Use the backup file instead."); },
  "paste-restore": () => { $("pasteBackup").value = ""; openDlg("pasteDialog"); },
  "paste-restore-go": () => { const t = $("pasteBackup").value.trim(); if (!t) return toast("Paste the backup text first."); closeDlg("pasteDialog"); previewRestore(t); },
  "restore": () => $("restoreFileInput").click(), "restore-confirm": () => confirmRestore(), "export-csv": () => exportCSV(),
  "add-record": () => openForm({}), "back": () => goBack(), "close-dialog": (el) => { const d = el.closest("dialog"); if (d) d.close(); },
  "sheet-close": () => closeSheet(),
  "pick-currency": () => {
    if (fm.mode === "asset") return;
    $("currencyPickerList").innerHTML = !state.currencies.length ? `<p class="row-hint">No currencies. Add one in Settings → Currencies.</p>` : state.currencies.map((c) => `<button type="button" class="row" data-action="select-currency" data-code="${esc(c.code)}"><span class="row-icon" style="background:var(--surface-soft)">${esc(c.symbol)}</span><span class="row-label">${esc(c.code)}<small>${esc(c.name)}</small></span>${c.code === fm.currency ? "✓" : ""}</button>`).join("");
    openDlg("currencyPickerDialog");
  },
  "select-currency": (el) => { fm.currency = el.dataset.code; closeDlg("currencyPickerDialog"); updateNumpad(); },
  "backspace": () => { calcBackspace(); updateNumpad(); },
  "numpad-main": () => { if (calc.op) { calcEval(); updateNumpad(); } else saveForm(); },
  "tool-note": () => { fm.panel = fm.panel === "note" ? "" : "note"; renderForm(); if (fm.panel === "note") $("formNote").focus(); },
  "tool-photo": () => { fm.panel = fm.panel === "photo" ? "" : "photo"; renderForm(); },
  "tool-repeat": () => { if (fm.rep.on && fm.panel === "repeat") { fm.rep.on = false; fm.panel = ""; } else { fm.rep.on = true; fm.panel = "repeat"; } renderForm(); },
  "photo-remove": () => { fm.photo = ""; renderForm(); },
  "form-subs": () => { const id = fm.catId; if (!id) return; closeDlg("formDialog"); openCategoryEdit(id); },
  "dp-prev": () => dpNav(-1), "dp-next": () => dpNav(1),
  "dp-title": () => { if (DP.view === "day") DP.view = "month"; else if (DP.view === "month") { DP.view = "year"; DP.yb = DP.y - 4; } renderDP(); },
  "dp-clear": () => dpFinish(""), "dp-done": () => dpFinish(DP.o.value, $("dpTime").value || "00:00"),
  "dp-today": () => { const t = todayStr(); if (DP.o.mode === "month") dpFinish(t.slice(0, 7) + "-01"); else if (DP.o.time !== undefined) { DP.o.value = t; const p = parseYMD(t); DP.y = p.y; DP.m = p.m; DP.view = "day"; renderDP(); } else dpFinish(t); },
  "scope-choice": (el) => applyRuleScope(el.dataset.scope),
  "open-detail": (el) => { const c = el.closest(".swipe-content"); if (c && c.classList.contains("open")) closeSwipes(); else openDetail(recId(el)); },
  "rec-edit": (el) => { closeDlg("detailDialog"); closeSwipes(); openForm({ id: recId(el) }); },
  "rec-open": (el) => openDetail(el.dataset.id),
  "rec-refund": (el) => { closeDlg("detailDialog"); closeSwipes(); openForm({ refundOf: recId(el) }); },
  "rec-copy": (el) => { closeDlg("detailDialog"); closeSwipes(); openForm({ copyOf: recId(el) }); },
  "rec-delete": (el) => { closeDlg("detailDialog"); closeSwipes(); deleteRecord(recId(el)); },
  "use-template": (el) => { const t = state.quickTemplates.find((x) => x.id === recId(el)); if (t) openForm({ tpl: t }); },
  "add-template": () => openForm({ mode: "template" }), "edit-template": (el) => { const c = el.closest(".swipe-content"); if (c && c.classList.contains("open")) closeSwipes(); else { closeSwipes(); openForm({ mode: "template", id: recId(el) }); } },
  "tpl-delete": (el) => confirmSheet("Delete this template?", "Delete", () => { commit(() => { state.quickTemplates = state.quickTemplates.filter((t) => t.id !== recId(el)); }); renderAll(); }),
  "cat-tap": (el) => { if (Date.now() - lpFired < 700 || Date.now() - swipeGuard < 350) return; if (ui.homeEdit) openCategoryEdit(recId(el)); else openForm({ categoryId: recId(el) }); },
  "categories-toggle-edit": () => { ui.catEdit = !ui.catEdit; renderCategoriesPage(); },
  "add-category": () => openCategoryEdit(null), "edit-category": (el) => openCategoryEdit(recId(el)),
  "cat-minus": (el) => deleteOrArchive(recId(el)), "cat-restore": (el) => { commit(() => { catOf(recId(el)).archived = false; }); renderAll(); },
  "save-category": () => saveCategory(),
  "change-icon": () => { $("iconGrid").innerHTML = ICONS.map((i) => `<button type="button" class="dp-cell" data-icon="${esc(i)}">${esc(i)}</button>`).join(""); openDlg("iconDialog"); },
  "add-tag": () => { const n = catDraft.tags.reduce((m, t) => Math.max(m, t.order), -1) + 1; catDraft.tags.push({ id: makeId("tag"), name: "", order: n, archived: false }); renderCategoryEdit(); const inp = [...document.querySelectorAll("#tagList .tag-name")].pop(); if (inp) inp.focus(); },
  "tag-minus": (el) => { const t = catDraft.tags.find((x) => x.id === recId(el)); if (!t) return; if (!catDraft.isNew && t.name && tagUsed(catDraft.id, t)) { t.archived = true; toast("Used by records — archived instead of deleted"); } else catDraft.tags = catDraft.tags.filter((x) => x !== t); renderCategoryEdit(); },
  "tag-restore": (el) => { const t = catDraft.tags.find((x) => x.id === recId(el)); if (t) { t.archived = false; t.order = catDraft.tags.length; renderCategoryEdit(); } },
  "delete-category": () => deleteOrArchive(catDraft.id, () => goBack()),
  "add-rule": () => openForm({ mode: "rule" }), "rule-edit": (el) => { const c = el.closest(".swipe-content"); if (c && c.classList.contains("open")) closeSwipes(); else { closeSwipes(); openForm({ mode: "rule", id: recId(el) }); } },
  "rule-archive": (el) => confirmSheet("Archive this rule? Records already generated stay untouched.", "Archive", () => { commit(() => { const r = state.recurringRules.find((x) => x.id === recId(el)); r.archived = true; r.active = false; r.pausedRanges.push({ from: todayStr(), to: null }); }); renderAll(); }),
  "rule-restore": (el) => { const id = recId(el); closeSwipes(); openDatePicker({ value: todayStr(), title: "Resume from", onSelect: (d) => { commit(() => { const r = state.recurringRules.find((x) => x.id === id); const open = r.pausedRanges.filter((p) => !p.to).pop(); if (open) open.to = d; r.archived = false; r.active = true; }); runReconcile(); renderAll(); toast("Rule resumed"); } }); },
  "rule-delete": (el) => confirmSheet("Delete this rule? Records already generated are kept.", "Delete", () => { commit(() => { state.recurringRules = state.recurringRules.filter((r) => r.id !== recId(el)); }); renderAll(); }),
  "form-cat-pick": () => { if (fm.mode === "asset") return pickAsset(); const cats = sortedCats(fm.type), cur = catOf(fm.catId); const list = cur && !cats.includes(cur) ? [cur].concat(cats) : cats;
    $("catPickGrid").innerHTML = list.map((c) => `<button type="button" class="chip cat-chip${c.id === fm.catId ? " active" : ""}" data-action="form-cat-select" data-cat="${esc(c.id)}"><span>${esc(c.icon)}</span><span>${esc(c.name)}</span></button>`).join("") || `<span class="muted">No ${fm.type} categories.</span>`; openDlg("catPickDialog"); },
  "form-cat-select": (el) => { fm.catId = el.dataset.cat; fm.subId = ""; fm.legacy = ""; closeDlg("catPickDialog"); renderForm(); },
  "cloud-restore": async () => { if (!cloud.col) return toast("Cloud copy is not available here."); const c = await cloudPull().catch(() => null); if (!c) return toast("No cloud copy yet.");
    confirmSheet(`Replace this device's data with the cloud copy (${c.records} records, ${c.at.slice(0, 16).replace("T", " ")})?`, "Restore", () => { applyCloud(c); toast("Restored from cloud copy"); }); },
  "banner-close": (el) => { if (el.dataset.banner === "rates") { try { localStorage.setItem(RATE_HIDE_KEY, String(Date.now())); } catch (e) { /* ignore */ } } else ui.hideUnconv = true; renderBanners(); },
  "backup-snooze": () => { try { localStorage.setItem(BACKUP_SNOOZE_KEY, String(Date.now())); } catch (e) { /* ignore */ } renderBanners(); },
  "add-currency": () => openCurrencyAdd(),
  "currency-pick": (el) => { const code = el.dataset.code; if (curOf(code)) return; commit(() => { state.currencies.push({ id: makeId("cur"), code, symbol: curSym(code), name: curName(code), custom: true }); state.settings.removedCurrencies = (state.settings.removedCurrencies || []).filter((x) => x !== code); }); closeDlg("currencyEditDialog"); renderAll(); toast(code + " added"); },
  "currency-default": (el) => { closeSwipes(); const c = curOf(el.dataset.code); if (c) setSetting("defaultCurrencyId", c.id); },
  "currency-delete": (el) => { closeSwipes(); const code = el.dataset.code, c = curOf(code); if (!c) return; const n = state.records.filter((r) => r.currencyCode === code).length;
    confirmSheet(n ? `${n} record(s) use ${code}. They keep their amounts; the currency just leaves your list.` : `Delete ${code}?`, "Delete", () => { commit(() => {
      state.currencies = state.currencies.filter((x) => x.id !== c.id); if (!c.custom && !state.settings.removedCurrencies.includes(code)) state.settings.removedCurrencies.push(code);
      if (state.settings.defaultCurrencyId === c.id) state.settings.defaultCurrencyId = state.currencies.find((x) => !x.generic)?.id || ""; }); renderAll(); toast("Currency deleted"); }); },
  "save-profile": () => {
    commit(() => { const s = state.settings; s.userName = $("profileNameInput").value.trim().slice(0, 20) || "Rek"; s.userId = $("profileIdInput").value.trim().replace(/\s+/g, "").slice(0, 24); if (prof.avatar) s.userAvatar = prof.avatar; });
    goBack(); toast("Profile saved");
  },
  "change-pin": () => showLock("verify", "Enter current PIN", () => showLock("set1", "Create a 4-digit PIN")),
  "logout": () => { if (!state.settings.lock.enabled) return toast("Turn on App Lock first. Log out only locks the app; your data is kept."); showLock("unlock", "Enter PIN"); },
  "lock-cancel": () => { hideLock(); renderAll(); }, "lock-bio": () => { bioUnlock(); }, "lock-recovery": () => { recoverPin(); }
};
function catMenu(id, x, y) {
  showCtx(x, y, [
    { label: "Edit Category & Subcategories", run: () => openCategoryEdit(id) },
    { label: "Add Subcategory", run: () => { openCategoryEdit(id); A["add-tag"](); } },
    { label: "Reorder Categories", run: () => { ui.homeEdit = true; renderAll(); } },
    { label: "Archive / Delete", danger: true, run: () => deleteOrArchive(id) }
  ]);
}
const segHandlers = {
  viewSeg: (s) => { ui.view = s.dataset.view; renderDetails(); },
  homeScope: (s) => { ui.homeScope = s.dataset.scope; renderHome(); },
  statsScope: (s) => { ui.statsScope = s.dataset.scope; renderStats(); },
  formTypeSeg: (s) => { if (fm.mode === "asset") { fm.kind = s.dataset.type; if (fm.kind === "out" && !fm.ex) fm.part = principalLeft(fm.assetId) > 0 ? "principal" : "profit"; return renderForm(); } if (fm.mode === "record" && (fm.refundOf || (fm.ex && fm.ex.isRefund))) { fm.reimb = s.dataset.type === "reimb"; return renderForm(); } if (fm.typeLocked) return; fm.type = s.dataset.type; const c = catOf(fm.catId); if (!c || c.kind !== fm.type) { fm.catId = sortedCats(fm.type)[0]?.id || null; fm.subId = ""; fm.legacy = ""; } renderForm(); },
  repeatKind: (s) => { if ($("repeatKind").classList.contains("locked")) return; fm.rep.kind = s.dataset.kind; renderForm(); },
  catKindSeg: (s) => { if (catDraft) { catDraft.kind = s.dataset.kind; renderCategoryEdit(); } },
  categoriesSegment: (s) => { ui.catFilter = s.dataset.filter; renderCategoriesPage(); },
  propViewSeg: (s) => { ui.propView = s.dataset.view; renderProperty(); }, assetFilterSeg: (s) => { ui.assetFilter = s.dataset.filter; renderAssetPage(); },
  formPartSeg: (s) => { fm.part = s.dataset.part; renderForm(); },
  recurringSegment: (s) => { ui.ruleFilter = s.dataset.filter; renderRecurringPage(); }
};
function onClick(e) {
  const t = e.target;
  if (t.closest("[data-ctx]")) { const it = ctxItems[Number(t.closest("[data-ctx]").dataset.ctx)]; closeCtx(); if (it) it.run(); return; }
  if (t.closest("[data-sheet]")) { const it = sheetItems[Number(t.closest("[data-sheet]").dataset.sheet)]; closeSheet(); if (it) it.run(); return; }
  const pk = t.closest("[data-pin]"); if (pk) return void lockKey(pk.dataset.pin);
  if (t.closest(".row-handle")) return;
  const sw = t.closest(".swatch");
  if (sw) {
    const st = sw.parentElement.dataset.setting, v = sw.dataset.value;
    if (st === "themeColor" || st === "skinColor") setSetting(st, v); else if (st === "catColor" && catDraft) { catDraft.color = v; renderCategoryEdit(); }
    return;
  }
  const dd = t.closest("[data-dp-day]"); if (dd) return dpPick(dd.dataset.dpDay);
  const dm = t.closest("[data-dp-month]"); if (dm) { if (DP.o.mode === "month") return dpFinish(ymd(DP.y, Number(dm.dataset.dpMonth), 1)); DP.m = Number(dm.dataset.dpMonth); DP.view = "day"; return renderDP(); }
  const dy = t.closest("[data-dp-year]"); if (dy) { DP.y = Number(dy.dataset.dpYear); DP.view = "month"; return renderDP(); }
  const ic = t.closest("[data-icon]"); if (ic) { catDraft.icon = ic.dataset.icon; closeDlg("iconDialog"); return renderCategoryEdit(); }
  const fs = t.closest("[data-sub]"); if (fs && fs.closest("#formSubs")) { fm.subId = fm.subId === fs.dataset.sub ? "" : fs.dataset.sub; return renderForm(); }
  const tab = t.closest(".tab-item[data-tab]"); if (tab) return setTab(tab.dataset.tab);
  const chip = t.closest("#typeChips .chip"); if (chip) { ui.type = chip.dataset.type; return renderDetails(); }
  const seg = t.closest(".segment");
  if (seg) { const h = segHandlers[seg.parentElement.id]; if (h) h(seg); return; }
  const key = t.closest(".numpad-key");
  if (key && key.dataset.key !== undefined) { calcDigit(key.dataset.key); return updateNumpad(); }
  if (key && key.dataset.op) { calcOperator(key.dataset.op); return updateNumpad(); }
  const act = t.closest("[data-action]");
  if (act && A[act.dataset.action]) {
    if (Date.now() - swipeGuard < 350 && act.closest(".swipe-content")) return;
    A[act.dataset.action](act, e);
  }
}
function wire() {
  document.addEventListener("click", onClick);
  document.addEventListener("pointerdown", (e) => { if ($("ctxRoot").firstChild && !e.target.closest(".ctx-menu")) closeCtx(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeCtx(); closeSheet(); } });
  enableSwipe($("recordList")); enableSwipe($("recurringList")); enableSwipe($("currencyList")); enableSwipe($("templateList")); enableSwipe($("propList")); enableSwipe($("assetRecList"));
  makeSortable($("currencyList"), ".swipe-container", ".row-handle", (ids) => { commit(() => { const m = new Map(state.currencies.map((c) => [c.id, c])); state.currencies = ids.map((i) => m.get(i)).filter(Boolean).concat(state.currencies.filter((c) => !ids.includes(c.id))); }); renderAll(); });
  makeSortable($("templateList"), ".swipe-container", ".row-handle", (ids) => { commit(() => { const m = new Map(state.quickTemplates.map((t) => [t.id, t])); state.quickTemplates = ids.map((i) => m.get(i)).filter(Boolean).concat(state.quickTemplates.filter((t) => !ids.includes(t.id))); }); renderAll(); });
  makeSortable($("categoriesList"), ".row[data-id]", ".row-handle", (ids) => { commit(() => applyOrder(state.categories, ids)); renderAll(); });
  makeSortable($("tagList"), ".row[data-id]", ".row-handle", (ids) => { applyOrder(catDraft.tags.filter((t) => !t.archived), ids); renderCategoryEdit(); });
  makeSortable($("recurringList"), ".swipe-container", ".row-handle", (ids) => { commit(() => applyOrder(state.recurringRules.filter((r) => !r.archived), ids)); renderAll(); });
  ["expenseGrid", "incomeGrid"].forEach((gid) => {
    const grid = $(gid);
    makeSortable(grid, ".category-card", null, (ids) => { commit(() => applyOrder(state.categories, ids)); renderAll(); }, () => ui.homeEdit);
    grid.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".category-card"); if (!c || ui.homeEdit) return; const x = e.clientX, y = e.clientY;
      clearTimeout(lpTimer); lpTimer = setTimeout(() => { lpFired = Date.now(); catMenu(c.dataset.id, x, y); }, 450);
      const cancel = (ev) => { if (ev.type === "pointermove" && Math.hypot(ev.clientX - x, ev.clientY - y) < 8) return; clearTimeout(lpTimer); document.removeEventListener("pointermove", cancel); document.removeEventListener("pointerup", cancel); document.removeEventListener("pointercancel", cancel); };
      document.addEventListener("pointermove", cancel); document.addEventListener("pointerup", cancel); document.addEventListener("pointercancel", cancel);
    });
    grid.addEventListener("contextmenu", (e) => { const c = e.target.closest(".category-card"); if (c) { e.preventDefault(); lpFired = Date.now(); catMenu(c.dataset.id, e.clientX, e.clientY); } });
  });
  let dpx = null; const dg = $("dpGrid");
  dg.addEventListener("pointerdown", (e) => { dpx = e.clientX; });
  dg.addEventListener("pointerup", (e) => { if (dpx === null) return; const dx = e.clientX - dpx; dpx = null; if (Math.abs(dx) > 50) { swipeGuard = Date.now(); dpNav(dx < 0 ? 1 : -1); } });
  $("searchInput").addEventListener("input", (e) => { ui.search = e.target.value; renderDetails(); });
  $("filterCategory").addEventListener("change", (e) => { ui.fCat = e.target.value; ui.fTag = ""; renderDetails(); });
  $("filterTag").addEventListener("change", (e) => { ui.fTag = e.target.value; renderDetails(); });
  $("filterPhoto").addEventListener("change", (e) => { ui.fPhoto = e.target.value; renderDetails(); });
  wirePhotoViewer();
  $("appearanceMode").addEventListener("change", (e) => setSetting("appearanceMode", e.target.value === "auto" ? "system" : e.target.value));
  $("protectSelect").addEventListener("change", (e) => setSetting("protectDelete", e.target.value === "on"));
  $("fontSizeSelect").addEventListener("change", (e) => setSetting("fontSize", e.target.value));
  $("fontFormatSelect").addEventListener("change", (e) => setSetting("fontFormat", e.target.value));
  $("backupEverySelect").addEventListener("change", (e) => { setSetting("backupEvery", e.target.value); renderBanners(); });
  $("dateFormatSelect").addEventListener("change", (e) => setSetting("dateFormat", e.target.value));
  $("timeFormatSelect").addEventListener("change", (e) => setSetting("timeFormat", e.target.value));
  $("bioToggle").addEventListener("change", (e) => { if (e.target.checked) bioEnroll(); else { commit(() => { state.settings.lock.bio = ""; }); renderAll(); } });
  $("lockToggle").addEventListener("change", (e) => { if (e.target.checked) showLock("set1", "Create a 4-digit PIN"); else showLock("verify", "Enter PIN to turn off", () => { commit(() => { state.settings.lock = { enabled: false, salt: "", hash: "", recSalt: "", recHash: "" }; }); renderAll(); toast("App Lock off"); }); });
  const bi = $("budgetInput"); bi.addEventListener("change", () => endBudget(true)); bi.addEventListener("blur", () => endBudget(true)); bi.addEventListener("keydown", (e) => { if (e.key === "Enter") bi.blur(); else if (e.key === "Escape") endBudget(false); });
  $("asCat").addEventListener("change", asOwnToggle); $("sellPrice").addEventListener("input", sellRender);
  $("formNote").addEventListener("input", () => $("toolNote").classList.toggle("on", !!$("formNote").value.trim()));
  $("repeatInterval").addEventListener("input", (e) => { fm.rep.interval = e.target.value; }); $("repeatFreq").addEventListener("change", (e) => { fm.rep.freq = e.target.value; });
  $("repeatTotal").addEventListener("input", (e) => { fm.rep.total = e.target.value; });
  $("tagList").addEventListener("input", (e) => { const i = e.target.closest(".tag-name"); if (i && catDraft) { const t = catDraft.tags.find((x) => x.id === i.dataset.id); if (t) t.name = i.value; } });
  $("restoreFileInput").addEventListener("change", (e) => { const f = e.target.files && e.target.files[0]; if (f) handleRestoreFile(f); e.target.value = ""; });
  ["photoCamera", "photoLibrary"].forEach((id) => $(id).addEventListener("change", (e) => { const f = e.target.files && e.target.files[0]; if (f) readImage(f, 1280, 0.7, (u) => { fm.photo = u; renderForm(); }); e.target.value = ""; }));
  $("profileAvatarInput").addEventListener("change", (e) => { const f = e.target.files && e.target.files[0]; if (f) readImage(f, 160, 0.8, (u) => { prof.avatar = u; $("profileAvatarBig").src = u; $("profileAvatarBig").classList.remove("hidden"); $("profileAvatarFallback").classList.add("hidden"); }); e.target.value = ""; });
  $("formEl").addEventListener("submit", (e) => e.preventDefault());
  $("curSearch").addEventListener("input", renderCurrencyAddList);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { runReconcile(); renderAll(); if (state.records.some((r) => r.currencyCode !== GEN && baseOf(r) === null)) fetchRates(); } });
  window.addEventListener("online", () => fetchRates());
}
function makeHomeIcon() {
  try {
    if (/^https?:$/.test(location.protocol) && !/(^|\.)claude\.|usercontent/.test(location.hostname)) return null; /* hosted site: icon is embedded in index.html */
    const c = document.createElement("canvas"); c.width = c.height = 180; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, "#2ED0F4"); g.addColorStop(1, "#0C96D6"); x.fillStyle = g; x.fillRect(0, 0, 180, 180);
    x.fillStyle = "rgba(0,0,0,.18)"; x.beginPath(); x.arc(92, 98, 62, 0, 7); x.fill();
    const cg = x.createLinearGradient(0, 28, 0, 152); cg.addColorStop(0, "#FFD36B"); cg.addColorStop(1, "#F5A524"); x.fillStyle = cg; x.beginPath(); x.arc(90, 90, 62, 0, 7); x.fill();
    x.strokeStyle = "#FFF3C9"; x.lineWidth = 5; x.beginPath(); x.arc(90, 90, 50, 0, 7); x.stroke();
    x.fillStyle = "#B86E00"; x.font = "bold 76px Helvetica, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("$", 90, 96);
    const l = $("touchIcon"); if (l) l.href = c.toDataURL("image/png");
    return c;
  } catch (e) { return null; }
}
/* One-time tidy (v1.08): merge "Housing" into "Housing & Utilities" and give imported categories fitting icons. Nothing is deleted except the emptied Housing category. */
const TIDY_ICONS = { "food & drink": "🍽️", transportation: "🚌", "housing & utilities": "🏠", shopping: "🛍️", "misc.": "", investment: "📈", "health care": "🏥", salary: "💼", "grab car": "🚗" };
function tidy108() {
  if (state.settings.tidy108) return;
  const find = (n) => state.categories.find((c) => c.kind === "expense" && c.name.trim().toLowerCase() === n);
  const H = find("housing"), HU = find("housing & utilities");
  try { localStorage.setItem(APP_DATA_KEY + "_pretidy_" + Date.now(), JSON.stringify(state)); } catch (e) { return; }
  commit(() => {
    if (H && HU && H.id !== HU.id) {
      const map = {};
      H.tags.forEach((t) => { let m = HU.tags.find((x) => x.name.trim().toLowerCase() === t.name.trim().toLowerCase()); if (!m) { m = { id: t.id, name: t.name, order: HU.tags.length, archived: !!t.archived }; HU.tags.push(m); } map[t.id] = m.id; });
      const mv = (x) => { if (x.categoryId === H.id) { x.categoryId = HU.id; if (x.tagId) x.tagId = map[x.tagId] || x.tagId; if (x.categoryNameSnapshot) x.categoryNameSnapshot = HU.name; } };
      state.records.forEach(mv); state.recurringRules.forEach(mv); state.quickTemplates.forEach(mv);
      state.categories = state.categories.filter((c) => c.id !== H.id);
    }
    state.categories.forEach((c) => { const k = c.name.trim().toLowerCase(); if (k in TIDY_ICONS && (c.icon === "🏷️" || c.icon === "💰")) c.icon = TIDY_ICONS[k]; });
    state.settings.tidy108 = true;
  });
}
function stickyHeads() {
  document.querySelectorAll(".page").forEach((pg) => {
    const a = pg.firstElementChild; if (!a || a.classList.contains("sticky-top")) return;
    const w = document.createElement("div"); w.className = "sticky-top"; pg.insertBefore(w, a); w.appendChild(a);
    const b = w.nextElementSibling; if (b && b.classList.contains("period-bar")) w.appendChild(b);
  });
}
function init() {
  if (window.__stopInit) return;
  loadRatesCache(); state = loadState();
  const n = new Date(), mo = { y: n.getFullYear(), m: n.getMonth() + 1 };
  ui.homeMonth = { ...mo }; ui.detailsMonth = { ...mo }; ui.statsMonth = { ...mo };
  const step = (f) => { try { f(); } catch (e) { if (window.__ml) window.__ml.err = "init: " + (e && e.message) + (e && e.stack ? " " + String(e.stack).split("\n")[0] : ""); } };
  [pruneSafety, tidy108, fixUnconverted, runReconcile].forEach(step); wire(); step(renderAll);
  if (state.settings.lock.enabled) { showLock("unlock", "Enter PIN"); if (state.settings.lock.bio) bioUnlock(); }
  [fetchRates, cloudInit, makeHomeIcon, stickyHeads, dataGuard].forEach(step); if (window.__ml) window.__ml.ready = true;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* best effort */ }
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel="manifest"]')) navigator.serviceWorker.register("sw.js").catch(() => {});
}
document.addEventListener("DOMContentLoaded", init);
