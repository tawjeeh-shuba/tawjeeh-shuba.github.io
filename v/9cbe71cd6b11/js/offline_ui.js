// العمل دون شبكة (الأمر 1، الجزء أ): واجهة الجوال — العدّاد، «زياراتي المحفوظة»، تنبيه التخزين، «سجّل دخولك…»، تحذير الخروج، وورقة «حُفظت في جوالك».
// لا يُحمَّل هذا الملف إلا والمفتاح مشغّل. الوحدات offline_* تُحمَّل عند التشغيل فقط. العرض نصٌّ فقط (بلا إدراج HTML).
import { S, h, rpc, icon, nf, hijri, toast, fail, sheet, confirmBox, askForm, badge, clearSession, AuthError } from './core.js';
// أنماط الميزة في ملف مستقل يُحمَّل معها فقط (لا يزيد التحميل الأول)
if (document.head && !document.getElementById?.('offcss')) document.head.append(Object.assign(document.createElement('link'), { id: 'offcss', rel: 'stylesheet', href: new URL('../offline.css', import.meta.url).href }));
const AWAIT_HEAD = new Set(['late_pending', 'clock']);
const ARCH = new Set(['invalid', 'cap_block', 'teacher_moved', 'not_assigned', 'trial_invalid']);

// ===== كل النصوص الظاهرة في مكان واحد (لمراجعة خبير التواصل) =====
export const T = {
  counter: (n) => `زيارات محفوظة لم تُرسل: ${nf(n)}`,
  storageTitle: 'جوالك لا يحفظ الزيارات دون شبكة الآن',
  storageWhy: {
    private: 'السبب: الموقع مفتوح في نافذة خفية (تصفح خفي).',
    denied: 'السبب: المتصفح رفض حفظ البيانات لهذا الموقع.',
    full: 'السبب: مساحة التخزين في جوالك ممتلئة.',
    unsupported: 'السبب: هذا المتصفح لا يدعم الحفظ دون شبكة.',
  },
  storageDo: {
    private: 'احفظ زيارتك كالمعتاد ما دامت الشبكة متوفرة، أو افتح الموقع في نافذة عادية.',
    denied: 'احفظ زيارتك كالمعتاد ما دامت الشبكة متوفرة، أو اسمح للموقع بحفظ البيانات من إعدادات المتصفح.',
    full: 'احفظ زيارتك كالمعتاد ما دامت الشبكة متوفرة، أو أفرغ مساحة في جوالك.',
    unsupported: 'احفظ زيارتك كالمعتاد ما دامت الشبكة متوفرة، أو افتح الموقع بمتصفح آخر.',
  },
  close: 'إغلاق',
  needLogin: 'انتهت جلستك. سجّل دخولك لإرسال زياراتك المحفوظة.',
  loginBtn: 'سجّل الدخول',
  savedTitle: 'حُفظت الزيارة في جوالك',
  savedBody: 'زيارتك محفوظة ولم تُرسل بعد. ستُرسل وحدها عند عودة الشبكة، ولا تحتاج أن تفعل شيئاً.',
  stateLine: (s) => `حالتها الآن: ${s}`,
  examLost: 'خطة علاج الاختبارات تحتاج الشبكة. بعد إرسال الزيارة، أضفها من ملف المعلم.',
  myList: 'زياراتي المحفوظة',
  home: 'الرئيسية',
  listTitle: 'زياراتي المحفوظة',
  listEmpty: 'لا توجد زيارات محفوظة في جوالك',
  listIntro: 'هذه زياراتك المحفوظة في هذا الجوال. لا تُحذف أي زيارة قبل إرسالها.',
  trial: 'تجريبية',
  halaqa: (n) => `الحلقة ${nf(n)}`,
  lastTry: (t) => `آخر محاولة: ${t}`,
  savedAt: (t) => `حُفظت: ${t}`,
  resendAll: 'أعد الإرسال الآن',
  resendDone: 'جارٍ إعادة الإرسال',
  capBtn: 'اكتب سبب التجاوز وأرسل',
  capTitle: 'سبب تجاوز الحد اليومي',
  capIntro: 'بلغت زياراتك الحد اليومي. اكتب سبب الزيارة الإضافية لتُرسل.',
  capField: 'السبب',
  capOk: 'أرسل',
  logoutQ: 'هل تريد تسجيل الخروج؟',
  logoutOk: 'خروج',
  warnTitle: 'تنبيه قبل الخروج',
  warnCount: (n) => `زياراتك التي لم تُرسل بعد: ${nf(n)}`,
  warnBody: 'لن تُمسح هذه الزيارات. تبقى محفوظة في جوالك وتُرسل حين تسجّل دخولك وتتوفر الشبكة.',
  sendNow: 'أرسل الآن',
  exitKeep: 'اخرج وأبقِها محفوظة في هذا الجوال',
  cancel: 'إلغاء',
  states: { local: 'محفوظة في جوالك، لم تُرسل بعد', sending: 'جارٍ الإرسال', sent: 'أُرسلت', retry: 'تعذّر الإرسال، سنعيد المحاولة', review: 'تحتاج مراجعة' },
  reviewFallback: 'تحتاج مراجعتك قبل الإرسال.',
  fixHint: 'لم تُحسب هذه الزيارة. لتسجيلها افتح زيارة المعلم من الرئيسية وسجّلها من جديد بعد تصحيح السبب، ثم أخفِ هذه من قائمتك.',
  hideBtn: 'إخفاء من قائمتي',
  hideQ: 'تُخفى هذه الزيارة من قائمتك ولا تُحسب. هل تريد إخفاءها؟',
  hideOk: 'إخفاء',
  noStore: 'جوالك لا يحفظ الزيارات دون شبكة الآن، فلا توجد زيارات محفوظة فيه.',
};

