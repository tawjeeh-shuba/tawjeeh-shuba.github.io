// الخطة العلاجية بالذكاء الاصطناعي — الطريقة الأساسية للخطة (أمر صاحب النظام 2026-11-26، وأُعيد بناؤها بأمر 2026-11-29).
// نوعان: «خطة لهذه الزيارة» (من داخل الزيارة ومن ملف المعلم) و«خطة شاملة من كل الزيارات» (من ملف المعلم، خلف feature.rplan_ai_all).
// الطريقة: «انسخ أمر الخطة» ← يلصقه الموجه في أي ذكاء اصطناعي ← يلصق الرد هنا ← «اقرأ الخطة» ← يراجع كل قسم (قبول/تعديل/حذف/إضافة) ← «اعتمد الخطة» بسبب (د4).
// الأمان: النص الملصوق والرد يُعرضان نصاً فقط (h() يضع textContent؛ لا innerHTML هنا إطلاقاً)، والحد 30000 حرف، ولا يضيع الملصوق (يُحفظ في الجهاز).
// الخصوصية: الأمر بلا أسماء ولا أرقام: تنظيف في القاعدة ثم في الجهاز (scrubText) ثم فحص أخير يمنع النسخ (privacyIssues).
import { S, h, rpc, badge, icon, hijri, nf, sheet, toast, fail, confirmBox, askForm, isDivisionHead } from './core.js';
import { offNotice } from './off_notice.js';
import { uuid } from './plans_api.js';
import { parsePlan, validatePlan, stripMeta, fixList, MAX_CHARS, OWNERS, AXES, TRENDS } from './rplan_ai_parse.js';
import { buildPromptVisit, buildPromptAll, humanTextVisit, humanTextAll, privacyIssues, fixPrompt, PROMPT_VERSION_V2, PROMPT_VERSION_ALL } from './rplan_ai_prompt.js';
import { planView, sendButtons, derivedBadge, pctBar } from './rplan_view.js';

const T = {
  title: 'الخطة العلاجية',
  sub: 'بالذكاء الاصطناعي: انسخ الأمر، والصقه في أي ذكاء اصطناعي (ChatGPT أو Claude أو Gemini)، ثم الصق الرد هنا.',
  copy: 'انسخ أمر الخطة', paste: 'الصق رد الذكاء الاصطناعي', read: 'اقرأ الخطة', approve: 'اعتمد الخطة', draft: 'احفظ مسودة',
  visitT: 'خطة لهذه الزيارة', visitD: 'مبنية على تقييم الزيارة المختارة (بنودها الـ17 وملاحظاتها).',
  allT: 'خطة شاملة من كل الزيارات', allD: 'تجمع كل زيارات المعلم في حلقاتك وتقييماتها ونتائج اختباراته، وتحلل ما تكرر من القوة والضعف واتجاه التحسن.',
  privacy1: 'قبل أن تلصق الأمر في أي ذكاء اصطناعي: راجع نصه وتأكد أنه لا يحوي اسم معلم أو طالب أو مسجد أو حلقة أو رقم جوال.',
  privacy2: 'الأسماء والأرقام تُحذف آلياً مرتين (في الخادم وفي جهازك)، ويُمنع النسخ إن بقي شيء؛ ومع ذلك راجع الملاحظات قبل الإرسال.',
  how: '1) اضغط «انسخ أمر الخطة». 2) الصقه في ChatGPT أو Gemini أو Claude. 3) انسخ الرد بزر النسخ الذي في أعلى مربع الرد («Copy code» أو «نسخ الرمز»)، لا بتحديد النص بإصبعك، ثم الصقه في المربع. 4) اضغط «اقرأ الخطة»، وأكمل أي خانة عليها «أكمل»، ثم اعتمدها.',
  fallback: 'خطة من قالب (بدون ذكاء اصطناعي)',
};
const KEY = (teacher, k) => `tawjeeh.rpai.${teacher}.${k}`;
const store = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* */ } },
};
const field = (label, el, hint) => h('label', { class: 'field' }, h('span', null, label), el, hint ? h('small', null, hint) : null);
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const ta = (val, rows, oninput, extra = {}) => { const t = h('textarea', { rows, oninput: () => oninput(t.value), ...extra }); t.value = val ?? ''; return t; };
const inp = (val, oninput, extra = {}) => { const t = h('input', { type: 'text', maxlength: '400', oninput: () => oninput(t.value), ...extra }); t.value = val ?? ''; return t; };
const num = (val, min, max, oninput) => { const t = h('input', { type: 'number', min: String(min), max: String(max), inputmode: 'numeric', oninput: () => oninput(Number(t.value)) }); t.value = val ?? ''; return t; };
const sel = (opts, val, onchange) => {
  const blank = !opts.includes(val);
  const s = h('select', { onchange: () => { onchange(s.value); s.classList.toggle('rpai-need', !s.value); } }, blank ? h('option', { value: '' }, '— اختر —') : null, opts.map((o) => h('option', { value: o }, o)));
  s.value = blank ? '' : val; if (blank) s.classList.add('rpai-need'); return s;
};
// ما بقي ناقصاً في سجل قرأه القارئ ناقصاً (miss): يُحسب من القيم الحالية فيختفي التنبيه بعد الإكمال وإعادة الرسم
const missLeft = (o, map) => (o?.miss ? Object.entries(map).filter(([k]) => { const v = o[k]; return Array.isArray(v) ? !v.length : v == null || v === '' || Number.isNaN(v); }).map(([, l]) => l) : []);
const missNote = (left) => (left.length ? h('p', { class: 'rpai-miss small', role: 'note', 'data-rpai-miss': String(left.length) }, '✎ أكمل: ', left.map((l) => `«${l}»`).join('، '), ' — ناقص أو غير مقبول في رد الذكاء الاصطناعي.') : null);

