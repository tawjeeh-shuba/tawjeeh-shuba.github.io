// الأمر 3: منطق خالص (بلا DOM) لتبويبات ملف المعلم: الإجراءات الإدارية، والدورات، والوضع الخاص.
// الحارس الحقيقي في القاعدة؛ هذا التحقق لتنبيه المستخدم مبكراً فقط.
export const MIN_REASON = 3;
const AR = '٠١٢٣٤٥٦٧٨٩';
export const num = (n) => String(n ?? 0).replace(/\d/g, (d) => AR[d]);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s));

// نص عدّاد الفئة: «لفت نظر: ١ من ٣» أو «تعهد: ٢»
export function counterText(c) {
  const n = num(c?.count || 0);
  return c?.limit != null ? `${c.name}: ${n} من ${num(c.limit)}` : `${c?.name}: ${n}`;
}
// هل بلغ العدّاد حدّه (للتنبيه الهادئ لا للتخويف)
export const atLimit = (c) => c?.limit != null && (c.count || 0) >= c.limit;

export function checkReason(r) {
  return String(r || '').trim().length >= MIN_REASON ? null : `اكتب سبباً لا يقل عن ${num(MIN_REASON)} أحرف`;
}
export function checkAnote(v, today) {
  if (!v.category) return 'اختر الفئة';
  if (!String(v.body || '').trim()) return 'اكتب نص الإجراء';
  if (!isDate(v.noted_on)) return 'اختر تاريخ الإجراء';
  if (v.noted_on > today) return 'اختر تاريخاً لا يتجاوز اليوم';
  return null;
}
export function checkReply(body) { return String(body || '').trim() ? null : 'اكتب نص ردّ المعلم'; }
export function checkCourse(v) {
  if (!String(v.name || '').trim()) return 'اكتب اسم الدورة';
  if (!isDate(v.course_date)) return 'اختر تاريخ الدورة';
  return null;
}
export function checkSpecial(v) {
  if (!isDate(v.start_date)) return 'اختر تاريخ البداية';
  if (!isDate(v.end_date)) return 'اختر تاريخ النهاية';
  if (v.end_date < v.start_date) return 'تاريخ النهاية قبل تاريخ البداية، صحّحه';
  if (!v.reason) return 'اختر السبب';
  return null;
}
// ترتيب الأحدث أولاً بحقل تاريخ ثم وقت الإنشاء (لا يغيّر المصفوفة الأصلية)
export const newestFirst = (rows, key = 'created_at') => [...(rows || [])].sort((a, b) =>
  String(b[key] || '').localeCompare(String(a[key] || '')) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
// مساعد الموجه: الملاحظات للقراءة فقط
export const notesEditable = (d) => !!d?.can_write && !d?.can_write_limited;
export const canEditDetails = (d) => !!d?.can_write || !!d?.can_write_limited;
// مفتاح الميزة من الملف الشخصي (داخل ops أولاً، ثم أعلى مستوى)
export const flag = (profile, k) => profile?.ops?.[k] === true || profile?.[k] === true;
