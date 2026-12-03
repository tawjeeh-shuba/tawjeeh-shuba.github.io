// التوجيه بين الصفحات، والحماية، والتنقل السفلي. الصفحات تُحمَّل عند الحاجة فقط (أسرع فتح).
import { S, loadSession, loadProfile, cachedProfile, refs, rpc, can, canAny, h, fail, toast, AuthError, clearSession, theme, safeMsg } from './core.js';
import { svg, icon } from './icons.js';
import { C, loadContexts, resetContexts, drawCtxBar } from './ctx.js';
import { checkVersion } from './version.js';

// شبكة أمان: أي خطأ غير ملتقَط من زر أو طلب يظهر للمستخدم برسالة عربية بدل أن يضيع في سجل المتصفح
window.addEventListener('unhandledrejection', (e) => {
  e.preventDefault();
  fail(e.reason instanceof Error ? e.reason : new Error(String(e.reason ?? '')));
});
window.addEventListener('error', () => toast('حدث خطأ غير متوقع، حاول مرة أخرى', 'bad'));
// :active في سفاري الجوال يحتاج مستمع لمس فارغاً سلبياً
document.addEventListener('touchstart', () => {}, { passive: true });
// مسودات الزيارة الأقدم من 12 ساعة تُمسح عند الفتح (جهاز مشترك)
try { Object.keys(localStorage).filter((k) => k.startsWith('tawjeeh.vs.')).forEach((k) => { let t = 0; try { t = JSON.parse(localStorage.getItem(k))?.t || 0; } catch { /* */ } if (!(Date.now() - t < 12 * 3600 * 1000)) localStorage.removeItem(k); }); } catch { /* */ }

