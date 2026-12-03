// قارئ رد الذكاء الاصطناعي للخطة العلاجية — منطق خالص بلا متصفح (تختبره scripts/rplan_ai_parse_tests.mjs وscripts/rplan_ai_robust_tests.mjs).
// الصيغة الثابتة: [[بداية_الخطة]] … أقسام «## الاتجاه/القوة/الضعف/بند/علمي/أسبوع/مؤشر/زيارة_متابعة» … [[نهاية_الخطة]] (design/المرحلة12/44_أمر_الخطة_v3.md).
// الأمان: النص يُعامل نصاً عادياً فقط — تُنزع علامات HTML ومحارف التحكم من كل قيمة، ولا يُبنى منه أي HTML (الرسم بـ textContent)، وحد أقصى للطول.
//
// الإصدار 3 من القارئ (شكوى صاحب النظام 2026-11-30: «ألصق الرد فيقول فيه نقص»): القارئ لا يرمي أي بند بعد اليوم.
// - ما ينقصه حقل يُقرأ ويظهر في المراجعة بعلامة «أكمل: …» (الحقل miss)، ولا يُعتمد حتى يُكمَل (validatePlan).
// - يتحمّل نسخ النص المعروض (اختفاء «##» و«-»)، والقيمة في السطر التالي، والإجراءات قائمة نقطية تحت الحقل، والحقول المرقمة أو العريضة أو النقطية،
//   وأسماء الحقول المقاربة (المسئول، متابعة بعد، مؤشر النجاح…)، والمسؤول بصيغة حرة، والأيام بالكلام («أسبوعين»)، وعلامات Markdown المهرّبة (\_ و\[)،
//   وتكرار الخطة في النص (لصق الأمر مع الرد، أو ردّين) فيأخذ الأكمل، والسجلات المتتالية بلا عنوان لكل منها.
export const MAX_CHARS = 30000;
export const LIMITS = { items: 8, weeks: 8, visits: 6, points: 8, actions: 6, tasks: 4, science: 6, measures: 8, text: 400, days: [1, 90], week: [1, 8] };
export const OWNERS = ['المعلم', 'الموجه', 'المعلم والموجه'];
export const AXES = ['الحفظ الجديد', 'المراجعة القريبة', 'المراجعة البعيدة', 'التلاوة والتجويد', 'أداء المعلم في الحلقة'];
export const TRENDS = ['متحسن', 'ثابت', 'متراجع', 'متذبذب', 'غير متوفر'];

const toLatin = (s) => String(s ?? '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776).replace(/[０-９]/g, (d) => d.charCodeAt(0) - 65296);
// قيمة نصية نظيفة: بلا HTML ولا محارف تحكم ولا تنسيق Markdown، بمسافات موحدة
export function clean(v) {
  let s = String(v ?? '');
  s = s.replace(/<[^>\n]{0,300}>/g, ' ').replace(/[<>]/g, '');
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g, '');
  s = s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
  return s;
}
// تطبيع للمقارنة: بلا تشكيل ولا تطويل، والهمزات والتاء المربوطة والألف المقصورة موحدة
const AR = (s) => String(s ?? '').replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ؤئ]/g, 'ء').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const normAr = (s) => AR(clean(s)).replace(/\s+/g, ' ').trim();
// مفتاح اسم القسم أو الحقل: بلا ما بين الأقواس ولا مسافات ولا شرطات ولا ترقيم
const nk = (k) => AR(clean(k)).replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[\s_\-–—.,،:：*#«»"'`؟?]/g, '');
const dict = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, syn]) => syn.map((s) => [nk(s), k])));

