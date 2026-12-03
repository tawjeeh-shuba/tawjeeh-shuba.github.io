// أسماء عربية لأعمدة الجداول وأسماء الجداول في «التصدير الكامل» (قرار صاحب النظام 16: عربية ومعها الاسم الأصلي بين قوسين).
// نصوص عرض فقط (لا قيم تُغيَّر). فحص آلي في scripts/phase10_ui_check.mjs يفشل إن ظهر عمود أو جدول بلا اسم عربي.
export const TABLE_AR = {
  persons: 'الأشخاص', person_mobiles: 'الجوالات', person_nationalities: 'الجنسيات', person_aliases: 'أرقام وأسماء بديلة', roles: 'الأدوار', actions: 'الأعمال',
  role_permissions: 'صلاحيات الأدوار', assignments: 'التكليفات', groups: 'المجموعات', departments: 'الأقسام', periods: 'الفترات', halaqat: 'الحلقات',
  halaqa_teachers: 'معلمو الحلقات', halaqa_supervisors: 'إسناد الحلقات', assignment_requests: 'طلبات الإسناد', confirmations: 'يحتاج تأكيد',
  dept_period_summary: 'ملخص الأقسام والفترات', visits: 'الزيارات', visit_grades: 'تقديرات البنود', visit_axis_scores: 'نسب المحاور', visit_acknowledgments: 'الاطلاع على الزيارات',
  teacher_eval_summary: 'ملخص تقييم المعلم', teacher_item_latest: 'آخر تقدير لكل بند', teacher_notes: 'ملاحظات المعلمين', teacher_contact_log: 'سجل التواصل',
  note_categories: 'تصنيفات الملاحظات', eval_forms: 'نماذج التقييم', eval_axes: 'محاور النماذج', eval_items: 'بنود النماذج', eval_levels: 'المستويات',
  grade_scales: 'سلالم التصنيف', grade_bands: 'درجات السلالم', department_forms: 'نماذج الأقسام', visit_types: 'أنواع الزيارات', period_rules: 'قواعد الفترات',
  plan_rules: 'قواعد الخطة', alert_rules: 'قواعد التنبيه', sup_eval_templates: 'قوالب تقويم الموجه', sup_eval_items: 'بنود تقويم الموجه', config_versions: 'إصدارات الإعداد',
  app_settings: 'تعريف الإعدادات', setting_values: 'قيم الإعدادات', setting_group_areas: 'أماكن الإعدادات', change_sets: 'حفظ لوحة التحكم', panel_screens: 'شاشات اللوحة',
  panel_grants: 'منح الشاشات', terms: 'الفصول', hijri_calendar: 'التقويم الهجري', ref_lists: 'القوائم المرجعية', ref_list_items: 'عناصر القوائم',
  import_batches: 'دفعات الاستيراد', export_log: 'سجل التصدير', audit_log: 'السجل',
  exam_kinds: 'أنواع الاختبارات', exam_error_types: 'تصنيفات الأخطاء', exam_error_map: 'ترجمة الملاحظات', exam_batches: 'دفعات الاختبارات',
  exam_results: 'مجاميع الاختبارات', exam_result_errors: 'أخطاء الاختبارات',
  plans: 'الخطط الشهرية', plan_items: 'زيارات الخطط', plan_events: 'سجل اعتماد الخطط', plan_comments: 'نقاش الخطط',
};
export const COL_AR = {
  // المرحلة 11: أعمدة الخطط
  approval_stages: 'مراحل الاعتماد', planned_count: 'الزيارات المخططة', submitted_at: 'وقت الإرسال', reviewed_at: 'وقت المراجعة', reviewed_by: 'راجعها',
  review_note: 'ملاحظة المراجعة', skip_review_reason: 'سبب الاعتماد دون مراجعة', bulk_batch_id: 'دفعة الاعتماد الجماعي', expected_approvers: 'المراجِعون المتوقعون',
  plan_id: 'الخطة', planned_date: 'اليوم المخطط', planned_time: 'الوقت المخطط', postponed_to: 'أُجّلت إلى', postponed_from: 'مؤجلة من', change_note: 'سبب التعديل',
  out_of_plan: 'خارج الخطة', over_max_confirmed: 'فوق الحد الأقصى بتأكيد', updated_by: 'آخر من عدّل', event: 'الحدث', from_status: 'من حالة', to_status: 'إلى حالة',
  author_label: 'الكاتب (وصف)', author_role: 'صفة الكاتب',
  absent: 'غائب',
  accepted_at: 'وقت القبول', accepted_by: 'قبِلها', acting_session_id: 'جلسة العمل باسم موجه', action: 'العملية', action_code: 'العمل', actor_auth_id: 'معرّف دخول الفاعل',
  actor_id: 'الفاعل', actor_label: 'الفاعل (وصف)', actor_person_id: 'الشخص الفاعل', actor_role: 'دور الفاعل', adjust_note: 'ملاحظة التصحيح', affects_points: 'يؤثر في النقاط',
  alert_type: 'نوع التنبيه', alias_type: 'نوع البديل', allow_scope: 'النطاقات المسموحة', allowed: 'مسموح', allowed_forms: 'النماذج المسموحة', applicable_count: 'البنود القابلة للتقييم',
  area: 'المكان', assists_person_id: 'يساعد', at: 'الوقت', audience: 'الجمهور', audience_role: 'دور الجمهور', author_id: 'الكاتب', axis: 'المحور', axis_id: 'المحور', axis_pcts: 'نسب المحاور',
  band_code: 'رمز الدرجة', band_id: 'درجة السلم', body: 'النص', build_phase: 'مرحلة البناء', can_login: 'يدخل الموقع', cancel_reason: 'سبب الإلغاء', cancelled_at: 'وقت الإلغاء',
  cancelled_by: 'ألغاه', category: 'التصنيف', change_set_id: 'رقم الحفظ', channel: 'القناة', classification: 'التقدير', client_saved_at: 'وقت الحفظ في الجوال',
  closing_fields: 'حقول الإغلاق', code: 'الرمز', color: 'اللون', composition: 'التكوين', config_version_id: 'إصدار الإعداد', confirmation_reason: 'سبب التأكيد',
  copied_from_id: 'منسوخ من', counter_limit: 'حد العدّاد', counts: 'يُحتسب', counts_for_official: 'يُحتسب للرسمية', counts_in_plan: 'يُحتسب في الخطة', coverage: 'التغطية',
  coverage_min: 'أدنى تغطية', created_at: 'أُنشئ في', created_by: 'أنشأه', daily_cap: 'الحد اليومي', deactivated_at: 'وقت الإيقاف', deactivated_reason: 'سبب الإيقاف',
  decided_at: 'وقت القرار', decided_by: 'قرّره', decision_note: 'ملاحظة القرار', default_dept_head_view: 'العرض الافتراضي لمسؤول القسم', default_value: 'القيمة الافتراضية',
  department_code: 'القسم', description: 'الوصف', details: 'التفاصيل', display_code: 'الرقم الظاهر', duration_minutes: 'المدة (دقيقة)', end_date: 'تاريخ النهاية',
  end_reason: 'سبب الإنهاء', ended_at: 'وقت الانتهاء', ends_at: 'ينتهي في', eval_scope: 'نطاق التقييم', evaluation_model: 'نموذج التقييم', evidence: 'الشاهد أو الملاحظة',
  evidence_per_item: 'شاهد لكل بند', evidence_required: 'الشاهد مطلوب', expected_total: 'المجموع المتوقع', field: 'الحقل', file_name: 'اسم الملف', filters: 'الفلاتر',
  follow_rule: 'قاعدة المتابعة', follow_up_flag: 'علامة متابعة', form_code: 'رمز النموذج', form_id: 'النموذج', form_version_id: 'إصدار النموذج', from_person_id: 'من الشخص',
  full_eval: 'تقييم كامل', full_name: 'الاسم', full_visits_count: 'عدد الزيارات الكاملة', g_date: 'التاريخ الميلادي', goal: 'الهدف', grantable: 'قابل للمنح', granted_by: 'منحه',
  granted_by_role: 'دور المانح', group_code: 'المجموعة', group_name: 'المجموعة', guide_text: 'نص الإرشاد', h_day: 'اليوم الهجري', h_month: 'الشهر الهجري', h_text: 'التاريخ الهجري',
  h_year: 'السنة الهجرية', halaqa_number: 'رقم الحلقة', halaqat_active: 'الحلقات النشطة', halaqat_no_supervisor: 'حلقات بلا موجه', halaqat_no_teacher: 'حلقات بلا معلم',
  halaqat_total: 'كل الحلقات', has_own_pct: 'له نسبة خاصة', hidden_at: 'وقت الإخفاء', hidden_by: 'أخفاه', hide_reason: 'سبب الإخفاء', holiday_name: 'اسم الإجازة', id: 'المعرّف',
  import_batch_id: 'دفعة الاستيراد', imported_at: 'وقت الاستيراد', improvements: 'للتحسين', in_follow_list: 'في قائمة المتابعة', in_quarterly_exams: 'في الاختبارات الفصلية',
  indicator_key: 'مفتاح المؤشر', individual_meeting: 'لقاء فردي', is_active: 'نشط', is_approved: 'معتمد', is_built: 'مبنية', is_global: 'عام', is_hidden: 'مخفي', is_holiday: 'إجازة',
  is_lowest: 'الأدنى', is_official: 'رسمية', is_readonly: 'للقراءة فقط', is_temporary: 'مؤقت', is_test: 'تجريبي', is_weakest: 'الأضعف', is_workday: 'يوم عمل', item_code: 'رمز البند',
  item_id: 'البند', key: 'المفتاح', kind: 'النوع', label: 'الوصف', label_ar: 'الاسم', last_supervisor_id: 'آخر موجه', last_visit_date: 'تاريخ آخر زيارة', last_visit_id: 'آخر زيارة',
  late_reason: 'سبب التأخير', legacy_data: 'بيانات الأرشيف', legacy_id: 'رقم الأرشيف', legacy_isnad_id: 'رقم الإسناد القديم', legacy_names: 'الأسماء القديمة',
  legacy_score_pct: 'الدرجة في الأرشيف', legacy_sheet: 'ورقة الأرشيف', level_code: 'رمز المستوى', level_counts: 'أعداد المستويات', level_id: 'المستوى', level_name: 'اسم المستوى',
  list_code: 'رمز القائمة', list_name: 'القائمة', management_system_name: 'الاسم في نظام الإدارة', mandatory_in_full: 'إلزامي في التقييم الكامل', max_minutes: 'أقصى مدة (دقيقة)',
  max_score: 'أعلى درجة', max_value: 'أعلى قيمة', max_visits_per_teacher_month: 'أقصى زيارات للمعلم في الشهر', measures: 'المقاييس', min_minutes: 'أدنى مدة (دقيقة)', min_pct: 'أدنى نسبة',
  min_value: 'أدنى قيمة', mobile: 'الجوال', mode: 'الطريقة', month_key: 'الشهر', name: 'الاسم', nationality: 'الجنسية', needs_confirmation: 'يحتاج تأكيد', needs_text: 'يحتاج نصاً',
  needs_track: 'يحتاج مساراً', new_value: 'القيمة الجديدة', next_visit_date: 'موعد الزيارة القادمة', not_rated: 'لم يُقيَّم', note: 'ملاحظة', notes: 'ملاحظات', number: 'الرقم',
  observe_hint: 'تلميح الملاحظة', official_visits_count: 'عدد الزيارات الرسمية', old_value: 'القيمة السابقة', open_confirmations: 'بنود مفتوحة', options: 'الخيارات',
  over_cap_reason: 'سبب تجاوز الحد', params: 'المعاملات', pct: 'النسبة', pct_base: 'أساس النسبة', period_code: 'الفترة', period_detail: 'تفصيل الفترة', period_key: 'الفصل أو الشهر',
  period_kind: 'نوع الفترة', period_label: 'اسم الفترة', person_id: 'الشخص', plan_item_id: 'بند الخطة', points: 'النقاط', preview_summary: 'ملخص المعاينة', priority: 'الأولوية',
  public_notes: 'ملاحظات عامة', published_at: 'وقت النشر', published_by: 'نشره', rated_count: 'البنود المقيَّمة', readonly_note: 'سبب القراءة فقط', reason: 'السبب',
  received_at: 'وقت الوصول', recipients: 'المستلمون', record_key: 'مفتاح السجل', recorded_by: 'سجّلها', requested_by: 'طلبه', requires_reason: 'يحتاج سبباً', resolution: 'الحسم',
  resolved_at: 'وقت الحسم', resolved_by: 'حسمه', restores_change_set_id: 'يسترجع الحفظ', role_code: 'الدور', role_label: 'اسم الدور', row_count: 'عدد الصفوف', row_version: 'إصدار الصف',
  rows: 'عدد الصفوف', scale_code: 'رمز السلم', scale_id: 'السلم', scope: 'النطاق', scope_departments: 'أقسام النطاق', scope_group: 'مجموعة النطاق', scope_kind: 'نوع النطاق',
  scope_ref: 'مرجع النطاق', score_pct: 'الدرجة', scored: 'له درجة', screen_code: 'رمز الشاشة', sector: 'القطاع', sector_source: 'مصدر القطاع', sector_status: 'حالة القطاع',
  severity: 'الشدة', sha256: 'بصمة الملف', shift: 'الوردية', show_in: 'يظهر في', skip_global_min: 'مستثنى من أدنى مدة', sort_order: 'الترتيب', source: 'المصدر', source_key: 'مفتاح المصدر',
  special_labels: 'تسميات خاصة', start_date: 'تاريخ البداية', started_at: 'وقت البدء', starts_at: 'يبدأ في', status: 'الحالة', status_note: 'ملاحظة الحالة', stop_reason: 'سبب الإيقاف',
  stopped_at: 'وقت الإيقاف', stopped_by: 'أوقفه', strengths: 'نقاط القوة', subject: 'الموضوع', subject_key: 'مفتاح الموضوع', suggest_from_points: 'اقتراح من النقاط',
  suggested_type: 'النوع المقترح', supervisor_id: 'الموجه', suspend_reason: 'سبب السحب', suspended_at: 'وقت السحب', suspended_by: 'سحبها', table_name: 'الجدول', teacher_ack: 'اطّلع المعلم',
  teacher_id: 'المعلم', teacher_status: 'حالة المعلم', teachers_current: 'المعلمون الحاليون', term: 'الفصل', test_note: 'ملاحظة الاختبار', tested_students: 'الطلاب المختبَرون',
  time_of_session: 'وقت الزيارة من الحلقة', to_teacher_phone: 'إلى جوال المعلم', track: 'المسار', tracks: 'المسارات', type: 'النوع', unit: 'الوحدة', updated_at: 'عُدّل في',
  valid_from: 'من تاريخ', valid_to: 'إلى تاريخ', value: 'القيمة', value_type: 'نوع القيمة', version_no: 'رقم الإصدار', visit_date: 'تاريخ الزيارة', visit_id: 'الزيارة',
  visit_type_code: 'نوع الزيارة', visits_count: 'عدد الزيارات', visits_per_month: 'الزيارات في الشهر', weak_count: 'عدد البنود الضعيفة', weakest_items: 'أضعف البنود', weekday: 'يوم الأسبوع',
  weight: 'الوزن',
  // المرحلة 10: الاختبارات
  period_unit: 'وحدة الفترة', source_field: 'مصدر النص', pattern: 'النص أو النمط', error_code: 'التصنيف', source_kind: 'نوع المصدر', source_label: 'وصف المصدر', files: 'الملفات',
  files_sha256: 'بصمة الملفات', rows_read: 'الصفوف المقروءة', rows_duplicate: 'المكرر حرفياً', results_n: 'عدد المجاميع', tested_n: 'عدد المختبَرين', confirm_results: 'مجاميع تحتاج تأكيداً',
  teachers_matched: 'المعلمون المطابقون', teachers_unmatched: 'المعلمون غير المطابقين', reconciliation: 'المطابقة', created_label: 'أنشأه (وصف)', batch_id: 'الدفعة', exam_kind: 'نوع الاختبار',
  period_no: 'رقم الفصل أو الشهر', date_from: 'من تاريخ', date_to: 'إلى تاريخ', match_basis: 'أساس مطابقة المعلم', legacy_teacher_no: 'رقم المعلم في الملف', legacy_teacher_name: 'اسم المعلم في الملف',
  legacy_department: 'القسم في الملف', halaqa_basis: 'أساس تحديد الحلقة', tested: 'المختبَرون', passed: 'الناجحون', failed: 'الراسبون', excluded: 'المستبعدون', no_result: 'لم تُرصد نتيجة',
  confirm_reason: 'سبب «يحتاج تأكيد»', grain_key: 'مفتاح المجموع', superseded_by: 'استبدلته الدفعة', status_changed_at: 'وقت تغيّر الحالة', result_id: 'المجموع', mentions: 'عدد الملاحظات',
};
// احتياط لعمود يُضاف مستقبلاً قبل أن يُترجم: لا يظهر إنجليزياً وحده أبداً
export const colLabel = (k) => `${COL_AR[k] || 'عمود'} (${k})`;
export const tableLabel = (t) => TABLE_AR[t] || 'جدول';
// «التصدير الكامل بعناوين عربية خالصة» (مفتاح export.full_arabic_only): الاسم العربي وحده بلا القوسين. colLabel أعلاه لا يتغير.
export const labelAr = (k) => COL_AR[k] || 'عمود';
// إن اشترك عنوانان عربيان في ورقة واحدة يُميَّز الثاني فما بعده برقم (لا بالإنجليزية)
export function uniqueLabels(labels) {
  const seen = new Map(); const used = new Set(labels);
  return labels.map((l) => {
    const n = (seen.get(l) || 0) + 1; seen.set(l, n);
    if (n === 1) return l;
    let k = n, c = `${l} (${k})`; while (used.has(c)) c = `${l} (${++k})`;
    used.add(c); return c;
  });
}