// الحقيقي (ملف المعلم) والتجريبي (الزيارة التجريبية، 2026-11-26 ج س12): الواجهة نفسها، والدوال مختلفة، والتجريبي في جدول تجريبي وحده
const REAL = { prompt: (v) => rpc('rpc_rplan_ai_prompt', { p_visit: v.id }), promptAll: (tid) => rpc('rpc_rplan_ai_prompt_all', { p_teacher: tid }),
  save: (body) => rpc('rpc_rplan_ai_save', { p: body }), saveAll: (body) => rpc('rpc_rplan_ai_save_all', { p: body }), trial: false };
const TRIAL = { prompt: (v) => rpc('rpc_trial_rplan_ai_prompt', { p_trial_visit: v.id }), save: (body) => rpc('rpc_trial_rplan_ai_save', { p: body }), trial: true };

let flagsP = null;
export function flags() { return (flagsP ||= rpc('rpc_rplan_pro_flags').catch(() => ({ ai: !!S.profile?.ops?.rplan_ai, all: false, follow: false, send: false }))); }

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

// ---------- القسم في ملف المعلم ← «الخطط» ----------
export async function section(state) {
  const tid = state.id;
  const box = h('section', { class: 'card rpai-sec', 'data-rpai': '1' });
  let d, F;
  try { [d, F] = await Promise.all([rpc('rpc_rplan_ai_list', { p_teacher: tid }), flags()]); } catch { box.append(h('h2', null, T.title), h('p', { class: 'err' }, 'تعذّر تحميل الخطط.')); return box; }
  if (!d.on) return isDivisionHead() ? h('section', { class: 'card' }, h('h2', null, T.title), offNotice('feature.rplan_ai', { what: 'الخطة العلاجية بالذكاء الاصطناعي مطفأة الآن.' })) : null;
  const reload = () => state.reloadTab?.();
  box.append(h('h2', { style: 'margin:0 0 4px' }, icon('clipboard', 20), ' ', T.title), h('p', { class: 'muted xs', style: 'margin:0 0 8px' }, T.sub));
  if (d.visits?.length) {
    box.append(modeCard(T.visitT, T.visitD, () => composer(state, d, reload, REAL, 'visit'), 'visit'));
    if (F.all) box.append(modeCard(T.allT, T.allD, () => composer(state, d, reload, REAL, 'all'), 'all'));
  } else box.append(h('p', { class: 'muted small' }, 'زر «انسخ أمر الخطة» يظهر لموجه الحلقة بعد حفظ زيارة لهذا المعلم.'));
  box.append(h('h3', { style: 'margin:14px 0 6px' }, `خطط المعلم (${nf(d.plans.length)})`),
    d.plans.length ? h('div', null, d.plans.map((p) => planRow(p, d, reload))) : h('p', { class: 'empty' }, 'لا خطط لهذا المعلم بعد.'));
  // القوالب العشرون: خيار احتياطي صغير
  if (S.profile?.ops?.rplan && d.visits?.length) {
    box.append(h('p', { class: 'small', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'linkish', onclick: () => import('./rplan.js')
      .then((m) => m.planSheet({ teacher: tid, halaqa: d.visits[0].halaqa, visit: d.visits[0].id, onDone: reload })).catch(fail) }, T.fallback)));
  }
  return box;
}

// بطاقة نوع الخطة: تفتح المؤلّف عند الضغط (لا يُبنى قبل الحاجة)
function modeCard(title, desc, make, mode) {
  const area = h('div', { hidden: true });
  const btn = h('button', { type: 'button', class: 'rpai-mode-h', 'aria-expanded': 'false', 'data-act': `rpai-mode-${mode}`, onclick: () => {
    area.hidden = !area.hidden; btn.setAttribute('aria-expanded', String(!area.hidden));
    if (!area.hidden && !area.firstChild) area.append(make());
  } }, h('span', { class: 'grow' }, h('b', null, title), h('small', { class: 'muted xs', style: 'display:block' }, desc)), icon('chev', 18));
  return h('div', { class: 'rpai-mode', 'data-rpai-mode': mode }, btn, area);
}

