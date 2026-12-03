// العمل دون شبكة (الأمر 1، الجزء أ): محرك الطابور.
// إضافة بعد ثبوت الكتابة، ومرسل واحد في اللحظة (Web Locks، وإلا قفل مؤقت في meta)، وإعادة المحاولة بتأخير متزايد،
// وعزل الحسابات (لا يُعرض ولا يُرسل إلا سجل الداخل الآن)، وإشعار التبويبات الأخرى. لا حذف لسجل لم يُرسل أبداً.
// لا يعرف الشبكة ولا الجلسة: send(item) وisAuth(err) يمرَّران من الخارج، فيُختبر في node بمخزن الذاكرة.
import {
  STATES, withDefaults, classifyResponse, classifyError, applyOutcome, toSending, unstick,
  isMine, due, pendingCount, oldestFirst, newestFirst, canResend, sanitizePayload, isUnsent, REPLACEABLE, canArchive,
} from './offline_logic.js';

export const LOCK_NAME = 'tawjeeh-offline-sender';
export const CHANNEL_NAME = 'tawjeeh-offline';
const META_LOCK_KEY = 'sender_lock';
const rid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

const defaultTimers = {
  setTimeout: (f, ms) => globalThis.setTimeout(f, ms),
  clearTimeout: (t) => globalThis.clearTimeout(t),
};

// قفل Web Locks (بين كل تبويبات الموقع): fn(true) إن أُخذ، وfn(false) إن كان مأخوذاً (لا انتظار)
export const webLock = () => (fn) => globalThis.navigator.locks.request(LOCK_NAME, { ifAvailable: true }, (l) => fn(!!l));

// قفل مؤقت في meta (متصفحات بلا Web Locks): مالك وانتهاء، ويُجدَّد أثناء العمل، ويسقط وحده إن مات التبويب
export function metaLock(store, { now = Date.now, timers = defaultTimers, ttlSeconds = 30 } = {}) {
  const me = rid();
  const ttl = ttlSeconds * 1000;
  return async (fn) => {
    const got = await store.meta.update(META_LOCK_KEY, (cur) => (!cur || !(cur.until > now()) || cur.owner === me) ? { owner: me, until: now() + ttl } : undefined);
    if (!got || got.owner !== me) return fn(false);
    let hb = null, over = false;
    const beat = () => { hb = timers.setTimeout(async () => {
      if (over) return;
      await store.meta.update(META_LOCK_KEY, (cur) => (cur?.owner === me ? { owner: me, until: now() + ttl } : undefined)).catch(() => {});
      if (!over) beat();
    }, Math.max(1, Math.floor(ttl / 3))); };
    beat();
    try { return await fn(true); } finally {
      over = true; if (hb != null) timers.clearTimeout(hb);
      await store.meta.update(META_LOCK_KEY, (cur) => (cur?.owner === me ? { owner: me, until: 0 } : undefined)).catch(() => {});
    }
  };
}

// قفل داخل العملية نفسها (للاختبار: يحاكي Web Locks بين «تبويبين» في node)
export function memoryLock() {
  let held = false;
  return async (fn) => {
    if (held) return fn(false);
    held = true;
    try { return await fn(true); } finally { held = false; }
  };
}

