// تسجيل عامل الخدمة وإزالته (الأمر 5، الجزء أ). لا يُحمَّل إلا حين my_profile.ops.sw، أو حين يوجد في الجهاز عامل خدمة يجب إزالته.
// - start(): فقط على الموقع المنشور (وسم رقم الإصدار)؛ محلياً بلا رقم لا يسجّل شيئاً. لا يرمي أبداً.
// - stop(): يلغي التسجيل ويحذف المخازن وقاعدة tawjeeh-sw والعلامات. لا يرمي أبداً.
// - لا يفعّل عاملاً جديداً في منتصف العمل: فقط إن canActivate() (لم يكتب المستخدم شيئاً، ولا إرسال جارٍ).
// العقد: design/دون_شبكة/02_عامل_الخدمة.md
const VALID = /^[0-9a-f]{7,40}$/;
const SW_DB = 'tawjeeh-sw';
const MARK_SW = 'tawjeeh.sw', MARK_BGS = 'tawjeeh.bgs';

// ===== كل النصوص الظاهرة في مكان واحد (لمراجعة خبير التواصل) =====
export const T = {
  updated: 'تحدّث الموقع. احفظ عملك ثم حدّث الصفحة.',
  reload: 'حدّث الصفحة',
  offline: 'أنت الآن دون شبكة. تعرض الصفحة ما حُفظ في جوالك، وتتحدث حين تعود الشبكة.',
};
// ===== الإعدادات (القيمة الفعلية من my_profile.ops.sw_cfg يمررها app.js) =====
export const CFG = { navTimeoutDefault: 3000, navMin: 1000, navMax: 10000, dbOpenMs: 4000, redropMs: 5000 };

// ===== منطق خالص (يُختبر في node) =====
export function clampNav(v) {
  const n = Number(v);
  if (v == null || v === '' || !Number.isFinite(n)) return CFG.navTimeoutDefault;
  return Math.min(CFG.navMax, Math.max(CFG.navMin, Math.round(n)));
}
// حكم الإشارة العامة: 'off' (404 أو stop أو remove) أو 'on' أو null (لا نعرف: خطأ شبكة أو خطأ خادم)
export function controlVerdict(status, text) {
  if (status === 404) return 'off';
  if (status !== 200) return null;
  const t = String(text ?? '').trim().toLowerCase();
  return t === 'stop' || t === 'remove' ? 'off' : 'on';
}
const myVersion = () => { try { return globalThis.document?.querySelector('meta[name="tawjeeh-version"]')?.content || ''; } catch { return ''; } };

// ===== قاعدة tawjeeh-sw (مخزن kv، مفاتيح خارجية) — تفتح وتُغلق مع كل عملية حتى لا تعطّل حذفها =====
function openKV() {
  return new Promise((res, rej) => {
    let r, done = false;
    const t = setTimeout(() => { done = true; rej(new Error('timeout')); }, CFG.dbOpenMs);
    try { r = globalThis.indexedDB.open(SW_DB, 1); } catch (e) { clearTimeout(t); rej(e); return; }
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
    r.onsuccess = () => {
      const db = r.result;
      if (done) { try { db.close(); } catch { /* */ } return; }
      clearTimeout(t); done = true;
      db.onversionchange = () => { try { db.close(); } catch { /* */ } };
      res(db);
    };
    r.onerror = () => { clearTimeout(t); done = true; rej(r.error); };
  });
}
async function kvTx(mode, f) {
  const db = await openKV();
  try {
    return await new Promise((res, rej) => {
      const tx = db.transaction('kv', mode);
      const rq = f(tx.objectStore('kv'));
      let out;
      if (rq) rq.onsuccess = () => { out = rq.result; };
      tx.oncomplete = () => res(out);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error || new Error('aborted'));
    });
  } finally { try { db.close(); } catch { /* */ } }
}
export const kvGet = (k) => kvTx('readonly', (os) => os.get(k));
export const kvSet = (k, v) => kvTx('readwrite', (os) => os.put(v, k)).then(() => v);
export const kvDel = (k) => kvTx('readwrite', (os) => os.delete(k)).then(() => undefined);
function deleteDb(name) {
  return new Promise((res) => {
    const t = setTimeout(() => res(false), CFG.dbOpenMs);
    try {
      const r = globalThis.indexedDB.deleteDatabase(name);
      r.onsuccess = () => { clearTimeout(t); res(true); };
      r.onerror = () => { clearTimeout(t); res(false); };
      r.onblocked = () => { clearTimeout(t); res(false); };
    } catch { clearTimeout(t); res(false); }
  });
}