// ===== منطق خالص (يُختبر بلا متصفح) =====
const RANK = { review: 0, retry: 1, local: 2, sending: 2, sent: 3 };
// «لم تُرسل» (العدّاد وتحذير الخروج): لا المرسلة ولا المخفية ولا المعلّقة التي استلمها الخادم وتنتظر مسؤول الشعبة (القاعدة نفسها في offline_logic.isUnsent)
export const unsentOf = (list, personId) => (list || []).filter((x) => x && x.person_id === personId && x.state !== 'sent' && !x.archived_at && !(x.state === 'review' && AWAIT_HEAD.has(x.reason_code)));
export const canHide = (it) => !!it && it.state === 'review' && !it.archived_at && ARCH.has(it.reason_code);
export const sortItems = (list) => [...(list || [])].sort((a, b) => (RANK[a.state] ?? 2) - (RANK[b.state] ?? 2) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
export const stateKind = (s) => ({ local: 'info', sending: 'info', sent: 'ok', retry: 'warn', review: 'warn' }[s] || 'gray');
export const needsCapReason = (it) => !!it && it.state === 'review' && it.reason_code === 'cap_reason';
export const storageWhy = (why) => T.storageWhy[why] || T.storageWhy.unsupported;
export const storageDo = (why) => T.storageDo[why] || T.storageDo.unsupported;
export const keepNumber = (n) => String(Math.max(0, Math.floor(Number(n) || 0)));

let L = null;            // offline_logic
let queue = null;        // الطابور (null = التخزين غير صالح أو لم يبدأ)
let personId = null;
let goFn = () => {};
const subs = new Set();
const stateText = (s) => L?.STATE_LABEL?.[s] || T.states[s] || '';
const reasonText = (it) => it.reason_text || L?.REASON_TEXT?.[it.reason_code] || (it.state === 'review' ? T.reviewFallback : '');
let snap = [];          // آخر نسخة من سجلات الطابور (list() تعيد Promise)، تُحدَّث مع كل تغيّر
const mine = () => (queue ? snap : []).filter((x) => x.person_id === personId);
const timeText = (iso) => { if (!iso) return ''; try { return new Intl.DateTimeFormat('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'numeric' }).format(new Date(iso)); } catch { return ''; } };

export function pendingCount() { return queue ? unsentOf(snap, personId).length : 0; }

// ===== الأمر 5 (صادرات إضافية فقط؛ لا تغيّر شيئاً ما لم تُستدعَ) =====
const changeSubs = new Set();
let sendNote = null;   // سطر إضافي في ورقة «حُفظت في جوالك» وأعلى «زياراتي المحفوظة» (null = لا سطر)
// اشتراك يُستدعى بعد كل تحديث للعدّاد؛ يعيد دالة إلغاء
export function onChange(fn) { if (typeof fn !== 'function') return () => {}; changeSubs.add(fn); return () => { changeSubs.delete(fn); }; }
// إرسال المستحق الآن بالطابور نفسه (المرسل الواحد والقفل كما هما)؛ لا يرمي
export function flushNow() { try { return Promise.resolve(queue?.flush?.()).catch(() => {}); } catch { return Promise.resolve(); } }
export function isSending() { try { return !!queue?.state?.().sending; } catch { return false; } }
export function setSendNote(text) { sendNote = typeof text === 'string' && text.trim() ? text.trim() : null; }

// ===== البدء =====
// الخروج أو انتهاء الجلسة: لا يُعرض عدّاد أو قائمة أحد بعده (المحفوظ نفسه يبقى في الجوال لصاحبه)
// وبيانات التعبئة (قائمة المعلمين ونماذج الزيارة) تُمسح من الجوال عند الخروج: جوال مشترك لا يبقى فيه منها شيء، وتُعاد من الشبكة بعد الدخول
let cacheStore = null;
document.addEventListener('sessioncleared', () => { try { queue?.stop(); } catch { /* */ } queue = null; personId = null; snap = []; startP = null; document.getElementById('offq')?.remove(); cacheStore?.cacheClear?.().catch(() => {}); });
let startP = null;
export function start(opts = {}) {
  const pid = S.profile?.person_id;
  if (startP && personId === pid) { if (opts.go) goFn = opts.go; return startP; }
  return (startP = startInner(opts).catch(() => {}));
}
async function startInner({ go } = {}) {
  const pid = S.profile?.person_id; if (!pid) return;
  if (queue && personId === pid) { goFn = go || goFn; return; }
  if (queue) { try { queue.stop(); } catch { /* */ } queue = null; }
  goFn = go || goFn; personId = pid;
  const cfg = S.profile?.ops?.offline_cfg || {};
  let St; let Q;
  try { [L, St, Q] = await Promise.all([import('./offline_logic.js'), import('./offline_store.js'), import('./offline_queue.js')]); } catch { drawStorageWarn('unsupported'); return; }
  let pr; try { pr = await St.probeStorage(); } catch { pr = { ok: false, why: 'unsupported' }; }
  if (!pr?.ok) { drawStorageWarn(pr?.why); return; }
  try { await St.requestPersist?.(); } catch { /* */ }
  let store; try { store = await St.openStore(); } catch { drawStorageWarn('unsupported'); return; }
  cacheStore = store;
  import('./offline_cache.js').then((C) => C.purgeCache({ store, personId: pid, maxAgeDays: cfg.cache_days ?? 3 })).catch(() => {});
  // الحقيقية تحمل owner (للتحقق في الخادم فقط؛ صاحبها من الجلسة) ووقت الإرسال؛ والتجريبية حمولتها كما هي
  const send = (rec) => (rec.kind === 'trial' ? rpc('rpc_trial_visit_save', { p: rec.payload }) : rpc('rpc_visit_submit', { p: L.wirePayload(rec, Date.now()) }));
  queue = Q.createQueue({ store, personId: pid, cfg, send, isAuth: (e) => e instanceof AuthError });
  queue.on(async () => { await refresh(); subs.forEach((f) => { try { f(); } catch { /* */ } }); });
  queue.start().then(() => settleReviewed(pid)).catch(() => {});
  await refresh();
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 2500));
  idle(() => ['./visit.js', './visit_simple.js', './visit_timer.js', './wa.js', './off_notice.js'].forEach((m) => import(m).catch(() => {})));
}

// زيارات «تحتاج مراجعة» لأنها وصلت معلّقة: نسأل الخادم عن حالتها، فما قبله مسؤول الشعبة يصير «أُرسلت»
// وللمخفية: إن أكّد الخادم أن عنده نسختها «مرفوضة» تُعلَّم فتُمسح من الجوال بعد مدة الإبقاء (وإلا تبقى)
async function settleReviewed(pid) {
  const vis = (await queue?.list().catch(() => []) || []).filter((x) => x.state === 'review' && ['late_pending', 'clock'].includes(x.reason_code));
  const hid = (await queue?.listHidden?.().catch(() => []) || []).filter((x) => !x.server_kept);
  const ids = [...vis, ...hid].map((x) => x.id).slice(0, 200);
  if (!ids.length || !queue || personId !== pid) return;
  let rows; try { rows = await rpc('rpc_offline_status', { p_ids: ids }); } catch { return; }
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!queue || personId !== pid) return;
    if (r?.result === 'قُبلت') await queue.settle(r.id).catch(() => {});
    else if (r?.result === 'رُفضت' && hid.some((x) => x.id === r.id)) await queue.markKept(r.id).catch(() => {});
  }
}