// ---------- المؤلّف: نسخ الأمر ولصق الرد وقراءته ----------
function composer(state, d, reload, api = REAL, mode = 'visit') {
  const tid = state.id;
  let visit = d.visits[0];
  const skey = () => KEY(tid, mode === 'all' ? 'all' : visit.id);
  const wrap = h('div', { class: 'rpai-compose', 'data-rpai-compose': mode });
  const pick = mode === 'visit' && d.visits.length > 1 ? h('select', { 'aria-label': 'الزيارة', onchange: () => { visit = d.visits.find((v) => v.id === pick.value); box.value = store.get(skey()); out.replaceChildren(); } },
    d.visits.map((v) => h('option', { value: v.id }, `زيارة ${hijri(v.date)} — الحلقة ${v.halaqa}`))) : null;
  const extra = h('textarea', { rows: 2, maxlength: '300', placeholder: 'مثال: ركّز على المراجعة البعيدة؛ الحلقة للصغار.', 'aria-label': 'قواعد إضافية' });
  const promptBox = h('div');
  const copyBtn = h('button', { type: 'button', class: 'btn primary block', 'data-act': mode === 'all' ? 'rpai-copy-all' : 'rpai-copy', onclick: async () => {
    copyBtn.disabled = true;
    try {
      const names = [state.f?.name || ''];
      let text; let bad;
      if (mode === 'all') {
        const data = await api.promptAll(tid);
        text = buildPromptAll(data, { names, extra: extra.value });
        bad = [...new Set(d.visits.map((v) => v.halaqa))].flatMap((hq) => privacyIssues(humanTextAll(data, names, extra.value), { teacherName: state.f?.name || '', halaqa: hq }));
      } else {
        const data = await api.prompt(visit);
        text = buildPromptVisit(data, { names, extra: extra.value });
        bad = privacyIssues(humanTextVisit(data, names, extra.value), { teacherName: state.f?.name || '', halaqa: visit.halaqa });
      }
      if (/[0-9٠-٩]{5,}/.test(text)) bad.push('في الأمر رقم طويل (قد يكون جوالاً أو هوية)؛ لم يُنسخ.');
      bad = [...new Set(bad)];
      if (bad.length) { promptBox.replaceChildren(h('p', { class: 'err', 'data-rpai-privacy': '1' }, bad.join(' '))); return; }
      const ok = await copyText(text);
      // دائماً يظهر الأمر للمراجعة (وللنسخ اليدوي إن منع المتصفح النسخ)
      const area = h('textarea', { readonly: true, rows: 6, class: 'rpai-prompt', 'aria-label': 'نص الأمر' }); area.value = text;
      promptBox.replaceChildren(h('p', { class: ok ? 'ok small' : 'warn small' }, ok ? '✓ نُسخ الأمر. الصقه في ChatGPT أو Claude أو Gemini، ثم الصق الرد في المربع أدناه.' : 'لم يسمح المتصفح بالنسخ: اضغط داخل المربع واختر «تحديد الكل» ثم «نسخ».'),
        h('details', { open: !ok }, h('summary', null, 'اعرض نص الأمر'), area));
      if (!ok) { area.focus(); area.select(); }
    } catch (e) { promptBox.replaceChildren(h('p', { class: 'err' }, e?.message || 'تعذّر تجهيز الأمر.')); } finally { copyBtn.disabled = false; }
  } }, icon('clipboard', 18), ' ', T.copy);
  const box = h('textarea', { rows: 6, placeholder: 'الصق هنا رد الذكاء الاصطناعي كاملاً', 'aria-label': T.paste, 'data-act': 'rpai-paste',
    oninput: () => store.set(skey(), box.value) });
  box.value = store.get(skey());
  const out = h('div', { class: 'rpai-out' });
  const readBtn = h('button', { type: 'button', class: 'btn block', 'data-act': 'rpai-read', onclick: () => {
    const r = parsePlan(box.value);
    store.set(skey(), box.value);   // النص الملصوق يبقى في المربع وفي الجهاز مهما كانت نتيجة القراءة
    out.replaceChildren(...[!r.ok ? failBox(r) : null,
      editor({ tid, visit, raw: box.value, parsed: r, d, api, mode, onDone: () => { store.set(skey(), ''); box.value = ''; reload(); } })].filter(Boolean));
    out.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } }, T.read);
  wrap.append(...[h('p', { class: 'muted xs' }, T.how), pick ? field('الزيارة', pick) : null,
    h('details', { class: 'rpai-extra' }, h('summary', { class: 'small' }, 'قواعد إضافية للذكاء الاصطناعي (اختياري)'), field('تُضاف إلى الأمر بعد حذف أي اسم أو رقم', extra)),
    copyBtn,
    h('div', { class: 'rpai-note', role: 'note', style: 'margin-top:6px' }, h('p', { class: 'small', style: 'margin:0' }, T.privacy1), h('p', { class: 'muted xs', style: 'margin:4px 0 0' }, T.privacy2)),
    promptBox, field(T.paste, box, `حتى ${nf(MAX_CHARS)} حرف. يُحفظ في جهازك حتى تعتمد الخطة.`), readBtn, out].filter(Boolean));
  return wrap;
}

// رسالة واضحة إن لم يُقرأ الرد، وطلب تصحيح جاهز للنسخ — والنص الملصوق باقٍ كما هو
// زر «انسخ طلب التصحيح»: نص جاهز يذكر النواقص بالضبط (قالب طلب التصحيح في 44_أمر_الخطة_v3.md + fixList)
function fixBtnOf(r) {
  return h('button', { type: 'button', class: 'btn sm', 'data-act': 'rpai-fix', onclick: async () => {
    const text = fixPrompt(fixList(r));
    toast((await copyText(text)) ? 'نُسخ طلب التصحيح: الصقه في المحادثة نفسها مع الذكاء الاصطناعي، ثم انسخ رده الجديد إلى المربع' : text, 'ok');
  } }, 'انسخ طلب التصحيح');
}
function failBox(r) {
  const fixBtn = fixBtnOf(r);
  return h('div', { class: 'rpai-note warn', role: 'alert', 'data-rpai-fail': '1' },
    h('b', null, 'تعذّرت قراءة الخطة من هذا الرد.'),
    h('ul', { class: 'small' }, (r.issues || []).slice(0, 4).map((m) => h('li', null, m))),
    h('p', { class: 'small', style: 'margin:6px 0' }, 'النص الذي لصقته محفوظ في المربع كما هو. جرّب أحد الخيارين:'),
    h('ol', { class: 'small', style: 'margin:0 0 6px' }, h('li', null, 'تأكد أنك نسخت الرد كله (من [[بداية_الخطة]] إلى [[نهاية_الخطة]]).'),
      h('li', null, 'اضغط «انسخ طلب التصحيح»، والصقه في المحادثة نفسها مع الذكاء الاصطناعي، ثم انسخ رده الجديد إلى المربع.')),
    fixBtn, h('p', { class: 'muted xs', style: 'margin:6px 0 0' }, 'أو أضف البنود بنفسك في المراجعة أدناه.'));
}

