// عامل الخدمة (الأمر 5، الجزء أ): يفتح الموقع من الجوال دون شبكة، ويرسل الزيارات المحفوظة في الخلفية (الجزء ج).
// سكربت عادي (بلا import ولا export). يُنشر في جذر الموقع؛ سكربت البناء يستبدل سطر BUILD بقائمة ملفات الإصدار.
// العقد الملزم: design/دون_شبكة/02_عامل_الخدمة.md
// قواعد لا تُخالَف:
//  - الصفحة نفسها من الشبكة أولاً (المحفوظ فقط إن لم ترد الشبكة خلال المهلة)، ولا تُحفظ إلا برقم إصدار هذا العامل.
//  - لا يعترض: غير GET، ولا عنواناً خارج الموقع (خادم القاعدة كله)، ولا طلباً فيه Authorization، ولا ملفات التحكم الأربعة.
//  - لا يجدّد الجلسة أبداً، ولا يطلب أي مسار /auth/، ولا يكتب في طابور الزيارات (tawjeeh-offline) أبداً.
//  - إشارة sw-control.txt: 404 أو stop أو remove ← يزيل نفسه ومحفوظاته. خطأ الشبكة ليس 404.
'use strict';
const BUILD = {"v":"9cbe71cd6b11","files":[["v/9cbe71cd6b11/config.js","4c16-d564-f27e-3aba"],["v/9cbe71cd6b11/fonts/OFL.txt","1c32-ddc3-fc6e-fd16"],["v/9cbe71cd6b11/fonts/plex-arabic-400.woff2","6010-e7fd-0dce-5d52"],["v/9cbe71cd6b11/fonts/plex-arabic-600.woff2","1673-4a5a-db27-b0f3"],["v/9cbe71cd6b11/fonts/plex-arabic-700.woff2","04c7-30b4-2927-31cc"],["v/9cbe71cd6b11/fonts/plex-latin-400.woff2","9ed8-dcb0-2e6c-7246"],["v/9cbe71cd6b11/fonts/plex-latin-600.woff2","63f4-7572-71e4-03f7"],["v/9cbe71cd6b11/fonts/plex-latin-700.woff2","ae2d-59f9-1ecf-9f7e"],["v/9cbe71cd6b11/js/admin.js","2543-6a01-411b-6c65"],["v/9cbe71cd6b11/js/admin_accounts.js","a205-a35a-0214-65a9"],["v/9cbe71cd6b11/js/admin_activity.js","2b44-051d-58c0-e8fc"],["v/9cbe71cd6b11/js/admin_audit.js","c1fc-00c9-31aa-33e7"],["v/9cbe71cd6b11/js/admin_cfg.js","364d-908f-ab2f-b5bf"],["v/9cbe71cd6b11/js/admin_conf.js","f4f4-a709-ac08-2f97"],["v/9cbe71cd6b11/js/admin_dq.js","124b-b1ab-f3f6-0b7f"],["v/9cbe71cd6b11/js/admin_exams.js","869c-7a97-7529-11ff"],["v/9cbe71cd6b11/js/admin_halaqat.js","7492-fa24-05a7-94dc"],["v/9cbe71cd6b11/js/admin_item_helps.js","378c-5358-f39e-ff79"],["v/9cbe71cd6b11/js/admin_log.js","e28f-7adc-99d1-e13e"],["v/9cbe71cd6b11/js/admin_matrix.js","6e40-0e0a-c508-c3b1"],["v/9cbe71cd6b11/js/admin_offline.js","73fa-20ab-2b05-929e"],["v/9cbe71cd6b11/js/admin_ops_accounts.js","b6ff-a045-3186-d4d5"],["v/9cbe71cd6b11/js/admin_p01.js","78da-965d-44ce-966a"],["v/9cbe71cd6b11/js/admin_p02.js","a9d0-6695-5502-86d0"],["v/9cbe71cd6b11/js/admin_p03.js","6196-2f42-59aa-3a89"],["v/9cbe71cd6b11/js/admin_p04.js","e6e9-8511-5297-abfa"],["v/9cbe71cd6b11/js/admin_p05.js","8a03-1236-e2a6-46b5"],["v/9cbe71cd6b11/js/admin_p09.js","d353-d53e-6a12-0a3e"],["v/9cbe71cd6b11/js/admin_p10.js","c7cb-dd70-1d04-9004"],["v/9cbe71cd6b11/js/admin_p11.js","ca0f-cde1-5852-a371"],["v/9cbe71cd6b11/js/admin_p12.js","28e5-d29a-f01b-cf68"],["v/9cbe71cd6b11/js/admin_p14.js","db1c-e5f2-eef0-44fa"],["v/9cbe71cd6b11/js/admin_p15.js","a41a-39a5-dd0d-74f2"],["v/9cbe71cd6b11/js/admin_people.js","3b0f-b689-03bd-d7ba"],["v/9cbe71cd6b11/js/admin_reports.js","6054-b19d-e8a3-6fd7"],["v/9cbe71cd6b11/js/admin_sources.js","2b67-aaef-f618-5fc0"],["v/9cbe71cd6b11/js/admin_start.js","f457-f1d8-7bbf-e2cf"],["v/9cbe71cd6b11/js/admin_trial.js","afe4-046a-32d2-5bf0"],["v/9cbe71cd6b11/js/app.js","8bc7-bad1-9f80-b117"],["v/9cbe71cd6b11/js/assign.js","bd24-1329-a90b-c0e5"],["v/9cbe71cd6b11/js/bg_sync.js","49ec-c0d6-02b3-7b3d"],["v/9cbe71cd6b11/js/charts.js","0e23-54d4-0f9a-fa59"],["v/9cbe71cd6b11/js/col_ar.js","15ff-7a51-0177-75e8"],["v/9cbe71cd6b11/js/core.js","83c5-7571-6e2d-ba8e"],["v/9cbe71cd6b11/js/ctx.js","57bc-bad6-d312-b3a9"],["v/9cbe71cd6b11/js/day_start.js","d216-ce96-9412-678f"],["v/9cbe71cd6b11/js/dept.js","8d57-bfb5-ff3d-14c5"],["v/9cbe71cd6b11/js/dept_follow.js","f6b9-0ebe-c695-5671"],["v/9cbe71cd6b11/js/dept_follow_logic.js","7d2c-40f0-b8ed-2e59"],["v/9cbe71cd6b11/js/errcap.js","4e3d-4bbd-0a59-ea34"],["v/9cbe71cd6b11/js/exams_logic.js","5786-710d-f8e1-f82d"],["v/9cbe71cd6b11/js/exams_tab.js","da58-17cb-5c86-d944"],["v/9cbe71cd6b11/js/export.js","95e9-d502-8f4f-7399"],["v/9cbe71cd6b11/js/export_extra.js","8d55-bb93-ac90-c79e"],["v/9cbe71cd6b11/js/export_logic.js","e67c-961d-4b49-e883"],["v/9cbe71cd6b11/js/halaqat.js","e0b7-e3f2-20d8-772d"],["v/9cbe71cd6b11/js/help.js","5952-3cc9-c7fe-341b"],["v/9cbe71cd6b11/js/home.js","c770-9a88-2384-036e"],["v/9cbe71cd6b11/js/home_snapshot.js","ab6a-a611-61e5-dcd9"],["v/9cbe71cd6b11/js/icons.js","f343-636d-3c99-7b85"],["v/9cbe71cd6b11/js/login.js","d6ae-61f2-6a74-6e46"],["v/9cbe71cd6b11/js/more.js","31b1-0621-7f5f-df1b"],["v/9cbe71cd6b11/js/off_notice.js","9076-e49f-407f-433d"],["v/9cbe71cd6b11/js/off_stuck.js","dad5-1e77-5e23-3e0f"],["v/9cbe71cd6b11/js/offline_cache.js","fb56-57a7-eb97-6dec"],["v/9cbe71cd6b11/js/offline_hook.js","d2df-8b56-acc0-9b9d"],["v/9cbe71cd6b11/js/offline_logic.js","9689-c23c-c735-550d"],["v/9cbe71cd6b11/js/offline_queue.js","fe1a-dbce-1011-c9c0"],["v/9cbe71cd6b11/js/offline_store.js","5ab0-909d-83b9-7b0c"],["v/9cbe71cd6b11/js/offline_ui.js","d4cb-ba8d-7811-0578"],["v/9cbe71cd6b11/js/panel_ui.js","e6fb-3f0f-e3f3-ce8c"],["v/9cbe71cd6b11/js/password.js","befc-b63e-5185-9453"],["v/9cbe71cd6b11/js/periods.js","15e1-116a-8b9d-f8f1"],["v/9cbe71cd6b11/js/plan.js","0cf9-d94c-9d72-f9bf"],["v/9cbe71cd6b11/js/plan_logic.js","e12a-25ee-fa4c-d6bd"],["v/9cbe71cd6b11/js/plan_ui.js","a54f-820c-dd4c-2cec"],["v/9cbe71cd6b11/js/plans_api.js","e87f-9bff-fac3-a97d"],["v/9cbe71cd6b11/js/queries.js","d246-cb34-0c0b-23e3"],["v/9cbe71cd6b11/js/report.js","7baa-6cdb-ca69-1614"],["v/9cbe71cd6b11/js/rplan.js","6ad7-72a6-cbc5-8dd7"],["v/9cbe71cd6b11/js/rplan_ai.js","ac4d-1c18-4062-ea8b"],["v/9cbe71cd6b11/js/rplan_ai_parse.js","b569-fc26-12a4-4a98"],["v/9cbe71cd6b11/js/rplan_ai_prompt.js","90dd-1d96-d020-cfa8"],["v/9cbe71cd6b11/js/rplan_ai_templates.js","3a29-501c-d280-56a4"],["v/9cbe71cd6b11/js/rplan_follow.js","bc1f-b149-d362-2c08"],["v/9cbe71cd6b11/js/rplan_send_logic.js","e090-34d1-a744-b8ee"],["v/9cbe71cd6b11/js/rplan_view.js","5ebe-6600-d2f5-0078"],["v/9cbe71cd6b11/js/sources_logic.js","9a9d-a33f-cded-b866"],["v/9cbe71cd6b11/js/start_here.js","313a-9446-7665-36f7"],["v/9cbe71cd6b11/js/sup_home.js","16ff-bd90-2751-73b1"],["v/9cbe71cd6b11/js/sw_register.js","9c25-8cc7-e095-dbc4"],["v/9cbe71cd6b11/js/tadmin.js","7fac-f8b3-a9da-ad8f"],["v/9cbe71cd6b11/js/tcourses.js","b730-0a48-87ca-e3a1"],["v/9cbe71cd6b11/js/teacher.js","f66e-a403-babe-4334"],["v/9cbe71cd6b11/js/teachers.js","66ee-1f11-3a89-55d3"],["v/9cbe71cd6b11/js/tfile_logic.js","89fd-60b7-ec53-3d13"],["v/9cbe71cd6b11/js/tlist.js","cd66-61aa-c6c2-6772"],["v/9cbe71cd6b11/js/tmsg.js","8eb1-2b5a-aca9-1ad1"],["v/9cbe71cd6b11/js/today.js","2f14-1517-2b3d-9cd7"],["v/9cbe71cd6b11/js/tour.js","f4ec-dd1d-c1e1-45b3"],["v/9cbe71cd6b11/js/trial.js","e504-4e84-e462-5a38"],["v/9cbe71cd6b11/js/trial_ui.js","9c18-fcff-dad4-78af"],["v/9cbe71cd6b11/js/tspecial.js","3874-0720-bc33-bc13"],["v/9cbe71cd6b11/js/version.js","5368-784e-6d3b-41e3"],["v/9cbe71cd6b11/js/visit.js","50d2-46a0-52ae-0f10"],["v/9cbe71cd6b11/js/visit_simple.js","6659-90bf-8334-1cda"],["v/9cbe71cd6b11/js/visit_timer.js","dc4a-d49f-4cc8-8a0a"],["v/9cbe71cd6b11/js/vsched.js","3e87-10c6-a730-e2c7"],["v/9cbe71cd6b11/js/vsched_logic.js","f552-c9b8-9935-a7b4"],["v/9cbe71cd6b11/js/wa.js","0785-3d6c-0763-0641"],["v/9cbe71cd6b11/js/xlsx.js","e344-d95b-9c09-7cd0"],["v/9cbe71cd6b11/js/xlsx_read.js","3018-5ed4-e83c-b098"],["v/9cbe71cd6b11/offline.css","f6b1-fbdc-f0ec-5faa"],["v/9cbe71cd6b11/style.css","825b-d731-1abd-cb5f"],["v/9cbe71cd6b11/tokens.css","df75-d42a-2363-8ccb"]],"control":"on"};

