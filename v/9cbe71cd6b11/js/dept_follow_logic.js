// الأمر 3: منطق خالص (بلا DOM) لمتابعة الموجهين والشاشة 12. كل النصوص العربية هنا في مكان واحد لمراجعة خبير التواصل.
const AR = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n) => String(n ?? 0).replace(/\d/g, (d) => AR[d]);
export const T = {
  loading: 'جارٍ التحميل…',
  err: 'تعذّر تحميل المتابعة. تحقق من الاتصال ثم اضغط «إعادة المحاولة».',
  retry: 'إعادة المحاولة',
  secTitle: 'متابعة الموجهين ودعمهم',
  noSup: 'لا يوجد موجهون على حلقات هذا القسم.',
  noPlan: 'لا خطة زيارات لهذه الفترة',
  noVisit: 'لا زيارة مسجّلة',
  noWaiting: 'لا خطط تنتظر مراجعتك الآن.',
  noLate: 'لا خطط متأخرة في الاعتماد.',
  noTeachers: 'لا يوجد معلمون مطابقون للبحث.',
  allVisited: 'تمت زيارة جميع معلمي هذا الموجه هذا الشهر.',
  waitingTitle: 'خطط تنتظر مراجعتك',
  lateTitle: 'خطط تنتظر اعتماد مسؤولي الأقسام',
  teachersTitle: 'معلمو القسم',
  search: 'بحث بالاسم أو الرقم',
  dept: 'القسم',
  more: 'عرض المزيد',
  openPlan: 'افتح الخطة',
  openTeacher: 'افتح الملف',
};
export const visitedLine = (s) => `الزيارات: اليوم ${arNum(s.visits_today)} • الأسبوع ${arNum(s.visits_week)} • الشهر ${arNum(s.visits_month)}`;
export const unvisitedText = (n) => `بانتظار الزيارة هذا الشهر: ${arNum(n)}`;
// تصريف العدد: ١ مفرد، ٢ مثنى، ٣ إلى ١٠ جمع، وما فوق مفرد منصوب. الصفر يأخذ الجمع.
export const countText = (n, f) => {
  const v = Number(n) || 0;
  if (v === 1) return f.one;
  if (v === 2) return f.two;
  return `${arNum(v)} ${v <= 10 ? f.few : f.many}`;
};
export const WORDS = {
  day: { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يوماً' },
  plan: { one: 'خطة واحدة', two: 'خطتان', few: 'خطط', many: 'خطة' },
  halaqa: { one: 'حلقة واحدة', two: 'حلقتان', few: 'حلقات', many: 'حلقة' },
  teacher: { one: 'معلم واحد', two: 'معلمان', few: 'معلمين', many: 'معلماً' },
  visit: { one: 'زيارة واحدة', two: 'زيارتان', few: 'زيارات', many: 'زيارة' },
};
export const waitText = (days) => {
  const n = Number(days) || 0;
  if (n <= 0) return 'وصلت اليوم';
  return `تنتظر منذ ${countText(n, WORDS.day)}`;
};
export const overdueText = (n, oldest) => `${countText(n, WORDS.plan)} • الأقدم منذ ${countText(oldest, WORDS.day)}`;
export function planInfo(plan) {
  if (!plan) return { text: T.noPlan, status: '' };
  return { text: `الزيارات المخططة: أُنجز ${arNum(plan.done)} من ${arNum(plan.goal)}`, status: plan.status || '' };
}
// الأقدم انتظاراً أولاً، وعند التساوي بالاسم
export const sortWaiting = (rows) => [...(rows || [])].sort((a, b) => (Number(b.waiting_days) || 0) - (Number(a.waiting_days) || 0) || String(a.supervisor || '').localeCompare(String(b.supervisor || ''), 'ar'));
// ترتيب الموجهين: من له خطة تنتظر المراجعة أولاً (الأقدم أولاً)، ثم الأكثر معلمين لم يُزاروا، ثم الباقون أبجدياً. لا ترتيب بعدد الزيارات.
const isWaiting = (s) => !!s.plan && s.plan.status === 'مرفوعة';
export const sortSupervisors = (rows) => [...(rows || [])].sort((a, b) => {
  const wa = isWaiting(a), wb = isWaiting(b);
  if (wa !== wb) return wa ? -1 : 1;
  if (wa && wb) { const d = (Number(b.plan.waiting_days) || 0) - (Number(a.plan.waiting_days) || 0); if (d) return d; }
  const u = (Number(b.unvisited_month) || 0) - (Number(a.unvisited_month) || 0);
  return u || String(a.name || '').localeCompare(String(b.name || ''), 'ar');
});
export const pageInfo = (t) => {
  const total = Number(t?.total) || 0, off = Number(t?.offset) || 0, n = (t?.rows || []).length;
  return { total, shown: Math.min(total, off + n), hasMore: off + n < total, next: off + n };
};
export const shownLine = (t) => { const p = pageInfo(t); return `${arNum(p.shown)} من ${arNum(p.total)}`; };

// ---------- الشاشة 12 ----------
export const A12 = {
  assign: { title: 'إسناد لحلقة', ok: 'حفظ الإسناد' },
  move: { title: 'نقل إلى حلقة', ok: 'حفظ النقل' },
  end: { title: 'إنهاء الإسناد', ok: 'أنهِ الإسناد' },
  reasonMin: 3,
  types: ['أساسي', 'بديل'],
  needHalaqa: 'اختر الحلقة',
  needType: 'اختر نوع الإسناد (أساسي أو بديل)',
  needDate: 'اختر التاريخ',
  needReason: 'اكتب السبب (٣ أحرف على الأقل)',
  previewFirst: 'اضغط «معاينة» لترى أثر التغيير قبل الحفظ.',
  previewOutdated: 'عدّلت بياناتٍ بعد المعاينة. اضغط «معاينة» مرة أخرى.',
  noRows: 'لا يوجد معلمون مطابقون للبحث.',
  noLinks: 'لا حلقات مُسندة إليه الآن.',
  noSupervisor: 'غير محدّد',
  special: 'وضع خاص',
  saved: 'حُفظ التغيير',
  err: 'تعذّر تحميل المعلمين. تحقق من الاتصال ثم اضغط «إعادة المحاولة».',
};
// يعيد قائمة أخطاء عربية (فارغة = صالح للمعاينة)
export function validateAssign(action, f) {
  const e = [];
  if (action === 'assign' || action === 'move') {
    if (!f.halaqa) e.push(A12.needHalaqa);
    if (!A12.types.includes(f.type)) e.push(A12.needType);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || '')) e.push(A12.needDate);
  if (String(f.reason || '').trim().length < A12.reasonMin) e.push(A12.needReason);
  return e;
}
export function previewArgs(action, teacher, f) {
  const p = { action, teacher_id: teacher, date: f.date };
  if (action !== 'end') { p.halaqa = String(f.halaqa); p.type = f.type; }
  if (action !== 'assign') p.link_id = f.link_id;
  return p;
}
// مفتاح يميّز مدخلات المعاينة: أي تغيير بعدها يُبطلها
export const formKey = (action, teacher, f) => JSON.stringify([action, teacher, f.halaqa || '', f.type || '', f.date || '', String(f.reason || '').trim(), f.link_id ?? '']);
export const canSave = (previewed, key, preview) => !!preview && preview.ok === true && previewed === key;
// الحفظ بطلب واحد: rpc_tassign_save تعيد فحوص المعاينة في القاعدة ثم تنفذ الإنهاء والإسناد (بالدالتين القائمتين) في معاملة واحدة، فالنقل ذرّي
export function saveSteps(action, teacher, f) {
  return [{ fn: 'rpc_tassign_save', args: { p: { ...previewArgs(action, teacher, f), reason: String(f.reason).trim() } } }];
}