// ---------- المراجعة: قبول كل بند أو تعديله أو حذفه، وإضافة بند، وكذلك بقية الأقسام، ثم «اعتمد الخطة» بسبب ----------
function editor({ tid, visit, raw, parsed, d, onDone, existing = null, api = REAL, mode = 'visit' }) {
  const base = existing ? existing.plan : parsed.plan;
  const plan = JSON.parse(JSON.stringify({ strengths: [], weaknesses: [], items: [], weeks: [], visits: [], science: [], measures: [], trend: null, ...base }));
  const accepted = new Set();
  const issues = existing ? (existing.issues || []) : parsed.issues;
  const root = h('div', { class: 'rpai-ed', 'data-rpai-ed': '1' });
  let reason = null; const free = h('input', { type: 'text', maxlength: '500', placeholder: 'أو اكتب السبب بنفسك (5 أحرف على الأقل)', 'aria-label': 'سبب الاعتماد' });
  const errBox = h('div', { class: 'err', hidden: true, role: 'alert' });
  const del = (arr, i) => { arr.splice(i, 1); draw(); };
  const x = (onclick, label = 'احذف') => h('button', { type: 'button', class: 'linkish xs', 'aria-label': label, onclick }, '✕ ' + label);
  function draw() {
    const reasons = (d.approve_reasons || []).filter((r) => r.code !== 'OTHER');
    root.replaceChildren(...[
      issues.length ? h('div', { class: 'rpai-note warn', role: 'note', 'data-rpai-issues': String(issues.length) }, h('b', null, `ملاحظات القراءة (${nf(issues.length)}):`),
        h('ul', { class: 'small' }, issues.map((m) => h('li', null, m))),
        !existing && parsed?.ok && parsed.missing?.length ? h('div', { class: 'rpai-fixrow' }, h('p', { class: 'small', style: 'margin:6px 0' }, 'أكمل الخانات التي عليها «أكمل» بنفسك، أو اطلب من الذكاء الاصطناعي إعادة الرد كاملاً:'), fixBtnOf(parsed)) : null)
        : h('p', { class: 'ok small' }, '✓ قُرئ الرد كاملاً بلا ملاحظات.'),
      trendBlock(),
      h('div', { class: 'rpai-sw' }, listBlock('نقاط القوة', plan.strengths), listBlock('نقاط الضعف', plan.weaknesses)),
      h('h3', null, `الخطة العلاجية (${nf(plan.items.length)}) — مقبول ${nf([...accepted].filter((i) => i < plan.items.length).length)}`),
      ...plan.items.map((it, i) => itemCard(it, i)),
      h('button', { type: 'button', class: 'btn sm', 'data-act': 'rpai-add', onclick: () => { plan.items.push({ item_code: null, problem_code: null, goal: '', actions: [], owner: 'المعلم', indicator: '', days: 14 }); draw(); } }, icon('plus', 16), ' أضف بنداً'),
      scienceBlock(), weeksBlock(), measuresBlock(), visitsBlock(),
      h('h3', null, 'الاعتماد'),
      h('p', { class: 'muted xs' }, api.trial ? 'خطة تجريبية: تُحفظ في جدول تجريبي منفصل، ولا تُنشأ مهام متابعة، ولا تدخل أي عدد أو تقرير.' : 'تعتمدها بنفسك دون مراجعة القسم، ويُحفظ اسمك والسبب والتاريخ (قرار د4).'),
      reasons.length ? h('div', { class: 'chips' }, reasons.map((r) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(reason === r.code),
        onclick: () => { reason = reason === r.code ? null : r.code; draw(); } }, r.text))) : null,
      field('تفصيل السبب', free),
      errBox,
      h('div', { class: 'row', style: 'gap:8px;margin-top:8px' },
        h('button', { type: 'button', class: 'btn', 'data-act': 'rpai-draft', onclick: (e) => submit(false, e.currentTarget) }, T.draft),
        h('button', { type: 'button', class: 'btn primary grow', 'data-act': 'rpai-approve', onclick: (e) => submit(true, e.currentTarget) }, T.approve))].filter(Boolean));
  }
  function trendBlock() {
    if (mode !== 'all' && !plan.trend) return null;
    if (!plan.trend) return h('p', { class: 'small' }, h('button', { type: 'button', class: 'btn sm', onclick: () => { plan.trend = { verdict: 'غير متوفر', note: '' }; draw(); } }, icon('plus', 16), ' أضف اتجاه الأداء'));
    return h('div', { class: 'card rpai-item', 'data-rpai-trend': '1' }, h('b', null, 'اتجاه الأداء عبر الزيارات'), missNote(missLeft(plan.trend, { verdict: 'الحكم' })),
      h('div', { class: 'row', style: 'gap:8px' }, field('الحكم', sel(TRENDS, plan.trend.verdict, (v) => { plan.trend.verdict = v; })),
        field('التفسير', inp(plan.trend.note, (v) => { plan.trend.note = v; }))));
  }
  function listBlock(title, arr) {
    const add = inp('', () => {}, { placeholder: 'أضف نقطة ثم اضغط «أضف»', 'aria-label': `أضف إلى ${title}` });
    return h('div', null, h('b', { class: 'small' }, `${title} (${nf(arr.length)})`), h('ul', { class: 'small' }, arr.map((s, i) => h('li', null, s, ' ', x(() => del(arr, i))))),
      h('div', { class: 'row nowrap', style: 'gap:6px' }, add, h('button', { type: 'button', class: 'btn sm', onclick: () => { if (add.value.trim()) { arr.push(add.value.trim().slice(0, 400)); draw(); } } }, 'أضف')));
  }
  function itemCard(it, i) {
    const isOk = accepted.has(i);
    const left = missLeft(it, { goal: 'الهدف', actions: 'الإجراءات', owner: 'المسؤول', indicator: 'المؤشر', days: 'المتابعة_بعد_أيام' });
    const un = () => accepted.delete(i);
    const owner = sel(OWNERS, it.owner, (v) => { it.owner = v; un(); }); it.owner = owner.value;
    return h('div', { class: `card rpai-item${isOk ? ' ok' : ''}`, 'data-rpai-item': String(i) },
      h('div', { class: 'row between nowrap' }, h('b', null, `البند ${nf(i + 1)}${it.item_code ? ' — ' + it.item_code : ''}`), badge(isOk ? 'مقبول' : 'لم يُراجع', isOk ? 'ok' : 'warn')),
      missNote(left),
      field('الهدف', ta(it.goal, 2, (v) => { it.goal = v; un(); }, { maxlength: '400' })),
      field('الإجراءات (سطر لكل إجراء)', ta((it.actions || []).join('\n'), 3, (v) => { it.actions = lines(v); un(); })),
      field('المسؤول', owner), field('المؤشر', inp(it.indicator, (v) => { it.indicator = v; un(); })),
      h('div', { class: 'row', style: 'gap:8px' }, field('المتابعة بعد (أيام)', num(it.days, 1, 90, (v) => { it.days = v; un(); })),
        field('رمز بند التقييم', inp(it.item_code, (v) => { it.item_code = v.trim().toUpperCase() || null; }, { maxlength: '4', placeholder: 'G7' }), 'يربط البند بأثره في الزيارة التالية')),
      h('div', { class: 'row', style: 'gap:8px' },
        h('button', { type: 'button', class: `btn sm ${isOk ? '' : 'primary'}`, 'data-act': 'rpai-accept', onclick: () => { if (isOk) accepted.delete(i); else accepted.add(i); draw(); } }, isOk ? 'تراجع عن القبول' : 'اقبل البند'),
        h('button', { type: 'button', class: 'btn sm ghost', 'data-act': 'rpai-del', onclick: () => { plan.items.splice(i, 1); const a = [...accepted].filter((y) => y !== i).map((y) => (y > i ? y - 1 : y)); accepted.clear(); a.forEach((y) => accepted.add(y)); draw(); } }, 'احذف من المسودة')));
  }
  function scienceBlock() {
    return h('div', { 'data-rpai-science': String(plan.science.length) }, h('h3', null, `الخطة العلمية (${nf(plan.science.length)})`),
      ...plan.science.map((s, i) => h('div', { class: 'card rpai-item' }, missNote(missLeft(s, { axis: 'المحور', content: 'المحتوى', weeks: 'المدة_بالأسابيع' })),
        h('div', { class: 'row', style: 'gap:8px' }, field('المحور', sel(AXES, s.axis, (v) => { s.axis = v; })), field('المدة (أسابيع)', num(s.weeks, 1, 8, (v) => { s.weeks = v; }))),
        field('المحتوى', ta(s.content, 2, (v) => { s.content = v; }, { maxlength: '400' })), field('المقدار (اختياري)', inp(s.amount, (v) => { s.amount = v || null; })),
        x(() => del(plan.science, i)))),
      plan.science.length < 6 ? h('button', { type: 'button', class: 'btn sm', onclick: () => { plan.science.push({ axis: AXES[0], content: '', amount: null, weeks: 4 }); draw(); } }, icon('plus', 16), ' أضف محوراً') : null);
  }
  function weeksBlock() {
    return h('div', null, h('h3', null, `الجدول الزمني بالأسابيع (${nf(plan.weeks.length)})`),
      ...plan.weeks.map((w, i) => h('div', { class: 'rpai-week' }, field(`الأسبوع ${nf(w.week)} — المهام (سطر لكل مهمة)`, ta(w.tasks.join('\n'), 2, (v) => { w.tasks = lines(v); })), x(() => del(plan.weeks, i), 'احذف الأسبوع'))),
      plan.weeks.length < 8 ? h('button', { type: 'button', class: 'btn sm', onclick: () => { const n = Math.min(8, (plan.weeks.reduce((m, w) => Math.max(m, w.week), 0) || 0) + 1); plan.weeks.push({ week: n, tasks: [] }); draw(); } }, icon('plus', 16), ' أضف أسبوعاً') : null);
  }
  function measuresBlock() {
    return h('div', { 'data-rpai-measures': String(plan.measures.length) }, h('h3', null, `مؤشرات قياس التحسن (${nf(plan.measures.length)})`),
      ...plan.measures.map((m, i) => h('div', { class: 'card rpai-item' }, missNote(missLeft(m, { indicator: 'المؤشر', baseline: 'الحالي', target: 'المستهدف', method: 'طريقة_القياس', days: 'موعد_القياس_بعد_أيام' })),
        field('المؤشر', inp(m.indicator, (v) => { m.indicator = v; })),
        h('div', { class: 'row', style: 'gap:8px' }, field('الحالي', inp(m.baseline, (v) => { m.baseline = v; })), field('المستهدف', inp(m.target, (v) => { m.target = v; }))),
        field('طريقة القياس', inp(m.method, (v) => { m.method = v; })),
        h('div', { class: 'row', style: 'gap:8px' }, field('موعد القياس بعد (أيام)', num(m.days, 1, 90, (v) => { m.days = v; })),
          field('رمز بند التقييم', inp(m.item_code, (v) => { m.item_code = v.trim().toUpperCase() || null; }, { maxlength: '4', placeholder: 'G7' }))),
        x(() => del(plan.measures, i)))),
      plan.measures.length < 8 ? h('button', { type: 'button', class: 'btn sm', onclick: () => { plan.measures.push({ item_code: null, indicator: '', baseline: 'غير متوفر', target: '', method: '', days: 28 }); draw(); } }, icon('plus', 16), ' أضف مؤشراً') : null);
  }
  function visitsBlock() {
    return h('div', null, h('h3', null, `زيارات المتابعة (${nf(plan.visits.length)})`),
      ...plan.visits.map((v, i) => h('div', null, missNote(missLeft(v, { days: 'بعد_أيام', purpose: 'الغرض' })), h('div', { class: 'row nowrap', style: 'gap:6px;align-items:flex-end' }, field('بعد (أيام)', num(v.days, 1, 90, (n) => { v.days = n; })),
        h('div', { class: 'grow' }, field('الغرض', inp(v.purpose, (s) => { v.purpose = s; }))), x(() => del(plan.visits, i))))),
      plan.visits.length < 6 ? h('button', { type: 'button', class: 'btn sm', onclick: () => { plan.visits.push({ days: 14, purpose: '' }); draw(); } }, icon('plus', 16), ' أضف زيارة متابعة') : null);
  }
  function cleanPlan() {
    const out = stripMeta(plan);
    out.weeks = plan.weeks.filter((w) => (w.tasks || []).length);
    if (!out.science.length) delete out.science;
    if (!out.measures.length) delete out.measures;
    if (!out.trend) delete out.trend;
    return out;
  }
  async function submit(approve, btn) {
    errBox.hidden = true;
    const body0 = cleanPlan();
    const errs = validatePlan(body0);
    if (approve && plan.items.some((_, i) => !accepted.has(i))) errs.push('اقبل كل بند علاجي (أو احذفه من المسودة) قبل الاعتماد.');
    const fr = free.value.trim();
    if (approve && !reason && fr.replace(/[^\p{L}\p{N}]/gu, '').length < 5) errs.push('سبب الاعتماد دون مراجعة القسم إلزامي: اختر سبباً أو اكتبه (5 أحرف على الأقل).');
    if (errs.length) { errBox.replaceChildren(h('ul', null, errs.map((m) => h('li', null, m)))); errBox.hidden = false; errBox.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (approve && !(await confirmBox(api.trial ? 'ستُعتمد الخطة التجريبية (لا تُحسب ولا تُنشأ لها مهام). تأكيد الاعتماد؟' : 'ستُعتمد الخطة دون مراجعة مسؤول القسم، ويُسجَّل اسمك وسبب الاعتماد وتاريخه، وتُنشأ مهام المتابعة بمواعيدها. هل تعتمد الخطة؟', 'اعتمد'))) return;
    btn.disabled = true;
    try {
      const idKey = mode === 'all' ? `all:${tid}` : visit.id;
      const ver = mode === 'all' ? PROMPT_VERSION_ALL : PROMPT_VERSION_V2;
      const iss = (issues || []).slice(0, 60).map((m) => String(m).slice(0, 300));
      const body = existing ? { id: existing.id, rv: existing.rv, plan: body0, issues: iss }
        : { id: (editor.ids ||= {})[idKey] ||= uuid(), raw_text: raw, parsed: stripMeta(parsed.plan), issues: iss, plan: body0, prompt_version: ver,
            ...(mode === 'all' ? { teacher: tid } : { visit_id: visit.id }) };
      if (approve) Object.assign(body, { approve: true, reason_code: reason, reason: fr || null });
      const r = await (mode === 'all' && !existing ? api.saveAll(body) : api.save(body));
      if (r.conflict) { toast(r.reason, 'bad'); return; }
      toast(approve ? (api.trial ? 'اعتُمدت الخطة التجريبية' : `اعتُمدت الخطة، وأُنشئت ${nf(r.plan.tasks.length)} مهمة متابعة`) : 'حُفظت المسودة', 'ok');
      if (existing) existing.rv = r.plan.rv; else if (editor.ids) delete editor.ids[idKey];   // خطة جديدة لاحقاً تأخذ رقماً جديداً (م2)
      onDone?.(r.plan);
    } catch (e) { fail(e); } finally { btn.disabled = false; }
  }
  draw();
  return root;
}

