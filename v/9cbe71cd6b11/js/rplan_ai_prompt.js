// مولّد «أمر الخطة» للذكاء الاصطناعي (أمر صاحب النظام 2026-11-26، الخطوة 2) — منطق خالص بلا متصفح (تختبره scripts/rplan_ai_parse_tests.mjs).
// النص من مسودة ai-prompt-designer في design/المرحلة12/01_أمر_الذكاء_الاصطناعي.md (**مسودة تحتاج اعتماد عبدالكريم**؛ الميزة مطفأة حتى اعتمادها).
// الخصوصية: البيانات تأتي من rpc_rplan_ai_prompt منظّفة من الأسماء والأرقام، والمعلم «المعلم (أ)» دائماً، ولا تاريخ كامل ولا رقم حلقة؛
// وprivacyIssues() فحص أخير في الجهاز قبل النسخ (اسم المعلم ورقم الحلقة وأي رقم طويل) — النسخ يُمنع إن وُجد شيء.
export const PROMPT_VERSION = 'v1-2026-11-26';
export const TEACHER_CODE = 'المعلم (أ)';
export const TEMPLATE = "أنت مستشار تربوي خبير في حلقات تحفيظ القرآن الكريم، تساعد موجّهاً في شعبة توجيه الحلقات على إعداد خطة علاجية وأكاديمية لمعلم بعد زيارة ميدانية. اكتب بالعربية الفصحى البسيطة وبأسلوب إيجابي يبني ولا يجرح؛ فالمشكلة في الأداء لا في الشخص.\n\n## السياق\n- المعلم: {{رمز_المعلم}}\n- نوع القسم: {{القسم_نوعه}}\n- مرحلة الحلقة: {{مرحلة_الحلقة}}\n- نوع الزيارة: {{نوع_الزيارة}}، ومدتها {{مدة_الزيارة_دقائق}} دقيقة\n- يوم إعداد الخطة: {{اليوم}}\n\n## نتائج بنود التقييم العام\nالمستويات: ممتاز، جيد جداً، جيد، ضعيف. رموز البنود من G1 إلى G17.\n{{نتائج_البنود}}\n\n## ملاحظات الزيارة (بعد تنظيفها من الأسماء والأرقام)\n{{ملاحظات_الزيارة}}\n\n## الزيارات السابقة (حتى 3)\n{{الزيارات_السابقة}}\n\n## الخطط السابقة (حتى 5)\n{{الخطط_السابقة}}\n\n## قاموس المشكلات القرآنية (مرجع تختار منه عند المناسبة)\n{{القاموس}}\n\n## المطلوب\n1. نقاط القوة: ما يُبنى عليه، مستنداً إلى البنود الجيدة والملاحظات.\n2. نقاط الضعف: ما يحتاج علاجاً، مستنداً إلى البنود الضعيفة والملاحظات.\n3. الخطة العلاجية: بنود علاجية، لكل بند: البند المرتبط من G1–G17 إن وُجد، والمشكلة من القاموس إن وُجدت، والهدف، والإجراءات، والمسؤول، والمؤشر، والمتابعة بعد كم يوماً.\n4. خطة أكاديمية أسبوعية يتابعها الموجه: لكل أسبوع من 1 إلى 4 مهمة أو مهمتان.\n5. مواعيد زيارات المتابعة: بعد كم يوماً، والغرض من كل زيارة.\nابدأ بالأهم (البنود الضعيفة أولاً)، ولا تضع بنداً علاجياً لما ليس عليه دليل في البيانات.\n\n## القواعد\n- لا تخترع معلومة ولا رقماً ولا حادثة غير موجودة في البيانات أعلاه. إن نقصت البيانات في أي حقل فاكتب فيه «غير متوفر».\n- لا تذكر أي اسم لشخص أو حلقة أو مكان. استعمل «المعلم (أ)» و«الطلاب» فقط. وإن ظهر في البيانات ما يشبه اسماً فتجاهله.\n- اختر المشكلة من رموز القاموس أعلاه حرفياً، وإن لم تناسب أي مشكلة فاحذف سطر المشكلة.\n- اجعل الإجراءات عملية وقابلة للتنفيذ في الحلقة، ومناسبة لمرحلة الحلقة ونوع القسم.\n- اجعل المؤشر قابلاً للقياس بالعدّ (مثل عدد الأخطاء في تسميع وجه، أو عدد الأيام من 5).\n- المسؤول واحد من ثلاثة فقط: المعلم، الموجه، المعلم والموجه.\n- المتابعة_بعد_أيام وبعد_أيام: رقم صحيح من 1 إلى 90. الأسبوع: رقم صحيح من 1 إلى 8.\n- الحدود: حتى 8 بنود، و8 أسابيع، و6 زيارات متابعة، و8 نقاط قوة، و8 نقاط ضعف، و6 إجراءات لكل بند، وكل نص لا يزيد على 400 حرف.\n- كل قيمة في سطر واحد دون أسطر جديدة داخلها. افصل بين الإجراءات وبين المهام بالرمز | فقط، ولا تستعمل هذا الرمز لغير الفصل.\n- لا تستعمل أقواساً معقوفة مزدوجة [[ ]] إلا في علامتي البداية والنهاية مرة واحدة لكل منهما.\n- لا HTML ولا روابط ولا جداول ولا خط عريض داخل الحقول.\n\n## صيغة الرد (التزمها حرفياً)\nاكتب الرد كله داخل كتلة كود واحدة (ثلاث علامات ``` في أولها وآخرها) حتى لا يفسد التنسيق عند النسخ، وبهذه البنية بالضبط:\n\n[[بداية_الخطة]]\n## القوة\n- نص\n## الضعف\n- نص\n## بند\nالبند: G7\nالمشكلة: HIFZ_NEW_SLOW\nالهدف: نص\nالإجراءات: إجراء 1 | إجراء 2 | إجراء 3\nالمسؤول: المعلم\nالمؤشر: نص\nالمتابعة_بعد_أيام: 14\n## أسبوع\nالأسبوع: 1\nالمهام: مهمة 1 | مهمة 2\n## زيارة_متابعة\nبعد_أيام: 14\nالغرض: نص\n[[نهاية_الخطة]]\n\nكرر «## بند» و«## أسبوع» و«## زيارة_متابعة» بحسب الحاجة وفي الحدود المذكورة، وكرر سطر «- نص» لكل نقطة قوة أو ضعف. حقول البند الإلزامية: الهدف، الإجراءات، المسؤول، المؤشر، المتابعة_بعد_أيام؛ أما البند والمشكلة فاختياريان. لا تضف أقساماً أو حقولاً غير مذكورة. لا تكتب شيئاً بين العلامتين خارج هذه البنية. يجوز أن تكتب مقدمة قصيرة قبل الكتلة أو خاتمة بعدها دون استعمال العلامتين فيهما.";
export const DICTIONARY = "HIFZ_NEW_SLOW — مقدار حفظ يومي يقدر عليه الطالب — يتعثر الطالب في مقداره اليومي، ويكثر الإعادة، ولا يكمل الدرس.\nHIFZ_NEW_WEAK — تثبيت الحفظ الجديد — يسمّع الدرس بتوقف وتلقين، وينسى بعضه في اليوم التالي.\nREV_NEAR_NEGLECT — تسميع جنب الدرس كل يوم — الجنب لا يُسمَّع كل يوم، فيضعف حفظ الدرس بعد أيام.\nREV_FAR_NEGLECT — تقوية المراجعة البعيدة — محفوظ قديم تفلّت، والطالب يؤخر مراجعته أو يتركها.\nREV_NO_SCHEDULE — ورد مراجعة مكتوب لكل طالب — مقدار المراجعة غير محدد، ولا ورد مكتوب يعرف منه الطالب ما يراجعه غداً.\nLINK_SIMILAR — ضبط المتشابهات — يخلط الطالب بين الآيات المتشابهة في أولها أو آخرها.\nLINK_CONNECT — ربط الأوجه والسرد المتصل — يتوقف عند آخر الوجه وأول الوجه التالي، ولا يقرأ متصلاً.\nTILAWA_JALI — ضبط حركات الكلمات وحروفها في القراءة — يغيّر حركة أو حرفاً في الكلمة (لحن جلي)، ويتكرر الخطأ في المواضع نفسها.\nTILAWA_MUSHAF — القراءة من المصحف بلا تقطيع ولا تردد — قراءة بطيئة متقطعة، أو سريعة تُسقط الحروف أو تُخل بالأحكام، وتعثر في الكلمات صعبة الرسم.\nTAJWEED_GHUNNA — أحكام النون والميم والغنة — ترك الغنة أو تقصيرها، وإظهار ما حقه الإخفاء.\nTAJWEED_MADD — ضبط المدود والوقف والابتداء — قصر المد أو زيادته عن حقه، والوقف أو الابتداء في موضع غير مناسب.\nTAJWEED_MAKHARIJ — نطق الحروف من مخارجها وبصفاتها — ينطق حرفاً مكان حرف قريب منه في المخرج (مثل ث/س)، ولا يعطي الحرف صفته.\nATTEND_REGULAR — انتظام حضور الطلاب — غياب متكرر، وتأخر، وانقطاع لا يُعرف سببه.\nMOTIV_HOMEWORK — تحضير الدرس في البيت وإقبال الطلاب — يأتي الطالب دون أن يحضّر درسه، ويقلّ إقباله، ولا يظهر أثر متابعة البيت.";