// ===== الأشرطة =====
let canFn = () => false;
const can = () => { try { return !!canFn(); } catch { return false; } };
function updateBar() {
  const d = globalThis.document;
  if (!d || d.getElementById('swbar')) return;
  const b = d.createElement('div'); b.id = 'swbar'; b.className = 'verbar'; b.setAttribute('role', 'status');
  const s = d.createElement('span'); s.textContent = T.updated;
  const go = d.createElement('button'); go.type = 'button'; go.className = 'btn primary'; go.textContent = T.reload;
  go.onclick = () => { go.disabled = true; location.reload(); };
  b.append(s, go); d.body.append(b);
}
function offBar(show) {
  const d = globalThis.document; if (!d) return;
  let b = d.getElementById('swoff');
  if (!show) { b?.remove(); return; }
  if (b) return;
  b = d.createElement('div'); b.id = 'swoff'; b.className = 'note'; b.setAttribute('role', 'status'); b.style.margin = '8px 12px';
  b.textContent = T.offline;
  const v = d.getElementById('view'); if (v) v.before(b); else d.body.prepend(b);
}
const clearMarks = () => { try { localStorage.removeItem(MARK_SW); localStorage.removeItem(MARK_BGS); } catch { /* */ } };
// رسالة العامل: أزال نفسه ← نرد فوراً ثم نعيد التحميل إن لم يكتب المستخدم شيئاً، وإلا شريط «حدّث الصفحة»
function onMsg(e) {
  if (e?.data?.t !== 'sw-off') return;
  try { e.ports?.[0]?.postMessage({ t: 'ack' }); } catch { /* */ }
  clearMarks();
  if (can()) location.reload(); else updateBar();
}
let wired = false;
function wire(sw) {
  if (wired) return; wired = true;
  sw.addEventListener('message', onMsg);
  try { sw.startMessages?.(); } catch { /* */ }
  globalThis.addEventListener?.('offline', () => offBar(true));
  globalThis.addEventListener?.('online', () => offBar(false));
  if (globalThis.navigator?.onLine === false) offBar(true);
}
// عامل جديد ينتظر: يتفعّل فقط إن كان آمناً الآن (وتفعيله لا يعيد تحميل أي صفحة)
function trySkip(w) { if (w && w.state === 'installed' && can()) { try { w.postMessage({ t: 'skip' }); } catch { /* */ } } }
function watch(reg) {
  if (reg.waiting) trySkip(reg.waiting);
  reg.addEventListener?.('updatefound', () => {
    const w = reg.installing; if (!w) return;
    w.addEventListener?.('statechange', () => { if (w.state === 'installed') trySkip(w); });
  });
}
async function controlNow() {
  try {
    const r = await fetch('sw-control.txt', { cache: 'no-store' });
    return controlVerdict(r.status, r.status === 200 ? await r.text() : '');
  } catch { return null; }
}

// ===== الواجهة =====
export async function start({ navTimeoutMs, canActivate, isOn } = {}) {
  // isOn: حالة المفتاح لهذا الشخص الآن (من الملف الشخصي الأحدث)؛ تُعاد قراءتها قبل التسجيل وبعده، فلا تسجيل بعد إطفاء أو إخراج من النطاق مهما كان التوقيت
  const on = () => !stopped && (typeof isOn !== 'function' || !!isOn());
  try {
    const sw = globalThis.navigator?.serviceWorker;
    if (!sw || !VALID.test(myVersion()) || !on()) return false;   // أُزيل في هذا التحميل للصفحة: لا تسجيل بعده
    if (typeof canActivate === 'function') canFn = canActivate;
    wire(sw);
    // الإشارة العامة موقوفة: لا تسجيل (لا تحميل للملفات ثم إزالة)، ويُزال ما في الجهاز
    if ((await controlNow()) === 'off') { await stop({ final: false }); return false; }
    if (!on()) return false;
    await kvSet('cfg', { nav_timeout_ms: clampNav(navTimeoutMs) }).catch(() => {});
    const reg = await sw.register('sw.js', { scope: './', updateViaCache: 'none' });
    if (!on()) { try { await reg.unregister(); } catch { /* */ } return false; }   // أُطفئ أثناء التسجيل
    try { localStorage.setItem(MARK_SW, '1'); } catch { /* */ }
    try { const u = reg.update(); u?.catch?.(() => {}); } catch { /* */ }
    watch(reg);
    try { (reg.active || sw.controller)?.postMessage({ t: 'check' }); } catch { /* */ }
    return true;
  } catch { return false; }
}

const dropCaches = async () => { try { if (globalThis.caches) for (const k of await caches.keys()) if (k.startsWith('tawjeeh-')) await caches.delete(k); } catch { /* */ } };
// رسالة «توقف عن الكتابة» بانتظار الرد حتى ثانية واحدة
function tellDie(w) {
  return new Promise((res) => {
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    try { const ch = new MessageChannel(); ch.port1.onmessage = fin; w.postMessage({ t: 'die' }, [ch.port2]); } catch { fin(); }
    setTimeout(fin, 1000);
  });
}
let stopped = false;
// final: إزالة بإطفاء المفتاح (من app.js) ← لا تسجيل بعدها في هذا التحميل للصفحة؛ والإزالة الداخلية حين تقول الإشارة «توقف» لا تمنع تسجيلاً لاحقاً إن عادت «on»
export async function stop({ final = true } = {}) {
  if (final) stopped = true;
  try {
    const sw = globalThis.navigator?.serviceWorker;
    if (sw?.getRegistrations) {
      const root = new URL('./', location.href).href;
      for (const r of await sw.getRegistrations()) if (r.scope === root) {
        // أولاً: كل عامل (نشط أو منتظر أو قيد التثبيت) يتوقف عن الكتابة في المخازن، ثم يُلغى التسجيل
        await Promise.all([r.active, r.waiting, r.installing].filter(Boolean).map((w) => tellDie(w)));
        try { await r.unregister(); } catch { /* */ }
      }
    }
  } catch { /* */ }
  await dropCaches();
  // العامل القديم يبقى حاكماً لهذه الصفحة حتى تُغلق: حذف ثانٍ بعد قليل لأي مخزن كُتب أثناء الإزالة
  try { await deleteDb(SW_DB); } catch { /* */ }
  // العلامة تُزال بعد الحذف الثاني فقط: إن أُغلقت الصفحة قبله تبقى، فيُعاد التنظيف في الفتح التالي
  await new Promise((res) => setTimeout(res, CFG.redropMs));
  await dropCaches();
  clearMarks();
}