// ---------- صف خطة، وتفاصيلها ----------
function planRow(p, d, reload) {
  return h('button', { type: 'button', class: 'list-item rp-row-btn', 'data-rpai-plan': p.id, onclick: () => details(p.id, d, reload).catch(fail) },
    h('div', { class: 'row between nowrap', style: 'align-items:flex-start;gap:8px' },
      h('div', { class: 'grow' }, h('b', null, `${p.kind === 'شاملة' ? `خطة شاملة${p.scope_visits ? ` (${nf(p.scope_visits)} زيارات)` : ''}` : `خطة زيارة ${hijri(p.visit_date)}`} — ${nf(p.items_count)} بنود`),
        h('div', { class: 'muted xs' }, [`الحلقة ${p.halaqa}`, p.supervisor_name, p.status === 'معتمدة' && p.tasks_total ? `أُنجز ${nf(p.tasks_done || 0)} من ${nf(p.tasks_total)}` : null,
          p.tasks_overdue ? `${nf(p.tasks_overdue)} متأخرة` : null].filter(Boolean).join(' • ')),
        p.status === 'معتمدة' ? pctBar(p.pct) : null),
      derivedBadge(p.derived || p.status)));
}

export async function details(id, d = null, reload = null) {
  const [r, F] = await Promise.all([rpc('rpc_rplan_ai_get', { p_id: id }), flags()]);
  const p = r.plan;
  let close;
  const body = h('div', { class: 'rpai-details' });
  body.append(...[h('p', { class: 'muted xs' }, `${p.kind === 'شاملة' ? 'آخر زيارة' : 'زيارة'} ${hijri(p.visit_date)} • الحلقة ${p.halaqa} • ${p.supervisor_name || ''}`),
    p.status === 'معتمدة' ? h('p', { class: 'small' }, `اعتمدها ${p.approved_by_name || '—'} في ${hijri(p.approved_at)} ${p.approval_mode || ''}. السبب: ${p.approval_reason || ''}`) : null,
    p.status === 'ملغاة' ? h('p', { class: 'small' }, `أُلغيت في ${hijri(p.cancelled_at)}. السبب: ${p.cancel_reason || ''}`) : null,
    F.send ? sendButtons(p) : null,
    planView(p),
    (p.tasks || []).length ? h('section', { class: 'rpv-sec' }, h('h3', { class: 'rpv-h' }, icon('clock', 18), ` مهام المتابعة (${nf(p.tasks.length)})`),
      p.tasks.map((t) => taskRow(t, p, async () => { close?.(); await details(id, d, reload); reload?.(); }))) : null,
    h('details', null, h('summary', null, 'النص الملصوق الأصلي'), h('pre', { class: 'rpai-raw', dir: 'auto' }, p.raw_text || '')),
    (p.events || []).length ? h('details', null, h('summary', null, 'السجل'), h('ul', { class: 'small' }, p.events.map((e) => h('li', null, `${e.event} — ${e.actor_name || ''} — ${hijri(e.at)}${e.note ? ' — ' + e.note : ''}`)))) : null].filter(Boolean));
  const actions = [];
  if (p.status === 'مسودة' && p.can_write && d) actions.push({ label: 'أكمل المراجعة والاعتماد', kind: 'primary', onClick: (c) => {
    c(); const s = sheet({ title: T.title, body: editor({ tid: p.teacher, visit: { id: p.visit }, raw: p.raw_text, parsed: null, d, existing: p, mode: p.kind === 'شاملة' ? 'all' : 'visit', onDone: () => { s(); reload?.(); } }), actions: [{ label: 'إغلاق' }] });
  } });
  if (p.can_cancel) actions.push({ label: 'ألغِ الخطة', onClick: async (c) => {
    const f = await askForm({ title: 'إلغاء الخطة', intro: 'لا تُحذف الخطة؛ تبقى «ملغاة» بسببها، وتُلغى مهامها المفتوحة.', fields: [{ name: 'r', label: 'سبب الإلغاء', required: true, area: true }], ok: 'ألغِ الخطة' });
    if (!f) return;
    const x = await rpc('rpc_rplan_ai_cancel', { p_id: p.id, p_rv: p.rv, p_reason: f.r });
    if (x.conflict) { toast(x.reason, 'bad'); return; }
    toast('أُلغيت الخطة', 'ok'); c(); reload?.();
  } });
  actions.push({ label: 'إغلاق' });
  close = sheet({ title: p.kind === 'شاملة' ? 'الخطة الشاملة' : 'الخطة العلاجية', body, actions });
}

