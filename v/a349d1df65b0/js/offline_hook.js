// الأمر 1 (العمل دون شبكة، الجزء أ): وصل الميزة بصفحات الزيارة والرئيسية.
// لا يُحمَّل هذا الملف إلا حين S.profile.ops.offline (المفتاح مشغّل لهذا الشخص)؛ والمفتاح مطفأ تبقى الصفحات على كودها القائم حرفاً.
import { S, h, AuthError, askForm, fail } from './core.js';
import { isNetworkError } from './offline_logic.js';

// خطأ شبكة فقط (لا انتهاء جلسة ولا رفض من الخادم): عندها نستعمل المحفوظ في الجوال.
// يشمل الخطأ الخام من المتصفح («Failed to fetch» / «Load failed») حين يتعذّر تجديد الجلسة دون شبكة بعد انتهاء رمزها
export const isNetErr = (e) => !(e instanceof AuthError) && isNetworkError(e);
const cfg = () => S.profile?.ops?.offline_cfg || {};
const pid = () => S.profile?.person_id;
// يوم الجوال المحلي (YYYY-MM-DD)
export const localDay = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
let storeP = null;
const store = () => (storeP ||= import('./offline_store.js').then((m) => m.openStore()).catch((e) => { storeP = null; throw e; }));

// نموذج الزيارة: من الخادم ويُحفظ في الجوال بأقل الحقول؛ وعند انقطاع الشبكة من آخر نسخة محفوظة لهذا الشخص (بعمر أقصى من الإعداد)
export async function loadForm({ trial, tid, hn, fetcher }) {
  if (trial) return fetcher();   // الزيارة التجريبية معزولة: لا تُحفظ في الجوال ولا تدخل الطابور (الأمر 3.9.3)
  let st;
  try { st = await store(); } catch { return fetcher(); }
  const { cachedCall, pickVisitForm } = await import('./offline_cache.js');
  const r = await cachedCall({ store: st, key: `form|${trial ? 't' : 'v'}|${tid}|${hn}`, personId: pid(), maxAgeDays: cfg().cache_days ?? 3, fetcher, pick: pickVisitForm, isNetErr });
  if (!r.cached) return r.data;
  // النسخة المحفوظة بلا «زياراتي اليوم» (تتغير)؛ الحد اليومي يتحقق منه الخادم عند الإرسال بيوم الزيارة
  return { ...r.data, offline_cached: r.at, today: { done: '—', cap: null, mode: null }, limits: { ...(r.data.limits || {}), today: localDay() } };
}

