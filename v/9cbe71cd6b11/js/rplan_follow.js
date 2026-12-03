// «متابعة الخطط» (أمر صاحب النظام 2026-11-29، الجزء 4) — خلف feature.rplan_follow (مطفأ):
//   1) قسم في صفحة الموجه الرئيسية: خططه وحالتها (مسودة، معتمدة، جارية، متأخرة، منتهية)، والمهام المستحقة اليوم والمتأخرة، ونسبة إنجاز كل خطة.
//   2) نظرة عامة لمسؤول الشعبة ومساعده على خطط كل الموجهين.
//   3) «أثر الخطة على بنود التقييم» بعد حفظ الزيارة التالية (تحسّن البند أم لا) — من بنود الخطة المرتبطة بالبنود الـ17.
// كل قسم طلب واحد (rpc_rplan_follow / rpc_rplan_follow_all / rpc_rplan_visit_progress)، ويُرسم حين يصل دون تأخير الصفحة.
import { h, badge, icon, hijri, nf, fail } from './core.js';
import { DERIVED, DERIVED_ORDER, VERDICT } from './rplan_send_logic.js';
import { derivedBadge, pctBar, verdictChip } from './rplan_view.js';

const openPlan = (id) => import('./rplan_ai.js').then((m) => m.details(id)).catch(fail);
const improvedLine = (prog = []) => {
  const done = prog.filter((x) => x.verdict && x.verdict !== 'لا زيارة بعد' && x.verdict !== 'غير مقارَن');
  if (!done.length) return prog.length ? `${nf(prog.length)} بنود مرتبطة بالتقييم — لا زيارة بعد الاعتماد` : null;
  return `تحسّن ${nf(done.filter((x) => x.verdict === 'تحسّن').length)} من ${nf(done.length)} بنود مقيَّمة`;
};

// ---------- 1) صفحة الموجه ----------
export function followSection(d) {
  const plans = d.plans || [];
  const today = d.today;
  const dueToday = (d.tasks || []).filter((t) => t.due === today);
  const overdue = (d.tasks || []).filter((t) => t.overdue);
  if (!plans.length && !(d.tasks || []).length) return null;
  const count = (k) => plans.filter((p) => p.derived === k).length;
  const taskBtn = (t) => h('button', { type: 'button', class: 'list-item rp-row-btn', onclick: () => openPlan(t.plan) },
    h('div', { class: 'row between nowrap', style: 'align-items:flex-start;gap:8px' },
      h('div', { class: 'grow' }, h('b', null, t.teacher_name), h('div', { class: 'muted xs' }, `الحلقة ${t.halaqa} • ${t.kind}: ${t.title}`)),
      badge(t.overdue ? `متأخرة منذ ${hijri(t.due)}` : 'اليوم', t.overdue ? 'bad' : 'warn')));
  const planBtn = (p) => h('button', { type: 'button', class: 'list-item rp-row-btn', 'data-follow-plan': p.derived, onclick: () => openPlan(p.id) },
    h('div', { class: 'row between nowrap', style: 'align-items:flex-start;gap:8px' },
      h('div', { class: 'grow' }, h('b', null, p.teacher_name),
        h('div', { class: 'muted xs' }, [p.kind === 'شاملة' ? 'خطة شاملة' : `خطة زيارة ${hijri(p.visit_date)}`, `الحلقة ${p.halaqa}`, `${nf(p.items_count)} بنود`,
          p.tasks_overdue ? `${nf(p.tasks_overdue)} مهمة متأخرة` : null, p.next_due && !p.tasks_overdue ? `المهمة القادمة ${hijri(p.next_due)}` : null].filter(Boolean).join(' • ')),
        improvedLine(p.progress) ? h('div', { class: 'xs', style: 'color:var(--ink-2)' }, improvedLine(p.progress)) : null,
        p.status === 'معتمدة' ? pctBar(p.pct) : null),
      derivedBadge(p.derived)));
  const show = plans.slice(0, 12);
  return h('div', { 'data-follow': String(plans.length) },
    h('div', { class: 'section-h' }, icon('clipboard', 20), h('h2', null, 'متابعة الخطط')),
    h('div', { class: 'rpf-chips' }, DERIVED_ORDER.map((k) => h('span', { class: `rpf-chip ${DERIVED[k].kind}`, title: DERIVED[k].hint }, h('b', null, nf(count(k))), ` ${k}`))),
    overdue.length || dueToday.length ? h('div', { class: 'card', 'data-follow-tasks': String(overdue.length + dueToday.length) },
      overdue.length ? [h('h3', { class: 'rpf-h bad' }, `مهام متأخرة (${nf(overdue.length)})`), ...overdue.slice(0, 8).map(taskBtn)] : null,
      dueToday.length ? [h('h3', { class: 'rpf-h' }, `مستحقة اليوم (${nf(dueToday.length)})`), ...dueToday.slice(0, 8).map(taskBtn)] : null)
      : h('p', { class: 'muted xs' }, '✓ لا مهام متأخرة ولا مستحقة اليوم.'),
    show.length ? h('div', { class: 'card' }, show.map(planBtn), plans.length > show.length ? h('p', { class: 'muted xs' }, `و${nf(plans.length - show.length)} خطة أخرى في ملفات المعلمين`) : null) : null);
}