function taskRow(t, p, after) {
  const st = t.status === 'منجزة' ? badge('منجزة', 'ok') : t.status === 'ملغاة' ? badge('ملغاة', '') : t.overdue ? badge('متأخرة', 'bad') : t.due_soon ? badge('قريبة', 'warn') : badge('مفتوحة', 'info');
  const auto = t.auto_visit ? h('div', { class: 'muted xs' }, `زيارة للمعلم في ${hijri(t.auto_visit.date)} تقع في موعدها`) : null;
  const btn = t.status === 'مفتوحة' && p.can_tasks ? h('button', { type: 'button', class: 'btn sm', 'data-act': 'rpai-done', onclick: async (e) => {
    const f = await askForm({ title: 'إنجاز المهمة', intro: t.title, fields: [{ name: 'n', label: 'ملاحظة (اختيارية)', area: true }], ok: 'تم' });
    if (!f) return;
    e.target.disabled = true;
    try { await rpc('rpc_rplan_ai_task_done', { p_task: t.id, p_note: f.n || null, p_visit: t.auto_visit?.id || null, p_cancel: false }); toast('سُجّل الإنجاز', 'ok'); after(); }
    catch (x) { fail(x); e.target.disabled = false; }
  } }, 'تم') : null;
  return h('div', { class: 'list-item' }, h('div', { class: 'row between nowrap', style: 'gap:8px' },
    h('div', { class: 'grow' }, h('b', { class: 'small' }, `${t.kind}${t.week ? ' ' + nf(t.week) : ''}: `), h('span', { class: 'small' }, t.title),
      h('div', { class: 'muted xs' }, `الموعد ${hijri(t.due)}${t.done_at ? ' • أُنجزت ' + hijri(t.done_at) : ''}${t.visit ? ' • بزيارة ' + hijri(t.visit.date) : ''}`), auto),
    h('span', { class: 'row', style: 'gap:4px' }, st, btn)));
}

