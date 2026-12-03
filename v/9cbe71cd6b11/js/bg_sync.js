// الإرسال في الخلفية (الأمر 5، الجزء ج، كروم أندرويد). لا يُحمَّل إلا حين my_profile.ops.bg_sync.
// - تنسخ الصفحة إلى tawjeeh-sw/kv/auth رمز الدخول القصير وحده: {access_token, expires_at, person_id, url, key}.
//   لا refresh_token أبداً؛ ويُحذف الرمز عند الخروج. عامل الخدمة لا يجدّد الجلسة أبداً.
// - كلما بقيت في الطابور زيارة لم تُرسل يُطلب من المتصفح مزامنة «tawjeeh-send»؛ إن كانت الصفحة مفتوحة يطلب العامل منها أن ترسل هي (مرسل واحد).
// - المتصفح الذي لا يدعم المزامنة (الآيفون): جملة في ورقة «حُفظت في جوالك» و«زياراتي المحفوظة» فقط.
// لا يرمي أبداً. العقد: design/دون_شبكة/02_عامل_الخدمة.md (القسم 6)
import { setSendNote, onChange, pendingCount, flushNow } from './offline_ui.js';
import { kvSet, kvDel } from './sw_register.js';

// ===== كل النصوص الظاهرة في مكان واحد (لمراجعة خبير التواصل) =====
export const T = {
  iphone: 'تُرسل زياراتك المحفوظة حين تفتح الموقع والشبكة متوفرة.',
};
export const SYNC_TAG = 'tawjeeh-send';
export const CFG = { readyMs: 5000 };
const MARK = 'tawjeeh.bgs';

// ===== منطق خالص (يُختبر في node) =====
// ما يُكتب لعامل الخدمة: الحقول الخمسة فقط، مسمّاة صراحة (لا نسخ للجلسة كلها، فلا يتسرب refresh_token)
export function authRecord(session, { personId, url, key } = {}) {
  if (!session || typeof session.access_token !== 'string' || !session.access_token || !personId || !url || !key) return null;
  return { access_token: session.access_token, expires_at: Number(session.expires_at) || 0, person_id: personId, url: String(url), key: String(key) };
}
export const supported = (nav = globalThis.navigator, win = globalThis.window) => !!nav && 'serviceWorker' in nav && !!win && 'SyncManager' in win;

let st = null;   // { personId, getSession, url, key, unsub }
async function writeAuth() {
  if (!st) return;
  let s = null; try { s = st.getSession?.(); } catch { s = null; }
  const rec = authRecord(s, st);
  try { if (rec) await kvSet('auth', rec); else await kvDel('auth'); } catch { /* */ }
}
const onSaved = () => { writeAuth(); };
const onCleared = () => { const was = st; st = null; try { was?.unsub?.(); } catch { /* */ } kvDel('auth').catch(() => {}); };
// bgsend: العامل يطلب من الصفحة المفتوحة أن ترسل بطابورها. sw-off: العامل أزال نفسه، فلا يبقى رمز في الجهاز
const onSwMsg = (e) => { const t = e?.data?.t; if (t === 'bgsend' && st) flushNow(); else if (t === 'sw-off') stop(); };
let busy = false;
async function want() {
  if (!st || busy) return;
  let n = 0; try { n = pendingCount(); } catch { n = 0; }
  if (!(n > 0)) return;
  busy = true;
  try {
    const sw = globalThis.navigator.serviceWorker;
    const reg = await Promise.race([sw.ready, new Promise((r) => setTimeout(() => r(null), CFG.readyMs))]);
    if (reg?.sync?.register) await reg.sync.register(SYNC_TAG);
  } catch { /* لا دعم أو رفض: تُرسل حين يُفتح الموقع */ } finally { busy = false; }
}
let wired = false;

export async function start({ personId, getSession, url, key } = {}) {
  try {
    if (!supported()) { setSendNote(T.iphone); return false; }
    if (!personId || typeof getSession !== 'function') return false;
    try { st?.unsub?.(); } catch { /* */ }
    st = { personId, getSession, url, key, unsub: null };
    // العلامة قبل الرمز: إن انقطع شيء بينهما يبقى ما يدلّ الخروج على حذفه (ملاحظة فحص الأمن)
    try { localStorage.setItem(MARK, '1'); } catch { /* */ }
    await writeAuth();
    if (!wired) {
      wired = true;
      globalThis.document?.addEventListener?.('sessionsaved', onSaved);
      globalThis.document?.addEventListener?.('sessioncleared', onCleared);
      globalThis.navigator.serviceWorker.addEventListener?.('message', onSwMsg);
      try { globalThis.navigator.serviceWorker.startMessages?.(); } catch { /* */ }
    }
    st.unsub = onChange(() => { want(); });
    want();
    return true;
  } catch { return false; }
}

export async function stop() {
  try { st?.unsub?.(); } catch { /* */ }
  st = null;
  try { await kvDel('auth'); } catch { /* */ }
  try { localStorage.removeItem(MARK); } catch { /* */ }
}
