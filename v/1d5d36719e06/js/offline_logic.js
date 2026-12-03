// العمل دون شبكة (الأمر 1، الجزء أ): المنطق الخالص للطابور — بلا DOM ولا IndexedDB ولا core.js، فيُختبر في node.
// الحالات وانتقالاتها، والتأخير المتزايد، وتصنيف رد الخادم وخطئه، وبصمة الحمولة، وكل النصوص العربية للحالات والأسباب (مكان واحد للمراجعة).
// المرجع الملزم: design/دون_شبكة/01_التصميم.md

export const STATES = { LOCAL: 'local', SENDING: 'sending', SENT: 'sent', RETRY: 'retry', REVIEW: 'review' };

// ---------- النصوص (يراجعها خبير النصوص؛ لا نص عربي للطابور خارج هذا القسم) ----------
export const STATE_LABEL = {
  local: 'محفوظة في جوالك، لم تُرسل بعد',
  sending: 'جارٍ الإرسال',
  sent: 'أُرسلت',
  retry: 'تعذّر الإرسال، سنعيد المحاولة',
  review: 'تحتاج مراجعة',
};
export const REASON_TEXT = {
  not_owner: 'رقم هذه الزيارة مستعمل في حساب آخر، فلم تُرسل من حسابك. سجّلها زيارةً جديدة إن كانت زيارتك.',
  conflict: 'سبق إرسال زيارة بالرقم نفسه ومحتوى مختلف، فبقيت الزيارة الأولى كما هي دون تغيير. راجعها في ملف المعلم، وعدّلها هناك إن لزم.',
  cap_reason: 'بلغت زياراتك الحد اليومي. اكتب سبب الزيارة الإضافية لتُرسل.',
  cap_block: 'بلغت زياراتك الحد اليومي، ولا تُقبل زيارة أخرى. تبقى هذه الزيارة محفوظة هنا للرجوع إليها، وللاستفسار تواصل مع مسؤول الشعبة.',
  teacher_moved: 'نُقل هذا المعلم من الحلقة، فلم تُقبل الزيارة. تبقى محفوظة هنا للرجوع إليها، وللاستفسار تواصل مع مسؤول الشعبة.',
  not_assigned: 'هذه الحلقة غير مسندة إليك حالياً، فلم تُقبل الزيارة. للاستفسار تواصل مع مسؤول الشعبة.',
  invalid: 'لم تُقبل الزيارة لسبب في بياناتها. تواصل مع مسؤول الشعبة.',
  late_pending: 'وصلت هذه الزيارة بعد المدة المسموحة، وهي الآن بانتظار قبول مسؤول الشعبة. لا يلزمك فعل شيء.',
  clock: 'وقت جوالك لا يطابق الوقت الصحيح، فالزيارة بانتظار قبول مسؤول الشعبة. صحّح التاريخ والوقت من إعدادات الجوال (اجعله تلقائياً).',
  trial_invalid: 'لم تُقبل الزيارة التجريبية. هي للتجربة ولا تُحسب ضمن زياراتك الفعلية.',
  off: 'الإرسال موقوف مؤقتاً من الإعدادات؛ تبقى محفوظة في جوالك وتُرسل لاحقاً',
};
// رسائل core.js الثابتة (arMsg): نطابقها حرفياً لنعرف انقطاع الشبكة والخطأ العام وانتهاء الجلسة
export const NET_MSG = 'تعذّر الاتصال بالشبكة، تحقق من الإنترنت وحاول مرة أخرى';
export const GENERIC_MSG = 'تعذّر تنفيذ العملية، حاول مرة أخرى';
export const SESSION_MSG = 'انتهت الجلسة، سجّل الدخول من جديد';

// ---------- الإعدادات ----------
// القيم الفعلية تأتي من الخادم (my_profile.ops.offline_cfg)؛ هذه احتياط فقط إن غاب مفتاح.
export const DEFAULTS = {
  retry_first_seconds: 15, retry_max_seconds: 600,   // أول انتظار وأقصاه (يتضاعف بينهما)
  sent_keep_hours: 24,                                // السجل المرسل يُمسح من الجوال بعد هذه المدة
  lock_ttl_seconds: 30,                               // عمر القفل المؤقت (حين لا يوجد Web Locks)
  send_wait_seconds: 15,                              // «أرسل الآن» ينتظر تبويباً آخر يرسل حتى هذه المدة
  lock_poll_ms: 250,                                  // فاصل إعادة محاولة أخذ القفل أثناء الانتظار
  send_timeout_seconds: 45,                           // مهلة طلب الإرسال الواحد قبل عدّه تعذّراً مؤقتاً
};
export const withDefaults = (cfg) => {
  const o = { ...DEFAULTS };
  for (const [k, v] of Object.entries(cfg || {})) if (v != null && Number.isFinite(Number(v))) o[k] = Number(v);
  return o;
};