const PAGES = {
  'دخول': { mod: './login.js', title: 'تسجيل الدخول', public: true },
  'كلمة-المرور': { mod: './password.js', title: 'تغيير كلمة المرور' },
  '': { mod: './home.js', title: 'الرئيسية' },
  'الحلقات': { mod: './halaqat.js', title: 'الحلقات' },
  'المعلمون': { mod: './teachers.js', title: 'المعلمون' },
  'المعلم': { mod: './teacher.js', title: 'ملف المعلم' },
  'زيارة': { mod: './visit.js', title: 'زيارة جديدة' },
  'الإسناد': { mod: './assign.js', title: 'إسناد الحلقات' },
  'الفترات': { mod: './periods.js', title: 'إدارة الفترات' },
  'لوحة-التحكم': { mod: './admin.js', title: 'لوحة التحكم' },
  'المزيد': { mod: './more.js', title: 'المزيد' },
  'التصدير': { mod: './export.js', title: 'التصدير' },
  // المرحلة 11: الخطة الشهرية و«اليوم» (روابطهما في «المزيد» لا تظهر ما دامت الميزة مطفأة)
  'الخطة': { mod: './plan.js', title: 'الخطة الشهرية' },
  'اليوم': { mod: './today.js', title: 'زيارات اليوم' },
  // الاستعداد التشغيلي: صفحة «مساعدة» (رابطها في «المزيد» حين يكون مفتاحها مشغّلاً)
  'مساعدة': { mod: './help.js', title: 'المساعدة' },
  // «ابدأ من هنا» و«زيارة تجريبية» (خلف مفتاحيهما؛ الحارس في القاعدة)
  'ابدأ': { mod: './start_here.js', title: 'ابدأ من هنا' },
  'زيارة-تجريبية': { mod: './trial.js', title: 'زيارة تجريبية' },
  // المرحلة 12 (ب): خطط زيارات الموجهين (رابطها في «المزيد» حين يكون مفتاحها مشغّلاً)
  'خطط-الزيارات': { mod: './vsched.js', title: 'خطط الزيارات' },
  // صفحة مسؤول القسم والرسائل (خلف مفتاحيهما؛ الحارس في القاعدة)
  'قسمي': { mod: './dept.js', title: 'قسمي' },
  'الرسائل': { mod: './tmsg.js', title: 'الرسائل' },
  // الأمر 1 (دون شبكة)
  'زيارات-معلقة': { mod: './admin_offline.js', title: 'زيارات معلّقة', need: () => !!S.profile?.ops?.offline_admin },
};
// مفاتيح الاستعداد التشغيلي من الملف الشخصي نفسه (بلا أي طلب إضافي عند الفتح)
const OPS = () => S.profile?.ops || {};
// الشريط السفلي حسب الدور (2026-11-29، صاحب النظام: «الإسناد يُعمل مرة واحدة»، فانتقل إلى «المزيد»):
// المكان الرابع لما يتكرر كل يوم: «الخطة» للموجه صاحب الخطة، و«الخطط» لمن يراجع أو يعتمد أو يطّلع،
// وإن كانت الخطط الشهرية مطفأة فـ«خطط الزيارات». ولمسؤول القسم «قسمي» بدل «الحلقات» حين تكون صفحته مشغّلة.
let planNav = null, planNavFor = null; // نتيجة rpc_plan_access لهذا الحساب بعد أول جلب (لا طلب في كل تنقل)
const isHeadish = () => !!S.profile?.is_division_head || (S.profile?.assignments || []).some((a) => a.role === 'division_assistant');
function navSlot4() {
  const pid = S.profile?.id;
  if (!pid) return OPS().vsched ? { r: 'خطط-الزيارات', t: 'خطط الزيارات', i: 'cal' } : null;
  const A = planNavFor === pid && planNav ? planNav : planNavCached && planNavCached.id === pid ? planNavCached.a : null;
  if (A?.on && A.owner) return { r: 'الخطة', t: 'الخطة', i: 'cal' };
  if (A?.on && (A.review || A.approve || A.browse)) return { r: 'الخطة', t: 'الخطط', i: 'cal' };
  if (OPS().vsched) return { r: 'خطط-الزيارات', t: 'خطط الزيارات', i: 'cal' };
  return null;
}
const NAV = () => [
  { r: '', t: 'الرئيسية', i: 'home' },
  OPS().dept_page && !isHeadish() ? { r: 'قسمي', t: 'قسمي', i: 'grid' } : { r: 'الحلقات', t: 'الحلقات', i: 'book' },
  { r: 'المعلمون', t: 'المعلمون', i: 'users' },
  navSlot4(),
  { r: 'المزيد', t: 'المزيد', i: 'more' },
].filter(Boolean);
// «رئيسية» (بلا رجوع) إن كانت في الشريط السفلي؛ وخطة موجه بعينه صفحة فرعية
const isMain = (name, query = {}) => name === '' || name === 'المزيد' || (NAV().some((n) => n.r === name) && !(name === 'الخطة' && query['موجه']));
const PN_KEY = 'tawjeeh.navplan';
let planNavCached = null; // ما خُزّن في هذه الجلسة: يُعرض فوراً (بلا قفزة) ثم يُجدَّد مرة في كل تحميل للصفحة
try { const c = JSON.parse(sessionStorage.getItem(PN_KEY) || 'null'); if (c?.id && c.a) planNavCached = c; } catch { /* */ }
function drawNav(name) {
  const items = NAV();
  const PARENT = { 'المعلم': 'المعلمون', 'زيارة': '', 'ابدأ': '', 'زيارة-تجريبية': '', 'اليوم': items.some((n) => n.r === 'الخطة') ? 'الخطة' : 'المزيد' };
  const cur = name in PARENT ? PARENT[name] : items.some((n) => n.r === name) ? name : 'المزيد';
  $('nav').replaceChildren(...items.map((n) => h('a', { href: '#/' + n.r, 'aria-current': n.r === cur ? 'page' : null },
    icon(n.i, 24), h('span', null, n.t))));
  // أول مرة لهذا الحساب: صلاحية الخطط (مخزّنة في plans_api) ثم يُعاد رسم الشريط إن تغيّر
  const pid = S.profile?.id;
  if (pid && planNavFor !== pid) {
    planNavFor = pid; planNav = null;
    import('./plans_api.js').then((m) => m.planAccess()).then((A) => {
      if (planNavFor !== pid) return;
      if (A?.err) { planNavFor = null; return; } // فشل الشبكة: لا يُخزَّن، ويُعاد في التنقل التالي
      planNav = A;
      try { sessionStorage.setItem(PN_KEY, JSON.stringify({ id: pid, a: { on: !!A?.on, owner: !!A?.owner, review: !!A?.review, approve: !!A?.approve, browse: !!A?.browse } })); } catch { /* */ }
      if (!$('nav').hidden) drawNav(parse().name);
    }).catch(() => {});
  }
}

const $ = (id) => document.getElementById(id);
let navToken = 0;

function parse() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [name, qs] = raw.split('?');
  return { name: name || '', query: Object.fromEntries(new URLSearchParams(qs || '')) };
}
export const go = (route, q) => { location.hash = '#/' + route + (q ? '?' + new URLSearchParams(q) : ''); };