// ---------- 2) نظرة مسؤول الشعبة ----------
export function overviewCard(d) {
  const rows = d.rows || [];
  const tot = (k) => rows.reduce((s, r) => s + (Number(r[k]) || 0), 0);
  return h('section', { class: 'card', 'data-follow-all': String(rows.length) },
    h('h2', { style: 'margin:0 0 6px' }, icon('clipboard', 20), ' الخطط العلاجية — نظرة عامة'),
    h('div', { class: 'rpf-chips' }, [['plans', 'خطة'], ['late', 'متأخرة'], ['running', 'جارية'], ['draft', 'مسودة'], ['ended', 'منتهية'], ['overdue_tasks', 'مهمة متأخرة']]
      .map(([k, l]) => h('span', { class: `rpf-chip ${k === 'late' || k === 'overdue_tasks' ? 'bad' : k === 'draft' ? 'warn' : k === 'running' ? 'ok' : ''}` }, h('b', null, nf(tot(k))), ` ${l}`))),
    rows.length ? h('div', { class: 'rpv-table-wrap' }, h('table', { class: 'rpv-table' },
      h('thead', null, h('tr', null, ['الموجه', 'الخطط', 'متأخرة', 'جارية', 'مسودة', 'منتهية', 'مهام متأخرة', 'الإنجاز', 'بنود تحسّنت'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, rows.map((r) => h('tr', null, h('td', null, r.name || '—'), h('td', null, nf(r.plans)), h('td', { class: r.late ? 'bad' : '' }, nf(r.late)), h('td', null, nf(r.running)),
        h('td', null, nf(r.draft)), h('td', null, nf(r.ended)), h('td', { class: r.overdue_tasks ? 'bad' : '' }, nf(r.overdue_tasks || 0)),
        h('td', null, r.pct == null ? '—' : `${nf(r.pct)}٪`), h('td', null, `${nf(r.improved || 0)} من ${nf((r.improved || 0) + (r.not_improved || 0))}`))))))
      : h('p', { class: 'empty' }, 'لا خطط علاجية بعد.'));
}

// ---------- 3) أثر الخطة على بنود التقييم (بعد حفظ زيارة) ----------
export function visitProgressCard(d) {
  const plans = (d.plans || []).filter((p) => (p.items || []).length);
  if (!plans.length) return null;
  return h('div', { class: 'rpai-note', 'data-visit-progress': String(plans.length), style: 'margin-top:10px' },
    h('b', null, 'أثر الخطة العلاجية على بنود التقييم'),
    ...plans.map((p) => h('div', { style: 'margin-top:6px' },
      h('div', { class: 'muted xs' }, `${p.kind === 'شاملة' ? 'الخطة الشاملة' : `خطة زيارة ${hijri(p.base_date)}`} — اعتُمدت ${hijri(p.approved_at)}`),
      h('ul', { class: 'small', style: 'margin:2px 0 0' }, p.items.map((x) => h('li', null, h('b', null, `${x.code}${x.name ? ' ' + x.name : ''}: `),
        verdictChip({ verdict: x.verdict, before: x.before, now: x.now }) || (VERDICT[x.verdict] ? x.verdict : '—')))))));
}