const SECTIONS = dict({
  strengths: ['القوة', 'نقاط القوة', 'جوانب القوة', 'أبرز نقاط القوة'],
  weaknesses: ['الضعف', 'نقاط الضعف', 'جوانب الضعف', 'مجالات التحسين', 'ما يحتاج إلى تحسين'],
  item: ['بند', 'بند علاجي', 'البند العلاجي', 'الخطة العلاجية', 'البنود العلاجية', 'البنود'],
  science: ['علمي', 'الخطة العلمية', 'محور علمي'],
  week: ['أسبوع', 'الأسبوع', 'الأسابيع', 'الجدول الزمني', 'الخطة الأسبوعية', 'الجدول الزمني بالأسابيع'],
  measure: ['مؤشر', 'مؤشر قياس', 'المؤشرات', 'مؤشرات', 'مؤشرات القياس', 'مؤشرات قياس التحسن'],
  visit: ['زيارة_متابعة', 'زيارة متابعة', 'زيارة المتابعة', 'زيارات المتابعة', 'مواعيد زيارات المتابعة'],
  trend: ['الاتجاه', 'اتجاه الأداء', 'اتجاه التحسن', 'اتجاه الأداء عبر الزيارات'],
});
const FIELDS = {
  item: dict({ item_code: ['البند', 'رمز البند', 'بند التقييم', 'رمز بند التقييم', 'البند المرتبط', 'رقم البند'],
    problem_code: ['المشكلة', 'رمز المشكلة', 'المشكلة من القاموس'], goal: ['الهدف', 'الأهداف', 'الهدف العلاجي'],
    actions: ['الإجراءات', 'الإجراء', 'الإجراءات العلاجية', 'الإجراءات المقترحة', 'الخطوات', 'خطوات التنفيذ'],
    owner: ['المسؤول', 'المسؤولية', 'المسؤول عن التنفيذ', 'المسؤول عن المتابعة', 'المنفذ'],
    indicator: ['المؤشر', 'مؤشر النجاح', 'مؤشر القياس', 'المؤشر المقترح', 'مؤشر الإنجاز', 'مؤشر التحقق'],
    days: ['المتابعة_بعد_أيام', 'المتابعة بعد', 'متابعة بعد أيام', 'المتابعة', 'موعد المتابعة', 'موعد المتابعة بعد أيام', 'مدة المتابعة', 'بعد أيام', 'المتابعة بعد كم يوما'] }),
  week: dict({ week: ['الأسبوع', 'رقم الأسبوع'], tasks: ['المهام', 'المهمة', 'مهام الأسبوع'] }),
  visit: dict({ days: ['بعد_أيام', 'بعد', 'الموعد', 'موعد الزيارة', 'موعد الزيارة بعد أيام', 'الموعد بعد أيام', 'المتابعة بعد', 'بعد كم يوما'],
    purpose: ['الغرض', 'الهدف', 'هدف الزيارة', 'الغرض من الزيارة'] }),
  science: dict({ axis: ['المحور'], content: ['المحتوى', 'المضمون'], amount: ['المقدار', 'الكمية'], weeks: ['المدة_بالأسابيع', 'المدة', 'عدد الأسابيع', 'المدة بالأسبوع'] }),
  measure: dict({ item_code: ['البند', 'رمز البند', 'رمز بند التقييم'], indicator: ['المؤشر', 'مؤشر النجاح', 'مؤشر القياس', 'المؤشر المقترح'], baseline: ['الحالي', 'القيمة الحالية', 'الوضع الحالي'],
    target: ['المستهدف', 'القيمة المستهدفة'], method: ['طريقة_القياس', 'أداة القياس', 'الطريقة'], days: ['موعد_القياس_بعد_أيام', 'موعد القياس', 'موعد القياس بعد', 'بعد أيام', 'الموعد'] }),
  trend: dict({ verdict: ['الحكم', 'الاتجاه', 'الحكم على الاتجاه'], note: ['التفسير', 'السبب', 'الدليل', 'التعليل'] }),
};
// اسم حقل غير مطابق حرفياً: يُقبل إن بدأ باسم حقل معروف (4 أحرف فأكثر)، والأطول أولاً (مثل «المسؤول عن متابعة البند»)
const PREFIX = Object.fromEntries(Object.entries(FIELDS).map(([s, d]) => [s, Object.keys(d).filter((k) => k.length >= 5).sort((a, b) => b.length - a.length)]));
function fieldOf(sec, key) {
  const k = nk(key); const d = FIELDS[sec];
  if (d[k]) return d[k];
  const p = PREFIX[sec].find((x) => k.startsWith(x) && !/^(ات|ون|ين)$/.test(k.slice(x.length)));
  return p ? d[p] : null;
}
const LISTS = new Set(['actions', 'tasks']);
const NUMS = new Set(['days', 'week', 'weeks']);
const LABEL = { item_code: 'البند', problem_code: 'المشكلة', goal: 'الهدف', actions: 'الإجراءات', owner: 'المسؤول', indicator: 'المؤشر', days: 'المتابعة_بعد_أيام',
  week: 'الأسبوع', tasks: 'المهام', purpose: 'الغرض', axis: 'المحور', content: 'المحتوى', amount: 'المقدار', weeks: 'المدة_بالأسابيع',
  baseline: 'الحالي', target: 'المستهدف', method: 'طريقة_القياس', verdict: 'الحكم', note: 'التفسير' };
const LABELS = { item: LABEL, week: LABEL, science: LABEL, trend: LABEL, visit: { ...LABEL, days: 'بعد_أيام' }, measure: { ...LABEL, days: 'موعد_القياس_بعد_أيام' } };
const KIND = { item: 'البند العلاجي', week: 'الأسبوع', visit: 'زيارة المتابعة', science: 'محور الخطة العلمية', measure: 'مؤشر القياس', trend: 'الاتجاه' };
const ORD = { 'اول': 1, 'اولي': 1, 'ثاني': 2, 'ثانيه': 2, 'ثالث': 3, 'ثالثه': 3, 'رابع': 4, 'رابعه': 4, 'خامس': 5, 'خامسه': 5, 'سادس': 6, 'سادسه': 6, 'سابع': 7, 'سابعه': 7, 'ثامن': 8, 'ثامنه': 8, 'تاسع': 9, 'تاسعه': 9, 'عاشر': 10, 'عاشره': 10 };
const ORD_RX = '(?:ال)?(اولي|اول|ثانيه|ثاني|ثالثه|ثالث|رابعه|رابع|خامسه|خامس|سادسه|سادس|سابعه|سابع|ثامنه|ثامن|تاسعه|تاسع|عاشره|عاشر)';
const WORDNUM = { 'واحد': 1, 'اثنين': 2, 'اثنان': 2, 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10 };
// العدد بالكلام كلمةً كاملة فقط (لا «ست» داخل «مستمرة»)
const WORDS_RX = '(?:^|\\s)(واحد|اثنين|اثنان|ثلاثه|ثلاث|اربعه|اربع|خمسه|خمس|سته|ست|سبعه|سبع|ثمانيه|ثمان|تسعه|تسع|عشره|عشر)(?=\\s|$)';