// ---------- صفحة الموجه: مهام المتابعة المستحقة خلال 7 أيام أو المتأخرة (حين تكون «متابعة الخطط» مطفأة) ----------
export function dueCard(tasks) {
  const show = tasks.slice(0, 8);
  return h('div', { 'data-rpai-due': String(tasks.length) }, h('div', { class: 'section-h' }, icon('clock', 20), h('h2', null, 'مهام متابعة الخطط العلاجية')),
    h('div', { class: 'card' }, show.map((t) => h('button', { type: 'button', class: 'list-item rp-row-btn', onclick: () => details(t.plan).catch(fail) },
      h('div', { class: 'row between nowrap', style: 'align-items:flex-start;gap:8px' },
        h('div', { class: 'grow' }, h('b', null, t.teacher_name), h('div', { class: 'muted xs' }, `الحلقة ${t.halaqa} • ${t.kind}: ${t.title}`)),
        badge(t.overdue ? 'متأخرة' : `الموعد ${hijri(t.due)}`, t.overdue ? 'bad' : t.due_soon ? 'warn' : 'info')))),
      tasks.length > show.length ? h('p', { class: 'muted xs' }, `و${nf(tasks.length - show.length)} أخرى`) : null));
}

// ---------- من داخل الزيارة: «خطة لهذه الزيارة» (بعد حفظ الزيارة) ----------
export async function visitPlanSheet({ teacher, teacherName, halaqa, visit, date }) {
  const d = await rpc('rpc_rplan_ai_list', { p_teacher: teacher });
  if (!d.on) { toast('الخطة العلاجية بالذكاء الاصطناعي مطفأة الآن.', 'bad'); return; }
  const v = (d.visits || []).find((y) => y.id === visit) || { id: visit, halaqa, date };
  let s;
  const state = { id: teacher, f: { name: teacherName || '' }, reloadTab: () => s?.() };
  s = sheet({ title: T.visitT, body: h('div', { class: 'rpai-sec', 'data-rpai-visit-sheet': '1' }, h('p', { class: 'muted xs' }, T.visitD), composer(state, { ...d, visits: [v] }, () => s?.(), REAL, 'visit')), actions: [{ label: 'إغلاق' }] });
}

