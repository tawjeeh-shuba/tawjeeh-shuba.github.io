// أوراق «بنود الخطط والزيارات والمساعدون» (الأمر 2): تُحمَّل بـ import() الديناميكي من export.js فقط حين يكون المفتاح export.extra_sheets مشغّلاً.
// خالصة: كل ما تحتاجه (أسماء الأقسام والفترات والتواريخ) تُمرَّر في ctx، فتُختبر في node بلا DOM ولا شبكة.
// الناتج أوراق بصفوف فيها القيم الخام (…_raw) لتضيف export_logic.applyDual العمود الميلادي بجانب كل عمود هجري.
export const TXT = {
  sheets: { rplanItems: 'بنود الخطط العلاجية', followups: 'متابعات الخطط العلاجية', aiItems: 'بنود الخطط بالذكاء الاصطناعي', visitItems: 'بنود الزيارات', assistants: 'المساعدون' },
};
const S = (v) => (v == null ? '' : v);       // لا «null» ولا «undefined» نصاً أبداً
const T = (v) => (v == null || v === 'null' || v === 'undefined' ? '' : v);

// ctx: { depName, perName, hd (تاريخ ISO ← هجري)، dt (وقت ISO ← هجري بوقته)، yes (منطقي ← «نعم» أو فارغ)، showScore، roleName (رمز الدور ← عربي) }
export function extraSheets(d, ctx) {
  const { depName, perName, hd, dt, yes, showScore } = ctx;
  const role = (r) => { const x = ctx.roleName ? ctx.roleName(r) : r; return x && !/[A-Za-z]/.test(x) ? x : ''; };
  const t = (x) => (x ? dt(x) : '');
  const h = (x) => (x ? hd(x) : '');
  const C = (key, label, width) => ({ key, label, ...(width ? { width } : {}) });
  const who = [C('teacher_code', 'رقم المعلم', 10), C('teacher', 'المعلم', 30), C('halaqa', 'الحلقة')];
  const rows = (a) => (Array.isArray(a) ? a : []);

  const rplanItems = { name: TXT.sheets.rplanItems,
    columns: [C('created', 'أُنشئت', 22), ...who, C('dep', 'القسم', 24), C('per', 'الفترة'), C('sup', 'الموجه', 28), C('title', 'عنوان الخطة', 40), C('status', 'حالة الخطة', 14),
      C('n', 'رقم الإجراء'), C('action', 'الإجراء', 60), C('owner', 'المسؤول', 24), C('timing', 'التوقيت', 22)],
    rows: rows(d.rplan_items).map((r) => ({ created: t(r.created), created_raw: S(r.created), teacher_code: S(r.teacher_code), teacher: S(r.teacher), halaqa: S(r.halaqa),
      dep: depName(r.dep), per: perName(r.per), sup: S(r.sup), title: S(r.title), status: S(r.status), n: r.n ?? '', action: S(r.action), owner: S(r.owner), timing: S(r.timing) })) };

  const followups = { name: TXT.sheets.followups,
    columns: [C('plan_created', 'أُنشئت الخطة', 22), ...who, C('dep', 'القسم', 24), C('sup', 'الموجه', 28), C('title', 'عنوان الخطة', 40), C('followed_on', 'يوم المتابعة', 18),
      C('decision', 'القرار', 18), C('result', 'النتيجة', 18), C('measured', 'القياس', 18), C('note', 'ملاحظة', 40), C('linked_visit', 'مربوطة بزيارة'),
      C('extend_weeks', 'أسابيع التمديد'), C('extend_reason', 'سبب التمديد', 34), C('new_follow_up_date', 'موعد المتابعة الجديد', 18), C('created', 'سُجّلت', 22)],
    rows: rows(d.rplan_followups).map((r) => ({ plan_created: t(r.plan_created), plan_created_raw: S(r.plan_created), teacher_code: S(r.teacher_code), teacher: S(r.teacher), halaqa: S(r.halaqa),
      dep: depName(r.dep), sup: S(r.sup), title: S(r.title), followed_on: h(r.followed_on), followed_raw: S(r.followed_on), decision: S(r.decision), result: S(r.result),
      measured: S(r.measured), note: S(r.note), linked_visit: yes(r.linked_visit), extend_weeks: r.extend_weeks ?? '', extend_reason: S(r.extend_reason),
      new_follow_up_date: h(r.new_follow_up_date), new_follow_raw: S(r.new_follow_up_date), created: t(r.created), created_raw: S(r.created) })) };

  const aiItems = { name: TXT.sheets.aiItems,
    columns: [C('created', 'أُنشئت', 22), ...who, C('dep', 'القسم', 24), C('per', 'الفترة'), C('sup', 'الموجه', 28), C('status', 'حالة الخطة', 14),
      C('n', 'رقم البند'), C('item_code', 'رمز البند', 14), C('item_name', 'البند', 30), C('goal', 'الهدف', 50), C('actions', 'الإجراءات', 60)],
    rows: rows(d.ai_items).map((r) => ({ created: t(r.created), created_raw: S(r.created), teacher_code: S(r.teacher_code), teacher: S(r.teacher), halaqa: S(r.halaqa),
      dep: depName(r.dep), per: perName(r.per), sup: S(r.sup), status: S(r.status), n: r.n ?? '', item_code: S(r.item_code), item_name: S(r.item_name), goal: S(r.goal), actions: S(r.actions) })) };

  // الدرجة لا تظهر إلا والمفتاح «إظهار الدرجة في التصدير» مشغّل (حتى لو أرسلها الخادم)
  const vRows = rows(d.visit_items);
  const withScore = !!showScore && vRows.some((r) => r.score != null);
  const visitItems = { name: TXT.sheets.visitItems,
    columns: [C('visit_date_h', 'تاريخ الزيارة (هجري)', 18), C('visit_ref', 'رقم الزيارة', 14), ...who, C('dep', 'القسم', 24), C('per', 'الفترة'), C('sup', 'الموجه', 28),
      C('axis', 'المحور', 26), C('item', 'البند', 40), C('level', 'التقدير', 16), ...(withScore ? [C('score', 'نقاط التقدير')] : []), C('not_rated', 'لم يُقيَّم'), C('evidence', 'الشاهد أو الملاحظة', 50)],
    rows: vRows.map((r) => ({ visit_date_h: h(r.visit_date), visit_date: S(r.visit_date), visit_ref: S(r.visit_ref), teacher_code: S(r.teacher_code), teacher: S(r.teacher), halaqa: S(r.halaqa),
      dep: depName(r.dep), per: perName(r.per), sup: S(r.sup), axis: S(r.axis), item: S(r.item), level: S(r.level), ...(withScore ? { score: r.score } : {}), not_rated: yes(r.not_rated), evidence: S(r.evidence) })) };

  const assistants = { name: TXT.sheets.assistants,
    columns: [C('role', 'الدور', 22), C('code', 'الرقم', 10), C('name', 'الاسم', 32), C('active', 'نشط'), C('dep', 'القسم', 24), C('assists_code', 'رقم من يساعده', 12), C('assists', 'يساعد من', 32), C('since', 'منذ', 18)],
    rows: rows(d.assistants).map((r) => ({ role: role(r.role), code: S(r.code), name: S(r.name), active: yes(r.active), dep: depName(r.dep), assists_code: S(r.assists_code), assists: S(r.assists),
      since: h(r.since), since_raw: S(r.since) })) };

  const out = [rplanItems, followups, aiItems, visitItems, assistants].map(clean);
  return Object.assign(out, { cap: { capped: !!d.capped, limit: d.limit ?? null } });
}
// شبكة أمان أخيرة: لا نص «null» أو «undefined» في أي خلية
function clean(sheet) {
  return { ...sheet, rows: sheet.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' ? T(v) : v == null ? '' : v]))) };
}
