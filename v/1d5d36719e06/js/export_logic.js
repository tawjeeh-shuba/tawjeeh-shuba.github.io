// منطق «التصدير» الخالص (الأمر 2: إكمال التصدير): بلا DOM ولا شبكة ولا استيراد من core.js، فيُختبر في node
// (scripts/export_complete_tests.mjs). تستعمله export.js وexport_extra.js.
import { colLabel, tableLabel, labelAr, uniqueLabels } from './col_ar.js';

// نصوص هذا الملف كلها هنا في مكان واحد (لمراجعة خبير التواصل)
export const TXT = {
  scoreHidden: 'الدرجة مخفية حسب الإعداد',
  hijriSuffix: ' (هجري)',
  gregSuffix: ' (ميلادي)',
  indexName: 'فهرس',
  indexTable: 'الجدول',
  indexRows: 'عدد الصفوف',
  indexSkipped: 'تعذّرت قراءته',
  keyName: 'مفتاح الأعمدة',
  keyTableAr: 'الجدول (عربي)',
  keyTableOrig: 'الجدول (الأصلي)',
  keyColAr: 'العمود (عربي)',
  keyColOrig: 'العمود (الأصلي)',
  capServer: (n) => `بعض الأوراق بلغت حدّ الخادم (${n} صف) فلم تُصدَّر كاملة. ضيّق الفترة أو الفلاتر (من تاريخ، إلى تاريخ، القسم، الموجه) ثم أعد التصدير.`,
  progress: (pct) => `جارٍ كتابة الملف… ${pct}٪`,
};

// ---------- (1) الدرجة في «التصدير الكامل»: قائمة صريحة لكل جدول (أعمدتها في 20261118000100_phase8_visits_archive.sql) ----------
// visits: score_pct (درجة الزيارة)، legacy_score_pct (درجتها في الأرشيف)، legacy_data (فيها «النسب القديمة» من الصف القديم: درجة مخفية داخل نص).
// visit_axis_scores.pct: نسبة المحور. teacher_eval_summary: pct (نسبة الملخص)، axis_pcts (نسب المحاور).
// teacher_item_latest: لا عمود درجة فيه أصلاً (مستوى لفظي فقط)، فقائمته فارغة قصداً. لا يُحذف عمود ليس درجة (التقدير اللفظي classification/band_code باقٍ).
export const SCORE_COLS = {
  visits: ['score_pct', 'legacy_score_pct', 'legacy_data'],
  visit_axis_scores: ['pct'],
  teacher_eval_summary: ['pct', 'axis_pcts'],
  teacher_item_latest: [],
};
export const scoreColumns = (table) => [...(SCORE_COLS[table] || [])];

