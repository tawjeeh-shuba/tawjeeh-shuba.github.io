// تسريع أول فتح (الأمر 5، الجزء ب): نسخة نصية منظَّفة من الرئيسية تُرسم فوراً عند الفتح التالي، غير قابلة للضغط، حتى تحلّ محلها الرئيسية الحقيقية.
// - معزولة بمعرّف صاحب الجلسة (sub): لا تُعرض نسخة حساب لحساب آخر، وتُمسح عند الخروج (sessioncleared).
// - المحفوظ HTML منظَّف فقط: بلا سكربت ولا معالجات أحداث ولا حقول ولا روابط خارجية ولا ما عليه data-nosnap.
// - لا يرمي أبداً. لا يُحمَّل إلا حين my_profile.ops.home_snap.
// العقد: design/دون_شبكة/02_عامل_الخدمة.md (القسم 5)
const DB = 'tawjeeh-home', STORE = 'snap', MARK = 'tawjeeh.hs';

// ===== كل النصوص الظاهرة في مكان واحد (لمراجعة خبير التواصل) =====
export const T = {
  status: (when) => `آخر نسخة محفوظة في جوالك (آخر تحديث: ${when}). جارٍ التحديث…`,
};
// ===== الإعدادات (max_age_hours الفعلي من my_profile.ops.home_snap_cfg يمرره app.js) =====
export const CFG = { maxAgeHours: 72, maxKb: 300, futureSkewMs: 10 * 60000, dbOpenMs: 4000 };

// ===== التنظيف (منطق خالص على شجرة DOM؛ يُختبر بشجرة مزيفة في node) =====
const DROP_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'template', 'input', 'textarea', 'select', 'noscript', 'foreignobject', 'base', 'frame', 'frameset', 'audio', 'video', 'source', 'track', 'portal', 'form', 'animate', 'set', 'animatemotion', 'animatetransform']);
const DROP_ATTRS = new Set(['id', 'name', 'form', 'srcset', 'action', 'formaction', 'autofocus', 'ping', 'background', 'poster', 'data-tawjeeh-snap']);
const tagOf = (el) => String(el?.tagName || '').toLowerCase();
function cleanAttrs(el) {
  for (const a of [...(el.attributes || [])]) {
    const n = String(a.name || '').toLowerCase();
    const v = String(a.value ?? '').trim();
    if (n.startsWith('on') || DROP_ATTRS.has(n)) el.removeAttribute(a.name);
    else if (n === 'href' || n.endsWith(':href')) { if (!v.startsWith('#')) el.removeAttribute(a.name); }
    else if (n === 'src') { if (!v.toLowerCase().startsWith('data:image/')) el.removeAttribute(a.name); }
    // style: يبقى فقط إن كان بسيطاً (لا شرطة مائلة عكسية للهروب، ولا url ولا image ولا expression ولا @) — ملاحظة فحص الأمن
    else if (n === 'style' && (/[\\@<>]/.test(v) || /url|image|expression|import|behavio/i.test(v.replace(/\s+/g, '')))) el.removeAttribute(a.name);
  }
}
// يحذف العناصر الممنوعة وكل خاصية خطرة من الجذر ومن تحته (الجذر نفسه لا يُحذف). يعيد الجذر.
export function clean(root) {
  if (!root) return root;
  const walk = (el) => {
    for (const c of [...(el.children || [])]) {
      if (DROP_TAGS.has(tagOf(c)) || (typeof c.hasAttribute === 'function' && c.hasAttribute('data-nosnap'))) { c.remove(); continue; }
      cleanAttrs(c);
      walk(c);
    }
  };
  cleanAttrs(root);
  walk(root);
  return root;
}
export const sizeOf = (s) => { try { return new TextEncoder().encode(String(s)).length; } catch { return String(s).length * 3; } };
export function isFresh(rec, maxAgeHours, now = Date.now()) {
  if (!rec || typeof rec.html !== 'string' || !Number.isFinite(Number(rec.at))) return false;
  const age = now - Number(rec.at);
  const max = (Number.isFinite(Number(maxAgeHours)) && Number(maxAgeHours) > 0 ? Number(maxAgeHours) : CFG.maxAgeHours) * 3600e3;
  return age < max && age > -CFG.futureSkewMs;
}
export function whenText(at) {
  try { return new Intl.DateTimeFormat('ar-SA-u-nu-latn', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(at)); } catch { return ''; }
}