function axisOf(v) {
  const s = normAr(v).replace(/^ال/, '');
  for (const a of AXES) if (normAr(a).replace(/^ال/, '') === s) return a;
  if (/حفظ/.test(s) && /جديد/.test(s)) return 'الحفظ الجديد';
  if (/مراجع/.test(s) && /قريب/.test(s)) return 'المراجعة القريبة';
  if (/مراجع/.test(s) && /بعيد/.test(s)) return 'المراجعة البعيدة';
  if (/تلاو|تجويد/.test(s)) return 'التلاوة والتجويد';
  if (/معلم|حلقه|اداء/.test(s)) return 'أداء المعلم في الحلقة';
  return null;
}
// الحكم: المطابق حرفياً، أو كلمة واضحة واحدة. والمنفي («لم يتحسن») والمختلط («تحسن ثم تراجع») لا يُخمَّن: يختاره الموجه
function trendOf(v) {
  const s = normAr(v);
  for (const t of TRENDS) if (normAr(t) === s) return t;
  if (/^(غير متوفر|لا يمكن|غير كاف)/.test(s)) return 'غير متوفر';
  if (/(^|\s)(لم|لا|غير|عدم|دون|بلا)\s+(يوجد\s+|يظهر\s+|يكن\s+)?(ي?تحسن|متحسن|تحسن|ي?تراجع|متراجع|تراجع|ثابت|مستقر)/.test(s)) return null;
  const hits = [/تذبذب/.test(s), /تراجع/.test(s), /تحسن/.test(s), /ثابت|مستقر/.test(s)].filter(Boolean).length;
  if (hits > 1) return /تذبذب/.test(s) ? 'متذبذب' : null;
  if (/تذبذب/.test(s)) return 'متذبذب';
  if (/تراجع/.test(s)) return 'متراجع';
  if (/تحسن/.test(s)) return 'متحسن';
  if (/ثابت|مستقر/.test(s)) return 'ثابت';
  return null;
}
function ownerOf(v) {
  const s = normAr(v);
  const t = /معلم/.test(s); const m = /موجه|مشرف/.test(s);
  return t && m ? 'المعلم والموجه' : t ? 'المعلم' : m ? 'الموجه' : null;
}
// عدد بالأيام من نص حر: «14»، «14 يوماً»، «بعد أسبوعين/أسبوعان»، «3 أسابيع»، «شهر»، «شهران»، «7-14» (الأول). وما لا يُفهم: NaN (فيظهر «أكمل»)
function daysOf(v) {
  const s = normAr(toLatin(v));
  const m = s.match(/(\d{1,4})\s*(اسابيع|اسبوعا|اسبوع|اشهر|شهور|شهرا|شهر)?/);
  if (m) { const n = Number(m[1]); return /اسبوع|اسابيع/.test(m[2] || '') ? n * 7 : /شهر|اشهر|شهور/.test(m[2] || '') ? n * 30 : n; }
  if (/اسبوعين|اسبوعان/.test(s)) return 14;
  if (/شهرين|شهران/.test(s)) return 60;
  if (/يومين|يومان/.test(s)) return 2;
  const w = s.match(new RegExp(`${WORDS_RX}\\s*(ايام|اسابيع|اشهر)`));
  if (w) return WORDNUM[w[1]] * (w[2] === 'اسابيع' ? 7 : w[2] === 'اشهر' ? 30 : 1);
  if (/(^|\s)(ب?عد\s+)?(اسبوع|اسبوعا)(\s|$)/.test(s)) return 7;
  if (/(^|\s)(ب?عد\s+)?(شهر|شهرا)(\s|$)/.test(s)) return 30;
  return NaN;
}
// رقم أسبوع أو مدة بالأسابيع: «2»، «الأسبوع الثاني»، «أسبوعين/أسبوعان»، «شهر» (4). وما لا يُفهم («مستمرة طوال الخطة»): NaN
function weekOf(v) {
  const s = normAr(toLatin(v));
  const m = s.match(/\d{1,3}/); if (m) return Number(m[0]);
  const o = s.match(new RegExp(`(?:^|\\s)${ORD_RX}(?=\\s|$)`)); if (o) return ORD[o[1]];
  if (/اسبوعين|اسبوعان/.test(s)) return 2;
  if (/شهرين|شهران/.test(s)) return 8;
  if (/(^|\s)(شهر|شهرا)(\s|$)/.test(s)) return 4;
  const w = s.match(new RegExp(WORDS_RX)); if (w) return WORDNUM[w[1]];
  if (/(^|\s)(اسبوع|اسبوعا)(\s|$)/.test(s)) return 1;
  return NaN;
}
const gcode = (v) => (toLatin(clean(v)).toUpperCase().match(/\b[GV]\s*\d{1,2}\b/) || [''])[0].replace(/\s/g, '') || null;
// قيمة لم تُملأ: فارغة، أو وصف المثال بين ‹ › كاملة، أو قيم المثال القديم («نص»، «إجراء 1»…)
const isPH = (v) => { const s = clean(v); return !s || /^‹[^›]*›$/.test(s) || /^(نص|نص قصير|إجراء ?\d*|مهمة ?\d*|…+|\.{2,}|-+|—)$/.test(s); };
// وأي وصف ‹…› بقي داخل قيمة حقيقية يُحذف منها
const val = (v) => (isPH(v) ? '' : clean(String(v ?? '').replace(/‹[^›\n]{0,200}›/g, ' ')));
const BULLET = /^(?:[-–—•·▪◦‣+]|\*(?!\*)|\(?\d{1,2}[.)\-])\s*/;
const stripBullet = (s) => String(s).replace(/^\s*(?:[-–—•·▪◦‣+]|\*(?!\*)|\(?\d{1,2}[.)\-])\s*/, '').replace(/^\*\*\s*/, '').trim();
function splitList(s) {
  const v = String(s ?? '').trim();
  if (!v) return [];
  let parts;
  if (v.includes('|')) parts = v.split('|');
  else if (/[؛;]/.test(v)) parts = v.split(/[؛;]/);
  else if ((v.match(/(?:^|\s)\(?\d{1,2}[.)]\s/g) || []).length >= 2) parts = v.split(/(?:^|\s)\(?\d{1,2}[.)]\s/);
  else parts = [v];
  return parts.map((p) => val(stripBullet(p))).filter((p) => p && !isPH(p));
}
function cut(s, label, issues) {
  const v = clean(s);
  if (v.length > LIMITS.text) { issues.push(`«${label}» أطول من ${LIMITS.text} حرف، فقُصّ. راجعه.`); return v.slice(0, LIMITS.text); }
  return v;
}

