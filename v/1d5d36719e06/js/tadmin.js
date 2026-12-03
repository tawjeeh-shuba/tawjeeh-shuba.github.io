// الأمر 3: تبويب «الإجراءات الإدارية» في ملف المعلم (خلف feature.teacher_admin_notes؛ يُحمَّل عند الحاجة فقط).
// الحارس الحقيقي في القاعدة (من يقرأ ومن يكتب). النصوص تُعرض نصاً فقط. لا حذف: الإلغاء بسبب ويمكن عرض الملغاة.
// طلب واحد عند الفتح: rpc_tanote_list. لا تُعرض النقاط في هذا الأمر.
import { h, rpc, badge, toast, fail, empty, icon, hijri, sheet, confirmBox, today, field } from './core.js';
import { uuid } from './plans_api.js';
import { counterText, atLimit, checkAnote, checkReply, checkReason, newestFirst } from './tfile_logic.js';

const T = {
  title: 'الإجراءات الإدارية',
  intro: 'سجلّ بما اتُّخذ مع المعلم من إجراءات، وما ردّ به عليها. لا يُحذف شيء: يُلغى الإجراء بسبب مكتوب، ويمكن عرضه لاحقاً.',
  add: 'تسجيل إجراء إداري', showCancelled: 'عرض الملغاة', hideCancelled: 'إخفاء الملغاة',
  emptyNow: 'لا إجراءات إدارية مسجّلة لهذا المعلم.',
  emptyCancelled: 'لا إجراءات ملغاة لهذا المعلم.',
  reply: 'تسجيل ردّ المعلم', cancel: 'إلغاء الإجراء', cancelled: 'ملغى',
  cat: 'الفئة', date: 'تاريخ الإجراء', body: 'نص الإجراء', save: 'حفظ', back: 'تراجع',
  replyTitle: 'تسجيل ردّ المعلم', replyBody: 'ردّ المعلم', replyHint: 'تسجّل الردّ نيابةً عن المعلم، ويظهر اسمك كاتباً له.',
  cancelTitle: 'إلغاء الإجراء', cancelAsk: 'لن يُحذف الإجراء، بل يُحفظ مُلغى مع سببك، ويمكن عرضه من «عرض الملغاة». هل تريد المتابعة؟',
  reason: 'سبب الإلغاء', reasonHint: '٣ أحرف على الأقل', cancelOk: 'ألغِ الإجراء', saved: 'حُفظ الإجراء', replied: 'سُجّل ردّ المعلم', done: 'أُلغي هذا الإجراء ويبقى في السجل مع سببه',
  err: 'تعذّر تحميل الإجراءات الإدارية. تحقق من الاتصال ثم أعد فتح التبويب.',
  off: 'الإجراءات الإدارية مطفأة الآن.',
};
const dt = (x) => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(x)); } catch { return x || ''; } };
const dd = (d) => (d ? `${hijri(d)} (${d})` : '');

export async function tab(root, state) {
  const tid = state.id;
  let d;
  try { d = await rpc('rpc_tanote_list', { p_teacher: tid, p_cancelled: !!state.anoteCancelled }); } catch (e) {
    root.append(h('section', { class: 'card' }, h('p', { class: 'err' }, T.err))); fail(e); return;
  }
  const again = () => state.reloadTab();
  const cats = Array.isArray(d.categories) ? d.categories : [];
  const notes = newestFirst(d.notes, 'noted_on');
  const w = !!d.can_write;

  root.append(h('section', { class: 'card', 'data-tadmin': String(notes.length) },
    h('h2', { style: 'margin:0 0 6px' }, T.title),
    h('p', { class: 'muted xs' }, T.intro),
    h('div', { class: 'row tf-counters', style: 'gap:6px' }, cats.map((c) => badge(counterText(c), atLimit(c) ? 'warn' : 'gray'))),
    h('div', { class: 'row between tf-bar' },
      w ? h('button', { class: 'btn primary', type: 'button', 'data-act': 'tadmin-add', onclick: () => addForm(state, cats, again) }, icon('plus', 20), T.add) : h('span'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.anoteCancelled = !state.anoteCancelled; again(); } }, state.anoteCancelled ? T.hideCancelled : T.showCancelled))));

  if (!notes.length) { root.append(empty(state.anoteCancelled ? T.emptyCancelled : T.emptyNow)); return; }
  notes.forEach((n) => root.append(card(n, w, state, again)));
}