const NA = 'غير متوفر';
const line = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
const ago = (d) => (d === 0 ? 'في يوم الزيارة نفسه' : `قبل ${d} يوماً من هذه الزيارة`);

// يملأ القالب من بيانات rpc_rplan_ai_prompt
// المرحلة 12 (2026-11-26 ج): قاعدة «الإتقان قبل المقدار» (مراجعة خبير التحفيظ 3-1) — تُضاف إلى «القواعد» فقط إن شُغّل الإعداد rplan_ai.mastery_rule
export const MASTERY_RULES = [
  '- الإتقان قبل المقدار: لا تقترح أبداً زيادة مقدار الحفظ أو تسريعه أو ترشيح طالب للاختبار علاجاً لضعف. إذا ضعف التقدم أو التسميع فالعلاج تخفيف المقدار إلى ما يُتقن، وتثبيت ما سبق، وإحكام المراجعة. ولا ينتقل الطالب إلى جديد قبل أن يسمّع السابق بلا خطأ جلي.',
  '- لا تجعل المؤشر «إكمال المقدار» وحده؛ اقرنه بجودة التسميع (عدد الأخطاء الجلية، أو مرات التلقين).',
  '- افصل في المؤشر بين الأخطاء الجلية (تغيير حركة أو كلمة) والخفية (غنة، مد، صفة)، ولا تدمجهما في رقم واحد.',
  '- اختر مشكلة واحدة للخطأ الواحد من القاموس، ولا تكرر المعنى نفسه في بندين.',
].join('\n');
const MASTERY_ANCHOR = '- اجعل الإجراءات عملية وقابلة للتنفيذ في الحلقة، ومناسبة لمرحلة الحلقة ونوع القسم.';

