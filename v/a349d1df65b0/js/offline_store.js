// العمل دون شبكة (الأمر 1، الجزء أ): التخزين في الجوال (IndexedDB) بلا مكتبات.
// قاعدة tawjeeh-offline الإصدار 1: queue (الطابور، مفتاحه id، وفهرس person_id)، cache (بيانات التعبئة، مفتاحه key)، meta (مفاتيح خارجية).
// القاعدة: لا يُعدّ السجل محفوظاً إلا بعد اكتمال المعاملة (oncomplete)، لا بعد نجاح الطلب وحده.
// memoryStore() بالواجهة نفسها للاختبار في node.

const DB_NAME = 'tawjeeh-offline', DB_VER = 1;
const PROBE_KEY = '__probe', PERSIST_KEY = 'persist_asked';

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = (tx) => new Promise((res, rej) => {
  tx.oncomplete = () => res();
  tx.onerror = () => rej(tx.error);
  tx.onabort = () => rej(tx.error || Object.assign(new Error('aborted'), { name: 'AbortError' }));
});

let dbp = null;
function openDB(timeoutMs = 4000) {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    let r;
    try { r = indexedDB.open(DB_NAME, DB_VER); } catch (e) { rej(e); return; }   // سفاري الخفي القديم يرمي هنا
    // بعض المتصفحات تعلّق الفتح بلا خطأ (خفي): لا ننتظر للأبد
    const t = setTimeout(() => rej(Object.assign(new Error('timeout'), { name: 'TimeoutError' })), timeoutMs);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'id' }).createIndex('person_id', 'person_id', { unique: false });
      if (!db.objectStoreNames.contains('cache')) db.createObjectStore('cache', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    r.onsuccess = () => {
      clearTimeout(t);
      const db = r.result;
      db.onversionchange = () => { db.close(); dbp = null; };   // إصدار أحدث في تبويب آخر: نغلق ليكمل
      db.onclose = () => { dbp = null; };
      res(db);
    };
    r.onerror = () => { clearTimeout(t); rej(r.error); };
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}

// قراءة وتعديل في معاملة واحدة readwrite: fn(الحالي) يعيد الجديد، أو undefined = لا تغيير. يُحلّ بعد oncomplete بالقيمة النهائية.
async function rmw(name, key, fn, outOfLine) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(name, 'readwrite', txOpts(name, 'readwrite'));
    const os = tx.objectStore(name);
    let out, err = null;
    const g = os.get(key);
    g.onsuccess = () => {
      try {
        const cur = g.result;
        const nx = fn(cur);
        if (nx === undefined) out = cur;
        else { if (outOfLine) os.put(nx, key); else os.put(nx); out = nx; }
      } catch (e) { err = e; try { tx.abort(); } catch { /* */ } }
    };
    tx.oncomplete = () => res(out);
    tx.onerror = () => rej(err || tx.error);
    tx.onabort = () => rej(err || tx.error || Object.assign(new Error('aborted'), { name: 'AbortError' }));
  });
}
// كتابة الطابور «ثابتة» (strict): لا تُعدّ الزيارة محفوظة حتى تُكتب على القرص فعلاً (الافتراضي في Chrome مخفّف)
const txOpts = (name, mode) => (name === 'queue' && mode === 'readwrite' ? { durability: 'strict' } : undefined);
async function one(name, mode, f) {
  const db = await openDB();
  const tx = db.transaction(name, mode, txOpts(name, mode));
  const r = f(tx.objectStore(name));
  const [v] = await Promise.all([r ? req(r) : undefined, done(tx)]);
  return v;
}

function whyOf(e) {
  const n = e?.name || '', m = String(e?.message || '');
  if (n === 'QuotaExceededError' || /quota/i.test(m)) return 'full';
  if (n === 'SecurityError' || n === 'NotAllowedError') return 'denied';
  if (['InvalidStateError', 'UnknownError', 'InvalidAccessError', 'TimeoutError', 'NotFoundError'].includes(n)) return 'private';
  return 'unsupported';
}

// فحص فعلي: فتح وكتابة وقراءة وحذف سجل اختبار في meta (وجود indexedDB وحده لا يكفي)
export async function probeStorage({ timeoutMs = 4000 } = {}) {
  if (typeof indexedDB === 'undefined' || !indexedDB) return { ok: false, why: 'unsupported' };
  try {
    await openDB(timeoutMs);
    const v = { at: Date.now(), r: Math.random() };
    await one('meta', 'readwrite', (os) => os.put(v, PROBE_KEY));
    const back = await one('meta', 'readonly', (os) => os.get(PROBE_KEY));
    await one('meta', 'readwrite', (os) => os.delete(PROBE_KEY));
    if (!back || back.r !== v.r) return { ok: false, why: 'private' };
    return { ok: true };
  } catch (e) { return { ok: false, why: whyOf(e) }; }
}