// ---------- الزيارة التجريبية: «جرّب خطة بالذكاء الاصطناعي» (2026-11-26 ج، س12) — الحفظ في الجدول التجريبي وحده ----------
export async function trialAiBlock(trialVisit, info = {}) {
  let d;
  try { d = await rpc('rpc_trial_rplan_ai_list', { p_trial_visit: trialVisit }); } catch { return null; }   // المفتاح مطفأ أو لا صلاحية: لا شيء يظهر
  const box = h('div', { class: 'rpai-sec', 'data-rpai-trial': '1', style: 'margin-top:10px' });
  const reload = async () => { const el = await trialAiBlock(trialVisit, info); if (el) box.replaceWith(el); };
  const visit = { id: trialVisit, halaqa: info.halaqa || '', date: info.date || null };
  const state = { id: `trial.${trialVisit}`, f: { name: info.teacherName || '' } };
  const open = h('button', { type: 'button', class: 'btn gold block', 'data-act': 'rpai-trial-open' }, icon('clipboard', 20), ' جرّب خطة بالذكاء الاصطناعي');
  const area = h('div', { hidden: true });
  open.addEventListener('click', () => { area.hidden = !area.hidden; if (!area.hidden && !area.firstChild) area.append(composer(state, { ...d, visits: [visit] }, reload, TRIAL, 'visit')); });
  box.append(open, area);
  if (d.plans.length) {
    box.append(h('div', { style: 'margin-top:8px' }, h('b', { class: 'small' }, `خططي بالذكاء الاصطناعي لهذه الزيارة (${nf(d.plans.length)})`),
      ...d.plans.map((p) => {
        const cancel = p.status !== 'ملغاة' ? h('button', { type: 'button', class: 'linkish xs', onclick: async () => {
          const f = await askForm({ title: 'إلغاء الخطة التجريبية', intro: 'لا تُحذف؛ تبقى «ملغاة».', fields: [{ name: 'r', label: 'السبب', required: true }], ok: 'ألغِ' });
          if (!f) return;
          try { await rpc('rpc_trial_rplan_ai_cancel', { p_id: p.id, p_reason: f.r }); toast('أُلغيت الخطة التجريبية', 'ok'); reload(); } catch (e) { fail(e); }
        } }, 'ألغِ') : null;
        return h('div', { class: 'list-item', 'data-rpai-trial-plan': p.status },
          h('div', { class: 'row between nowrap', style: 'gap:8px' }, h('span', { class: 'small' }, `${nf(p.items_count)} بنود${p.reason ? ' — ' + p.reason : ''}`), h('span', { class: 'row', style: 'gap:6px' }, derivedBadge(p.status), cancel)),
          p.status === 'مسودة' ? h('button', { type: 'button', class: 'btn sm', style: 'margin-top:6px', onclick: () => {
            const s2 = sheet({ title: 'خطة تجريبية بالذكاء الاصطناعي', body: editor({ tid: state.id, visit, raw: p.raw_text, parsed: null, d, existing: p, api: TRIAL, onDone: () => { s2(); reload(); } }), actions: [{ label: 'إغلاق' }] });
          } }, 'أكمل المراجعة والاعتماد') : null,
          p.status === 'معتمدة' && p.plan ? h('details', null, h('summary', { class: 'small' }, 'اعرض الخطة'), planView({ ...p, kind: 'زيارة' })) : null);
      })));
  }
  return box;
}
