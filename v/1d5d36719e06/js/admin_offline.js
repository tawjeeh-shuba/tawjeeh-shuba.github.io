// شاشة «زيارات معلّقة» لمسؤول الشعبة ومساعده. الصلاحية الحقيقية في القاعدة (rpc_offline_pending / rpc_offline_decide).
import { h, rpc, hijri, nf, toast, fail, askForm, badge, empty } from './core.js';
// أنماط الميزة في ملف مستقل يُحمَّل معها فقط (لا يزيد التحميل الأول)
if (document.head && !document.getElementById?.('offcss')) document.head.append(Object.assign(document.createElement('link'), { id: 'offcss', rel: 'stylesheet', href: new URL('../offline.css', import.meta.url).href }));

// ===== كل النصوص في مكان واحد =====
export const T = {
  why: 'هذه زيارات وصلت متأخرة أو بساعة جوال غير مضبوطة، فلم تُحسب تلقائياً وتنتظر قرارك.',
  rule: 'القبول يحسبها في يومها، ولا شيء يُحذف: «اتركها معلّقة» تُبقيها محفوظة مع ملاحظتك.',
  empty: 'لا زيارات معلّقة',
  loading: 'جارٍ التحميل…',
  errPage: 'تعذّر تحميل الزيارات المعلّقة. تحقق من الشبكة ثم أعد المحاولة.',
  retry: 'أعد المحاولة',
  more: 'المزيد',
  total: (n) => `المعلّقة: ${nf(n)}`,
  by: 'الموجه', teacher: 'المعلم', halaqa: 'الحلقة', day: 'يوم الزيارة', arrived: 'وصلت',
  accept: 'اقبلها', keep: 'اتركها معلّقة',
  acceptTitle: 'قبول الزيارة', acceptIntro: 'ستُحسب الزيارة في يومها. الملاحظة اختيارية.',
  keepTitle: 'ترك الزيارة معلّقة', keepIntro: 'تبقى الزيارة محفوظة دون حساب. اكتب سبب إبقائها.',
  noteLabel: 'ملاحظة', acceptOk: 'اقبلها', keepOk: 'أبقها معلّقة',
  accepted: 'قُبلت وحُسبت', kept: 'بقيت معلّقة وسُجّلت ملاحظتك',
  prevNote: 'ملاحظة سابقة:',
  tooOld: 'وصلت بعد المدة المسموحة',
  tooOldDays: (d) => `وصلت بعد المدة المسموحة (المدة: ${nf(d)})`,
  clockAhead: 'ساعة جوال الموجه غير مضبوطة',
  reasonOther: 'تحتاج قرارك',
};

// تحويل رمز السبب إلى جملة بسيطة (الرمز المعروف أولاً، وإلا نص الخادم إن كان عربياً)
export function reasonOf(r) {
  const c = String(r?.reason_code || '');
  if (/clock|skew|ahead|future/i.test(c)) return T.clockAhead;
  if (/late_pending|pending|old|age|expired/i.test(c)) return r?.max_age_days ? T.tooOldDays(r.max_age_days) : T.tooOld;
  const t = String(r?.reason_text || '');
  return /[؀-ۿ]/.test(t) ? t : T.reasonOther;
}
export const hasMore = (offset, total) => offset < (total || 0);

export async function render(root) {
  let offset = 0; let total = 0;
  const list = h('div');
  const sum = h('p', { class: 'muted small' });
  const more = h('button', { class: 'btn block', type: 'button', hidden: true, onclick: () => load(true) }, T.more);
  root.append(h('div', { class: 'hint' }, h('div', null, h('p', null, T.why), h('p', null, T.rule))), sum, list, more);
  list.append(h('p', { class: 'loading', role: 'status' }, T.loading));
  const cards = new Map();

  async function decide(r, decision) {
    const accept = decision === 'قبول';
    const a = await askForm({ title: accept ? T.acceptTitle : T.keepTitle, intro: accept ? T.acceptIntro : T.keepIntro,
      fields: [{ name: 'note', label: T.noteLabel, area: true, required: !accept }], ok: accept ? T.acceptOk : T.keepOk });
    if (!a) return;
    try {
      await rpc('rpc_offline_decide', { p_op: r.op_id, p_decision: decision, p_note: a.note || null });
      toast(accept ? T.accepted : T.kept);
      await load(false);
    } catch (e) { fail(e); }
  }
  function row(r) {
    const el = h('div', { class: 'card offit' },
      h('dl', { class: 'kv' }, h('dt', null, T.by), h('dd', null, r.supervisor_name || ''), h('dt', null, T.teacher), h('dd', null, r.teacher_name || ''),
        h('dt', null, T.halaqa), h('dd', null, r.halaqa != null ? nf(r.halaqa) : ''), h('dt', null, T.day), h('dd', null, r.visit_day ? hijri(r.visit_day) : ''),
        h('dt', null, T.arrived), h('dd', null, r.first_received_at ? hijri(r.first_received_at) : '')),
      h('div', { class: 'row' }, badge(reasonOf(r), 'warn')),
      r.decision_note ? h('p', { class: 'muted small' }, `${T.prevNote} ${r.decision_note}`) : null,
      h('div', { class: 'btns', style: 'margin-top:8px' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => decide(r, 'قبول') }, T.accept),
        h('button', { class: 'btn', type: 'button', onclick: () => decide(r, 'إبقاء') }, T.keep)));
    cards.set(r.op_id, el); return el;
  }
  async function load(append) {
    if (!append) offset = 0;
    more.disabled = true;
    try {
      const d = await rpc('rpc_offline_pending', { p_offset: offset });
      const rows = d?.rows || []; total = d?.total || 0;
      if (!append) list.replaceChildren();
      rows.forEach((r) => list.append(row(r)));
      offset += rows.length;
      sum.textContent = total ? T.total(total) : '';
      if (!list.children.length) list.append(empty(T.empty));
      more.hidden = !rows.length || !hasMore(offset, total);
    } catch (e) {
      if (!append) list.replaceChildren(h('div', { class: 'empty' }, h('p', null, T.errPage), h('button', { class: 'btn', type: 'button', onclick: () => load(false) }, T.retry)));
      else fail(e);
    } finally { more.disabled = false; }
  }
  await load(false);
}