async function refresh() {
  if (!queue) return;
  try { snap = (await queue.list()) || []; } catch { /* يبقى آخر ما عُرف */ }
  const n = unsentOf(snap, personId).length;
  // رقم واحد للجهاز تقرؤه صفحة الدخول: عدد غير المرسل في الجوال كله (بلا أي بيانات)
  let all = n; try { if (typeof queue.countAll === 'function') all = await queue.countAll(); } catch { /* */ }
  try { localStorage.setItem('tawjeeh.oq.n', keepNumber(all)); } catch { /* */ }
  drawCounter(n);
  drawLoginBar();
  changeSubs.forEach((f) => { try { f(); } catch { /* مشترك معطوب لا يوقف غيره */ } });
}

function drawCounter(n) {
  let b = document.getElementById('offq');
  if (!n) { b?.remove(); return; }
  if (!b) {
    b = h('button', { id: 'offq', class: 'offq', type: 'button', onclick: () => openSavedList() });
    const theme = document.getElementById('theme'); if (theme) theme.before(b); else document.getElementById('top')?.append(b);
  }
  b.replaceChildren(icon('clock', 20), h('span', { class: 'offq-n' }, nf(n)));
  b.setAttribute('aria-label', T.counter(n)); b.setAttribute('title', T.counter(n));
}