// ===== IndexedDB (تفتح وتُغلق مع كل عملية) =====
function openDB() {
  return new Promise((res, rej) => {
    let r, done = false;
    const t = setTimeout(() => { done = true; rej(new Error('timeout')); }, CFG.dbOpenMs);
    try { r = globalThis.indexedDB.open(DB, 1); } catch (e) { clearTimeout(t); rej(e); return; }
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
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
async function tx(mode, f) {
  const db = await openDB();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode);
      const rq = f(t.objectStore(STORE));
      let out;
      if (rq) rq.onsuccess = () => { out = rq.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('aborted'));
    });
  } finally { try { db.close(); } catch { /* */ } }
}
const hasMark = () => { try { return localStorage.getItem(MARK) === '1'; } catch { return false; } };

// ===== الواجهة =====
// يرسم آخر نسخة لصاحب الجلسة إن كانت أحدث من الحد. يعيد true إن رسم.
export async function show(view, { sub, maxAgeHours } = {}) {
  try {
    if (!view || !sub || !hasMark()) return false;   // بلا علامة: لم يُحفظ شيء في هذا الجهاز، فلا نفتح القاعدة (ولا ننشئها)
    const rec = await tx('readonly', (os) => os.get(String(sub)));
    if (!rec || rec.sub !== String(sub) || !isFresh(rec, maxAgeHours)) return false;
    const d = globalThis.document;
    // تحليل في مستند خامل (لا تحميل ولا تنفيذ) ثم تنظيف مرة أخرى قبل الإدراج: لا نثق بما في التخزين
    const doc = d.implementation.createHTMLDocument('');
    const box = doc.createElement('div');
    box.innerHTML = rec.html;
    clean(box);
    const line = d.createElement('p');
    line.className = 'muted small'; line.setAttribute('role', 'status'); line.setAttribute('data-nosnap', '');
    line.textContent = T.status(whenText(rec.at));
    const wrap = d.createElement('div');
    wrap.setAttribute('inert', ''); wrap.inert = true; wrap.setAttribute('aria-hidden', 'true'); wrap.setAttribute('data-nosnap', '');
    wrap.setAttribute('data-tawjeeh-snap', '');
    wrap.append(...[...box.childNodes].map((n) => d.importNode(n, true)));
    view.replaceChildren(line, wrap);
    return true;
  } catch { return false; }
}

// يحفظ نسخة منظَّفة من محتوى view لصاحب الجلسة (ويمحو نسخ أي حساب آخر في الجهاز). يعيد true إن حفظ.
export async function save(view, { sub, maxKb } = {}) {
  try {
    if (!view || !sub || typeof view.cloneNode !== 'function') return false;
    const copy = clean(view.cloneNode(true));
    const html = String(copy.innerHTML || '').trim();
    const lim = (Number(maxKb) > 0 ? Number(maxKb) : CFG.maxKb) * 1024;
    if (!html || sizeOf(html) > lim) return false;
    const rec = { sub: String(sub), html, at: Date.now() };
    await tx('readwrite', (os) => { os.clear(); return os.put(rec, rec.sub); });
    try { localStorage.setItem(MARK, '1'); } catch { /* */ }
    return true;
  } catch { return false; }
}

// العلامة تُزال بعد طلب الحذف (فإن فحصها clearSession بعد حدث الخروج وجدها فحذف هو أيضاً؛ الحذف مرتين لا يضر)
export async function clearAll() {
  try {
    await new Promise((res) => {
      const t = setTimeout(() => res(false), CFG.dbOpenMs);
      const r = globalThis.indexedDB.deleteDatabase(DB);
      r.onsuccess = r.onerror = r.onblocked = () => { clearTimeout(t); res(true); };
    });
  } catch { /* */ }
  try { localStorage.removeItem(MARK); } catch { /* */ }
}

// الخروج: لا تبقى نسخة أحد في الجهاز
try { globalThis.document?.addEventListener?.('sessioncleared', () => { clearAll(); }); } catch { /* */ }