// سطر عنوان قسم؟ يعيد { key, num, rest, hashes, depth } أو null.
// بعلامة «#»: أي اسم قسم معروف (ومعه صفة مثل «الخطة العلمية المقترحة»). بلا «#» (نص منسوخ من العرض فقدَ «##»): الاسم وحده في سطره، أو مع رقم أو ترتيب
// («بند 2»، «البند الأول (G3): …»، «زيارة المتابعة الأولى»)، ولا يُعدّ «الاسم: قيمة» عنواناً (ذلك حقل مثل «البند: G7» أو «الاتجاه: متحسن»).
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu;
const SEC_KEYS = Object.keys(SECTIONS).sort((a, b) => b.length - a.length);
function heading(line) {
  if (line.length > 150) return null;   // العنوان لا يطول (ويحمي من البطء في الأسطر الطويلة)
  const hm = line.match(/^#{1,6}/); const hashes = !!hm;
  let s = line.replace(/^#{1,6}\s*/, '').replace(EMOJI, '').replace(/\*\*|__/g, '').trim();
  s = s.replace(/^(?:[-–—•·▪◦‣*+]\s*)+/, '').replace(/^\(?\d{1,2}[.)\-]\s*/, '').trim();
  const code = (toLatin(s).match(/\b[GV]\s*\d{1,2}\b/i) || [''])[0];
  // الأقواس التي ليست رقماً وحده («(G7)»، «(تخفيف)»)، و«1/3»، وعلامة الترقيم الأخيرة
  s = s.replace(/\s*[(\[](?!\s*(?:رقم\s*)?\d{1,2}\s*[)\]])[^)\]\n]{0,60}[)\]]/g, ' ').replace(/\s*\/\s*\d{1,2}/, '').replace(/[.!؟?،,]+\s*$/, '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^([^:：()\[\]0-9|]{1,60}?) ?(?:[(\[]? ?(?:رقم ?)?(\d{1,2}) ?[)\]]?)? ?(?:[:：\-–—] ?(.*))?$/);
  if (!m) return null;
  let name = m[1].trim(); let num = m[2] ? Number(m[2]) : null;
  const ow = AR(name).match(new RegExp(`^(.*?)\\s+${ORD_RX}(?:\\s+(?:و|من)\\s*\\S+)?$`));
  if (ow && !num) { name = ow[1]; num = ORD[ow[2]]; }
  let k = nk(name); const rest = ((m[3] || '').trim() || (code ? code.toUpperCase().replace(/\s/g, '') : ''));
  let key = SECTIONS[k];
  if (!key && k === nk('البند') && num) key = 'item';
  // «الخطة العلمية المقترحة»، «الضعف المتكرر»: اسم قسم ثم صفة — بعلامة «#» فقط
  if (!key && hashes) { const p = SEC_KEYS.find((x) => x.length >= 3 && k.startsWith(x) && /^ال/.test(k.slice(x.length))); if (p) key = SECTIONS[p]; }
  if (!key) return null;
  if (!hashes && rest && !num) return null;
  if (!hashes && name.length > 40) return null;
  return { key, num, rest, hashes, depth: hm ? hm[0].length : 0 };
}
const cells = (line) => line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());