export function buildPrompt(d) {
  const items = (d.items || []).map((i) => `- ${line(i.code)} ${line(i.name)}: ${line(i.level) || NA}`).join('\n') || NA;
  const n = d.notes || {};
  const notes = [['نقاط القوة', n.strengths], ['مجالات التحسين', n.improvements], ['ملاحظات عامة', n.notes]]
    .map(([k, v]) => `- ${k}: ${line(v) || NA}`).join('\n');
  const prev = (d.previous_visits || []).map((v) => `- ${ago(Number(v.days_ago) || 0)}، ${line(v.type) || 'زيارة'}، البنود الضعيفة: ${(v.weak || []).map(line).join('، ') || 'لا شيء'}`).join('\n') || 'لا زيارات سابقة مسجلة.';
  const plans = (d.previous_plans || []).map((p) => `- ${line(p.title)} — ${line(p.status)}${p.outcome ? '، النتيجة: ' + line(p.outcome) : ''}`).join('\n') || 'لا خطط سابقة.';
  const vals = {
    'رمز_المعلم': TEACHER_CODE, 'القسم_نوعه': line(d.dept_type) || NA, 'مرحلة_الحلقة': line(d.stage) || NA, 'نوع_الزيارة': line(d.visit_type) || NA,
    'مدة_الزيارة_دقائق': d.duration ? String(d.duration) : NA, 'نتائج_البنود': items, 'ملاحظات_الزيارة': notes, 'الزيارات_السابقة': prev,
    'الخطط_السابقة': plans, 'القاموس': DICTIONARY, 'اليوم': line(d.weekday) || NA,
  };
  const out = TEMPLATE.replace(/\{\{([^}]+)\}\}/g, (m, k) => (k in vals ? vals[k] : m));
  return d.mastery ? out.replace(MASTERY_ANCHOR, MASTERY_ANCHOR + '\n' + MASTERY_RULES) : out;
}