// سجل التغييرات (audit_log) يحمل الصف كاملاً نصاً JSON في old_value/new_value (صفوف INSERT للزيارات فيها score_pct):
// ما دامت الدرجة مخفية تُحذف مفاتيح الدرجة من النص، ويُفرَّغ تغيير حقلُه عمود درجة، ويُفرَّغ نص لا يُقرأ JSON وفيه اسم عمود درجة (الأسلم).
const AUDIT_SCORE_TABLES = Object.keys(SCORE_COLS).filter((t) => SCORE_COLS[t].length);
const scrubAuditValue = (v, cols) => {
  if (v == null || v === '') return v;
  const s = String(v);
  if (!cols.some((k) => s.includes(k))) return v;
  let o;
  try { o = JSON.parse(s); } catch { return ''; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return '';
  let changed = false;
  for (const k of cols) if (k in o) { delete o[k]; changed = true; }
  return changed ? JSON.stringify(o) : (cols.some((k) => JSON.stringify(o).includes(`"${k}"`)) ? '' : v);
};
export function scrubAuditRow(r) {
  if (!r || !AUDIT_SCORE_TABLES.includes(r.table_name)) return r;
  const cols = SCORE_COLS[r.table_name];
  if (r.field && cols.includes(r.field)) return { ...r, old_value: r.old_value == null ? r.old_value : '', new_value: r.new_value == null ? r.new_value : '' };
  return { ...r, old_value: scrubAuditValue(r.old_value, cols), new_value: scrubAuditValue(r.new_value, cols) };
}

// تصدير «السجل» العادي (rpc_unified_log): نص «الحقل: القديم ← الجديد» لكل تغيير. ما دامت الدرجة مخفية لا يظهر حقل درجة
// (score_pct… في visits، وpct في visit_axis_scores…)، وتُنظَّف القيمة الكائنية من مفاتيح الدرجة. والدرجة مشغّلة: النص كما كان حرفياً.
export function logFieldsText(r, showScore) {
  const cols = !showScore && SCORE_COLS[r && r.table] && SCORE_COLS[r.table].length ? SCORE_COLS[r.table] : null;
  return ((r && r.fields) || []).map((x) => {
    if (!x.field) return '';
    if (!cols) return `${x.field}: ${x.old ?? '—'} ← ${x.new ?? '—'}`;
    if (cols.includes(x.field)) return '';
    const o = scrubAuditValue(x.old, cols), n = scrubAuditValue(x.new, cols);
    return `${x.field}: ${o ?? '—'} ← ${n ?? '—'}`;
  }).filter(Boolean).join('؛ ');
}

// ---------- التواريخ ----------
const RIYADH = 'Asia/Riyadh';
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)?$/;
const validDate = (s) => { const m = ISO_DATE.exec(s); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
// نوع القيمة: 'date' لتاريخ ISO، 'time' لوقت ISO، وإلا null
export function isoKind(v) {
  if (typeof v !== 'string') return null;
  if (ISO_DATE.test(v)) return validDate(v) ? 'date' : null;
  if (ISO_TIME.test(v) && validDate(v.slice(0, 10)) && !Number.isNaN(new Date(v.includes('T') || v.includes(' ') ? v.replace(' ', 'T') : v).getTime())) return 'time';
  return null;
}
// المنسّقات تُنشأ مرة واحدة (إنشاؤها لكل خلية كان يجمّد الصفحة: ~80 م.ث لكل ألف قيمة)، ونتائج التحويل تُحفظ لأن التواريخ تتكرر كثيراً
const FMT = {};
const fmt = (k, loc, o) => (FMT[k] ||= new Intl.DateTimeFormat(loc, o));
const memo = (f) => { let m = new Map(); return (v) => { let r = m.get(v); if (r === undefined) { if (m.size > 50000) m = new Map(); r = f(v); m.set(v, r); } return r; }; };
const G_DATE = { year: 'numeric', month: '2-digit', day: '2-digit' };
const G_TIME = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
const tp = (iso, k, o) => Object.fromEntries(fmt(k, 'en-CA', { timeZone: RIYADH, hourCycle: 'h23', ...o }).formatToParts(new Date(iso.replace(' ', 'T'))).map((x) => [x.type, x.value]));
// ميلادي: YYYY-MM-DD ؛ والوقت YYYY-MM-DD HH:mm بتوقيت الرياض
const gDate0 = memo((v) => {
  const k = isoKind(v); if (!k) return '';
  if (k === 'date') return v;
  const p = tp(v, 'gd', G_DATE); return `${p.year}-${p.month}-${p.day}`;
});
const gDateTime0 = memo((v) => {
  const k = isoKind(v); if (!k) return '';
  if (k === 'date') return v;
  const p = tp(v, 'gt', G_TIME); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
});
export const gDate = (v) => (typeof v === 'string' ? gDate0(v) : '');
export const gDateTime = (v) => (typeof v === 'string' ? gDateTime0(v) : '');
// هجري (أم القرى) كما يعرضه الموقع: «٣٠ رجب ١٤٤٨» بأرقام لاتينية
const hD = memo((g) => { try { return fmt('hd', 'ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`)); } catch { return ''; } });
const hDT = memo((v) => {
  const k = isoKind(v); if (!k) return '';
  if (k === 'date') return hijriDate(v);
  try { return fmt('ht', 'ar-SA-u-ca-islamic-umalqura-nu-latn', { dateStyle: 'medium', timeStyle: 'short', timeZone: RIYADH }).format(new Date(v.replace(' ', 'T'))); } catch { return ''; }
});
export function hijriDate(v) { const g = gDate(v); return g ? hD(g) : ''; }
export function hijriDateTime(v) { return typeof v === 'string' ? hDT(v) : ''; }

// ---------- (2) التاريخان: عمود ميلادي بجانب كل عمود هجري (حين export.extra_sheets مشغّل فقط) ----------
// المفتاح = مفتاح العمود الهجري في الورقة؛ from = مفتاح القيمة الخام (ISO) في الصف؛ kind: date | time | range (to = نهاية المدى).
// الأعمدة التي لها توأم ميلادي قائم أصلاً (التاريخ، اليوم، الموعد: date_g، due، date) لا تُذكر هنا.
export const DUAL_SPECS = {
  'الزيارات': { next_h: { from: 'next_visit_date', kind: 'date' } },
  'اعتماد الخطط': { sub: { from: 'submitted_raw', kind: 'time' }, rev_at: { from: 'reviewed_raw', kind: 'time' }, dec_at: { from: 'decided_raw', kind: 'time' } },
  'الملاحظات': { at: { from: 'created_raw', kind: 'time' } },
  'السجل': { at: { from: 'at_raw', kind: 'time' } },
  'الإسناد': { since: { from: 'valid_from', kind: 'date' } },
  'الخطط العلاجية (القوالب)': { created: { from: 'created_raw', kind: 'time' }, follow_h: { from: 'follow_up_date', kind: 'date' }, approved_at: { from: 'approved_raw', kind: 'time' } },
  'الخطط بالذكاء الاصطناعي': { created: { from: 'created_raw', kind: 'time' }, approved_at: { from: 'approved_raw', kind: 'time' } },
  'مهام المتابعة': { done_at: { from: 'done_raw', kind: 'time' } },
  'خطط الزيارات واعتمادها': { cycle: { from: 'cycle_start', to: 'cycle_end', kind: 'range' }, submitted_at: { from: 'submitted_raw', kind: 'time' }, decided_at: { from: 'decided_raw', kind: 'time' } },
  // الأوراق الجديدة (export_extra.js)
  'بنود الخطط العلاجية': { created: { from: 'created_raw', kind: 'time' } },
  'متابعات الخطط العلاجية': { plan_created: { from: 'plan_created_raw', kind: 'time' }, followed_on: { from: 'followed_raw', kind: 'date' }, new_follow_up_date: { from: 'new_follow_raw', kind: 'date' }, created: { from: 'created_raw', kind: 'time' } },
  'بنود الخطط بالذكاء الاصطناعي': { created: { from: 'created_raw', kind: 'time' } },
  'بنود الزيارات': { visit_date_h: { from: 'visit_date', kind: 'date' } },
  'المساعدون': { since: { from: 'since_raw', kind: 'date' } },
};
const gValue = (s, r) => {
  if (s.kind === 'range') { const a = gDate(r[s.from]), b = gDate(r[s.to]); return a || b ? `${a} – ${b}` : ''; }
  return (s.kind === 'time' ? gDateTime : gDate)(r[s.from]);
};
const baseLabel = (l) => String(l).replace(/\s*\(هجري\)\s*$/, '');
const gWidth = { date: 13, time: 18, range: 26 };
// تُرجع { columns, rows } جديدين (لا تعدّل المدخلات). spec: { مفتاح_العمود_الهجري: { from, to?, kind } }
export function dualDates(columns, rows, spec) {
  if (!spec || !columns.some((c) => spec[c.key])) return { columns, rows };
  const cols = []; const adds = [];
  for (const c of columns) {
    cols.push(c); const s = spec[c.key]; if (!s) continue;
    const gk = `${c.key}__g`; cols.push({ key: gk, label: baseLabel(c.label) + TXT.gregSuffix, width: gWidth[s.kind] });
    adds.push([gk, s]);
  }
  return { columns: cols, rows: rows.map((r) => { const o = { ...r }; for (const [gk, s] of adds) o[gk] = gValue(s, r); return o; }) };
}
// تطبيق مواصفة الورقة باسمها (إن وُجدت)
export function applyDual(sheet) {
  const spec = DUAL_SPECS[sheet.name]; if (!spec) return sheet;
  const d = dualDates(sheet.columns, sheet.rows, spec);
  return d.columns === sheet.columns ? sheet : { ...sheet, columns: d.columns, rows: d.rows };
}

// ---------- القيمة الكائنية في الكامل ----------
// لا «null» داخل النص حين full_arabic_only مشغّل: تُحذف المفاتيح الفارغة والعناصر الفارغة قبل التحويل
export function stripNulls(v) {
  if (Array.isArray(v)) return v.filter((x) => x != null).map(stripNulls);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x != null).map(([k, x]) => [k, stripNulls(x)]));
  return v;
}

// ---------- ورقة «التصدير الكامل» ----------
// o: { show_score, extra, full_arabic_only }. كل مفتاح مطفأ = السلوك القديم حرفياً (عدا حذف الدرجة: إصلاح دائم).
// تُبنى على دفعات (STEP صف) وتُتاح الخيط بينها في النسخة غير المتزامنة، فلا تتجمد الصفحة على جدول كبير (visit_grades ~94 ألف صف).
// الناتج نفسه حرفياً في النسختين.
const STEP = 2000;
const tick = () => new Promise((r) => setTimeout(r, 0));
function* fullSheetSteps(table, rows, o, res) {
  if (table === 'audit_log' && !o.show_score) { const r2 = []; for (let i = 0; i < rows.length; i++) { r2.push(scrubAuditRow(rows[i])); if ((i + 1) % STEP === 0) yield; } rows = r2; }
  const drop = new Set(o.show_score ? [] : scoreColumns(table));
  const ks = new Set(); for (let i = 0; i < rows.length; i++) { for (const k in rows[i]) ks.add(k); if ((i + 1) % STEP === 0) yield; }
  const keys = [...ks].filter((k) => !drop.has(k));
  const ar = !!o.full_arabic_only;
  // الأعمدة التي قيمها كلها تواريخ ISO ← عمود هجري بجانبها (extra فقط)
  const dual = new Map();
  if (o.extra) for (const k of keys) {
    let kind = null, ok = true;
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i][k]; if ((i + 1) % STEP === 0) yield;
      if (v == null || v === '') continue;
      const x = isoKind(v); if (!x) { ok = false; break; }
      if (x === 'time') kind = 'time'; else kind ||= 'date';
    }
    if (ok && kind) dual.set(k, kind);
  }
  const base = keys.map((k) => ({ key: k, orig: k, label: ar ? labelAr(k) : colLabel(k), width: 18 }));
  const list = [];
  for (const c of base) { list.push(c); if (dual.has(c.key)) list.push({ key: `${c.key}__h`, orig: c.key, label: '', hijriOf: c.key, width: 22 }); }
  // عناوين عربية متميزة؛ والعمود الهجري عنوانه عنوان أصله مع «(هجري)»
  const labels = list.map((c) => (c.hijriOf ? (ar ? labelAr(c.hijriOf) : colLabel(c.hijriOf)) + TXT.hijriSuffix : c.label));
  const finalLabels = ar ? uniqueLabels(labels) : labels;
  const columns = list.map((c, i) => ({ key: c.key, orig: c.orig, label: finalLabels[i], width: c.width }));
  const json = (v) => JSON.stringify(ar ? stripNulls(v) : v);
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; const o2 = {};
    for (const k of keys) { const v = r[k]; o2[k] = v != null && typeof v === 'object' ? json(v) : v; }
    for (const [k, kind] of dual) o2[`${k}__h`] = (kind === 'time' ? hijriDateTime : hijriDate)(r[k]);
    out.push(o2);
    if ((i + 1) % STEP === 0) yield;
  }
  res.v = { name: tableLabel(table), table, columns, rows: out };
}
export function fullSheetData(table, rows, o = {}) {
  const res = {}; const g = fullSheetSteps(table, rows, o, res);
  while (!g.next().done);
  return res.v;
}
export async function fullSheetDataAsync(table, rows, o = {}) {
  const res = {}; const g = fullSheetSteps(table, rows, o, res);
  while (!g.next().done) await tick();
  return res.v;
}