// سطر يوضح أن الصفحة من نسخة محفوظة (يظهر فقط حين انقطعت الشبكة)
export function cachedNote(F) {
  const t = new Date(F.offline_cached).toLocaleString('ar-SA-u-nu-latn', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  return h('div', { class: 'note offline-cached', role: 'status' },
    `أنت الآن دون شبكة، وهذه بيانات محفوظة في جوالك (آخر تحديث: ${t}). أكمل الزيارة واحفظها، وستُرسل وحدها عند عودة الشبكة.`);
}

// الحفظ: في الجوال أولاً ثم الإرسال. يعيد { done: 'sent', r } أو 'local' (حُفظت في الجوال وعُرضت ورقتها) أو 'stay' (يبقى في الصفحة) أو 'direct' (الحفظ المباشر القائم)
export async function save({ p, trial, view, plan, go, types }) {
  // الزيارة التجريبية معزولة: لا تدخل الطابور الحقيقي (الأمر 3.9.3)، فتُحفظ مباشرة كما اليوم
  if (trial) return { done: 'direct' };
  // حدود المدة يفحصها الجوال قبل الحفظ (برسالة الخادم نفسها)، فلا تُحفظ زيارة سيرفضها الخادم حتماً ويضيع على الموجه تصحيحها
  const ty = (types || []).find((x) => x.code === p.visit_type);
  const dm = Number(p.duration_minutes);
  if (ty && Number.isFinite(dm) && (dm < Number(ty.min) || dm > Number(ty.max))) {
    fail(new Error(`مدة الزيارة «${ty.name}» من ${ty.min} إلى ${ty.max} دقيقة`));
    return { done: 'stay' };
  }
  // خطة علاج الاختبارات فيها طلاب فلا تُحفظ في الجوال (تُستبعد من الحمولة المحفوظة)
  const ui = await import('./offline_ui.js');
  let o = await ui.saveVisit({ p: { ...p, owner: pid() }, kind: 'visit', view: { ...view, date: localDay(), exam_plan_lost: !!plan } });
  if (o.mode === 'direct') return { done: 'direct' };
  while (o.state === 'review' && o.item?.reason_code === 'cap_reason') {
    const v = await askForm({ title: 'تجاوز الحد اليومي', intro: o.item.reason_text || 'بلغت زياراتك الحد اليومي. اكتب سبب الزيارة الإضافية لتحفظها.',
      fields: [{ name: 'reason', label: 'سبب التجاوز', area: true, required: true }], ok: 'احفظ مع السبب' });
    if (!v) return { done: 'stay' };   // تبقى في «زياراتي المحفوظة» بحالة «تحتاج مراجعة»، ولا تُحذف
    o = await ui.resendWithReason(o.item.id, v.reason);
  }
  if (o.state === 'sent') return { done: 'sent', r: o.r };
  // وصلت للخادم وتنتظر قبول مسؤول الشعبة (أقدم من أقصى عمر، أو ساعة الجوال) ← مثل المحفوظة: ورقة الحالة
  if (o.state === 'review' && !['late_pending', 'clock'].includes(o.item?.reason_code)) {
    fail(new Error(o.item?.reason_text || 'زيارتك محفوظة وتحتاج مراجعة. تجد التفاصيل في «زياراتي المحفوظة».'));
    return { done: 'stay' };
  }
  ui.savedLocalSheet(o.item, { go });
  return { done: 'local' };
}

// قائمة معلمي الرئيسية: من الخادم وتُحفظ؛ وعند الانقطاع من المحفوظ (للصفحة الأولى بلا بحث فقط)
export async function home(args, fetcher) {
  if (args.p_q || args.p_offset) return fetcher();
  let st;
  try { st = await store(); } catch { return fetcher(); }
  const { cachedCall, pickHome } = await import('./offline_cache.js');
  const r = await cachedCall({ store: st, key: `home|${args.p_period || ''}|${args.p_department || ''}|${args.p_sort || ''}`, personId: pid(), maxAgeDays: cfg().cache_days ?? 3, fetcher, pick: pickHome, isNetErr });
  return r.cached ? { ...r.data, offline_cached: r.at } : r.data;
}

// تجهيز نماذج الزيارة مسبقاً لأول معلمي الرئيسية (في وقت الفراغ، واحداً بعد واحد، وما حُفظ خلال 12 ساعة لا يُعاد)
export async function prefetchForms(rows, period, rpc) {
  const max = Number(cfg().prefetch_max ?? 10);
  if (!(max > 0) || !Array.isArray(rows)) return;
  await new Promise((res) => setTimeout(res, 2500));   // بعد أن تكمل الرئيسية طلباتها
  let st;
  try { st = await store(); } catch { return; }
  const { pickVisitForm, cacheKey } = await import('./offline_cache.js');
  const pairs = [];
  for (const r of rows) for (const x of (r.halaqat || []).filter((y) => !period || y.period === period)) if (pairs.length < max) pairs.push([r.id, x.number]);
  for (const [tid, hn] of pairs) {
    if (!navigator.onLine || pid() == null) return;
    const key = cacheKey(pid(), `form|v|${tid}|${hn}`);   // المفتاح والشكل نفسهما في cachedCall
    try {
      const c = await st.cacheGet(key);
      if (c && Date.now() - c.at < 12 * 3600 * 1000) continue;
      const F = await rpc('rpc_visit_form', { p_teacher: tid, p_halaqa: hn });
      await st.cachePut(key, { at: Date.now(), person_id: pid(), data: pickVisitForm(F) });
    } catch { return; }   // أي فشل يوقف التجهيز بصمت (ليس ضرورياً)
    await new Promise((res) => setTimeout(res, 300));
  }
}
