// منطق «الخطة العلاجية الاحترافية» بلا متصفح (أمر صاحب النظام 2026-11-29) — تختبره scripts/rplan_pro_tests.mjs:
// الحالات المحسوبة وألوانها، والجدول الزمني الموحّد، ونص واتساب المهذب. لا HTML هنا: النصوص تُرسم بـ textContent في الواجهة.
export const DERIVED = {
  'مسودة': { kind: 'warn', hint: 'لم تُعتمد بعد' },
  'معتمدة': { kind: 'info', hint: 'اعتُمدت ولم تُنجز مهمة بعد' },
  'جارية': { kind: 'ok', hint: 'بدأ التنفيذ ولا مهمة متأخرة' },
  'متأخرة': { kind: 'bad', hint: 'فيها مهمة فات موعدها' },
  'منتهية': { kind: '', hint: 'أُنجزت مهامها كلها' },
  'ملغاة': { kind: '', hint: 'أُلغيت بسببها' },
};
export const DERIVED_ORDER = ['متأخرة', 'مسودة', 'جارية', 'معتمدة', 'منتهية'];
export const VERDICT = {
  'تحسّن': { kind: 'ok', icon: '↑' }, 'لم يتغير': { kind: 'warn', icon: '=' }, 'تراجع': { kind: 'bad', icon: '↓' },
  'لا زيارة بعد': { kind: '', icon: '…' }, 'غير مقارَن': { kind: '', icon: '—' },
};
export const TREND = { 'متحسن': 'ok', 'ثابت': 'info', 'متراجع': 'bad', 'متذبذب': 'warn', 'غير متوفر': '' };

const one = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
const nfa = (n) => String(n);

// الجدول الزمني الموحّد: الأسابيع (مهامها) وزيارات المتابعة ومواعيد القياس على خط واحد، مرتبة باليوم
export function timeline(plan = {}) {
  const out = [];
  for (const w of plan.weeks || []) out.push({ day: (Number(w.week) - 1) * 7 + 1, end: Number(w.week) * 7, kind: 'أسبوع', label: `الأسبوع ${nfa(w.week)}`, text: (w.tasks || []).map(one).join('؛ ') });
  for (const v of plan.visits || []) out.push({ day: Number(v.days), kind: 'زيارة متابعة', label: `زيارة متابعة بعد ${nfa(v.days)} يوماً`, text: one(v.purpose) });
  for (const m of plan.measures || []) out.push({ day: Number(m.days), kind: 'قياس', label: `قياس بعد ${nfa(m.days)} يوماً`, text: one(m.indicator) });
  const rank = { 'أسبوع': 0, 'زيارة متابعة': 1, 'قياس': 2 };
  return out.filter((x) => x.day > 0).sort((a, b) => a.day - b.day || rank[a.kind] - rank[b.kind]);
}

// نص واتساب: رسالة مرتبة مهذبة للمعلم (يرسلها الموجه بنفسه بعد النسخ). d من rpc_rplan_print؛ fmt دالة التاريخ (هجري في الواجهة)
export const WA_MAX = 3500;
export function waText(d, fmt = (x) => String(x || '')) {
  const p = d.plan || {}; const pl = p.plan || {};
  const L = [];
  L.push('السلام عليكم ورحمة الله وبركاته');
  L.push(`المكرم المعلم/ ${one(d.teacher_name) || '—'} وفقه الله`);
  L.push(`جزاكم الله خيراً على جهدكم في تعليم كتاب الله. نرفق لكم ${p.kind === 'شاملة' ? 'الخطة الشاملة المبنية على زياراتنا السابقة لحلقتكم' : `الخطة العلاجية المبنية على زيارة ${fmt(p.visit_date)}`}، والغاية منها دعمكم في حلقتكم وتثبيت ما أحسنتم فيه.`);
  // خبير التواصل: «متراجع» لا تُكتب للمعلم بلفظها؛ تُلطَّف إلى «يحتاج إلى مزيد من الدعم»
  const tv = { 'متراجع': 'يحتاج إلى مزيد من الدعم', 'متذبذب': 'غير مستقر بعد ويحتاج إلى متابعة' }[pl.trend?.verdict] || one(pl.trend?.verdict);
  if (pl.trend?.verdict && pl.trend.verdict !== 'غير متوفر') L.push('', `*مسار الأداء:* ${tv}${pl.trend.note ? ' — ' + one(pl.trend.note) : ''}`);
  if ((pl.strengths || []).length) L.push('', '*جوانب التميز:*', ...pl.strengths.map((s) => `- ${one(s)}`));
  if ((pl.weaknesses || []).length) L.push('', '*مجالات التحسين:*', ...pl.weaknesses.map((s) => `- ${one(s)}`));
  if ((pl.items || []).length) {
    L.push('', '*الخطة العلاجية:*');
    pl.items.forEach((it, i) => L.push(`${nfa(i + 1)}) ${one(it.goal)}`, `   الإجراءات: ${(it.actions || []).map(one).join('، ')}`, `   المسؤول: ${one(it.owner)} • المتابعة بعد ${nfa(it.days)} يوماً`));
  }
  if ((pl.science || []).length) L.push('', '*الخطة العلمية:*', ...pl.science.map((x) => `- ${one(x.axis)}: ${one(x.content)}${x.amount ? ` (${one(x.amount)})` : ''}، المدة بالأسابيع: ${nfa(x.weeks)}`));
  const tl = timeline(pl).filter((x) => x.kind !== 'قياس');
  if (tl.length) L.push('', '*الجدول الزمني:*', ...tl.map((x) => `- ${x.label}: ${x.text}`));
  if ((pl.measures || []).length) L.push('', '*مؤشرات قياس التحسن:*', ...pl.measures.map((m) => `- ${one(m.indicator)}: من ${one(m.baseline)} إلى ${one(m.target)}`));
  L.push('', 'نسأل الله أن يبارك في جهودكم وينفع بكم. ونحن في خدمتكم لأي استفسار.');
  L.push(`${one(d.supervisor_name) || ''}${d.supervisor_name ? ' — ' : ''}موجه الحلقات، ${one(d.division_name) || 'شعبة التوجيه'}`);
  let t = L.join('\n');
  if (t.length > WA_MAX) t = t.slice(0, WA_MAX - 60).replace(/\n[^\n]*$/, '') + '\n…\n(بقية الخطة في النسخة المطبوعة)';
  return t;
}