// ---------- التأخير المتزايد ----------
// attempt يبدأ من 1: first × 2^(attempt-1) بحد max، بالميلي ثانية
export function nextDelay(attempt, firstSec = DEFAULTS.retry_first_seconds, maxSec = DEFAULTS.retry_max_seconds) {
  const a = Math.max(1, Math.floor(Number(attempt) || 1));
  const f = Math.max(0, Number(firstSec) || 0), m = Math.max(f, Number(maxSec) || 0);
  return Math.round(Math.min(f * 2 ** Math.min(a - 1, 40), m) * 1000);
}

// ---------- تصنيف الرد والخطأ ----------
// today: عدّاد «زياراتي اليوم» في ورقة الحفظ بعد الإرسال (أرقام فقط)
const SHORT_KEYS = ['status', 'id', 'visit_date', 'classification', 'next_visit_date', 'whatsapp', 'repeated', 'code', 'message', 'today', 'date', 'pct'];
// الرد المختصر الذي يبقى في الجوال بعد الإرسال (لا بنود ولا ملاحظات)
export function shortResult(resp) {
  if (!resp || typeof resp !== 'object') return null;
  const o = {};
  for (const k of SHORT_KEYS) if (resp[k] != null) o[k] = k === 'whatsapp' ? !!resp[k] : resp[k];
  return o;
}
const REJECT_CODES = new Set(['not_owner', 'cap_reason', 'cap_block', 'teacher_moved', 'not_assigned', 'invalid']);
const pendingOf = (resp) => (resp?.code === 'clock' ? 'clock' : 'late_pending');
const review = (code, text, resp) => ({ state: STATES.REVIEW, reason_code: code, reason_text: text, result: shortResult(resp) });

// kind='visit': رد rpc_visit_submit {status:'accepted'|'duplicate'|'pending'|'rejected'|'conflict'|'off', code?, message?, id, ...}
// kind='trial': رد rpc_trial_visit_save (كائن فيه id)
// يعيد { state, reason_code, reason_text, result }
export function classifyResponse(kind, resp) {
  if (kind === 'trial') {
    if (resp && typeof resp === 'object' && resp.id != null) return { state: STATES.SENT, reason_code: null, reason_text: null, result: { ...shortResult(resp), status: 'accepted' } };
    return { state: STATES.RETRY, reason_code: null, reason_text: null, result: null };
  }
  const st = resp && typeof resp === 'object' ? resp.status : null;
  switch (st) {
    case 'accepted': return { state: STATES.SENT, reason_code: null, reason_text: null, result: shortResult(resp) };
    case 'duplicate':
      // إن أعاد الخادم أن الأصل «معلّقة» (result:'pending') فهي لم تُحسب بعد: تبقى «تحتاج مراجعة» لا «أُرسلت»
      if (resp.result === 'pending' || resp.pending === true) { const c = pendingOf(resp); return review(c, REASON_TEXT[c], resp); }
      return { state: STATES.SENT, reason_code: null, reason_text: null, result: shortResult(resp) };
    case 'pending': { const c = pendingOf(resp); return review(c, REASON_TEXT[c], resp); }
    case 'conflict': return review('conflict', REASON_TEXT.conflict, resp);
    case 'rejected': {
      const code = REJECT_CODES.has(resp.code) ? resp.code : 'invalid';
      const msg = typeof resp.message === 'string' && resp.message.trim() ? resp.message.trim() : '';
      return review(code, code === 'invalid' ? (msg || REASON_TEXT.invalid) : REASON_TEXT[code], resp);
    }
    case 'off': return { state: STATES.RETRY, reason_code: 'off', reason_text: REASON_TEXT.off, result: null };
    default: return { state: STATES.RETRY, reason_code: null, reason_text: null, result: null };   // شكل غير معروف: مؤقت، لا نحكم عليه
  }
}

const AR = /[؀-ۿ]/;
const RAW_NET = /Failed to fetch|NetworkError|Load failed|network/i;
const msgOf = (err) => String((err && typeof err === 'object' ? err.message : err) ?? '').trim();
// خطأ شبكة: رسالة core.js الثابتة، أو رسالة المتصفح الخام قبل الترجمة
export const isNetworkError = (err) => { const m = msgOf(err); return m === NET_MSG || RAW_NET.test(m); };

// يعيد { login:true } أو { state, reason_code, reason_text }
// - انتهاء الجلسة (isAuth أو رسالة الجلسة): لا تغيير للحالة ولا زيادة محاولات، ويتوقف الإرسال حتى الدخول.
// - الزيارة العادية: أي خطأ مرمي مؤقت (الرفض الدائم يأتي رداً لا خطأً).
// - التجريبية: رسالة عربية غير الشبكة والخطأ العام = رفض من الخادم بنصه.
export function classifyError(err, { isAuth, kind = 'visit' } = {}) {
  const m = msgOf(err);
  if ((typeof isAuth === 'function' && isAuth(err)) || m === SESSION_MSG) return { login: true };
  const retry = { state: STATES.RETRY, reason_code: null, reason_text: null, result: null };
  if (kind !== 'trial') return retry;
  if (!m || !AR.test(m) || m === NET_MSG || m === GENERIC_MSG || isNetworkError(err)) return retry;
  return { state: STATES.REVIEW, reason_code: 'trial_invalid', reason_text: m, result: null };
}

