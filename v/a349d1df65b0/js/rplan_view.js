// العرض الاحترافي للخطة العلاجية (أمر صاحب النظام 2026-11-29) — مثل عرض تبويب الاختبارات: بطاقات مرتبة
// الاتجاه ← نقاط القوة ← نقاط الضعف ← الخطة العلاجية (وأثرها على بنود التقييم) ← الخطة العلمية ← الجدول الزمني ← مؤشرات قياس التحسن.
// وصفحة الطباعة الرسمية (عنوان الشعبة، والمعلم والموجه، والتاريخ، ومكان التوقيع) ونص واتساب. كل النصوص بـ textContent (h) — لا innerHTML.
import { h, badge, icon, hijri, nf, toast, fail, rpc } from './core.js';
import { DERIVED, VERDICT, TREND, timeline, waText } from './rplan_send_logic.js';

// العدد مع المعدود (أسبوع واحد، أسبوعان، 3–10 أسابيع)
export const weeksAr = (n) => (Number(n) === 1 ? 'أسبوع واحد' : Number(n) === 2 ? 'أسبوعان' : `${nf(n)} أسابيع`);
const sec = (ic, title, ...kids) => h('section', { class: 'rpv-sec' }, h('h3', { class: 'rpv-h' }, icon(ic, 18), ' ', title), ...kids);
const list = (arr) => h('ul', { class: 'rpv-list' }, arr.map((s) => h('li', null, s)));

export function derivedBadge(d) { const x = DERIVED[d] || { kind: '' }; return badge(d || '—', x.kind); }
export function pctBar(pct) {
  if (pct == null) return null;
  const v = Math.max(0, Math.min(100, Number(pct) || 0));
  return h('div', { class: 'rpv-pct', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(v), 'aria-label': 'نسبة الإنجاز' },
    h('span', { class: 'rpv-pct-track' }, h('span', { class: 'rpv-pct-bar', style: `inline-size:${v}%` })), h('b', { class: 'xs' }, `${nf(v)}٪`));
}
export function verdictChip(pr) {
  if (!pr?.verdict) return null;
  const x = VERDICT[pr.verdict] || { kind: '', icon: '' };
  const detail = pr.before || pr.last || pr.now ? `${pr.before || '—'} ← ${pr.last || pr.now || '—'}` : '';
  return h('span', { class: `rpv-chip ${x.kind}`, title: detail }, `${x.icon} ${pr.verdict}${detail ? ` (${detail})` : ''}`);
}

