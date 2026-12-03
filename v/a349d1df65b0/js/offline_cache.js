// العمل دون شبكة (الأمر 1، الجزء أ): بيانات التعبئة في الجوال (نموذج الزيارة وقائمة معلمي الرئيسية).
// أقل الحقول (قائمة بيضاء)، مربوطة بصاحبها في المفتاح نفسه، وبعمر أقصى. المحفوظ يُستعمل فقط عند انقطاع الشبكة.
import { isNetworkError } from './offline_logic.js';

const DAY = 864e5;
export const cacheKey = (personId, key) => `${personId}|${key}`;

// يجرب الشبكة أولاً؛ عند انقطاعها فقط يعيد المحفوظ لنفس الشخص إن كان أحدث من maxAgeDays. غير ذلك يرمي الخطأ الأصلي.
export async function cachedCall({ store, key, personId, maxAgeDays, fetcher, pick = (x) => x, isNetErr = isNetworkError, now = Date.now }) {
  const ok = !!store && personId != null && personId !== '' && key != null && key !== '';
  const k = ok ? cacheKey(personId, key) : null;
  let data;
  try { data = await fetcher(); } catch (err) {
    if (!ok || !isNetErr(err)) throw err;
    let c;
    try { c = await store.cacheGet(k); } catch { throw err; }
    const age = c ? now() - Number(c.at) : Infinity;
    if (c && c.person_id === personId && age >= 0 && age < Number(maxAgeDays) * DAY) return { data: c.data, cached: true, at: c.at };
    if (c && age >= Number(maxAgeDays) * DAY) store.cacheDelete(k).catch(() => {});   // القديم لا يبقى في الجوال
    throw err;
  }
  // الحفظ لا يعطّل العمل بالشبكة (تخزين ممتلئ أو غير متاح ← نتجاهل)
  if (ok) { try { await store.cachePut(k, { at: now(), person_id: personId, data: pick(data) }); } catch { /* */ } }
  return { data, cached: false };
}

// تنظيف بيانات التعبئة: يمسح ما ليس للداخل الآن وما تجاوز العمر الأقصى (يُستدعى عند البدء)
export async function purgeCache({ store, personId, maxAgeDays, now = Date.now }) {
  if (!store?.cacheAll) return 0;
  let n = 0;
  for (const { key, value } of await store.cacheAll()) {
    const age = now() - Number(value?.at);
    if (value?.person_id !== personId || !String(key).startsWith(`${personId}|`) || !(age >= 0 && age < Number(maxAgeDays) * DAY)) { await store.cacheDelete(key); n++; }
  }
  return n;
}

const own = (o, keys) => { const r = {}; for (const k of keys) if (o && o[k] !== undefined) r[k] = o[k]; return r; };

// نموذج الزيارة (rpc_visit_form / rpc_trial_visit_form): today يُستبعد (عدّاد اليوم يتغير)، وأي حقل خارج القائمة
export const VISIT_FORM_KEYS = ['halaqa', 'form', 'axes', 'levels', 'types', 'limits', 'recording_on', 'simple', 'item_help', 'helps', 'can_exams'];
export function pickVisitForm(F) {
  if (!F || typeof F !== 'object') return null;
  return { teacher: F.teacher ? own(F.teacher, ['id', 'name']) : null, ...own(F, VISIT_FORM_KEYS) };
}
// عند العرض من المحفوظ: عدّاد اليوم مجهول، ويوم الحدود (أقرب موعد للزيارة القادمة) = يوم الجوال
export function restoreVisitForm(F, day) {
  if (!F) return null;
  return { ...F, cached: true, today: { done: null, cap: null, mode: null, date: day }, limits: { ...(F.limits || {}), today: day } };
}

// قائمة معلمي الرئيسية (rpc_supervisor_home): ما تستعمله sup_home.js وبطاقة المعلم في tlist.js فقط
// (عدّاد اليوم، و«حلقاتي»، و«زياراتي القادمة» لا تُحفظ؛ واسم الموجه في الحلقة لا يُعرض في الرئيسية فلا يُحفظ)
const ROW_KEYS = ['id', 'name', 'code', 'visits', 'days', 'stale', 'low', 'avg', 'used'];
const HALAQA_KEYS = ['number', 'period', 'type', 'mine', 'department'];
export function pickHome(d) {
  const rows = (d?.list?.rows || []).map((r) => ({ ...own(r, ROW_KEYS), halaqat: (r.halaqat || []).map((x) => own(x, HALAQA_KEYS)) }));
  return { list: { total: Number(d?.list?.total ?? rows.length) || 0, rows } };
}
