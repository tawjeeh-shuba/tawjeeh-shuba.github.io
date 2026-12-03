// الأمر 3: تبويب «الدورات» في ملف المعلم (خلف feature.teacher_courses؛ يُحمَّل عند الحاجة فقط).
// طلب واحد عند الفتح: rpc_tcourse_list. لا حذف: الإلغاء بسبب ويمكن عرض الملغاة. الحارس الحقيقي في القاعدة.
import { h, rpc, badge, toast, fail, empty, icon, hijri, sheet, confirmBox, today, field } from './core.js';
import { uuid } from './plans_api.js';
import { checkCourse, checkReason, newestFirst } from './tfile_logic.js';

const T = {
  title: 'الدورات', intro: 'الدورات التي التحق بها المعلم. لا يُحذف شيء: تُلغى الدورة بسبب مكتوب ويمكن عرضها لاحقاً.',
  add: 'إضافة دورة', showCancelled: 'عرض الملغاة', hideCancelled: 'إخفاء الملغاة',
  emptyNow: 'لا دورات مسجّلة لهذا المعلم بعد.', emptyCancelled: 'لا دورات ملغاة لهذا المعلم.',
  name: 'اسم الدورة', date: 'تاريخ الدورة', provider: 'الجهة المنظِّمة', note: 'ملاحظة (اختياري)', noProvider: 'بلا جهة',
  save: 'حفظ', back: 'تراجع', cancel: 'إلغاء الدورة', cancelled: 'ملغاة',
  cancelTitle: 'إلغاء الدورة', cancelAsk: 'لن تُحذف الدورة، بل تُحفظ ملغاة مع سببك، ويمكن عرضها من «عرض الملغاة». هل تريد المتابعة؟',
  reason: 'سبب الإلغاء', cancelOk: 'ألغِ الدورة', saved: 'حُفظت الدورة', done: 'أُلغيت الدورة وتبقى في السجل مع سببها',
  err: 'تعذّر تحميل الدورات. تحقق من الاتصال ثم أعد فتح التبويب.',
};
const dd = (d) => (d ? `${hijri(d)} (${d})` : '');

export async function tab(root, state) {
  let d;
  try { d = await rpc('rpc_tcourse_list', { p_teacher: state.id, p_cancelled: !!state.courseCancelled }); } catch (e) {
    root.append(h('section', { class: 'card' }, h('p', { class: 'err' }, T.err))); fail(e); return;
  }
  const again = () => state.reloadTab();
  const rows = newestFirst(d.rows, 'course_date');
  root.append(h('section', { class: 'card', 'data-tcourses': String(rows.length) },
    h('h2', { style: 'margin:0 0 6px' }, T.title), h('p', { class: 'muted xs' }, T.intro),
    h('div', { class: 'row between tf-bar' },
      d.can_write ? h('button', { class: 'btn primary', type: 'button', 'data-act': 'tcourse-add', onclick: () => addForm(state, d.providers || [], again) }, icon('plus', 20), T.add) : h('span'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.courseCancelled = !state.courseCancelled; again(); } }, state.courseCancelled ? T.hideCancelled : T.showCancelled))));
  if (!rows.length) { root.append(empty(state.courseCancelled ? T.emptyCancelled : T.emptyNow)); return; }
  rows.forEach((r) => {
    const dead = r.status && r.status !== 'ظاهرة' && r.status !== 'active';
    root.append(h('article', { class: `card tf-item${dead ? ' tf-dead' : ''}`, 'data-tcourse': r.id },
      h('div', { class: 'row between' }, h('b', null, r.name), dead ? badge(T.cancelled, 'gray') : null),
      h('div', { class: 'muted xs' }, [dd(r.course_date), r.provider_name, r.added_by ? `أضافها: ${r.added_by}` : ''].filter(Boolean).join(' • ')),
      r.note ? h('p', { class: 'small tf-body' }, r.note) : null,
      dead && r.cancel_reason ? h('div', { class: 'muted xs' }, `سبب الإلغاء: ${r.cancel_reason}`) : null,
      (r.can_cancel ?? d.can_write) && !dead ? h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm ghost', type: 'button', 'data-act': 'tcourse-cancel', onclick: () => cancelFlow(r, again) }, T.cancel)) : null));
  });
}

function addForm(state, providers, again) {
  const name = h('input', { type: 'text', maxlength: '200', 'aria-label': T.name });
  const date = h('input', { type: 'date', value: today(), 'aria-label': T.date });
  const prov = h('select', { 'aria-label': T.provider }, [h('option', { value: '' }, T.noProvider), ...providers.map((p) => h('option', { value: p.code }, p.name))]);
  const note = h('textarea', { rows: 3, maxlength: '1000', 'aria-label': T.note });
  const err = h('div', { class: 'err', hidden: true });
  let pid = null;
  sheet({ title: T.add, body: h('div', null, field(T.name, name), field(T.date, date), field(T.provider, prov), field(T.note, note), err),
    actions: [{ label: T.save, kind: 'primary', onClick: async (close) => {
      const v = { name: name.value, course_date: date.value };
      const m = checkCourse(v); if (m) { err.textContent = m; err.hidden = false; return; }
      pid ||= uuid();
      await rpc('rpc_tcourse_save', { p: { id: pid, teacher_id: state.id, name: v.name.trim(), course_date: v.course_date, provider: prov.value || null, note: note.value.trim() || null } });
      close(); toast(T.saved, 'ok'); again();
    } }, { label: T.back }] });
}

function cancelFlow(r, again) {
  const reason = h('input', { type: 'text', 'aria-label': T.reason });
  const err = h('div', { class: 'err', hidden: true });
  sheet({ title: T.cancelTitle, body: h('div', null, h('p', { class: 'muted small' }, T.cancelAsk), field(T.reason, reason), err),
    actions: [{ label: T.cancelOk, kind: 'danger', onClick: async (close) => {
      const m = checkReason(reason.value); if (m) { err.textContent = m; err.hidden = false; return; }
      if (!(await confirmBox('تأكيد إلغاء هذه الدورة بالسبب المكتوب؟', T.cancelOk, 'danger'))) return;
      await rpc('rpc_tcourse_cancel', { p_id: r.id, p_reason: reason.value.trim() });
      close(); toast(T.done, 'ok'); again();
    } }, { label: T.back }] });
}