function drawLoginBar() {
  let bar = document.getElementById('offlogin');
  const need = !!queue?.state?.().needLogin;
  if (!need) { bar?.remove(); return; }
  if (bar) return;
  bar = h('div', { id: 'offlogin', class: 'offbar', role: 'alert' }, h('span', null, T.needLogin),
    h('button', { class: 'btn sm', type: 'button', onclick: () => { clearSession(); goFn('دخول'); } }, T.loginBtn));
  const v = document.getElementById('view'); if (v) v.before(bar); else document.body.prepend(bar);
}

let warned = false;
function drawStorageWarn(why) {
  if (warned) return;
  try { if (sessionStorage.getItem('tawjeeh.oq.w')) return; sessionStorage.setItem('tawjeeh.oq.w', '1'); } catch { /* */ }
  warned = true;
  const bar = h('div', { id: 'offwarn', class: 'offbar warn', role: 'status' },
    h('div', { class: 'offbar-t' }, h('b', null, T.storageTitle), h('span', null, storageWhy(why)), h('span', null, storageDo(why))),
    h('button', { class: 'btn sm', type: 'button', onclick: () => bar.remove() }, T.close));
  const v = document.getElementById('view'); if (v) v.before(bar); else document.body.prepend(bar);
}

// ===== الحفظ =====
const shape = (rec) => {
  if (!rec) return { state: 'queued', item: null };
  if (rec.state === 'sent') return { state: 'sent', r: rec.result, item: rec };
  if (rec.state === 'review') return { state: 'review', item: rec };
  return { state: 'queued', item: rec };
};
const find = (id) => mine().find((x) => x.id === id) || null;

export async function saveVisit({ p, kind = 'visit', view } = {}) {
  // حفظ قبل أن يكتمل البدء (يجري في وقت الفراغ): ننتظره قليلاً بدل الحفظ المباشر
  if (!queue || personId !== S.profile?.person_id) await Promise.race([start({}), new Promise((r) => setTimeout(r, 3000))]);
  if (!queue) return { mode: 'direct' };
  const id = p?.id || (crypto.randomUUID ? crypto.randomUUID() : null);
  if (!id) return { mode: 'direct' };
  try { await queue.enqueue({ id, kind, payload: { ...p, id }, view, replace: true }); } catch { return { mode: 'direct' }; }
  let rec; try { rec = await queue.sendNow(id); } catch { rec = null; }
  await refresh();
  return shape(rec || find(id));
}

export async function resendWithReason(id, reason) {
  if (!queue) return { state: 'queued', item: null };
  await queue.setCapReason(id, reason);
  let rec; try { rec = await queue.sendNow(id); } catch { rec = null; }
  await refresh();
  return shape(rec || find(id));
}