// p: صف الخطة (app.rplan_ai_row_json)؛ opts.print: للطباعة (بلا شارات تفاعلية)
export function planView(p, opts = {}) {
  const pl = p.plan || {};
  const prog = new Map((p.progress || []).map((x) => [x.code, x]));
  const root = h('div', { class: `rpv${opts.print ? ' rpv-print' : ''}`, 'data-rpv': '1' });
  if (!opts.print) {
    root.append(h('div', { class: 'rpv-top' },
      badge(p.kind === 'شاملة' ? `خطة شاملة${p.scope_visits ? ` من ${nf(p.scope_visits)} زيارات` : ''}` : 'خطة لزيارة', 'info'),
      p.derived ? derivedBadge(p.derived) : null,
      p.status === 'معتمدة' && p.tasks_total ? h('span', { class: 'muted xs' }, `أُنجز ${nf(p.tasks_done || 0)} من ${nf(p.tasks_total)} مهمة`) : null,
      p.status === 'معتمدة' ? pctBar(p.pct) : null));
  }
  if (pl.trend) {
    root.append(sec('chart', 'اتجاه الأداء عبر الزيارات',
      h('p', null, badge(pl.trend.verdict, TREND[pl.trend.verdict] || ''), ' ', pl.trend.note || '')));
  }
  if ((pl.strengths || []).length || (pl.weaknesses || []).length) {
    root.append(h('div', { class: 'rpv-sw' },
      sec('check', 'نقاط القوة', (pl.strengths || []).length ? list(pl.strengths) : h('p', { class: 'muted xs' }, 'لا شيء مذكور.')),
      sec('alert', 'نقاط الضعف', (pl.weaknesses || []).length ? list(pl.weaknesses) : h('p', { class: 'muted xs' }, 'لا شيء مذكور.'))));
  }
  root.append(sec('clipboard', `الخطة العلاجية (${nf((pl.items || []).length)})`,
    h('ol', { class: 'rpv-items' }, (pl.items || []).map((it) => {
      const pr = it.item_code ? prog.get(it.item_code) : null;
      return h('li', { class: 'rpv-item' },
        h('div', { class: 'rpv-item-h' }, it.item_code ? h('span', { class: 'rpv-code' }, it.item_code) : null, h('b', null, it.goal),
          !opts.print ? verdictChip(pr) : null),
        h('div', { class: 'rpv-kv' }, h('span', null, 'الإجراءات'), h('ul', { class: 'rpv-list' }, (it.actions || []).map((a) => h('li', null, a)))),
        h('div', { class: 'rpv-meta xs' }, h('span', null, `المسؤول: ${it.owner}`), h('span', null, `المؤشر: ${it.indicator}`), h('span', null, `المتابعة بعد ${nf(it.days)} يوماً`)));
    }))));
  if ((pl.science || []).length) {
    root.append(sec('book', 'الخطة العلمية', h('div', { class: 'rpv-table-wrap' }, h('table', { class: 'rpv-table' },
      h('thead', null, h('tr', null, ['المحور', 'المحتوى', 'المقدار', 'المدة'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, pl.science.map((x) => h('tr', null, h('td', null, x.axis), h('td', null, x.content), h('td', null, x.amount || '—'), h('td', null, weeksAr(x.weeks)))))))));
  }
  const tl = timeline(pl);
  if (tl.length) {
    root.append(sec('cal', 'الجدول الزمني', h('ol', { class: 'rpv-tl' }, tl.map((x) => h('li', { class: `rpv-tl-i k-${x.kind === 'أسبوع' ? 'w' : x.kind === 'قياس' ? 'm' : 'v'}` },
      h('b', { class: 'small' }, x.label), h('span', { class: 'small' }, x.text))))));
  }
  if ((pl.measures || []).length) {
    root.append(sec('chart', 'مؤشرات قياس التحسن', h('div', { class: 'rpv-table-wrap' }, h('table', { class: 'rpv-table' },
      h('thead', null, h('tr', null, ['المؤشر', 'الحالي', 'المستهدف', 'طريقة القياس', 'الموعد'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, pl.measures.map((m) => h('tr', null, h('td', null, m.item_code ? `${m.item_code} — ${m.indicator}` : m.indicator), h('td', null, m.baseline),
        h('td', null, m.target), h('td', null, m.method), h('td', null, `بعد ${nf(m.days)} يوماً`))))))));
  }
  if (!opts.print && (p.progress || []).length && p.status === 'معتمدة') {
    root.append(sec('swap', 'أثر الخطة على بنود التقييم (من الزيارات بعد الاعتماد)',
      h('ul', { class: 'rpv-list' }, p.progress.map((x) => h('li', null, h('b', null, `${x.code}${x.name ? ' — ' + x.name : ''}: `), verdictChip(x) || '—',
        x.visits_after ? h('span', { class: 'muted xs' }, ` • زيارات بعد الاعتماد: ${nf(x.visits_after)}`) : null)))));
  }
  return root;
}

// ---------- الطباعة الرسمية (أو حفظ PDF من نافذة الطباعة في المتصفح). لا رابط عام: البيانات من rpc_rplan_print بعد الدخول ----------
export async function printPlan(id) {
  const d = await rpc('rpc_rplan_print', { p_id: id });
  const p = d.plan;
  const meta = [['المعلم', d.teacher_name], ['الموجه', d.supervisor_name], ['الحلقة', p.halaqa], ['القسم', d.dept_name || '—'],
    [p.kind === 'شاملة' ? 'آخر زيارة' : 'تاريخ الزيارة', hijri(p.visit_date)], ['تاريخ الاعتماد', hijri(p.approved_at)], ['تاريخ الطباعة', hijri(d.today)]];
  const view = h('div', { class: 'xr-report rpv-doc', dir: 'rtl' },
    h('header', { class: 'rpv-doc-h' }, d.entity_name ? h('div', { class: 'small' }, d.entity_name) : null, h('div', { class: 'rpv-doc-org' }, d.division_name),
      h('h2', null, p.kind === 'شاملة' ? 'الخطة العلاجية الشاملة لمعلم الحلقة' : 'الخطة العلاجية لمعلم الحلقة')),
    h('table', { class: 'rpv-doc-meta' }, h('tbody', null, meta.map(([k, v]) => h('tr', null, h('th', { scope: 'row' }, k), h('td', null, v || '—'))))),
    planView(p, { print: true }),
    h('div', { class: 'rpv-sign' }, ['توقيع المعلم', 'توقيع الموجه', 'اعتماد مسؤول القسم'].map((t) => h('div', null, h('span', null, t), h('i', null, ''), h('small', null, 'التاريخ: ……/……/…………هـ')))));
  const area = h('div', { id: 'xr-print', dir: 'rtl' }, view);
  document.body.append(area); document.body.classList.add('xr-printing');
  const done = () => { area.remove(); document.body.classList.remove('xr-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 50);
  return area;
}

export async function copyWa(id) {
  const d = await rpc('rpc_rplan_print', { p_id: id });
  const text = waText(d, hijri);
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; }
  return { ok, text };
}

// زرّا الإرسال تحت الخطة المعتمدة (حين يُشغَّل feature.rplan_send)
export function sendButtons(p) {
  if (p.status !== 'معتمدة') return null;
  const out = h('div', { class: 'rpv-send', 'data-rpv-send': '1' });
  const pr = h('button', { type: 'button', class: 'btn', 'data-act': 'rpv-print', onclick: () => printPlan(p.id).catch(fail) }, icon('list', 18), ' اطبع الخطة أو احفظها PDF');
  const wa = h('button', { type: 'button', class: 'btn', 'data-act': 'rpv-wa', onclick: async () => {
    try {
      const r = await copyWa(p.id);
      if (r.ok) toast('نُسخ نص واتساب. افتح محادثة المعلم والصقه.', 'ok');
      else { const ta = h('textarea', { readonly: true, rows: 8, 'aria-label': 'نص واتساب' }); ta.value = r.text; out.append(h('p', { class: 'warn small' }, 'لم يسمح المتصفح بالنسخ: حدّد النص وانسخه.'), ta); ta.focus(); ta.select(); }
    } catch (e) { fail(e); }
  } }, icon('chat', 18), ' انسخ نص واتساب');
  out.append(pr, wa, h('p', { class: 'muted xs' }, 'لا رابط عام: الطباعة والنص من هنا فقط بعد الدخول.'));
  return out;
}