export function createQueue({ store, personId, cfg, send, isAuth, now = Date.now, lock, channel, timers = defaultTimers } = {}) {
  if (!store) throw new Error('الطابور يحتاج مخزناً');
  if (typeof send !== 'function') throw new Error('الطابور يحتاج دالة إرسال');
  const K = withDefaults(cfg);
  const takeLock = lock || (globalThis.navigator?.locks?.request ? webLock() : metaLock(store, { now, timers, ttlSeconds: K.lock_ttl_seconds }));
  let ch = null, ownCh = false;

  const subs = new Set();
  let stopped = false, needLogin = false, sendingNow = false;
  let runP = null, again = false;   // runP: عملية هذا التبويب التي تحمل القفل أو تحاول أخذه (واحدة في اللحظة)
  let timer = null, listening = false;

  const active = () => !stopped && !needLogin && personId != null && personId !== '';
  const notify = () => { for (const f of [...subs]) { try { f(); } catch { /* مشترك معطوب لا يوقف غيره */ } } };
  const emit = () => { notify(); try { ch?.postMessage({ t: 'change' }); } catch { /* */ } };   // بلا بيانات في الرسالة
  const onMsg = (e) => { if (e?.data?.t === 'change') notify(); };
  // القناة: الممرَّرة، أو BroadcastChannel الافتراضية (null = بلا قناة). تُفتح من جديد مع start() بعد stop().
  function openCh() {
    if (ch) return;
    if (channel === undefined) {
      if (typeof globalThis.BroadcastChannel !== 'function') return;
      try { ch = new globalThis.BroadcastChannel(CHANNEL_NAME); ownCh = true; } catch { ch = null; return; }
    } else if (channel) ch = channel; else return;
    if (typeof ch.addEventListener === 'function') ch.addEventListener('message', onMsg); else ch.onmessage = onMsg;
  }
  function closeCh() {
    if (!ch) return;
    if (typeof ch.removeEventListener === 'function') ch.removeEventListener('message', onMsg); else if (ch.onmessage === onMsg) ch.onmessage = null;
    if (ownCh) { try { ch.close(); } catch { /* */ } }
    ch = null; ownCh = false;
  }
  openCh();
  const sleep = (ms) => new Promise((r) => timers.setTimeout(r, ms));
  const mine = async () => (await store.byPerson(personId)).filter((i) => isMine(i, personId));

  // تبويب مات أثناء الإرسال: لا يُستدعى إلا والقفل معنا، فكل «جارٍ الإرسال» لي هنا عالق
  async function recoverStuck() {
    let n = 0;
    for (const it of await mine()) if (it.state === STATES.SENDING) {
      await store.update(it.id, (cur) => (cur && isMine(cur, personId) && cur.state === STATES.SENDING ? unstick(cur) : undefined)); n++;
    }
    if (n) emit();
  }

  // إرسال سجل واحد. «جارٍ الإرسال» يُكتب في المخزن قبل الطلب.
  async function sendOne(id) {
    let took = false, prev = null;
    const t0 = now();
    const rec = await store.update(id, (cur) => {
      if (!cur || !isMine(cur, personId) || (cur.state !== STATES.LOCAL && cur.state !== STATES.RETRY)) return undefined;
      took = true; prev = cur.state; return toSending(cur, t0);
    });
    if (!took) return;
    sendingNow = true; emit();
    let next;
    try {
      // طلب لا يعود أبداً لا يحبس القفل: بعد المهلة يُعدّ تعذّراً مؤقتاً (الرد المتأخر يُهمل، والإعادة آمنة بالمعرّف نفسه)
      let to = null;
      const resp = await Promise.race([send(rec), new Promise((_, rej) => { to = timers.setTimeout(() => rej(new Error('timeout')), K.send_timeout_seconds * 1000); })])
        .finally(() => { if (to != null) timers.clearTimeout(to); });
      const c = classifyResponse(rec.kind, resp);
      next = (cur) => applyOutcome(cur, c, now(), K);
    } catch (e) {
      const c = classifyError(e, { isAuth, kind: rec.kind });
      if (c.login) { needLogin = true; next = (cur) => ({ ...cur, state: prev }); }   // لا زيادة محاولات، ويتوقف الإرسال حتى الدخول
      else next = (cur) => applyOutcome(cur, c, now(), K);
    } finally { sendingNow = false; }
    // إن أرسله غيرنا وثبت «أُرسلت» فلا نكتب فوقه
    await store.update(id, (cur) => (cur && cur.state !== STATES.SENT ? next(cur) : undefined));
    emit();
  }

  async function drain() {
    await recoverStuck();
    const tried = new Set();
    for (;;) {
      if (!active()) return;
      const t = now();
      const nx = (await mine()).filter((i) => due(i, t) && !tried.has(i.id)).sort(oldestFirst)[0];
      if (!nx) return;
      tried.add(nx.id);
      await sendOne(nx.id);
    }
  }

  function arm(ms) {
    if (timer != null) timers.clearTimeout(timer);
    timer = null;
    if (!active() || !listening) return;
    timer = timers.setTimeout(() => { timer = null; kick(); }, Math.max(0, Math.min(ms, K.retry_max_seconds * 1000)));
  }
  async function armNext() {
    const t = now();
    const waits = (await mine()).filter((i) => i.state === STATES.LOCAL || i.state === STATES.RETRY).map((i) => Math.max(0, (Number(i.next_at) || 0) - t));
    if (waits.length) arm(Math.max(Math.min(...waits), 50));
  }

  // يعيد وعداً يُحلّ حين تنتهي محاولة الإرسال الجارية في هذا التبويب (لا محاولتان معاً)
  function pump() {
    if (!active()) return Promise.resolve();
    if (runP) { again = true; return runP; }
    runP = (async () => {
      let gotAny = false, busyElsewhere = false;
      try {
        do {
          again = false;
          const ok = await takeLock(async (g) => { if (!g) return false; await drain(); return true; });
          if (ok) gotAny = true; else { busyElsewhere = true; break; }
        } while (again && active());
      } catch { busyElsewhere = true; /* فشل المخزن: نعيد لاحقاً */ }
      if (busyElsewhere) arm(K.retry_first_seconds * 1000);   // تبويب آخر يرسل: نعود بعد قليل
      else if (gotAny) await armNext().catch(() => {});
    })().finally(() => { runP = null; });
    return runP;
  }
  // المتصفح يجزم بانقطاع الشبكة (navigator.onLine=false صادق، وtrue غير مضمون): لا محاولة الآن، فيبقى السجل «محفوظاً في جوالك» لا «تعذّر الإرسال»
  const offline = () => globalThis.navigator?.onLine === false;
  const kick = () => { if (active() && !offline()) Promise.resolve().then(pump).catch(() => {}); };
  // عند فتح الموقع وعند عودة الشبكة: محاولة فورية لكل سجلاتي غير المرسلة بلا انتظار مهلة التأخير السابقة (والتأخير يعود يتزايد إن فشلت)
  async function dueNow() {
    for (const it of await mine()) if ((it.state === STATES.LOCAL || it.state === STATES.RETRY) && Number(it.next_at) > 0)
      await store.update(it.id, (cur) => (isMine(cur, personId) && (cur.state === STATES.LOCAL || cur.state === STATES.RETRY) ? { ...cur, next_at: 0 } : undefined));
  }

  const onOnline = () => { dueNow().catch(() => {}).then(kick); };
  const onVis = () => { if (globalThis.document?.visibilityState !== 'hidden') kick(); };

  async function cleanup() {
    const cut = now() - K.sent_keep_hours * 3600e3;
    // المخفية لا تُمسح إلا إن أكّد الخادم أنه يحفظ نسختها «مرفوضة» (server_kept من rpc_offline_status)؛ غير ذلك تبقى في الجوال مخفية
    for (const it of await store.all()) if ((it.state === STATES.SENT && (Number(it.sent_at) || 0) < cut) || (it.archived_at && it.server_kept && Number(it.archived_at) < cut)) await store.remove(it.id);
  }

  const api = {
    // يُحلّ بعد ثبوت الكتابة في المخزن بالسجل؛ إن وُجد المعرّف لا يكتب فوقه
    // replace: الحفظ من صفحة الزيارة بعد رفض نهائي من الخادم (REPLACEABLE) يستبدل محتوى السجل بالمعرّف نفسه ويعيده «محفوظاً» (تصحيح الموجه لا يضيع)
    async enqueue({ id, kind, payload, view, replace = false } = {}) {
      if (personId == null || personId === '') throw new Error('لا يُحفظ سجل بلا صاحب');
      if (typeof id !== 'string' || !id) throw new Error('رقم الزيارة مطلوب');
      if (kind !== 'visit' && kind !== 'trial') throw new Error('نوع غير معروف');
      if (!payload || typeof payload !== 'object') throw new Error('حمولة الزيارة مطلوبة');
      const t = now();
      const rec = { id, person_id: personId, kind, payload: sanitizePayload(payload), view: view ?? null, state: STATES.LOCAL, reason_code: null, reason_text: null,
        attempts: 0, created_at: t, device_saved_at: new Date(t).toISOString(), next_at: 0, last_try_at: null, sent_at: null, result: null };
      let wrote = false;
      const out = await store.update(id, (cur) => {
        if (cur === undefined) { wrote = true; return rec; }
        if (replace && isMine(cur, personId) && cur.kind === kind && cur.state === STATES.REVIEW && REPLACEABLE.has(cur.reason_code)) { wrote = true; return { ...rec, created_at: cur.created_at }; }
        return undefined;
      });
      if (!isMine(out, personId)) throw new Error('رقم الزيارة مستعمل في هذا الجوال لحساب آخر');
      if (wrote) emit();
      kick();
      return out;
    },

    // محاولة إرسال هذا السجل الآن (مع احترام المرسل الواحد): ينتظر تبويباً آخر حتى send_wait_seconds ثم يعيد السجل كما هو
    async sendNow(id) {
      const polls = Math.max(1, Math.ceil((K.send_wait_seconds * 1000) / Math.max(1, K.lock_poll_ms)));
      let a0 = null;   // عدد المحاولات أول ما نظرنا
      for (let i = 0; ; i++) {
        const cur = await store.get(id);
        if (!isMine(cur, personId)) return null;
        if (a0 == null) a0 = Number(cur.attempts) || 0;
        // enqueue() يطلق الإرسال فوراً (kick) فيجد sendNow السجل «جارٍ الإرسال» عندنا: ننتظر انتهاءه بدل أن نعيد «جارٍ الإرسال» فتظهر ورقة «حُفظت في جوالك» والشبكة موجودة
        if (active() && cur.state === STATES.SENDING && runP && i < polls) { await runP.catch(() => {}); continue; }
        // جرت محاولة منذ نظرنا (من kick أو تبويب آخر) وفشلت: لا محاولة ثانية فورية (التأخير المتزايد يتولاها)؛ ودون شبكة لا محاولة
        if (!active() || offline() || (cur.state === STATES.RETRY && (Number(cur.attempts) || 0) > a0) || (cur.state !== STATES.LOCAL && cur.state !== STATES.RETRY)) return cur;
        if (!runP) {
          const p = runP = takeLock(async (g) => { if (!g) return false; await recoverStuck(); await sendOne(id); return true; })
            .catch(() => false).finally(() => { if (runP === p) runP = null; });
          const ok = await p;
          if (ok) { const r = await store.get(id); kick(); return r; }
        }
        if (i >= polls) return cur;
        await sleep(K.lock_poll_ms);
      }
    },

    // «أعد الإرسال الآن»: لسجل واحد، أو لكل سجلاتي غير المرسلة (عدا «تحتاج مراجعة» إلا سبب الحد اليومي)
    async retryNow(id) {
      const reset = (cur) => {
        if (!isMine(cur, personId)) return undefined;
        if (cur.state === STATES.LOCAL || cur.state === STATES.RETRY) return { ...cur, next_at: 0 };
        if (cur.state === STATES.REVIEW && (id != null ? canResend(cur) : cur.reason_code === 'cap_reason'))
          return { ...cur, state: STATES.LOCAL, next_at: 0 };   // يبقى السبب ظاهراً حتى يأتي رد جديد
        return undefined;
      };
      if (id != null) await store.update(id, reset);
      else for (const it of await mine()) if (it.state !== STATES.SENT) await store.update(it.id, reset);
      emit();
      kick();   // والجلسة منتهية لا يرسل شيئاً حتى start() بعد الدخول
      return id != null ? api.list().then((l) => l.find((x) => x.id === id) || null) : undefined;
    },

    // سبب تجاوز الحد اليومي: يُضاف للحمولة (خارج البصمة) ويعود السجل «محفوظاً» ويُرسل
    async setCapReason(id, reason) {
      const r = String(reason ?? '').trim();
      if (!r) throw new Error('اكتب سبب التجاوز');
      const out = await store.update(id, (cur) => {
        if (!isMine(cur, personId) || cur.state === STATES.SENT || cur.state === STATES.SENDING || !cur.payload) return undefined;
        return { ...cur, payload: { ...cur.payload, over_cap_reason: r }, state: STATES.LOCAL, reason_code: null, reason_text: null, next_at: 0 };
      });
      emit(); kick();
      return isMine(out, personId) ? out : null;
    },

    // الخادم أكّد أن زيارة «تحتاج مراجعة» قُبلت (قبلها مسؤول الشعبة): تصير «أُرسلت» وتُمسح بعد مدة الإبقاء كالمرسلة
    async settle(id) {
      const out = await store.update(id, (cur) => (isMine(cur, personId) && cur.state === STATES.REVIEW
        ? { ...cur, state: STATES.SENT, reason_code: null, reason_text: null, sent_at: now(), next_at: 0 } : undefined));
      emit();
      return isMine(out, personId) ? out : null;
    },

    // إخفاء زيارة رفضها الخادم رفضاً نهائياً من قائمتي وعدّادي (لا حذف الآن؛ تُمسح بعد مدة الإبقاء كالمرسلة)
    async archive(id) {
      const out = await store.update(id, (cur) => (isMine(cur, personId) && canArchive(cur) ? { ...cur, archived_at: now() } : undefined));
      emit();
      return isMine(out, personId) ? out : null;
    },
    // الخادم أكّد أن عنده نسخة هذه الزيارة «مرفوضة» بحمولتها: المخفية منها تُمسح من الجوال بعد مدة الإبقاء
    async markKept(id) {
      await store.update(id, (cur) => (isMine(cur, personId) && cur.state === STATES.REVIEW ? { ...cur, server_kept: true } : undefined));
    },
    // عدد غير المرسل في الجوال كله (كل الحسابات) لتذكير صفحة الدخول: رقم فقط
    async countAll() { return (await store.all()).filter(isUnsent).length; },

    async list() { return (await mine()).filter((i) => !i.archived_at).sort(newestFirst); },
    async listHidden() { return (await mine()).filter((i) => i.archived_at); },
    async count() { return pendingCount(await store.byPerson(personId), personId); },

    on(fn) { subs.add(fn); return () => subs.delete(fn); },

    // يُحلّ بعد التنظيف وأول محاولة إرسال
    async start() {
      stopped = false; needLogin = false;
      openCh();
      if (!listening) {
        listening = true;
        globalThis.addEventListener?.('online', onOnline);
        globalThis.document?.addEventListener?.('visibilitychange', onVis);
      }
      await cleanup().catch(() => {});
      await dueNow().catch(() => {});
      if (!offline()) await pump();
    },
    stop() {
      stopped = true;
      if (timer != null) timers.clearTimeout(timer);
      timer = null;
      if (listening) {
        listening = false;
        globalThis.removeEventListener?.('online', onOnline);
        globalThis.document?.removeEventListener?.('visibilitychange', onVis);
      }
      closeCh();
    },
    state: () => ({ needLogin, sending: sendingNow }),
    // للاختبار والتوصيل: محاولة إرسال المستحق الآن، ويُحلّ بعد انتهائها
    flush: async () => { await pump(); while (runP) await runP; },
  };
  return api;
}