// ===== الأوراق =====
export function savedLocalSheet(item, { go } = {}) {
  const nav = go || goFn;
  const line = h('p', { class: 'muted small' }, T.stateLine(stateText(item?.state || 'local')));
  const upd = () => { const c = find(item?.id); if (c) line.textContent = T.stateLine(stateText(c.state)); };
  subs.add(upd);
  return sheet({ title: T.savedTitle,
    body: h('div', null, h('p', null, T.savedBody), line, sendNote ? h('p', { class: 'muted small' }, sendNote) : null, item?.view?.exam_plan_lost ? h('p', { class: 'note' }, T.examLost) : null),
    actions: [{ label: T.myList, kind: 'primary', onClick: (close) => { close(); openSavedList(); } }, { label: T.home, onClick: (close) => { close(); nav(''); } }],
    onClose: () => subs.delete(upd) });
}

function itemCard(it, redraw) {
  const v = it.view || {};
  const lt = it.last_try_at || it.last_attempt_at;
  const when = lt ? T.lastTry(timeText(lt)) : T.savedAt(timeText(it.device_saved_at || it.created_at));
  const why = reasonText(it);
  return h('div', { class: 'card offit' },
    h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;align-items:center' },
      h('b', null, v.teacher || ''), v.halaqa != null && v.halaqa !== '' ? h('span', { class: 'muted' }, T.halaqa(v.halaqa)) : null,
      it.kind === 'trial' ? badge(T.trial, 'gold') : null, badge(stateText(it.state), stateKind(it.state))),
    h('p', { class: 'muted small' }, [v.date ? hijri(v.date) : '', typeof v.form === 'string' ? v.form : ''].filter(Boolean).join(' • ')),
    it.state === 'review' && why ? h('p', { class: 'note' }, why) : null,
    it.state === 'review' && ['invalid', 'teacher_moved', 'not_assigned', 'cap_block'].includes(it.reason_code) ? h('p', { class: 'muted small' }, T.fixHint) : null,
    h('p', { class: 'muted small' }, when),
    canHide(it) ? h('button', { class: 'btn sm ghost', type: 'button', onclick: async () => {
      if (!(await confirmBox(T.hideQ, T.hideOk))) return;
      try { await queue?.archive(it.id); await refresh(); } catch (e) { fail(e); }
      redraw();
    } }, T.hideBtn) : null,
    needsCapReason(it) ? h('button', { class: 'btn sm block', type: 'button', onclick: async () => {
      const a = await askForm({ title: T.capTitle, intro: T.capIntro, fields: [{ name: 'reason', label: T.capField, area: true, required: true }], ok: T.capOk });
      if (!a) return;
      try { await resendWithReason(it.id, a.reason); } catch (e) { fail(e); }
      redraw();
    } }, T.capBtn) : null);
}

export function openSavedList() {
  if (!queue) { toast(T.noStore); return null; }
  const body = h('div');
  const redraw = () => {
    const items = sortItems(mine());
    body.replaceChildren(sendNote ? h('p', { class: 'muted small' }, sendNote) : null, h('p', { class: 'muted small' }, T.listIntro), ...(items.length ? items.map((it) => itemCard(it, redraw)) : [h('p', { class: 'empty' }, T.listEmpty)]));
  };
  subs.add(redraw); redraw(); refresh().then(redraw);
  return sheet({ title: T.listTitle, body, onClose: () => subs.delete(redraw),
    actions: [{ label: T.resendAll, kind: 'primary', onClick: async () => { await queue.retryNow(); toast(T.resendDone); redraw(); } }, { label: T.close }] });
}

export async function confirmLogout() {
  await refresh();
  const n = pendingCount();
  if (!n) return confirmBox(T.logoutQ, T.logoutOk, 'danger');
  return new Promise((res) => {
    let done = false; const fin = (v) => { done = true; res(v); };
    sheet({ title: T.warnTitle, body: h('div', null, h('p', null, h('b', null, T.warnCount(n))), h('p', { class: 'muted' }, T.warnBody)),
      onClose: () => { if (!done) res(false); },
      actions: [
        { label: T.sendNow, kind: 'primary', onClick: async (close) => { fin(false); try { await queue.retryNow(); } catch (e) { fail(e); } close(); } },
        { label: T.exitKeep, onClick: (close) => { fin(true); close(); } },
        { label: T.cancel, onClick: (close) => { fin(false); close(); } },
      ] });
  });
}