// القيم المتغيرة وحدها (بلا القالب والقاموس الثابتين): عليها يُجرى فحص الخصوصية، لئلا تطابق كلمة ثابتة مثل «الكريم» اسماً
export function variableText(d) {
  const n = d.notes || {};
  return [d.dept_type, d.stage, d.visit_type, d.weekday, n.strengths, n.improvements, n.notes,
    ...(d.items || []).map((i) => `${i.level || ''}`),
    ...(d.previous_visits || []).flatMap((v) => [v.type, ...(v.weak || [])]),
    ...(d.previous_plans || []).flatMap((p) => [p.title, p.status, p.outcome])].filter(Boolean).map(String).join('\n');
}

// فحص أخير قبل النسخ: ما يدل على شخص ولا يجوز أن يخرج (يعيد قائمة رسائل؛ فارغة = سليم)
// بعد المراجعة المستقلة (م1، م2): الاسم بإملاء مختلف (الهمزة، ة/ه، ى/ي، «عبدالله» متصلة، السوابق وب/ك)، والرقم بأي فواصل أو أرقام عربية/عرض كامل
export function privacyIssues(text, { teacherName = '', halaqa = '', extraNames = [] } = {}) {
  const out = []; const t = String(text || '');
  for (const w of nameTokens([teacherName, ...extraNames])) {
    if (new RegExp(`(^|[^${AR}])${nameCore(w)}(?=$|[^${AR}])`).test(t)) { out.push('في الأمر كلمة من اسم شخص؛ لم يُنسخ. أبلغ مسؤول الشعبة.'); break; }
  }
  const lat = toLatinAll(t);
  if (halaqa && new RegExp(`(^|\\D)${String(halaqa).replace(/\D/g, '')}(?=\\D|$)`).test(lat)) out.push('في الأمر رقم الحلقة؛ لم يُنسخ.');
  if (/\d{5,}/.test(lat.replace(/[^A-Za-z\u0600-\u06FF0-9]/g, ''))) out.push('في الأمر رقم طويل (قد يكون جوالاً أو هوية)؛ لم يُنسخ.');
  return [...new Set(out)];
}