function chrome(on, page, name) {
  $('top').hidden = !on; $('nav').hidden = !on; if (!on) $('ctx').hidden = true;
  document.body.classList.toggle('nonav', !on);
  document.body.classList.toggle('on-home', on && name === '');
  document.body.classList.toggle('on-panel', on && name === 'لوحة-التحكم');
  drawNote();
  if (!on) { $('repfab')?.remove(); return; }
  $('title').textContent = page.title;
  $('who').textContent = S.profile?.full_name || '';
  const main = isMain(name, parse().query);
  $('back').hidden = main;
  // مبدّل السياق: في الرئيسية والحلقات وقائمة المعلمين (هي ما يتغير بالسياق)
  const ctxEl = $('ctx');
  if (name === '' || name === 'المعلمون' || name === 'الحلقات') drawCtxBar(ctxEl); else ctxEl.hidden = true;
  drawNav(name);
  drawStartBtn(name);
}
// زر «ابدأ من هنا» لمسؤول الشعبة (مع صفحات التجهيز)
const startOn = () => !!S.profile?.is_division_head && !!OPS().setup;
function drawStartBtn(name) {
  let b = $('starthere');
  if (!startOn()) { b?.remove(); return; }
  if (!b) {
    b = h('a', { id: 'starthere', class: 'starthere', href: '#/ابدأ', 'aria-label': 'ابدأ من هنا', title: 'ابدأ من هنا' }, icon('check', 18), h('span', null, 'ابدأ من هنا'));
    $('theme').before(b);
  }
  b.setAttribute('aria-current', name === 'ابدأ' ? 'page' : 'false');
}

let first = true;
// قياس الأداء الدائم (بلا بيانات شخصية): أول فتح للموقع من بداية التحميل، وكل صفحة من لحظة طلبها
function measure(page, t0) {
  if (page.public) return;
  const ms = Math.round(performance.now() - (first ? 0 : t0));
  const kind = first ? 'فتح الموقع' : 'صفحة'; const cold = first && !sessionStorage.getItem('tawjeeh.warm');
  const name = first ? (cold ? 'فتح الموقع (أول مرة)' : 'فتح الموقع') : page.title;
  first = false; try { sessionStorage.setItem('tawjeeh.warm', '1'); } catch { /* */ }
  rpc('rpc_perf_log', { p_page: name.slice(0, 40), p_kind: kind, p_ms: ms, p_cold: cold }).catch(() => {});
  idle(() => ['./teacher.js', './teachers.js', './wa.js', './exams_logic.js'].forEach((x) => import(x).catch(() => {})));
}
const idle = (f) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 1500));
// تحقق في الخلفية بعد الفتح من المحفوظ؛ إن تغيّر شيء تُعاد الصفحة
function revalidate(cached) {
  loadProfile().then(async (p) => {
    if (!p) throw new AuthError();
    const before = JSON.stringify(C.list);
    await loadContexts(true);
    if (JSON.stringify(p) !== cached || JSON.stringify(C.list) !== before) route();
  }).catch((e) => { if (e instanceof AuthError) { clearSession(); location.replace('#/دخول'); } });
}

async function route() {
  const t0 = performance.now();
  const token = ++navToken;
  const { name, query } = parse();
  const page = PAGES[name];
  const view = $('view');
  if (!page) { location.replace('#/'); return; }
  loadSession();
  if (!page.public && !S.session) { location.replace('#/دخول'); return; }
  if (page.public && S.session && name === 'دخول') { location.replace('#/'); return; }
  if (!page.public && !S.profile) {
    const cached = cachedProfile();
    if (cached) {
      // فتح فوري: من المحفوظ في الجهاز، ثم تحقق في الخلفية (إن تغيّر شيء يُعاد رسم الصفحة)
      try { resetContexts(true); await Promise.all([refs(), loadContexts()]); } catch { /* يُصحَّح بالتحقق */ }
      revalidate(cached);
    } else {
      try {
        await loadProfile();
        if (!S.profile) throw new AuthError();
        resetContexts();
        await Promise.all([refs(), loadContexts()]);
      } catch (e) { clearSession(); if (e instanceof AuthError || !S.profile) { location.replace('#/دخول'); return; } fail(e); return; }
    }
  }
  if (token !== navToken) return;
  if (S.profile?.must_change_password && name !== 'كلمة-المرور') { location.replace('#/كلمة-المرور'); return; }
  // وضع الصيانة: غير مسؤول الشعبة يرى رسالة التحديث
  if (!page.public && OPS().maint && !S.profile?.is_division_head && name !== 'كلمة-المرور') { maintenance(); return; }
  if (page.need && !page.need()) { location.replace('#/'); return; }
  // «ابدأ من هنا» أول ما يدخل مسؤول الشعبة (مرة في كل دخول؛ sessionStorage يُمسح عند الخروج)
  if (name === '' && startOn()) {
    let seen = true; try { seen = sessionStorage.getItem('tawjeeh.started') === '1'; sessionStorage.setItem('tawjeeh.started', '1'); } catch { /* */ }
    if (!seen) { location.replace('#/ابدأ'); return; }
  }
  chrome(!page.public && !(name === 'كلمة-المرور' && S.profile?.must_change_password), page, name);
  view.replaceChildren(h('p', { class: 'loading' }, 'جارٍ التحميل…'));
  window.scrollTo(0, 0);
  try {
    const m = await import(page.mod);
    if (token !== navToken) return;
    const root = h('div');
    const wait = h('p', { class: 'loading', role: 'status' }, 'جارٍ التحميل…');
    view.replaceChildren(root, wait);
    await m.render(root, { query, go, alive: () => token === navToken });
    wait.remove();
    opsExtras();
    if (token === navToken) view.focus({ preventScroll: true });
    measure(page, t0);
  } catch (e) {
    if (token !== navToken) return;
    if (e instanceof AuthError) { clearSession(); location.replace('#/دخول'); return; }
    // ملف صفحة لم يُحمَّل (غالباً صدرت نسخة جديدة) ← فحص الإصدار فوراً
    if (/dynamically imported module|module script failed|error loading dynamically/i.test(String(e?.message))) checkVersion({ force: true });
    view.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'err' }, safeMsg(e, 'تعذّر تحميل الصفحة')),
      h('button', { class: 'btn primary block', onclick: route }, 'إعادة المحاولة')));
  }
}