function card(n, w, state, again) {
  const dead = n.status && n.status !== 'ظاهرة' && n.status !== 'active';
  const replies = Array.isArray(n.replies) ? n.replies : [];
  return h('article', { class: `card tf-item${dead ? ' tf-dead' : ''}`, 'data-anote': n.id },
    h('div', { class: 'row between' }, badge(n.category_name || n.category || '', 'info'), dead ? badge(T.cancelled, 'gray') : null),
    h('p', { class: 'tf-body' }, n.body),
    h('div', { class: 'muted xs' }, [dd(n.noted_on), n.author ? `كتبه: ${n.author}${n.author_role ? ` (${n.author_role})` : ''}` : ''].filter(Boolean).join(' • ')),
    dead ? h('div', { class: 'muted xs' }, [`سبب الإلغاء: ${n.cancel_reason || ''}`, n.cancelled_by ? `ألغاه: ${n.cancelled_by}` : '', n.cancelled_at ? dt(n.cancelled_at) : ''].filter(Boolean).join(' • ')) : null,
    replies.map((r) => h('div', { class: 'tf-reply' },
      h('div', { class: 'small tf-body' }, r.body),
      h('div', { class: 'muted xs' }, `ردّ المعلم (كتبه: ${r.written_by || ''}) • ${dt(r.created_at)}`))),
    w && !dead ? h('div', { class: 'row', style: 'gap:6px;margin-top:8px' },
      h('div', null, h('button', { class: 'btn sm', type: 'button', 'data-act': 'tadmin-reply', onclick: () => replyForm(n, again) }, icon('chat', 18), T.reply),
        h('div', { class: 'muted xs' }, T.replyHint)),
      (n.can_cancel ?? true) ? h('button', { class: 'btn sm ghost', type: 'button', 'data-act': 'tadmin-cancel', onclick: () => cancelFlow(n, again) }, T.cancel) : null) : null);
}

function addForm(state, cats, again) {
  const cat = h('select', { 'aria-label': T.cat }, [h('option', { value: '' }, 'اختر الفئة'), ...cats.map((c) => h('option', { value: c.code }, c.name))]);
  const date = h('input', { type: 'date', max: today(), value: today(), 'aria-label': T.date });
  const body = h('textarea', { rows: 4, maxlength: '2000', placeholder: 'اكتب الإجراء بعبارة هادئة ومحددة', 'aria-label': T.body });
  const err = h('div', { class: 'err', hidden: true });
  let pid = null; // معرّف يثبت عند إعادة المحاولة فلا يتكرر الإجراء
  sheet({ title: T.add, body: h('div', null, field(T.cat, cat), field(T.date, date), field(T.body, body), err),
    actions: [{ label: T.save, kind: 'primary', onClick: async (close) => {
      const v = { category: cat.value, body: body.value, noted_on: date.value };
      const m = checkAnote(v, today()); if (m) { err.textContent = m; err.hidden = false; return; }
      pid ||= uuid();
      await rpc('rpc_tanote_save', { p: { id: pid, teacher_id: state.id, category: v.category, body: v.body.trim(), noted_on: v.noted_on } });
      close(); toast(T.saved, 'ok'); again();
    } }, { label: T.back }] });
}

function replyForm(n, again) {
  const body = h('textarea', { rows: 4, maxlength: '2000', 'aria-label': T.replyBody });
  const err = h('div', { class: 'err', hidden: true });
  let pid = null;
  sheet({ title: T.replyTitle, body: h('div', null, h('p', { class: 'muted xs' }, T.replyHint), field(T.replyBody, body), err),
    actions: [{ label: T.save, kind: 'primary', onClick: async (close) => {
      const m = checkReply(body.value); if (m) { err.textContent = m; err.hidden = false; return; }
      pid ||= uuid();
      await rpc('rpc_tanote_reply', { p: { id: pid, note_id: n.id, body: body.value.trim() } });
      close(); toast(T.replied, 'ok'); again();
    } }, { label: T.back }] });
}

async function cancelFlow(n, again) {
  const reason = h('input', { type: 'text', placeholder: T.reasonHint, 'aria-label': T.reason });
  const err = h('div', { class: 'err', hidden: true });
  sheet({ title: T.cancelTitle, body: h('div', null, h('p', { class: 'muted small' }, T.cancelAsk), field(T.reason, reason), err),
    actions: [{ label: T.cancelOk, kind: 'danger', onClick: async (close) => {
      const m = checkReason(reason.value); if (m) { err.textContent = m; err.hidden = false; return; }
      if (!(await confirmBox('هل تؤكد إلغاء هذا الإجراء؟', T.cancelOk, 'danger'))) return;
      await rpc('rpc_tanote_cancel', { p_id: n.id, p_reason: reason.value.trim() });
      close(); toast(T.done, 'ok'); again();
    } }, { label: T.back }] });
}