// =====================================================================
// الإصدار 2 (أمر صاحب النظام 2026-11-29): «خطة لهذه الزيارة» و«خطة شاملة من كل الزيارات» بالصيغة الثابتة في
// design/المرحلة12/40_مواصفات_الخطة_الاحترافية.md، والقالبان من مسودة ai-prompt-designer (41_أمر_الخطة_v2.md) عبر web/js/rplan_ai_templates.js.
// الخصوصية: البيانات منظّفة في القاعدة (app.rplan_ai_scrub)، ثم تُنظَّف هنا مرة ثانية (scrubText)، ثم privacyIssues يمنع النسخ إن بقي شيء.
// =====================================================================
import { TEMPLATE_VISIT, TEMPLATE_ALL, TEMPLATE_FIX } from './rplan_ai_templates.js';
// الإصدار 3 (2026-11-30): القوالب من design/المرحلة12/44_أمر_الخطة_v3.md (عقد صيغة صارم، وهيكل بقيم ‹ ›، وتحقق ذاتي، وطلب تصحيح محدد)
export const PROMPT_VERSION_V2 = 'v3-2026-11-30';
export const PROMPT_VERSION_ALL = 'v3-شاملة-2026-11-30';
export { TEMPLATE_VISIT, TEMPLATE_ALL, TEMPLATE_FIX };
// طلب التصحيح المحدد: القالب مملوءاً بقائمة النواقص (من fixList في rplan_ai_parse.js)
export const fixPrompt = (list) => TEMPLATE_FIX.replace('{{النواقص}}', String(list || '- التزم الصيغة حرفياً'));

const AR = 'A-Za-zء-يٱ-ۓ';
// الكلمة التي تلي هذه الألقاب تُعدّ اسماً (الشيخ فلان، الأستاذ فلان، مسجد فلان…) — مثل app.rplan_ai_scrub في القاعدة
export const TITLE_WORDS = ['الشيخ', 'شيخ', 'الأستاذ', 'الاستاذ', 'أستاذ', 'استاذ', 'الأخ', 'الاخ', 'أخي', 'اخي', 'أبو', 'ابو', 'أبي', 'ابي', 'ابن', 'بن', 'بنت',
  'مسجد', 'المسجد', 'جامع', 'الجامع', 'حي', 'الحي', 'المعلمة', 'الطالبة', 'السيد', 'المهندس', 'الدكتور', 'د.', 'أ.'];
