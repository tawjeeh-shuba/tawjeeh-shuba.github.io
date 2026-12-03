// الأمر 3 — الشاشة 12 «المعلمون والحلقات والإسناد» (لوحة التحكم). المفتاح feature.teacher_admin (الظاهر في my_profile باسم teacher_admin).
// قراءة: rpc_tadmin_list. معاينة: rpc_tassign_preview. حفظ: rpc_tassign_save وحدها (تعيد فحوص المعاينة وتنفذ في معاملة واحدة)، والحارس الحقيقي في القاعدة.
import { S, h, rpc, badge, hijri, sheet, toast, fail, debounce, today, field } from './core.js';
import { offNotice } from './off_notice.js';
import { A12, T, arNum, pageInfo, shownLine, validateAssign, previewArgs, formKey, canSave, saveSteps } from './dept_follow_logic.js';

const PER = 30;
const LABEL = { assign: A12.assign, move: A12.move, end: A12.end };

export async function render(root) {
  if ((S.profile?.ops?.teacher_admin ?? S.profile?.teacher_admin) !== true) {
    root.append(h('section', { class: 'card' }, h('h2', null, 'المعلمون والحلقات والإسناد'), offNotice('feature.teacher_admin', { what: 'شاشة المعلمين والحلقات والإسناد مطفأة الآن.' })));
    return;
  }
  const f = { q: '', dept: '', per: '' };
  const q = h('input', { type: 'search', placeholder: 'اسم المعلم أو رقمه', enterkeyhint: 'search', 'aria-label': 'بحث' });
  const dep = h('select', { 'aria-label': 'القسم', onchange: () => { f.dept = dep.value; find(); } });
  const per = h('select', { 'aria-label': 'الفترة', onchange: () => { f.per = per.value; find(); } });
  const out = h('div', { 'aria-live': 'polite' });
  const cnt = h('p', { class: 'muted xs' });
  const more = h('button', { class: 'btn block', type: 'button', hidden: true }, T.more);
  const filled = { v: false };
  root.append(
    h('a', { class: 'btn soft block', style: 'margin-bottom:10px', href: '#/لوحة-التحكم?' + new URLSearchParams({ تبويب: 'الأشخاص والتكليفات' }) }, 'إضافة معلم أو تعديل بياناته'),
    h('div', { class: 'filters f3' }, h('div', { class: 'full' }, q), dep, per), cnt, out, more);

  let seq = 0, cur = null;
  async function page(append) {
    const my = ++seq;
    if (!append) { more.hidden = true; cnt.textContent = ''; out.replaceChildren(h('p', { class: 'loading' }, T.loading)); }
    try {
      const r = await rpc('rpc_tadmin_list', { p: { q: f.q || null, dept: f.dept || null, per: f.per || null, offset: append ? pageInfo(cur).next : 0, limit: PER } });
      if (my !== seq) return;
      if (!filled.v) {
        filled.v = true;
        dep.append(h('option', { value: '' }, 'كل الأقسام'), ...(r.depts || []).map((x) => h('option', { value: x.code }, x.name || x.code)));
        per.append(h('option', { value: '' }, 'كل الفترات'), ...(r.periods || []).map((x) => h('option', { value: x.code }, x.name || x.code)));
      }
      cur = r;
      if (!append) out.replaceChildren();
      if (!r.rows.length && !append) out.append(h('p', { class: 'empty' }, A12.noRows));
      r.rows.forEach((t) => out.append(card(t)));
      cnt.textContent = shownLine(r); more.hidden = !pageInfo(r).hasMore;
    } catch (e) {
      if (my !== seq) return;
      out.replaceChildren(h('p', { class: 'err' }, A12.err), h('button', { class: 'btn sm', type: 'button', onclick: () => page(false) }, T.retry));
      fail(e);
    }
  }
  const find = () => page(false);
  q.addEventListener('input', debounce(() => { f.q = q.value.trim(); find(); }, 400));
  more.addEventListener('click', async () => { more.disabled = true; await page(true); more.disabled = false; });
  find();

  function card(t) {
    const links = t.links || [];
    return h('section', { class: 'card', 'data-p12-teacher': '1' },
      h('div', { class: 'row between nowrap', style: 'gap:8px' }, h('b', { class: 'grow' }, t.name, ' ', h('span', { class: 'muted xs' }, t.code ? `(${t.code})` : '')), t.is_active === false ? badge('غير نشط', 'gray') : null),
      h('div', { class: 'muted xs' }, `الموجه: ${t.supervisor || A12.noSupervisor}`),
      t.special ? h('div', { class: 'xs' }, badge(A12.special, 'info'), ` من ${hijri(t.special.start_date)} إلى ${hijri(t.special.end_date)}`) : null,
      links.length ? h('div', null, links.map((l) => h('div', { class: 'list-item', 'data-p12-link': '1' },
        h('div', null, h('b', null, `الحلقة ${l.halaqa}`), l.halaqa_name ? ` ${l.halaqa_name}` : '', ' ', badge(l.type || '', l.type === 'بديل' ? 'info' : 'gray')),
        h('div', { class: 'muted xs' }, `منذ ${hijri(l.valid_from)}`),
        h('div', { class: 'btns', style: 'margin-top:6px' },
          h('button', { class: 'btn sm', type: 'button', onclick: () => form('move', t, l) }, 'نقل'),
          h('button', { class: 'btn sm danger', type: 'button', onclick: () => form('end', t, l) }, 'إنهاء'))))) : h('p', { class: 'muted xs' }, A12.noLinks),
      h('div', { class: 'btns', style: 'margin-top:8px' }, h('button', { class: 'btn sm primary', type: 'button', onclick: () => form('assign', t, null) }, 'إسناد لحلقة')));
  }

  // نموذج الإسناد/النقل/الإنهاء: التاريخ والسبب إلزاميان ← «معاينة» ← «حفظ» (معطّل حتى تنجح المعاينة)
  function form(action, t, link) {
    const halaqa = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'رقم الحلقة', value: '' });
    const type = h('select', { 'aria-label': 'نوع الإسناد' }, A12.types.map((x) => h('option', { value: x }, x)));
    const date = h('input', { type: 'date', value: today(), 'aria-label': 'التاريخ' });
    const reason = h('textarea', { 'aria-label': 'السبب', placeholder: 'اكتب السبب' });
    const res = h('div', { 'aria-live': 'polite' }, h('p', { class: 'muted xs' }, A12.previewFirst));
    const err = h('div', { class: 'err', hidden: true });
    const prev = h('button', { class: 'btn', type: 'button' }, 'معاينة');
    const save = h('button', { class: 'btn primary', type: 'button', disabled: true }, LABEL[action].ok);
    let preview = null, key = null;
    const val = () => ({ halaqa: halaqa.value.trim().replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632), type: type.value, date: date.value, reason: reason.value, link_id: link?.link_id });
    const stale = () => { if (preview) { preview = null; save.disabled = true; res.replaceChildren(h('p', { class: 'muted xs' }, A12.previewOutdated)); } };
    [halaqa, type, date, reason].forEach((el) => { el.addEventListener('input', stale); el.addEventListener('change', stale); });
    const body = h('div', null,
      link ? h('p', { class: 'muted' }, `${t.name} • الحلقة ${link.halaqa} (${link.type})`) : h('p', { class: 'muted' }, t.name),
      action !== 'end' ? field(action === 'move' ? 'الحلقة الجديدة (رقمها)' : 'رقم الحلقة', halaqa) : null,
      action !== 'end' ? field('نوع الإسناد', type) : null,
      field('التاريخ', date), field('السبب (إلزامي)', reason), err,
      h('div', { class: 'btns', style: 'margin:8px 0' }, prev), res, h('div', { class: 'btns', style: 'margin-top:8px' }, save));
    const close = sheet({ title: `${LABEL[action].title} — ${t.name}`, body, actions: [{ label: 'تراجع', onClick: (c) => c() }] });
    prev.addEventListener('click', async () => {
      const v = val(), bad = validateAssign(action, v);
      err.hidden = !bad.length; err.textContent = bad.join('، ');
      if (bad.length) return;
      prev.disabled = true;
      try {
        const r = await rpc('rpc_tassign_preview', { p: previewArgs(action, t.id, v) });
        preview = r; key = formKey(action, t.id, v);
        res.replaceChildren(
          (r.errors || []).length ? h('div', { class: 'err' }, r.errors.map((x) => h('p', null, x))) : null,
          (r.effects || []).length ? h('ul', null, r.effects.map((x) => h('li', null, x))) : null,
          r.replaced_teacher ? h('p', null, `سيُنهى بهذا الإسناد إسناد المعلم الأساسي الحالي: ${r.replaced_teacher}`) : null,
          r.old_supervisor || r.new_supervisor ? h('p', { class: 'muted xs' }, `الموجه: ${r.old_supervisor || A12.noSupervisor} ← ${r.new_supervisor || A12.noSupervisor}`) : null,
          h('p', { class: 'muted xs' }, `بنود الخطط بعد التغيير: ${arNum(r.plan_items_after)} • الزيارات المحفوظة: ${r.visits_kept == null ? '—' : arNum(r.visits_kept)}`),
          r.ok ? h('p', null, badge('المعاينة سليمة، يمكنك الحفظ', 'ok')) : null);
        save.disabled = !canSave(key, formKey(action, t.id, val()), preview);
      } catch (e) { fail(e); } finally { prev.disabled = false; }
    });
    save.addEventListener('click', async () => {
      const v = val();
      if (!canSave(key, formKey(action, t.id, v), preview)) return;
      save.disabled = true; prev.disabled = true;
      try {
        for (const s of saveSteps(action, t.id, v)) await rpc(s.fn, s.args);
        toast(A12.saved, 'ok'); close(); find();
      } catch (e) { fail(e); save.disabled = false; prev.disabled = false; }
    });
  }
}