function maintenance() {
  chrome(false, PAGES[''], 'صيانة');
  $('view').replaceChildren(h('div', { class: 'login' },
    h('div', { class: 'top' }, h('div', { class: 'mark', html: svg('clock', 52) }), h('h1', null, 'الموقع تحت التحديث'), h('p', null, 'شعبة التوجيه')),
    h('div', { class: 'box' }, h('div', { class: 'in', style: 'text-align:center' },
    h('p', { style: 'font-size:1.05em;line-height:1.8' }, OPS().maint_msg || 'نعود قريباً بإذن الله.'),
    h('button', { class: 'btn primary block', type: 'button', style: 'margin-top:16px', onclick: async () => { S.profile = null; await loadProfile().catch(() => {}); route(); } }, 'إعادة المحاولة'),
    h('button', { class: 'btn ghost block', type: 'button', style: 'margin-top:8px', onclick: () => { clearSession(); location.replace('#/دخول'); } }, 'تسجيل الخروج')))));
}
// «بلاغ مشكلة» والتقاط الأخطاء: لا يُحمَّل شيء والمفتاح مطفأ
let errOn = false;
function opsExtras() {
  const o = OPS();
  let b = $('repfab');
  if (o.reports && !b) {
    b = h('button', { id: 'repfab', class: 'repfab', type: 'button', 'aria-label': 'بلاغ مشكلة', title: 'بلاغ مشكلة',
      onclick: () => import('./report.js').then((m) => m.open()).catch((e) => fail(e)) }, icon('alert', 20), h('span', null, 'بلاغ'));
    // الزر في الشريط العلوي بجانب زر الوضع
    $('theme').before(b);
  } else if (!o.reports && b) b.remove();
  if (o.errors && !errOn) { errOn = true; idle(() => import('./errcap.js').then((m) => m.start()).catch(() => {})); }
  // الأمر 1: الوحدة للمشغّل له فقط؛ والمطفأ مع زيارات باقية: تنبيه مرة
  const pid = S.profile?.person_id;
  if (o.offline && pid && offFor !== pid) { offFor = pid; idle(() => import('./offline_ui.js').then((m) => m.start({ go })).catch(() => { offFor = null; })); }
  else if (!o.offline && pid) { try { if (+localStorage.getItem('tawjeeh.oq.n') > 0 && !sessionStorage.getItem('tawjeeh.oq.off')) import('./off_stuck.js').catch(() => {}); } catch { /* */ } }
}
let offFor = null;
document.addEventListener('sessioncleared', () => { offFor = null; });

// شريط «الفلتر مفعّل» أُزيل (9ب)
function drawNote() { $('fnote').hidden = true; }
document.addEventListener('ctxchange', () => route());
// زر الوضع الليلي في الشريط العلوي
function drawTheme() {
  const dark = theme.get() === 'dark';
  $('theme').innerHTML = svg(dark ? 'sun' : 'moon', 22);
  $('theme').setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي');
  $('theme').setAttribute('title', dark ? 'الوضع النهاري' : 'الوضع الليلي');
}
$('theme').addEventListener('click', () => theme.toggle());
document.addEventListener('themechange', drawTheme);
drawTheme();
$('back').addEventListener('click', () => history.length > 1 ? history.back() : go(''));
window.addEventListener('hashchange', route);
route();
