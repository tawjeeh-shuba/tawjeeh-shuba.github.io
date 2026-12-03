// الأمر 3: تبويب «الوضع الخاص» وفيه «تفاصيل المعلم» (خلف feature.teacher_courses؛ يُحمَّل عند الحاجة فقط).
// طلبان عند الفتح بالتوازي: rpc_tspecial_list وrpc_tdetails_get. من لا يرى الوضع الخاص (الدالة ترفض) يرى التفاصيل وحدها بلا خطأ ظاهر.
// لا حذف: الإلغاء بسبب. الحارس الحقيقي في القاعدة.
import { h, rpc, badge, toast, fail, empty, icon, hijri, sheet, confirmBox, today, field } from './core.js';
import { uuid } from './plans_api.js';
import { checkSpecial, checkReason, newestFirst, notesEditable, canEditDetails, num } from './tfile_logic.js';

const T = {
  title: 'الوضع الخاص', intro: 'فترة يمرّ فيها المعلم بظرف خاص، فلا يُقترح للزيارة في خطط الزيارات خلالها. لا يُحذف شيء: يُلغى بسبب مكتوب.',
  add: 'إضافة وضع خاص', showCancelled: 'عرض الملغاة', hideCancelled: 'إخفاء الملغاة',
  emptyNow: 'لا أوضاع خاصة مسجّلة لهذا المعلم.', emptyCancelled: 'لا أوضاع خاصة ملغاة لهذا المعلم.',
  start: 'من تاريخ', end: 'إلى تاريخ', reason: 'السبب', note: 'ملاحظة (اختياري)', pick: 'اختر السبب',
  save: 'حفظ', back: 'تراجع', cancel: 'إلغاء الوضع الخاص', cancelled: 'ملغى',
  cancelTitle: 'إلغاء الوضع الخاص', cancelAsk: 'لن يُحذف الوضع الخاص، بل يُحفظ ملغى مع سببك. هل تريد المتابعة؟',
  why: 'سبب الإلغاء', cancelOk: 'ألغِ الوضع الخاص', saved: 'حُفظ الوضع الخاص', done: 'أُلغي الوضع الخاص ويبقى في السجل مع سببه',
  dTitle: 'تفاصيل المعلم', students: 'عدد الطلاب', has: 'حاصل على إجازة', reg: 'مسجّل إجازة', ijd: 'تفاصيل الإجازة', notes: 'ملاحظات',
  notesLocked: 'الملاحظات للاطلاع فقط.', dSave: 'حفظ التفاصيل', dSaved: 'حُفظت التفاصيل', dBy: 'آخر تعديل',
  dEmpty: 'لا تفاصيل مسجّلة بعد.', err: 'تعذّر تحميل البيانات. تحقق من الاتصال ثم أعد فتح التبويب.',
};
const dd = (d) => (d ? `${hijri(d)} (${d})` : '');
const yn = (v) => (v ? 'نعم' : 'لا');

export async function tab(root, state) {
  const again = () => state.reloadTab();
  // الوضع الخاص قد يُرفض لمساعد الموجه (لا وضع خاص له)؛ لا يُظهر خطأً بل يعرض التفاصيل وحدها
  const sp = rpc('rpc_tspecial_list', { p_teacher: state.id, p_cancelled: !!state.specialCancelled }).catch(() => null);
  const det = rpc('rpc_tdetails_get', { p_teacher: state.id }).catch((e) => ({ __err: e }));
  const [s, d] = await Promise.all([sp, det]);
  if (!s && d?.__err) { root.append(h('section', { class: 'card' }, h('p', { class: 'err' }, T.err))); fail(d.__err); return; }
  if (s) root.append(...special(s, state, again));
  if (d && !d.__err) root.append(details(d, state, again));
}