// ---------- الإعدادات (المهلة الفعلية من الصفحة عبر tawjeeh-sw/kv/cfg؛ هذه احتياط وحدود) ----------
const C = {
  navTimeoutDefault: 3000, navMin: 1000, navMax: 10000,   // مهلة انتظار الشبكة قبل الصفحة المحفوظة
  cfgReadMs: 300,                                          // أقصى انتظار لقراءة الإعداد من IndexedDB
  ctlEveryMs: 10 * 60000,                                  // أقل فاصل بين فحصين للإشارة مع التنقل
  ackMs: 3000,                                             // انتظار رد النافذة قبل إعادة تحميلها عند الإزالة
  minTokenMs: 60000,                                       // الرمز يُستعمل في الخلفية فقط إن بقي فيه أكثر من هذا
  dbOpenMs: 3000,                                          // أقصى انتظار لفتح قاعدة IndexedDB
  installPool: 6,                                          // عدد الملفات التي تُحمَّل معاً عند التثبيت
};
const PREFIX = 'tawjeeh-v-';
const SW_DB = 'tawjeeh-sw';
const QUEUE_DB = 'tawjeeh-offline';
const LOCK = 'tawjeeh-offline-sender';
const SYNC_TAG = 'tawjeeh-send';
const HASH_H = 'x-tawjeeh-hash';
const SKIP = new Set(['sw.js', 'sw-control.txt', 'version.txt', 'versions.txt']);
const VER_RE = /^[0-9a-f]{7,40}$/;