// طلب التخزين الدائم مرة واحدة (يُحفظ أنه طُلب)؛ لا يرمي أبداً
export async function requestPersist() {
  try {
    const st = globalThis.navigator?.storage;
    if (!st?.persist) return false;
    const asked = await one('meta', 'readonly', (os) => os.get(PERSIST_KEY)).catch(() => null);
    if (asked) return st.persisted ? await st.persisted() : !!asked.granted;
    const granted = await st.persist();
    await one('meta', 'readwrite', (os) => os.put({ at: Date.now(), granted: !!granted }, PERSIST_KEY)).catch(() => {});
    return !!granted;
  } catch { return false; }
}

export async function openStore() {
  await openDB();
  return {
    put: (item) => one('queue', 'readwrite', (os) => os.put(item)).then(() => item),
    get: (id) => one('queue', 'readonly', (os) => os.get(id)),
    all: () => one('queue', 'readonly', (os) => os.getAll()),
    byPerson: (pid) => one('queue', 'readonly', (os) => os.index('person_id').getAll(pid)),
    update: (id, fn) => rmw('queue', id, fn, false),
    remove: (id) => one('queue', 'readwrite', (os) => os.delete(id)).then(() => undefined),
    meta: {
      get: (k) => one('meta', 'readonly', (os) => os.get(k)),
      set: (k, v) => one('meta', 'readwrite', (os) => os.put(v, k)).then(() => v),
      update: (k, fn) => rmw('meta', k, fn, true),
      del: (k) => one('meta', 'readwrite', (os) => os.delete(k)).then(() => undefined),
    },
    cacheGet: (key) => one('cache', 'readonly', (os) => os.get(key)).then((r) => (r ? r.value : undefined)),
    cachePut: (key, value) => one('cache', 'readwrite', (os) => os.put({ key, value })).then(() => value),
    cacheDelete: (key) => one('cache', 'readwrite', (os) => os.delete(key)).then(() => undefined),
    cacheAll: () => one('cache', 'readonly', (os) => os.getAll()),
    cacheClear: () => one('cache', 'readwrite', (os) => os.clear()).then(() => undefined),
  };
}

// مخزن في الذاكرة بالواجهة نفسها (للاختبار في node). كل قراءة وكتابة نسخة مستقلة كما في IndexedDB،
// والقراءة والتعديل في update بلا await بينهما، فهي ذرّية كمعاملة readwrite.
export function memoryStore() {
  const Q = new Map(), C = new Map(), M = new Map();
  const cp = (v) => (v === undefined ? undefined : structuredClone(v));
  const tick = () => Promise.resolve();
  const upd = async (map, key, fn, isQueue) => {
    await tick();
    const cur = cp(map.get(key));
    const nx = fn(cur);
    if (nx === undefined) return cur;
    if (isQueue && nx.id !== key) throw new Error('لا يجوز تغيير معرّف السجل');
    map.set(key, cp(nx));
    return cp(nx);
  };
  return {
    async put(item) { await tick(); if (!item || item.id == null) throw new Error('سجل بلا معرّف'); Q.set(item.id, cp(item)); return item; },
    async get(id) { await tick(); return cp(Q.get(id)); },
    async all() { await tick(); return [...Q.values()].map(cp); },
    async byPerson(pid) { await tick(); return [...Q.values()].filter((x) => x.person_id === pid).map(cp); },
    update: (id, fn) => upd(Q, id, fn, true),
    async remove(id) { await tick(); Q.delete(id); },
    meta: {
      async get(k) { await tick(); return cp(M.get(k)); },
      async set(k, v) { await tick(); M.set(k, cp(v)); return v; },
      update: (k, fn) => upd(M, k, fn, false),
      async del(k) { await tick(); M.delete(k); },
    },
    async cacheGet(key) { await tick(); return cp(C.get(key)); },
    async cachePut(key, value) { await tick(); C.set(key, cp(value)); return value; },
    async cacheDelete(key) { await tick(); C.delete(key); },
    async cacheAll() { await tick(); return [...C.entries()].map(([key, value]) => ({ key, value: cp(value) })); },
    async cacheClear() { await tick(); C.clear(); },
  };
}
