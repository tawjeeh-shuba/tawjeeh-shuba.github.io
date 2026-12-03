// الأمر 3: «متابعة الموجهين» داخل صفحة «قسمي». يُحمَّل بـimport() فقط حين يكون مفتاح dept_follow مشغّلاً (dept.js).
// طلب واحد (rpc_dept_follow) للقسم كله؛ والحارس الحقيقي في القاعدة.
import { h, rpc, badge, nf, hijri, icon, fail } from './core.js';
import { T, countText, WORDS, visitedLine, unvisitedText, waitText, overdueText, planInfo, sortWaiting, sortSupervisors, pageInfo, shownLine } from './dept_follow_logic.js';

const teacherHref = (id) => '#/المعلم?' + new URLSearchParams({ id });
const planHref = (dept) => '#/خطط-الزيارات?' + new URLSearchParams({ قسم: dept });
const card = (title, ...k) => h('section', { class: 'card df-card' }, h('h2', { style: 'margin:0 0 8px' }, title), ...k);

export async function render(root, ctx, page) {
  const box = h('div', { class: 'stack df-box', 'data-dept-follow': '1' });
  root.append(box);
  let dept = page?.dept?.code || ctx?.query?.['قسم'] || null;
  const alive = () => !ctx?.alive || ctx.alive();
  async function start() {
    box.replaceChildren(card(T.secTitle, h('p', { class: 'loading' }, T.loading)));
    let d;
    try { d = await rpc('rpc_dept_follow', { p: { dept, limit: 50 } }); }
    catch (e) {
      if (!alive()) return;
      box.replaceChildren(card(T.secTitle, h('p', { class: 'err' }, T.err), h('button', { class: 'btn sm', type: 'button', onclick: () => start() }, T.retry)));
      fail(e); return;
    }
    if (!alive()) return;
    dept = d.dept?.code || dept;
    draw(d);
  }
  function draw(d) {
    const pick = (d.depts || []).length > 1 ? h('select', { 'aria-label': T.dept, onchange: (e) => { dept = e.target.value; start(); } },
      d.depts.map((x) => h('option', { value: x.code, selected: x.code === d.dept.code }, x.name || x.code))) : null;
    box.replaceChildren(
      h('section', { class: 'card df-card' }, h('div', { class: 'row between', style: 'gap:8px;flex-wrap:wrap' }, h('h2', { style: 'margin:0' }, icon('users', 20), ' ', T.secTitle), pick),
        h('p', { class: 'muted xs' }, `${d.dept.name || ''} • الشهر: ${d.month?.label || hijri(d.month?.start)}`)),
      supervisors(d), waiting(d), d.late_heads != null ? late(d) : null, teachers(d));
  }
  function supervisors(d) {
    const rows = sortSupervisors(d.supervisors);
    return card(`الموجهون (${nf(rows.length)})`, rows.length ? h('div', { class: 'stack' }, rows.map((s) => supCard(s))) : h('p', { class: 'empty' }, T.noSup));
  }
  function supCard(s) {
    const p = planInfo(s.plan);
    const more = h('div', { hidden: true, class: 'df-un' },
      (s.unvisited || []).length ? s.unvisited.map((t) => h('a', { class: 'list-item row between nowrap', style: 'gap:8px', href: teacherHref(t.id) },
        h('div', { class: 'grow' }, h('b', null, t.name), h('div', { class: 'muted xs' }, `الحلقة ${t.halaqa} • آخر زيارة: ${t.last_visit ? hijri(t.last_visit) : T.noVisit}`)),
        badge(T.openTeacher, 'gray'))) : h('p', { class: 'empty' }, T.allVisited));
    const btn = s.unvisited_month > 0
      ? h('button', { class: 'btn sm soft', type: 'button', 'aria-expanded': 'false', onclick: (e) => { more.hidden = !more.hidden; e.currentTarget.setAttribute('aria-expanded', String(!more.hidden)); } }, unvisitedText(s.unvisited_month))
      : h('span', { class: 'muted xs' }, unvisitedText(0));
    return h('div', { class: 'df-sup', 'data-df-sup': '1' },
      h('div', { class: 'row between nowrap', style: 'gap:8px' }, h('b', { class: 'grow' }, s.name), badge(`${countText(s.halaqat, WORDS.halaqa)} • ${countText(s.teachers, WORDS.teacher)}`, 'gray')),
      h('div', null, p.text, p.status ? ' ' : null, p.status ? badge(p.status, 'gray') : null),
      h('div', { class: 'muted xs' }, visitedLine(s)),
      h('div', { class: 'muted xs' }, `آخر زيارة: ${s.last_visit ? hijri(s.last_visit) : T.noVisit}`),
      h('div', { style: 'margin-top:6px' }, btn), more);
  }
  function waiting(d) {
    const rows = sortWaiting(d.waiting_plans);
    return card(`${T.waitingTitle} (${nf(rows.length)})`, rows.length ? h('div', null, rows.map((w) => h('a', { class: 'list-item row between nowrap', style: 'gap:8px', href: planHref(d.dept.code), 'aria-label': `${T.openPlan}: ${w.supervisor}` },
      h('div', { class: 'grow' }, h('b', null, w.supervisor), h('div', { class: 'muted xs' }, waitText(w.waiting_days))),
      badge(T.openPlan, 'warn')))) : h('p', { class: 'empty' }, T.noWaiting));
  }
  function late(d) {
    return card(`${T.lateTitle} (${nf(d.late_heads.length)})`, d.late_heads.length ? h('div', null, d.late_heads.map((x) => h('div', { class: 'list-item row between nowrap', style: 'gap:8px' },
      h('div', { class: 'grow' }, h('b', null, x.name), h('div', { class: 'muted xs' }, x.dept || '')), badge(overdueText(x.plans, x.oldest_days), 'warn')))) : h('p', { class: 'empty' }, T.noLate));
  }
  function teachers(d) {
    const out = h('div', { 'aria-live': 'polite' });
    const cnt = h('p', { class: 'muted xs' });
    const more = h('button', { class: 'btn block', type: 'button', hidden: true }, T.more);
    const q = h('input', { type: 'search', placeholder: T.search, enterkeyhint: 'search', 'aria-label': T.search });
    let term = '', seq = 0, t = d.teachers;
    const rowOf = (r) => h('a', { class: 'list-item row between nowrap', style: 'gap:8px', href: teacherHref(r.id), 'data-df-teacher': '1' },
      h('div', { class: 'grow' }, h('b', null, r.name), h('div', { class: 'muted xs' }, `الحلقة ${r.halaqa || '—'}${r.supervisor ? ' • ' + r.supervisor : ''}`),
        h('div', { class: 'muted xs' }, `آخر زيارة: ${r.last_visit ? hijri(r.last_visit) : T.noVisit}`)),
      r.classification ? badge(r.classification, 'gray') : null);
    const fill = (append) => {
      if (!append) out.replaceChildren();
      if (!t.rows.length && !append) out.append(h('p', { class: 'empty' }, T.noTeachers));
      t.rows.forEach((r) => out.append(rowOf(r)));
      cnt.textContent = shownLine(t); more.hidden = !pageInfo(t).hasMore;
    };
    fill(false);
    const go = async (append) => {
      const my = ++seq;
      let r;
      try { r = await rpc('rpc_dept_follow', { p: { dept: d.dept.code, q: term || null, offset: append ? pageInfo(t).next : 0, limit: 50 } }); } catch (e) { fail(e); return; }
      if (my !== seq || !alive()) return;
      t = r.teachers; fill(append);
    };
    let tm;
    q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { term = q.value.trim(); go(false); }, 400); });
    more.addEventListener('click', async () => { more.disabled = true; await go(true); more.disabled = false; });
    return card(T.teachersTitle, q, cnt, out, more);
  }
  start();
}