const scope = () => self.registration.scope;
const origin = () => new URL(scope()).origin;
const homeKey = () => scope();            // مفتاح ثابت للصفحة الرئيسية في المخزن
const cacheName = (v) => PREFIX + v;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let dead = false;                         // بعد الإزالة: لا اعتراض ولا IndexedDB

// ---------- أدوات ----------
// المسار بالنسبة للنطاق (null = خارج النطاق)
function relPath(url) {
  const u = new URL(url), s = new URL(scope());
  if (u.origin !== s.origin || !u.pathname.startsWith(s.pathname)) return null;
  return u.pathname.slice(s.pathname.length);
}
function clampNav(v, c = C) {
  const n = Number(v);
  if (!Number.isFinite(n)) return c.navTimeoutDefault;
  return Math.min(c.navMax, Math.max(c.navMin, Math.round(n)));
}
// رقم الإصدار في وسم الصفحة
function pageVersion(html) {
  const m = /<meta\s+name=["']tawjeeh-version["']\s+content=["']([0-9a-f]{7,40})["']/i.exec(String(html || ''));
  return m ? m[1] : null;
}
async function sha16(buf) {
  const d = await self.crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
function withHeaders(body, r, extra) {
  const h = new Headers();
  for (const k of ['content-type', 'last-modified', 'etag']) { const v = r.headers.get(k); if (v) h.set(k, v); }
  for (const [k, v] of Object.entries(extra || {})) h.set(k, v);
  return new Response(body, { status: r.status, statusText: r.statusText, headers: h });
}
const isOurCache = (k) => k.startsWith(PREFIX);

// فتح قاعدة IndexedDB دون إنشائها: إن احتاجت إنشاءً أو ترقية تُلغى ويعود null
function openExisting(name) {
  return new Promise((res) => {
    let r, done = false;
    const fin = (v) => { if (!done) { done = true; clearTimeout(t); res(v); } };
    const t = setTimeout(() => fin(null), C.dbOpenMs);
    try { r = indexedDB.open(name); } catch { fin(null); return; }
    r.onupgradeneeded = () => { try { r.transaction.abort(); } catch { /* */ } };
    r.onsuccess = () => {
      const db = r.result;
      if (done) { try { db.close(); } catch { /* */ } return; }
      db.onversionchange = () => { try { db.close(); } catch { /* */ } };
      fin(db);
    };
    r.onerror = () => fin(null);
    r.onblocked = () => fin(null);
  });
}
function idbReq(rq) { return new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); }
// قراءة مفتاح من tawjeeh-sw/kv (لا إنشاء)، والاتصال يُغلق دائماً
async function kvGet(key) {
  if (dead) return undefined;
  const db = await openExisting(SW_DB);
  if (!db) return undefined;
  try {
    if (!db.objectStoreNames.contains('kv')) return undefined;
    return await idbReq(db.transaction('kv', 'readonly').objectStore('kv').get(key));
  } catch { return undefined; } finally { try { db.close(); } catch { /* */ } }
}
function deleteDB(name) {
  return new Promise((res) => {
    const t = setTimeout(() => res(false), C.dbOpenMs);
    try {
      const r = indexedDB.deleteDatabase(name);
      r.onsuccess = () => { clearTimeout(t); res(true); };
      r.onerror = () => { clearTimeout(t); res(false); };
      r.onblocked = () => { clearTimeout(t); res(false); };   // يكتمل الحذف حين تُغلق الاتصالات
    } catch { clearTimeout(t); res(false); }
  });
}

// ---------- التثبيت ----------
// فهرس البصمات في مخازن الإصدارات الموجودة: بصمة ← { name, req }
async function hashIndex() {
  const idx = new Map();
  for (const name of (await caches.keys()).filter(isOurCache)) {
    const c = await caches.open(name);
    for (const req of await c.keys()) {
      const r = await c.match(req);
      const h = r && r.headers.get(HASH_H);
      if (h && !idx.has(h)) idx.set(h, { name, req });
    }
  }
  return idx;
}
async function installFile(cache, idx, path, hash) {
  const url = new URL(path, scope()).href;
  const own = await cache.match(url);
  if (own && own.headers.get(HASH_H) === hash) return 'kept';
  const hit = idx.get(hash);
  if (hit) {
    const r = await (await caches.open(hit.name)).match(hit.req);
    if (r && r.headers.get(HASH_H) === hash) { await cache.put(url, r); return 'copied'; }
  }
  const r = await fetch(url, { cache: 'reload' });
  if (!r || r.status !== 200) throw new Error('install: ' + path + ' ' + (r && r.status));
  const buf = await r.arrayBuffer();
  // البصمة في BUILD مكتوبة بفاصل كل 4 خانات (حتى لا يرفضها فحص النشر كرقم جوال)
  if (self.crypto && self.crypto.subtle && (await sha16(buf)) !== String(hash).replace(/-/g, '')) throw new Error('install: hash ' + path);
  await cache.put(url, withHeaders(buf, r, { [HASH_H]: hash }));
  return 'fetched';
}
async function install() {
  if (!BUILD || !VER_RE.test(String(BUILD.v)) || !Array.isArray(BUILD.files)) return { skipped: true };
  if (dead) throw new Error('removed');   // أُوقف أثناء التثبيت: لا مخزن جديد
  const cache = await caches.open(cacheName(BUILD.v));
  const idx = await hashIndex();
  const files = BUILD.files.filter((f) => Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string');
  const stats = { kept: 0, copied: 0, fetched: 0 };
  let i = 0;
  // فشل ملف واحد ← يرمي فيفشل التثبيت ويبقى العامل القديم (لا نسخة ناقصة)
  const worker = async () => { while (i < files.length) { const [p, h] = files[i++]; stats[await installFile(cache, idx, p, h)]++; } };
  await Promise.all(Array.from({ length: Math.max(1, C.installPool) }, worker));
  stats.page = await storeHomeFrom(await fetch(scope(), { cache: 'no-store' }).catch(() => null), cache);
  if (dead) { await caches.delete(cacheName(BUILD.v)).catch(() => {}); throw new Error('removed'); }
  return stats;
}
// تُحفظ الصفحة الرئيسية فقط إن كانت 200 وفيها رقم إصدار هذا العامل نفسه (لا «متوقف مؤقتاً» ولا إصدار آخر)
async function storeHomeFrom(r, cache) {
  try {
    if (!BUILD || dead || !r || r.status !== 200) return false;
    const html = await r.text();
    if (pageVersion(html) !== BUILD.v) return false;
    const c = cache || await caches.open(cacheName(BUILD.v));
    await c.put(homeKey(), withHeaders(html, r, { 'content-type': r.headers.get('content-type') || 'text/html; charset=utf-8' }));
    return true;
  } catch { return false; }
}

// ---------- التفعيل ----------
async function activate() {
  try { await self.clients.claim(); } catch { /* */ }
  if (BUILD && VER_RE.test(String(BUILD.v))) {
    let keep = null;
    try {
      const r = await fetch(new URL('versions.txt', scope()).href, { cache: 'no-store' });
      if (r && r.ok) keep = (await r.text()).split(/\s+/).filter((x) => VER_RE.test(x));
    } catch { keep = null; }
    // فشل الجلب ← لا حذف (صفحة قديمة مفتوحة لا تنكسر)
    if (keep) for (const k of (await caches.keys()).filter(isOurCache)) {
      const v = k.slice(PREFIX.length);
      if (v !== BUILD.v && !keep.includes(v)) await caches.delete(k);
    }
  }
  await checkControl(true);
}

// ---------- الإشارة والإزالة ----------
let lastCheck = 0;
async function checkControl(force) {
  if (dead) return true;
  if (!force && Date.now() - lastCheck < C.ctlEveryMs) return false;
  lastCheck = Date.now();
  let r;
  try { r = await fetch(new URL('sw-control.txt', scope()).href, { cache: 'no-store' }); } catch { return false; }   // خطأ شبكة ← لا شيء
  if (!r) return false;
  if (r.status === 404) { await killSelf(); return true; }
  if (r.status === 200) {
    const t = String(await r.text().catch(() => '')).trim().toLowerCase();
    if (t === 'stop' || t === 'remove') { await killSelf(); return true; }
  }
  return false;   // 5xx أو نص آخر ← لا شيء
}
function ask(client, msg, ms) {
  return new Promise((res) => {
    let ch;
    try { ch = new MessageChannel(); } catch { res(false); return; }
    const fin = (v) => { clearTimeout(t); try { ch.port1.close(); } catch { /* */ } res(v); };
    const t = setTimeout(() => fin(false), ms);
    ch.port1.onmessage = (e) => { if (e && e.data && e.data.t === 'ack') fin(true); };
    try { client.postMessage(msg, [ch.port2]); } catch { fin(false); }
  });
}
let killing = null;
function killSelf() {
  if (killing) return killing;
  dead = true;
  killing = (async () => {
    try { for (const k of await caches.keys()) if (k.startsWith('tawjeeh-')) await caches.delete(k); } catch { /* */ }
    await deleteDB(SW_DB);
    try { await self.registration.unregister(); } catch { /* */ }
    let wins = [];
    try { wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch { /* */ }
    // الصفحة الحية تقرر بنفسها (تعيد التحميل أو شريط «حدّث الصفحة»)؛ التي لا ترد (معطوبة) يعيد العامل تحميلها
    await Promise.all(wins.map(async (c) => {
      if (await ask(c, { t: 'sw-off' }, C.ackMs)) return;
      try { await c.navigate(c.url); } catch { /* */ }
    }));
    return true;
  })();
  return killing;
}

// ---------- الطلبات ----------
// ما يُعترض: 'nav' أو 'asset' أو null (لا اعتراض)
function plan(req) {
  if (!BUILD || dead || !req) return null;
  if (req.method !== 'GET') return null;
  let u; try { u = new URL(req.url); } catch { return null; }
  if (u.origin !== origin()) return null;
  if (req.headers && typeof req.headers.has === 'function' && req.headers.has('authorization')) return null;
  const rel = relPath(u.href);
  if (rel == null || SKIP.has(rel)) return null;
  if (req.mode === 'navigate') return 'nav';
  if (rel.startsWith('v/')) return 'asset';
  return null;
}
async function navTimeout() {
  const cfg = await Promise.race([kvGet('cfg').catch(() => undefined), sleep(C.cfgReadMs).then(() => undefined)]);
  return clampNav(cfg && cfg.nav_timeout_ms != null ? cfg.nav_timeout_ms : C.navTimeoutDefault);
}
async function cachedHome() {
  if (BUILD) {
    try { const r = await (await caches.open(cacheName(BUILD.v))).match(homeKey()); if (r) return r; } catch { /* */ }
  }
  try {
    for (const k of (await caches.keys()).filter(isOurCache)) {
      const r = await (await caches.open(k)).match(homeKey());
      if (r) return r;
    }
  } catch { /* */ }
  return null;
}
const isHome = (rel) => rel === '' || rel === 'index.html';
// keep(p): عمل في الخلفية بعد الرد (حفظ الصفحة، فحص الإشارة)
async function handleNav(req, keep) {
  const rel = relPath(req.url);
  const t0 = Date.now();
  const net = fetch(req).then((r) => ({ r }), (e) => ({ e }));
  const store = (r) => { if (r && r.status === 200 && isHome(rel)) { try { keep(storeHomeFrom(r.clone())); } catch { /* */ } } };
  keep(checkControl(false));
  const ms = await navTimeout();
  const first = await Promise.race([net, sleep(Math.max(0, ms - (Date.now() - t0))).then(() => null)]);
  if (first && first.r) { store(first.r); return first.r; }
  const cached = await cachedHome();
  if (cached) {
    if (!first) keep(net.then((x) => store(x.r)));   // الشبكة البطيئة إن ردت لاحقاً تحدّث النسخة المحفوظة
    return cached;
  }
  const x = first || await net;
  if (x.r) { store(x.r); return x.r; }
  throw x.e || new TypeError('network');
}
async function handleAsset(req, keep) {
  const hit = await caches.match(req, { ignoreVary: true }).catch(() => null);
  if (hit) return hit;
  const r = await fetch(req);
  const seg = (relPath(req.url) || '').split('/')[1];
  if (r && r.status === 200 && r.type === 'basic' && VER_RE.test(seg || '')) {
    const copy = r.clone();
    // بعد الإزالة (die/killSelf) لا يُكتب مخزن: لا يبقى مخزن يتيم بعد أن تلغي الصفحة التسجيل
    if (!dead) keep(caches.open(cacheName(seg)).then((c) => (dead ? null : c.put(req.url, copy))).catch(() => {}));
  }
  return r;
}
function onFetch(event) {
  const kind = plan(event.request);
  if (!kind) return;   // لا respondWith: يمر الطلب كما لو لم يوجد عامل
  const bg = [];
  const keep = (p) => { bg.push(Promise.resolve(p).catch(() => {})); };
  const p = kind === 'nav' ? handleNav(event.request, keep) : handleAsset(event.request, keep);
  event.respondWith(p);
  event.waitUntil(p.catch(() => {}).then(async () => { for (let i = 0; i < bg.length; i++) await bg[i]; }));
}

// ---------- الإرسال في الخلفية (الجزء ج) ----------
// قراءة فقط: زيارات صاحب الرمز غير المرسلة، الأقدم أولاً. null = لا قاعدة (لا تُنشأ أبداً)
async function readQueue(personId) {
  const db = await openExisting(QUEUE_DB);
  if (!db) return null;
  try {
    if (!db.objectStoreNames.contains('queue')) return null;
    const os = db.transaction('queue', 'readonly').objectStore('queue');
    let rows;
    try { rows = await idbReq(os.index('person_id').getAll(personId)); } catch { rows = await idbReq(os.getAll()); }
    return (rows || []).filter((x) => x && x.person_id === personId && x.kind === 'visit' && (x.state === 'local' || x.state === 'retry') && !x.archived_at && x.payload)
      .sort((a, b) => (Number(a.created_at) || 0) - (Number(b.created_at) || 0) || String(a.id).localeCompare(String(b.id)));
  } finally { try { db.close(); } catch { /* */ } }
}
// مطابق لـ wirePayload في offline_logic.js: الخادم يحدد الصاحب من الجلسة؛ owner للتحقق فقط
const wire = (rec, now) => ({ ...rec.payload, owner: rec.person_id, client_sent_at: new Date(now).toISOString() });
const tokenOk = (auth) => Number(auth.expires_at) * 1000 - Date.now() >= C.minTokenMs;
async function sendAll(auth) {
  const recs = await readQueue(auth.person_id);
  if (!recs) return 'nodb';
  const base = String(auth.url).replace(/\/+$/, '');
  let sent = 0;
  for (const rec of recs) {
    if (!tokenOk(auth)) return 'expired';
    // خطأ شبكة يُرمى كما هو فيعيد المتصفح المزامنة لاحقاً
    const r = await fetch(`${base}/rest/v1/rpc/rpc_visit_submit`, {
      method: 'POST',
      headers: { apikey: auth.key, Authorization: `Bearer ${auth.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: wire(rec, Date.now()) }),
    });
    if (r.status === 401 || r.status === 403) return 'auth';   // لا تجديد أبداً: تُرسل حين يُفتح الموقع
    sent++;
  }
  return sent ? 'sent' : 'empty';
}
async function bgSend() {
  if (dead) return 'dead';
  let wins = [];
  try { wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch { wins = []; }
  if (wins.length) {   // مرسل واحد: الصفحة المفتوحة ترسل بطابورها
    for (const c of wins) { try { c.postMessage({ t: 'bgsend' }); } catch { /* */ } }
    return 'page';
  }
  const auth = await kvGet('auth');
  if (!auth || !auth.access_token || !auth.person_id || !auth.url || !auth.key) return 'noauth';
  if (!tokenOk(auth)) return 'expired';
  const locks = self.navigator && self.navigator.locks;
  if (locks && typeof locks.request === 'function') return locks.request(LOCK, { ifAvailable: true }, (l) => (l ? sendAll(auth) : 'locked'));
  return sendAll(auth);
}

// ---------- الأحداث ----------
self.addEventListener('install', (e) => { e.waitUntil(install()); });   // لا skipWaiting تلقائياً
self.addEventListener('activate', (e) => { e.waitUntil(activate()); });
self.addEventListener('fetch', onFetch);
self.addEventListener('message', (e) => {
  const t = e && e.data && e.data.t;
  if (t === 'skip') e.waitUntil(self.skipWaiting());
  else if (t === 'check') e.waitUntil(checkControl(true));
  // الصفحة تزيل عامل الخدمة (إطفاء المفتاح): يتوقف عن الكتابة في المخازن قبل أن تحذفها، ويرد إن طُلب الرد
  else if (t === 'die') { dead = true; try { e.ports && e.ports[0] && e.ports[0].postMessage({ t: 'ack' }); } catch { /* */ } }
});
self.addEventListener('sync', (e) => { if (e.tag === SYNC_TAG) e.waitUntil(bgSend()); });

if (self.__SW_TEST__) self.__sw = {
  C, BUILD, plan, relPath, clampNav, pageVersion, sha16, install, installFile, hashIndex, storeHomeFrom, activate,
  checkControl, killSelf, handleNav, handleAsset, onFetch, cachedHome, navTimeout, readQueue, wire, bgSend, sendAll, kvGet, openExisting,
  isDead: () => dead, resetCheck: () => { lastCheck = 0; },
};