// كلمات لا تُحذف بعد اللقب (حتى لا يصير «الحي القريب» أو «مسجد الحي» اسماً… نحذف ما بعد اللقب إلا هذه)
const KEEP_AFTER = new Set(['الحي', 'الحلقة', 'القريب', 'البعيد', 'نفسه', 'نفسها', 'كله', 'كلها', 'الذي', 'التي', 'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'و', 'أو']);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// الأرقام: لاتينية وعربية وفارسية و«عرض كامل»، والفواصل بينها: مسافة، شرطة، نقطة، شرطة مائلة، شرطة سفلية، فاصلة، فاصلة عربية…
export const DIG = '0-9٠-٩۰-۹０-９'; export const SEP = '\\s\\-.\\/_,،٫٬·|:—';
const toLatinAll = (s) => String(s ?? '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776).replace(/[０-９]/g, (d) => d.charCodeAt(0) - 65296);
// نمط الاسم بلا حساسية للإملاء: ا/أ/إ/آ، ة/ه، ى/ي/ئ، و/ؤ — مطابق لـ app.rplan_ai_name_rx في القاعدة
export const nameRx = (w) => [...w].map((c) => ('اأإآ'.includes(c) ? '[اأإآ]' : 'ةه'.includes(c) ? '[ةه]' : 'ىيئ'.includes(c) ? '[ىيئ]' : 'وؤ'.includes(c) ? '[وؤ]' : esc(c))).join('');
// السوابق: و/ف ثم ب/ك/ل/لل/ال/بال/كال (وب، فب، وك، ولل، وال، وبال…)؛ والاسم المبدوء بـ«ال» يقبل «لل» بدلها
export function nameCore(w) {
  return /^[اأإآ]ل/.test(w) ? `(?:[وف]?[بكل]?${nameRx(w)}|[وف]?لل${nameRx(w.slice(2))})` : `(?:[وف]?(?:ب|ك|ل|لل|ال|بال|كال)?${nameRx(w)})`;
}
export function nameTokens(names = []) {
  const stop = new Set(['ابن', 'بنت', 'أبو', 'ابو', 'آل', 'الله', 'الرحمن', 'الدين', 'عبد']);
  const L = (w) => w.replace(/[ـً-ْٰ]/g, '').replace(/[^ء-يٱ-ۓA-Za-z]/g, '');   // التطويل والتشكيل يُحذفان من الاسم كما من النص (م3)
  const out = [];
  for (const n of names) {
    const ws = String(n || '').split(/\s+/).map(L).filter(Boolean);
    ws.forEach((w, i) => {
      if (w.length >= 3 && !stop.has(w)) out.push(w);
      if (['عبد', 'أبو', 'ابو'].includes(w) && ws[i + 1]) out.push(w + ws[i + 1]);   // «عبد الله» تُكتب «عبدالله» متصلة
    });
  }
  return [...new Set(out)];
}
// تنظيف نص كتبه إنسان: علامات صيغة الرد، والروابط والبريد، والأرقام (3 خانات فأكثر بأي فواصل)، والكلمة بعد الألقاب، والأسماء المعروفة بأي إملاء
export function scrubText(text, names = []) {
  let v = String(text ?? '');
  if (!v.trim()) return '';
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>​-‏‪-‮⁦-⁩﻿ـً-ْٰ]/g, '');
  v = v.replace(/\[\[/g, '(').replace(/\]\]/g, ')').replace(/#+/g, '');   // لا تمر علامات الصيغة ([[…]] و##) من الملاحظات إلى الأمر
  v = v.replace(/(https?:\/\/|www\.)\S+/gi, '[رابط]').replace(/\S+@\S+/g, '[رابط]');
  v = v.replace(new RegExp(`\\+?[${DIG}](?:[${SEP}]*[${DIG}]){2,}`, 'g'), '[رقم]');
  for (const w of nameTokens(names)) v = v.replace(new RegExp(`(^|[^${AR}])${nameCore(w)}(?=$|[^${AR}])`, 'g'), '$1[اسم]');   // الأسماء أولاً ثم الألقاب، كما في القاعدة (ن13)
  const tw = TITLE_WORDS.map(esc).sort((a, b) => b.length - a.length).join('|');
  v = v.replace(new RegExp(`(^|[^${AR}])((?:[وف]?(?:ب|ل|ك|لل)?)(?:${tw}))(?:\\s*[:/\\-–]\\s*|\\s+)([${AR}]{2,})`, 'g'), (m, pre, t, w) => (KEEP_AFTER.has(w) ? m : `${pre}${t} [اسم]`));
  return v.replace(/[ \t]+/g, ' ').replace(/(\[اسم\]\s*){2,}/g, '[اسم] ').trim();
}

const LEVEL_RANK = { 'ممتاز': 1, 'متقن': 1, 'جيد جداً': 2, 'جيد جدا': 2, 'جيد': 3, 'ضعيف': 4, 'يحتاج إلى تحسين': 4, 'غير متحقق': 5 };
export const rankOf = (lvl, rank) => (Number(rank) >= 1 && Number(rank) <= 5 ? Number(rank) : LEVEL_RANK[line(lvl)] || null);
// اتجاه بند واحد عبر الزيارات (الأقدم ← الأحدث): يعيد { counts, first, last, verdict }
export function itemTrend(levels) {
  const xs = levels.filter((x) => rankOf(x.level, x.rank));
  const counts = {}; for (const x of xs) counts[line(x.level)] = (counts[line(x.level)] || 0) + 1;
  if (xs.length < 2) return { counts, first: xs[0]?.level || null, last: xs[0]?.level || null, verdict: 'غير متوفر' };
  const r = xs.map((x) => rankOf(x.level, x.rank)); const a = r[0]; const b = r[r.length - 1];
  const ups = r.slice(1).filter((v, i) => v < r[i]).length; const downs = r.slice(1).filter((v, i) => v > r[i]).length;
  const verdict = ups && downs && Math.abs(a - b) === 0 ? 'متذبذب' : b < a ? 'متحسن' : b > a ? 'متراجع' : ups || downs ? 'متذبذب' : 'ثابت';
  return { counts, first: xs[0].level, last: xs[xs.length - 1].level, verdict };
}
// ملخص البنود عبر الزيارات (visits: الأحدث أولاً كما تعيده القاعدة)
export function itemsSummary(visits = []) {
  const by = new Map();
  [...visits].reverse().forEach((v) => (v.items || []).forEach((i) => {
    if (!by.has(i.code)) by.set(i.code, { code: i.code, name: i.name, levels: [] });
    by.get(i.code).levels.push({ level: i.level, rank: i.rank });
  }));
  const order = (c) => (c[0] === 'G' ? 0 : 100) + Number(String(c).slice(1));
  return [...by.values()].sort((a, b) => order(a.code) - order(b.code)).map((x) => ({ ...x, ...itemTrend(x.levels) }));
}

function visitLines(d, names) {
  const n = d.notes || {};
  return {
    items: (d.items || []).map((i) => `- ${line(i.code)} ${line(i.name)}: ${line(i.level) || NA}`).join('\n') || NA,
    notes: [['نقاط القوة', n.strengths], ['مجالات التحسين', n.improvements], ['ملاحظات عامة', n.notes]]
      .map(([k, v]) => `- ${k}: ${line(scrubText(v, names)) || NA}`).join('\n'),
  };
}
const plansText = (d, names) => (d.previous_plans || []).map((p) => `- ${line(scrubText(p.title, names))} — ${line(p.status)}${p.outcome ? '، النتيجة: ' + line(p.outcome) : ''}`).join('\n') || 'لا خطط سابقة.';
const extraText = (s, names) => line(scrubText(s, names)).slice(0, 300) || 'لا توجد.';
const fill = (tpl, vals) => tpl.replace(/\{\{([^}]+)\}\}/g, (m, k) => (k in vals ? vals[k] : m));

// «خطة لهذه الزيارة»: d من rpc_rplan_ai_prompt؛ opts.names أسماء معروفة للتنظيف الثاني، opts.extra قواعد إضافية من الموجه
export function buildPromptVisit(d, opts = {}) {
  const names = opts.names || [];
  const L = visitLines(d, names);
  const prev = (d.previous_visits || []).map((v) => `- ${ago(Number(v.days_ago) || 0)}، ${line(v.type) || 'زيارة'}، البنود الضعيفة: ${(v.weak || []).map(line).join('، ') || 'لا شيء'}`).join('\n') || 'لا زيارات سابقة مسجلة.';
  return fill(TEMPLATE_VISIT, {
    'رمز_المعلم': TEACHER_CODE, 'القسم_نوعه': line(d.dept_type) || NA, 'مرحلة_الحلقة': line(d.stage) || NA, 'نوع_الزيارة': line(d.visit_type) || NA,
    'مدة_الزيارة_دقائق': d.duration ? String(d.duration) : NA, 'اليوم': line(d.weekday) || NA, 'نتائج_البنود': L.items, 'ملاحظات_الزيارة': L.notes,
    'الزيارات_السابقة': prev, 'الخطط_السابقة': plansText(d, names), 'القاموس': DICTIONARY, 'قواعد_إضافية': extraText(opts.extra, names),
  });
}

const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : null);
export function examsText(exams = []) {
  if (!exams.length) return 'غير متوفر.';
  return exams.map((e) => {
    const den = (Number(e.passed) || 0) + (Number(e.failed) || 0);
    const r = pct(Number(e.passed) || 0, den);
    return `- ${line(e.kind_name || e.kind)}، الفترة ${line(e.period)} من عام ${line(e.year)}هـ: اختُبر ${Number(e.tested) || 0}، اجتاز ${Number(e.passed) || 0}، لم يجتز ${Number(e.failed) || 0}، لم تُرصد نتيجته ${Number(e.no_result) || 0}، غاب ${Number(e.absent) || 0}${r == null ? '' : `؛ نسبة الاجتياز ${r}٪ من المرصودة`}`;
  }).join('\n');
}
// «خطة شاملة من كل الزيارات»: d من rpc_rplan_ai_prompt_all (الزيارات الأحدث أولاً)
export function buildPromptAll(d, opts = {}) {
  const names = opts.names || [];
  const visits = d.visits || [];
  const sum = itemsSummary(visits).map((x) => `- ${line(x.code)} ${line(x.name)}: ${Object.entries(x.counts).map(([k, c]) => `${k} ${c}`).join('، ') || 'غير مقيّم'}`
    + ` (من ${x.levels.length} زيارة)؛ الأقدم «${line(x.first) || NA}» والأحدث «${line(x.last) || NA}»؛ الاتجاه: ${x.verdict}`).join('\n') || NA;
  const vs = visits.map((v, i) => {
    const L = visitLines(v, names);
    return [`### الزيارة ${i + 1}${i === 0 ? ' (الأحدث)' : ''}: ${ago2(Number(v.days_ago) || 0)}، ${line(v.type) || 'زيارة'}${v.duration ? `، ${v.duration} دقيقة` : ''}`,
      `- البنود: ${(v.items || []).map((x) => `${line(x.code)} ${line(x.level) || NA}`).join('، ') || NA}`, L.notes].join('\n');
  }).join('\n\n') || NA;
  const span = Number(d.span_days);
  return fill(TEMPLATE_ALL, {
    'رمز_المعلم': TEACHER_CODE, 'القسم_نوعه': line(d.dept_type) || NA, 'مرحلة_الحلقة': line(d.stage) || NA, 'عدد_الزيارات': String(visits.length),
    'المدة_بين_أول_وآخر_زيارة': visits.length > 1 && span >= 0 ? `${span} يوماً` : NA, 'اليوم': line(d.weekday) || NA, 'ملخص_البنود': sum, 'الزيارات': vs,
    'نتائج_الاختبارات': examsText(d.exams), 'الخطط_السابقة': plansText(d, names), 'القاموس': DICTIONARY, 'قواعد_إضافية': extraText(opts.extra, names),
  });
}
const ago2 = (d) => (d === 0 ? 'اليوم' : `قبل ${d} يوماً`);

// النص الذي كتبه بشر (بعد التنظيف) وحده — عليه يُجرى فحص الخصوصية الأخير (لا على القالب ولا على أرقام الاختبارات المجمّعة)
export function humanTextAll(d, names = [], extra = '') {
  const n = (x) => [x?.strengths, x?.improvements, x?.notes].map((s) => scrubText(s, names));
  return [d.dept_type, d.stage, scrubText(extra, names), ...(d.visits || []).flatMap((v) => [v.type, ...n(v.notes)]),
    ...(d.previous_plans || []).flatMap((p) => [scrubText(p.title, names), p.status, p.outcome])].filter(Boolean).map(String).join('\n');
}
export function humanTextVisit(d, names = [], extra = '') {
  const x = d.notes || {};
  return [d.dept_type, d.stage, d.visit_type, d.weekday, scrubText(extra, names), ...[x.strengths, x.improvements, x.notes].map((s) => scrubText(s, names)),
    ...(d.previous_visits || []).flatMap((v) => [v.type, ...(v.weak || [])]),
    ...(d.previous_plans || []).flatMap((p) => [scrubText(p.title, names), p.status, p.outcome])].filter(Boolean).map(String).join('\n');
}