// يقسم جسم الخطة إلى سجلات (قسم واحد = سجل؛ والحقل الأول إذا تكرر في السجل نفسه بدأ سجلاً جديداً من النوع نفسه)
function records(body, issues) {
  const recs = []; let cur = null; let tbl = null; let tableNote = false;
  // implicit: سجل بلا عنوان (تكرار الحقل الأول، أو حقول بلا قسم)؛ sub: عمق العنوان الفرعي الذي فتحه (لإخوته)
  const open = (key, num = null, rest = '', depth = 0, implicit = false) => { cur = { key, f: {}, first: null, last: null, num, rest, lines: [], dup: [], depth, unread: 0, implicit, sub: 0 }; recs.push(cur); tbl = null; };
  const setField = (fk, v) => {
    if (fk in cur.f) {
      if (fk === cur.first && Object.keys(cur.f).length >= 2) { const sub = cur.sub; open(cur.key, null, '', cur.depth, true); cur.sub = sub; }
      else { cur.dup.push(fk); cur.last = null; return; }
    }
    cur.f[fk] = LISTS.has(fk) ? splitList(v) : v;
    cur.first ??= fk; cur.last = fk;
  };
  for (const raw of body.split('\n')) {
    const line = raw.replace(/^\s*(?:>\s?)+/, '').replace(/\s+/g, ' ').trim();
    if (!line || /^```/.test(line) || /^[-=_*~]{3,}$/.test(line) || (/^\|?[\s:|-]+\|?$/.test(line) && line.includes('-'))) continue;
    const isBullet = BULLET.test(line) && !/^\d{1,4}\s*$/.test(line);
    const inPoints = cur && (cur.key === 'strengths' || cur.key === 'weaknesses');
    const inList = cur && cur.last && LISTS.has(cur.last);
    let hd = heading(line);
    // نقطة تحت القوة/الضعف أو تحت حقل قائمة («- الأسبوع الأول: …» داخل الإجراءات) ليست عنواناً
    if (hd && !hd.hashes && isBullet && (inPoints || inList)) hd = null;
    // «الأسبوع:» أو «الاتجاه:» وحدها بلا «#» داخل قسمها: اسم حقل قيمته في السطر التالي، لا عنوان جديد
    if (hd && !hd.hashes && /[:：]\s*$/.test(line) && cur && !inPoints && fieldOf(cur.key, line.replace(/^[*\s]+|[*\s]+$/g, '').replace(/[:：]$/, ''))) hd = null;
    if (hd) { open(hd.key, hd.num, hd.rest, hd.depth); continue; }
    if (/^#{1,6} ?\S/.test(line)) {
      const depth = line.match(/^#+/)[0].length;
      // «### الهدف» ثم القيمة تحته: اسم حقل حرفياً (لا بالبادئة، فـ«### المؤشر الأول» عنوان سجل لا حقل)
      const hf = cur && !inPoints ? FIELDS[cur.key][nk(line.replace(/^#+\s*/, '').replace(/[:：*\s]+$/, ''))] : null;
      if (hf) { setField(hf, ''); continue; }
      // عنوان فرعي أعمق تحت قسم معروف («### 1. تحسين الحفظ» تحت «## الخطة العلاجية»): سجل جديد من النوع نفسه
      // يفتح سجلاً جديداً إن كان الحالي فارغاً (عنوان جامع) أو مكتملاً أو أخاً لعنوان فرعي سابق؛ وإلا فهو عنوان ملاحظة داخل السجل يُتجاهل
      if (cur && !inPoints && cur.depth && depth > cur.depth) {
        const n0 = Object.keys(cur.f).length; const complete = cur.key === 'item' ? 'days' in cur.f : n0 >= 2;
        if (!n0 || complete || cur.sub === depth) { open(cur.key, null, gcode(line) || '', cur.depth); cur.sub = depth; } else cur.last = null;
        continue;
      }
      cur = null; issues.push(`قسم غير معروف «${clean(line.replace(/^#+/, '')).slice(0, 30)}» فتجاهلته.`); continue;
    }
    const bare = line.replace(BULLET, '').replace(/^\*\*([^*]+?)\*\*\s*([:：])/, '$1$2').replace(/^\*\*([^*]+?[:：])\*\*/, '$1');
    const fm = bare.match(/^([^:：]{1,40}?)\s*[:：]\s*(.*)$/);
    // حقول الاتجاه قبل عنوانه، أو حقول بند تحت القوة/الضعف (العنوان سقط): يُفتح القسم ضمنياً
    if (!cur && fm && fieldOf('trend', fm[1]) === 'verdict') open('trend', null, '', 0, true);
    else if (inPoints && fm && ((!isBullet && ['item_code', 'goal', 'actions', 'problem_code'].includes(FIELDS.item[nk(fm[1])])) || (FIELDS.item[nk(fm[1])] === 'item_code' && gcode(fm[2])))) open('item', null, '', 0, true);
    if (!cur) continue;
    if (cur.key === 'strengths' || cur.key === 'weaknesses') { cur.lines.push(line); continue; }
    // الجداول: «| الحقل | القيمة |»، أو صف رأس بأسماء الحقول ثم صف لكل سجل
    if (/^\|/.test(line)) {
      const c = cells(line);
      const ks = c.map((x) => FIELDS[cur.key][nk(x)] || null);   // صف الرأس: أسماء حقول حرفياً
      if (c.length >= 2 && (ks.every(Boolean) || ks.filter(Boolean).length >= 3)) { tbl = { key: cur.key, ks, depth: cur.depth }; continue; }
      const k0 = fieldOf(cur.key, c[0]);
      if (c.length === 2 && k0) { setField(k0, c[1]); cur.last = null; continue; }
      if (tbl && c.length === tbl.ks.length) {
        const t = tbl; if (Object.keys(cur.f).length) open(t.key, null, '', t.depth); tbl = t;
        t.ks.forEach((k, i) => { if (k && c[i]) setField(k, c[i]); }); cur.last = null; continue;
      }
      if (c.length === 2 && /^(الحقل|البيان|العنصر)$/.test(c[0])) continue;
      cur.unread += 1; cur.last = null;
      if (!tableNote) { issues.push('وجدت صف جدول لم أفهمه فتجاهلته. راجع الخطة.'); tableNote = true; }
      continue;
    }
    // زيارة متابعة نقطية: «- بعد 14 يوماً: التحقق من …»
    if (cur.key === 'visit') {
      const vm = stripBullet(line).match(/^بعد\s+([^:：\-–]{1,25}?)\s*[:：\-–]\s*(.+)$/);
      if (vm && Number.isFinite(daysOf(vm[1])) && !fieldOf('visit', 'بعد ' + vm[1])) { if (Object.keys(cur.f).length) open('visit', null, '', cur.depth); setField('days', vm[1]); setField('purpose', vm[2]); cur.last = null; continue; }
    }
    let fk = fm ? fieldOf(cur.key, fm[1]) : null;
    // يتحول إلى مؤشر فقط إن كان «البند» سجلاً بلا عنوان (حقول مؤشر بعد بند دون «## مؤشر»)؛ وإلا («المستهدف:» داخل بند) يُهمل السطر كما كان
    if (!fk && fm && cur.key === 'item' && cur.implicit && ['baseline', 'target', 'method'].includes(fieldOf('measure', fm[1]))) {
      if (Object.keys(cur.f).every((k) => ['item_code', 'indicator', 'days'].includes(k))) cur.key = 'measure';
      else open('measure', null, '', cur.depth);
      fk = fieldOf('measure', fm[1]);
    }
    if (fk) { setField(fk, fm[2]); continue; }
    // عنصر قائمة تحت حقل قائمة (الإجراءات/المهام)، أو مهام أسبوع كُتبت نقاطاً بلا «المهام:»
    if (isBullet && inList) { cur.f[cur.last].push(...splitList(stripBullet(line))); continue; }
    if (isBullet && !cur.last && cur.key === 'week' && !(fm && fieldOf('item', fm[1]))) { (cur.f.tasks ||= []).push(...splitList(stripBullet(line))); cur.first ??= 'tasks'; cur.last = 'tasks'; continue; }
    // القيمة في السطر التالي ولو بدأت بـ«…:» («خلال أسبوعين: يقل …»)
    if (cur.last && !LISTS.has(cur.last) && !clean(cur.f[cur.last])) { cur.f[cur.last] = stripBullet(line); continue; }
    if (fm && fm[1].length <= 25 && fm[1].trim().split(/\s+/).length <= 4) { cur.last = null; cur.unread += 1; continue; }   // حقل غير معروف: يُهمل
    if (!cur.last) { cur.unread += 1; continue; }
    const v = stripBullet(line);
    if (LISTS.has(cur.last)) cur.f[cur.last].push(...splitList(v));
    else if (NUMS.has(cur.last)) { if (!clean(cur.f[cur.last])) cur.f[cur.last] = v; }
    else cur.f[cur.last] = clean(cur.f[cur.last]) ? `${cur.f[cur.last]} ${v}` : v;
  }
  return recs;
}

function build(recs, issues) {
  const plan = { strengths: [], weaknesses: [], items: [], weeks: [], visits: [], science: [], measures: [], trend: null };
  const missing = [];
  const n = { item: 0, week: 0, visit: 0, science: 0, measure: 0, trend: 0 };
  const inRange = (x, [a, b]) => Number.isInteger(x) && x >= a && x <= b;
  for (const r of recs) {
    if (r.key === 'strengths' || r.key === 'weaknesses') {
      const name = r.key === 'strengths' ? 'نقاط القوة' : 'نقاط الضعف';
      for (const l of r.lines) {
        const v = cut(stripBullet(l), r.key === 'strengths' ? 'نقطة قوة' : 'نقطة ضعف', issues);
        if (!v || isPH(v) || /^(لا يوجد|لا توجد|لا يظهر|لا تظهر|لا شيء)/.test(v)) continue;
        if (plan[r.key].length >= LIMITS.points) { issues.push(`${name} أكثر من ${LIMITS.points}؛ أخذت أول ${LIMITS.points}.`); break; }
        plan[r.key].push(v);
      }
      continue;
    }
    const f = r.f; const L = LABELS[r.key];
    const filled = Object.keys(f).filter((k) => (LISTS.has(k) ? f[k].length : !isPH(f[k])));
    if (!filled.length && !(r.key === 'week' && r.rest)) {   // قسم فارغ (عنوان جامع مثل «الخطة العلاجية»): لا شيء — إلا إن كان فيه نص لم يُفهم
      if (r.unread) issues.push(`قسم «${KIND[r.key]}» فيه نص لم أفهم صيغته، فتجاهلته. راجعه أو أضفه بنفسك.`);
      continue;
    }
    n[r.key] += 1; const no = n[r.key]; const kind = KIND[r.key];
    for (const k of r.dup) issues.push(`${kind} ${no}: الحقل «${L[k]}» مكرر؛ أخذت الأول.`);
    const miss = []; const why = [];
    const report = () => {
      if (!miss.length) return undefined;
      missing.push({ kind, no, fields: miss.map((k) => L[k]) });
      issues.push(`${kind} ${no}: ينقصه ${miss.map((k) => '«' + L[k] + '»').join('، ')}${why.length ? ` (${why.join('؛ ')})` : ''}. قرأته، فأكمله في المراجعة أدناه.`);
      return miss.map((k) => L[k]);
    };
    if (r.key === 'item') {
      const goal = val(f.goal); const actions = f.actions || []; const indicator = val(f.indicator);
      if (!goal && !actions.length && !indicator) { issues.push(`${kind} ${no}: بلا هدف ولا إجراءات ولا مؤشر، فتجاهلته.`); missing.push({ kind, no, fields: ['الهدف', 'الإجراءات', 'المؤشر'] }); continue; }
      const ownerRaw = val(f.owner); const owner = ownerRaw ? ownerOf(ownerRaw) : null;
      const daysRaw = val(f.days); let days = daysRaw ? daysOf(daysRaw) : NaN;
      if (!goal) miss.push('goal');
      if (!actions.length) miss.push('actions');
      if (owner && !OWNERS.includes(ownerRaw)) issues.push(`${kind} ${no}: المسؤول في الرد «${ownerRaw.slice(0, 30)}» فجعلته «${owner}». راجعه.`);
      if (!owner) { miss.push('owner'); if (ownerRaw) why.push(`المسؤول في الرد «${ownerRaw.slice(0, 20)}» وليس واحداً من: ${OWNERS.join('، ')}`); }
      if (!indicator) miss.push('indicator');
      if (!inRange(days, LIMITS.days)) { miss.push('days'); if (daysRaw) why.push(`«${L.days}» يجب أن يكون من 1 إلى 90، وفي الرد «${daysRaw.slice(0, 10)}»`); days = null; }
      if (plan.items.length >= LIMITS.items) { issues.push(`البنود العلاجية أكثر من ${LIMITS.items}؛ أخذت أول ${LIMITS.items}.`); n.item -= 1; continue; }
      if (actions.length > LIMITS.actions) issues.push(`${kind} ${no}: الإجراءات أكثر من ${LIMITS.actions}؛ أخذت أول ${LIMITS.actions}.`);
      const prob = /^(لا|غير|بدون|بلا)\s/.test(clean(f.problem_code)) ? null : (clean(f.problem_code).toUpperCase().replace(/(?<=[A-Z])[\s-]+(?=[A-Z])/g, '_').match(/\b[A-Z][A-Z0-9_]{1,39}\b/) || [null])[0];
      const it = { item_code: gcode(f.item_code) || gcode(r.rest), problem_code: prob, goal: cut(goal, `${kind} ${no}: الهدف`, issues),
        actions: actions.slice(0, LIMITS.actions).map((a) => cut(a, `${kind} ${no}: إجراء`, issues)), owner, indicator: cut(indicator, `${kind} ${no}: المؤشر`, issues), days };
      const m = report(); if (m) it.miss = m;
      plan.items.push(it);
    } else if (r.key === 'trend') {
      if (plan.trend) { issues.push('قسم «الاتجاه» مكرر؛ أخذت الأول.'); continue; }
      const raw = val(f.verdict); const v = raw ? trendOf(raw) : null;
      if (!v) { miss.push('verdict'); if (raw) why.push(`«الحكم» واحد من: ${TRENDS.join('، ')}، وفي الرد «${raw.slice(0, 20)}»`); }
      plan.trend = { verdict: v, note: cut(val(f.note), 'الاتجاه: التفسير', issues) };
      const m = report(); if (m) plan.trend.miss = m;
    } else if (r.key === 'science') {
      const axRaw = val(f.axis); const ax = axRaw ? axisOf(axRaw) : null; const content = val(f.content);
      const wRaw = val(f.weeks); let wk = wRaw ? weekOf(wRaw) : NaN;
      if (!ax) { miss.push('axis'); if (axRaw) why.push(`«المحور» واحد من: ${AXES.join('، ')}`); }
      if (!content) miss.push('content');
      if (!inRange(wk, LIMITS.week)) { miss.push('weeks'); if (wRaw) why.push(`«المدة_بالأسابيع» من 1 إلى 8، وفي الرد «${wRaw.slice(0, 10)}»`); wk = null; }
      if (plan.science.length >= LIMITS.science) { issues.push(`محاور الخطة العلمية أكثر من ${LIMITS.science}؛ أخذت أول ${LIMITS.science}.`); continue; }
      const x = { axis: ax, content: cut(content, `${kind} ${no}: المحتوى`, issues), amount: cut(val(f.amount), `${kind} ${no}: المقدار`, issues) || null, weeks: wk };
      const m = report(); if (m) x.miss = m;
      plan.science.push(x);
    } else if (r.key === 'measure') {
      const d0 = val(f.days); let d = d0 ? daysOf(d0) : NaN;
      for (const k of ['indicator', 'baseline', 'target', 'method']) if (!val(f[k])) miss.push(k);
      if (!inRange(d, LIMITS.days)) { miss.push('days'); if (d0) why.push(`«${L.days}» من 1 إلى 90، وفي الرد «${d0.slice(0, 10)}»`); d = null; }
      if (plan.measures.length >= LIMITS.measures) { issues.push(`مؤشرات القياس أكثر من ${LIMITS.measures}؛ أخذت أول ${LIMITS.measures}.`); continue; }
      const x = { item_code: gcode(f.item_code) || gcode(r.rest), indicator: cut(val(f.indicator), `${kind} ${no}: المؤشر`, issues), baseline: cut(val(f.baseline), `${kind} ${no}: الحالي`, issues),
        target: cut(val(f.target), `${kind} ${no}: المستهدف`, issues), method: cut(val(f.method), `${kind} ${no}: طريقة القياس`, issues), days: d };
      const m = report(); if (m) x.miss = m;
      plan.measures.push(x);
    } else if (r.key === 'week') {
      const tasks = (f.tasks && f.tasks.length ? f.tasks : splitList(r.rest)).map((t) => cut(t, `${kind} ${no}: مهمة`, issues));
      const wRaw = val(f.week); let wk = wRaw ? weekOf(wRaw) : r.num ?? NaN;
      if (!tasks.length) { issues.push(`${kind} ${Number.isInteger(wk) ? wk : no}: بلا مهام، فتجاهلته.`); continue; }
      if (!inRange(wk, LIMITS.week) || plan.weeks.some((w) => w.week === wk)) {
        const used = new Set(plan.weeks.map((w) => w.week));
        let nx = null; for (let k = 1; k <= 8; k++) if (!used.has(k)) { nx = k; break; }
        if (nx == null) { issues.push(`الأسابيع أكثر من ${LIMITS.weeks}؛ أخذت أول ${LIMITS.weeks}.`); continue; }
        issues.push(wRaw || r.num ? `${kind} ${no}: رقم الأسبوع في الرد «${String(wRaw || r.num).slice(0, 10)}» (من 1 إلى 8 بلا تكرار)، فجعلته الأسبوع ${nx}. راجعه.` : `${kind} ${no}: بلا رقم، فجعلته الأسبوع ${nx}.`);
        wk = nx;
      }
      if (tasks.length > LIMITS.tasks) issues.push(`${kind} ${wk}: المهام أكثر من ${LIMITS.tasks}؛ أخذت أول ${LIMITS.tasks}.`);
      plan.weeks.push({ week: wk, tasks: tasks.slice(0, LIMITS.tasks) });
    } else {
      const d0 = val(f.days); let d = d0 ? daysOf(d0) : NaN; const purpose = val(f.purpose);
      if (!inRange(d, LIMITS.days)) { miss.push('days'); if (d0) why.push(`«بعد_أيام» من 1 إلى 90، وفي الرد «${d0.slice(0, 10)}»`); d = null; }
      if (!purpose) miss.push('purpose');
      if (plan.visits.length >= LIMITS.visits) { issues.push(`زيارات المتابعة أكثر من ${LIMITS.visits}؛ أخذت أول ${LIMITS.visits}.`); continue; }
      const x = { days: d, purpose: cut(purpose, `${kind} ${no}: الغرض`, issues) };
      const m = report(); if (m) x.miss = m;
      plan.visits.push(x);
    }
  }
  plan.weeks.sort((a, b) => a.week - b.week);
  return { plan, missing, n };
}

// علامتا البداية والنهاية بتسامح: قوس أو قوسان، والتاء المربوطة أو الهاء، والشرطة السفلية أو المسافة
const START = /\[\[?\s*بداي[ةه][\s_]*الخط[ةه]\s*\]{0,2}/g;
const END = /\[\[?\s*نهاي[ةه][\s_]*الخط[ةه]\s*\]{0,2}/g;
const score = (b) => (b.plan.items.length - b.plan.items.filter((i) => i.miss).length) * 100 + b.plan.items.length * 10
  + b.plan.measures.length + b.plan.science.length + b.plan.weeks.length + b.plan.visits.length + (b.plan.trend ? 1 : 0) + Math.min(b.plan.strengths.length + b.plan.weaknesses.length, 3);

// يعيد { ok, plan, issues:[نص], missing:[{kind,no,fields}], found:{start,end}, counts }
export function parsePlan(input) {
  const empty = { strengths: [], weaknesses: [], items: [], weeks: [], visits: [], science: [], measures: [], trend: null };
  let text = String(input ?? '');
  if (!text.trim()) return { ok: false, plan: empty, issues: ['المربع فارغ: الصق رد الذكاء الاصطناعي كاملاً ثم اضغط «اقرأ الخطة».'], missing: [], found: { start: false, end: false } };
  if (text.length > MAX_CHARS) {
    return { ok: false, plan: empty, issues: [`النص أطول من ${MAX_CHARS.toLocaleString('en')} حرف (الآن ${text.length.toLocaleString('en')}). انسخ الرد وحده بلا محادثة قبله.`], missing: [], found: { start: false, end: false } };
  }
  // نهايات الأسطر، ومحارف الاتجاه الخفية، وتهريب Markdown (\_ \[ \] \* \# \- \|)
  text = toLatin(text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[​-‏‪-‮⁦-⁩﻿]/g, '').replace(/\\([\[\]_*#\-|.()>~`])/g, '$1'));
  const starts = [...text.matchAll(START)]; const ends = [...text.matchAll(END)];
  // المرشحون: كل كتلة تبدأ بعلامة البداية حتى النهاية التالية (أو البداية التالية، أو آخر النص)؛ ونص بلا علامات إن لم توجد
  const cands = starts.map((s, i) => {
    const a = s.index + s[0].length; const nextS = i + 1 < starts.length ? starts[i + 1].index : text.length;
    const e = ends.find((x) => x.index >= a && x.index < nextS);
    return { body: text.slice(a, e ? e.index : nextS), start: true, end: !!e };
  });
  if (!starts.length) {
    const e = ends[0];
    cands.push({ body: e ? text.slice(0, e.index) : text, start: false, end: !!e });
  } else if (ends.length && ends[ends.length - 1].index > starts[starts.length - 1].index) {
    const last = ends[ends.length - 1];
    const tail = text.slice(last.index + last[0].length);
    if (tail.trim()) cands.push({ body: tail, start: false, end: false, tail: true });
  }
  let best = null;
  for (const c of cands) {
    const iss = []; const b = build(records(c.body, iss), iss);
    const sc = score(b) + (b.plan.items.length && c.end ? 5000 : 0);
    if (!best || sc > best.sc || (sc === best.sc && !c.tail)) best = { ...c, ...b, iss, sc };
  }
  const issues = [];
  const found = { start: best.start, end: best.end };
  // لصق الأمر نفسه بدل رد الذكاء الاصطناعي (أشيع الأخطاء): مثال الصيغة في الأمر قيمه فارغة فلا يُقرأ منه بند
  if (best.sc < 100 && /##\s*صيغة الرد|أنت (مشرف|مستشار) تربوي/.test(text)) {
    return { ok: false, plan: empty, issues: ['يبدو أنك لصقت «أمر الخطة» نفسه لا ردّ الذكاء الاصطناعي (أو أن الرد لم يُقرأ منه بند). الصق الأمر في ChatGPT أو Gemini أو Claude أولاً، ثم انسخ ردّه هو بزر النسخ والصقه هنا.'], missing: [], found: { start: best.start, end: best.end } };
  }
  if (!best.start) {
    if (best.sc === 0) {
      return { ok: false, plan: empty, issues: ['لم أجد علامة البداية ولا أي قسم من أقسام الخطة (## بند …). هذا ليس رد الخطة: انسخ رد الذكاء الاصطناعي كاملاً.'], missing: [], found };
    }
    issues.push('لم أجد علامة البداية [[بداية_الخطة]]؛ قرأت الأقسام مباشرة. راجع البنود جيداً.');
  } else if (!best.end) issues.push('لم أجد علامة النهاية [[نهاية_الخطة]]؛ قرأت حتى آخر النص. تأكد أن الرد اكتمل ولم ينقطع.');
  if (starts.length > 1) issues.push('وجدت علامة البداية أكثر من مرة (ربما لصقت الأمر مع الرد، أو ردّين)؛ قرأت الخطة الأكمل منها.');
  issues.push(...best.iss);
  if (!best.plan.items.length) issues.push('لم أجد أي بند علاجي. اضغط «انسخ طلب التصحيح» وأرسله في المحادثة نفسها، أو أضف البنود بنفسك.');
  const n = best.n;
  return { ok: best.plan.items.length > 0, plan: best.plan, issues: [...new Set(issues)], missing: best.missing, found,
    counts: { items: n.item, weeks: n.week, visits: n.visit, science: n.science, measures: n.measure } };
}

// تُزال علامات «ينقصه» قبل الحفظ (للعرض فقط)
export function stripMeta(p) { return JSON.parse(JSON.stringify(p ?? null, (k, v) => (k === 'miss' ? undefined : v))); }

// قائمة النواقص لطلب التصحيح المحدد (يُلصق في المحادثة نفسها مع الذكاء الاصطناعي)
export function fixList(r) {
  const out = (r?.missing || []).map((m) => `- ${m.kind} ${m.no}: ينقصه ${m.fields.map((x) => '«' + x + '»').join('، ')}`);
  if (r?.found?.start && !r.found.end) out.push('- الرد انقطع قبل علامة النهاية [[نهاية_الخطة]]');
  if (r && !r.found?.start) out.push('- لم تبدأ الخطة بعلامة البداية [[بداية_الخطة]]');
  if (r && !(r.plan?.items || []).length) out.push('- لا يوجد أي قسم «## بند» مكتمل');
  return out.length ? out.join('\n') : '- التزم الصيغة حرفياً';
}

// تحقق قبل الحفظ (نفس قيود القاعدة app.rplan_ai_normalize): يعيد قائمة أخطاء (فارغة = سليمة)
export function validatePlan(p) {
  const e = [];
  const items = p?.items || [];
  if (!items.length) e.push('أضف بنداً علاجياً واحداً على الأقل.');
  if (items.length > LIMITS.items) e.push(`البنود حتى ${LIMITS.items}.`);
  items.forEach((it, i) => {
    const k = `البند ${i + 1}`;
    if (!clean(it.goal)) e.push(`${k}: الهدف ناقص.`);
    if (!(it.actions || []).map(clean).filter(Boolean).length) e.push(`${k}: الإجراءات ناقصة.`);
    if (!OWNERS.includes(it.owner)) e.push(`${k}: اختر المسؤول.`);
    if (!clean(it.indicator)) e.push(`${k}: المؤشر ناقص.`);
    if (!(Number(it.days) >= 1 && Number(it.days) <= 90)) e.push(`${k}: المتابعة بعد 1 إلى 90 يوماً.`);
    for (const t of [it.goal, it.indicator, ...(it.actions || [])]) if (clean(t).length > LIMITS.text) { e.push(`${k}: نص أطول من ${LIMITS.text} حرف.`); break; }
  });
  (p?.weeks || []).forEach((w, i) => { if (!(w.week >= 1 && w.week <= 8) || !(w.tasks || []).map(clean).filter(Boolean).length) e.push(`الأسبوع ${i + 1}: الرقم أو المهام ناقصة.`); });
  (p?.visits || []).forEach((v, i) => { if (!(v.days >= 1 && v.days <= 90) || !clean(v.purpose)) e.push(`زيارة المتابعة ${i + 1}: الموعد أو الغرض ناقص.`); });
  (p?.science || []).forEach((x, i) => { if (!AXES.includes(x.axis) || !clean(x.content) || !(x.weeks >= 1 && x.weeks <= 8)) e.push(`محور الخطة العلمية ${i + 1}: المحور أو المحتوى أو المدة ناقصة.`); });
  (p?.measures || []).forEach((x, i) => { if (!clean(x.indicator) || !clean(x.baseline) || !clean(x.target) || !clean(x.method) || !(x.days >= 1 && x.days <= 90)) e.push(`مؤشر القياس ${i + 1}: حقل ناقص (المؤشر، الحالي، المستهدف، طريقة القياس، الموعد).`); });
  if ((p?.science || []).length > LIMITS.science) e.push(`محاور الخطة العلمية حتى ${LIMITS.science}.`);
  if ((p?.measures || []).length > LIMITS.measures) e.push(`مؤشرات القياس حتى ${LIMITS.measures}.`);
  if (p?.trend && !TRENDS.includes(p.trend.verdict)) e.push('الاتجاه: اختر الحكم.');
  return e;
}