// ---------- الانتقالات (دوال خالصة تعيد سجلاً جديداً) ----------
export function toSending(item, now) {
  return { ...item, state: STATES.SENDING, last_try_at: now };
}
// تطبيق نتيجة classifyResponse أو classifyError (غير login) على السجل
export function applyOutcome(item, c, now, cfg) {
  const k = withDefaults(cfg);
  const attempts = (Number(item.attempts) || 0) + 1;
  if (c.state === STATES.SENT) return { ...item, state: STATES.SENT, payload: null, reason_code: null, reason_text: null, attempts, next_at: 0, sent_at: now, result: c.result ?? null };
  if (c.state === STATES.REVIEW) return { ...item, state: STATES.REVIEW, reason_code: c.reason_code ?? 'invalid', reason_text: c.reason_text ?? REASON_TEXT.invalid, attempts, next_at: 0, result: c.result ?? null };
  return { ...item, state: STATES.RETRY, reason_code: c.reason_code ?? null, reason_text: c.reason_text ?? null, attempts,
    next_at: now + nextDelay(attempts, k.retry_first_seconds, k.retry_max_seconds) };
}
// تبويب مات أثناء الإرسال: النتيجة مجهولة، فنعيد الإرسال الآن (آمن: المعرّف نفسه يعود «مكررة»)
export const unstick = (item) => ({ ...item, state: STATES.RETRY, next_at: 0 });

// ---------- العزل والاستحقاق ----------
export const isMine = (item, personId) => !!item && personId != null && personId !== '' && item.person_id === personId;
export const due = (item, now) => !!item && (item.state === STATES.LOCAL || item.state === STATES.RETRY) && (Number(item.next_at) || 0) <= now;
// «لم تُرسل»: ما لم يستلمه الخادم بعد، أو ما ينتظر فعلاً من الموجه. المعلّقة (استلمها الخادم وتنتظر مسؤول الشعبة) والمخفية ليست منها
export const AWAITING_HEAD = new Set(['late_pending', 'clock']);
export const isUnsent = (i) => !!i && i.state !== STATES.SENT && !i.archived_at && !(i.state === STATES.REVIEW && AWAITING_HEAD.has(i.reason_code));
export const pendingCount = (items, personId) => (items || []).filter((i) => isMine(i, personId) && isUnsent(i)).length;
// رفض نهائي من الخادم: يصحّحه الموجه من صفحة الزيارة (فيُستبدل محتوى السجل بالمعرّف نفسه)، أو يخفيه من قائمته
export const REPLACEABLE = new Set(['invalid', 'cap_block', 'teacher_moved', 'not_assigned', 'cap_reason']);
// (لا conflict ولا not_owner: الخادم لم يحفظ منها شيئاً، فتبقى ظاهرة)
export const ARCHIVABLE = new Set(['invalid', 'cap_block', 'teacher_moved', 'not_assigned', 'trial_invalid']);
export const canArchive = (item) => !!item && item.state === STATES.REVIEW && !item.archived_at && ARCHIVABLE.has(item.reason_code);
export const oldestFirst = (a, b) => (a.created_at - b.created_at) || String(a.id).localeCompare(String(b.id));
export const newestFirst = (a, b) => -oldestFirst(a, b);
// أسباب لا تفيد فيها إعادة الإرسال (تنتظر مسؤول الشعبة، أو حكم نهائي على المعرّف)
const NO_RESEND = new Set(['late_pending', 'clock', 'conflict', 'not_owner']);
export const canResend = (item) => !!item && (item.state === STATES.LOCAL || item.state === STATES.RETRY
  || (item.state === STATES.REVIEW && !NO_RESEND.has(item.reason_code)));

// ---------- الحمولة ----------
// مفاتيح فيها أسماء طلاب لا تُحفظ في الجوال أبداً (خطة علاج الاختبارات تُحفظ من ملف المعلم بعد الإرسال)
export const NEVER_STORE = ['exam_plan', 'students'];
export function sanitizePayload(p) {
  const o = { ...(p || {}) };
  for (const k of NEVER_STORE) delete o[k];
  return o;
}
// الحمولة كما تُرسل: الخادم يحدد صاحبها من الجلسة؛ owner للتحقق فقط (لا يساوي الداخل ← رفض)
export const wirePayload = (item, now) => ({ ...item.payload, owner: item.person_id, client_sent_at: new Date(now).toISOString() });

const HASH_SKIP = new Set(['over_cap_reason', 'owner', 'client_sent_at']);
function stable(v, top) {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map((x) => stable(x, false)).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined && !(top && HASH_SKIP.has(k))).sort()
    .map((k) => JSON.stringify(k) + ':' + stable(v[k], false)).join(',') + '}';
}
// بصمة ثابتة لترتيب المفاتيح (cyrb53)، للعرض المحلي فقط؛ الحكم ببصمة الخادم
export function payloadHash(p) {
  const s = stable(p ?? null, true);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