export function fullIndex(sheets, skipped, o = {}) {
  const ar = !!o.full_arabic_only;
  return { name: TXT.indexName, columns: [{ key: 't', label: TXT.indexTable, width: 30 }, { key: 'n', label: TXT.indexRows }],
    rows: [...sheets.map((s) => ({ t: ar ? s.name : `${s.name} (${s.table})`, n: s.rows.length })),
      ...skipped.map((t) => ({ t: ar ? `${tableLabel(t)} — ${TXT.indexSkipped}` : `${tableLabel(t)} (${t}) — ${TXT.indexSkipped}`, n: 0 }))] };
}
// ورقة «مفتاح الأعمدة» (آخر ورقة): الجدول والعمود بالعربي وبالأصلي
export function keySheet(sheets) {
  const rows = [];
  for (const s of sheets) if (s.table) for (const c of s.columns) rows.push({ ta: s.name, to: s.table, ca: c.label, co: c.orig ?? c.key });
  return { name: TXT.keyName, columns: [{ key: 'ta', label: TXT.keyTableAr, width: 30 }, { key: 'to', label: TXT.keyTableOrig, width: 26 },
    { key: 'ca', label: TXT.keyColAr, width: 34 }, { key: 'co', label: TXT.keyColOrig, width: 26 }], rows };
}

// ---------- (1-2) بلوغ الحد ----------
// srv: { capped, limit } من الخادم (rpc_export_plans وrpc_export_extra) إن وُجد. تقصّ الصفوف الزائدة على max كما كان.
// byServer: بلغ حدّ الخادم نفسه (أقل من إعداد الصفوف) فالنص يذكره بدل إعداد «صفوف التصدير».
export function applyCap(sheets, max, srv) {
  let sliced = false;
  sheets.forEach((s) => { if (s.rows.length > max) { s.rows = s.rows.slice(0, max); sliced = true; } });
  const server = !!(srv && srv.capped);
  const lim = srv && Number.isFinite(+srv.limit) && srv.limit != null ? +srv.limit : null;
  return { capped: sliced || server, byServer: server && !sliced && lim != null && lim <= max, serverLimit: lim };
}

// ---------- (4) سجل التصدير ----------
export const sheetsSummary = (sheets) => sheets.map((s) => ({ n: s.name, rows: s.rows.length }));
export const logFilters = (filters, sheets) => ({ ...filters, sheets: sheetsSummary(sheets) });
export const progressPct = (i, n) => (n > 0 ? Math.max(0, Math.min(100, Math.round((i / n) * 100))) : 0);