function special(s, state, again) {
  const out = [];
  const rows = newestFirst(s.rows, 'start_date');
  if (s.active) out.push(h('div', { class: 'card tf-active', role: 'status', 'data-tspecial-active': '' }, h('b', null, `في وضع خاص من ${dd(s.active.start_date)} إلى ${dd(s.active.end_date)}`)));
  out.push(h('section', { class: 'card', 'data-tspecial': String(rows.length) },
    h('h2', { style: 'margin:0 0 6px' }, T.title), h('p', { class: 'muted xs' }, T.intro),
    h('div', { class: 'row between tf-bar' },
      s.can_write ? h('button', { class: 'btn primary', type: 'button', 'data-act': 'tspecial-add', onclick: () => addForm(state, s.reasons || [], again) }, icon('plus', 20), T.add) : h('span'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.specialCancelled = !state.specialCancelled; again(); } }, state.specialCancelled ? T.hideCancelled : T.showCancelled))));
  if (!rows.length) out.push(empty(state.specialCancelled ? T.emptyCancelled : T.emptyNow));
  rows.forEach((r) => {
    const dead = r.status && r.status !== 'ظاهرة' && r.status !== 'active';
    out.push(h('article', { class: `card tf-item${dead ? ' tf-dead' : ''}`, 'data-tspecial-row': r.id },
      h('div', { class: 'row between' }, h('b', null, r.reason_name || r.reason || ''), dead ? badge(T.cancelled, 'gray') : null),
      h('div', { class: 'muted xs' }, `من ${dd(r.start_date)} إلى ${dd(r.end_date)}${r.added_by ? ` • أضافه: ${r.added_by}` : ''}`),
      r.note ? h('p', { class: 'small tf-body' }, r.note) : null,
      dead && r.cancel_reason ? h('div', { class: 'muted xs' }, `سبب الإلغاء: ${r.cancel_reason}`) : null,
      (r.can_cancel ?? s.can_write) && !dead ? h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm ghost', type: 'button', 'data-act': 'tspecial-cancel', onclick: () => cancelFlow(r, again) }, T.cancel)) : null));
  });
  return out;
}

function addForm(state, reasons, again) {
  const start = h('input', { type: 'date', value: today(), 'aria-label': T.start });
  const end = h('input', { type: 'date', value: today(), 'aria-label': T.end });
  const why = h('select', { 'aria-label': T.reason }, [h('option', { value: '' }, T.pick), ...reasons.map((x) => h('option', { value: x.code }, x.name))]);
  const note = h('textarea', { rows: 3, maxlength: '1000', 'aria-label': T.note });
  const err = h('div', { class: 'err', hidden: true });
  let pid = null;
  sheet({ title: T.add, body: h('div', null, field(T.start, start), field(T.end, end), field(T.reason, why), field(T.note, note), err),
    actions: [{ label: T.save, kind: 'primary', onClick: async (close) => {
      const v = { start_date: start.value, end_date: end.value, reason: why.value };
      const m = checkSpecial(v); if (m) { err.textContent = m; err.hidden = false; return; }
      pid ||= uuid();
      await rpc('rpc_tspecial_save', { p: { id: pid, teacher_id: state.id, ...v, note: note.value.trim() || null } });
      close(); toast(T.saved, 'ok'); again();
    } }, { label: T.back }] });
}

function cancelFlow(r, again) {
  const reason = h('input', { type: 'text', 'aria-label': T.why });
  const err = h('div', { class: 'err', hidden: true });
  sheet({ title: T.cancelTitle, body: h('div', null, h('p', { class: 'muted small' }, T.cancelAsk), field(T.why, reason), err),
    actions: [{ label: T.cancelOk, kind: 'danger', onClick: async (close) => {
      const m = checkReason(reason.value); if (m) { err.textContent = m; err.hidden = false; return; }
      if (!(await confirmBox('تأكيد إلغاء الوضع الخاص بالسبب المكتوب؟', T.cancelOk, 'danger'))) return;
      await rpc('rpc_tspecial_cancel', { p_id: r.id, p_reason: reason.value.trim() });
      close(); toast(T.done, 'ok'); again();
    } }, { label: T.back }] });
}

// ---------- تفاصيل المعلم ----------
function details(d, state, again) {
  const edit = canEditDetails(d);
  const nEdit = notesEditable(d);
  const box = h('section', { class: 'card', 'data-tdetails': '' }, h('h2', { style: 'margin:0 0 6px' }, T.dTitle));
  if (!edit) {
    box.append(h('dl', { class: 'kv' },
      h('dt', null, T.students), h('dd', null, d.students_count == null ? '—' : num(d.students_count)),
      h('dt', null, T.has), h('dd', null, yn(d.has_ijaza)), h('dt', null, T.reg), h('dd', null, yn(d.registered_ijaza)),
      d.ijaza_details ? [h('dt', null, T.ijd), h('dd', null, d.ijaza_details)] : null,
      d.notes ? [h('dt', null, T.notes), h('dd', null, d.notes)] : null));
    return box;
  }
  const cnt = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: d.students_count ?? '', 'aria-label': T.students });
  const has = h('input', { type: 'checkbox', checked: !!d.has_ijaza, 'aria-label': T.has });
  const reg = h('input', { type: 'checkbox', checked: !!d.registered_ijaza, 'aria-label': T.reg });
  const ijd = h('textarea', { rows: 2, maxlength: '500', 'aria-label': T.ijd }); ijd.value = d.ijaza_details || '';
  const nt = h('textarea', { rows: 3, maxlength: '2000', 'aria-label': T.notes }); nt.value = d.notes || '';
  if (!nEdit) nt.disabled = true;
  const save = h('button', { class: 'btn primary', type: 'button', 'data-act': 'tdetails-save', onclick: async () => {
    save.disabled = true;
    try {
      // الحقول المعدّلة وحدها (الدالة تقبل الجزئي)، فلا يمحو حفظٌ من صفحة قديمة تعديلَ غيره في حقل آخر
      const cur = { students_count: cnt.value === '' ? null : Number(cnt.value), has_ijaza: has.checked, registered_ijaza: reg.checked, ijaza_details: ijd.value.trim() || null };
      if (nEdit) cur.notes = nt.value.trim() || null; // مساعد الموجه لا يرسل الملاحظات أصلاً
      const was = { students_count: d.students_count ?? null, has_ijaza: !!d.has_ijaza, registered_ijaza: !!d.registered_ijaza, ijaza_details: d.ijaza_details || null, notes: d.notes || null };
      const p = { teacher_id: state.id };
      for (const k of Object.keys(cur)) if (cur[k] !== was[k]) p[k] = cur[k];
      if (Object.keys(p).length === 1) { toast(T.dSaved, 'ok'); return; }
      await rpc('rpc_tdetails_save', { p });
      toast(T.dSaved, 'ok'); again();
    } catch (e) { fail(e); } finally { save.disabled = false; }
  } }, T.dSave);
  box.append(field(T.students, cnt),
    h('label', { class: 'row', style: 'gap:8px' }, has, h('span', null, T.has)),
    h('label', { class: 'row', style: 'gap:8px' }, reg, h('span', null, T.reg)),
    field(T.ijd, ijd), field(T.notes, nt, nEdit ? null : T.notesLocked),
    d.updated_at ? h('div', { class: 'muted xs' }, `${T.dBy}: ${d.updated_by || ''} • ${d.updated_at.slice(0, 10)}`) : null,
    h('div', { style: 'margin-top:8px' }, save));
  return box;
}
