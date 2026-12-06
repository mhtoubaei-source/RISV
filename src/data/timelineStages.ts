export interface TimelineStage {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  deliverables: string[];
  estimatedDuration: string;
  responsibleRole: string;
}

/**
 * ساختار ماژولار مراحل سیر کلی فعالیت هسته علمی
 * برای افزودن جزئیات، مستندات یا زیرمرحله‌های بیشتر در آینده، کافی است آبجکت‌های جدید یا فیلدهای تکمیلی به این آرایه اضافه شود.
 */
export const NUCLEUS_TIMELINE_STAGES: TimelineStage[] = [
  {
    id: 'stage_formation',
    order: 1,
    title: 'تشکیل هسته و تصویب موضوعات',
    shortTitle: 'تشکیل هسته',
    description:
      'ثبت مشخصات هسته علمی، معرفی استاد راهنما و اعضای اصلی، و تعیین محورهای کلان پژوهشی.',
    deliverables: ['معرفی‌نامه استاد مسئول', 'لیست اعضای هسته', 'طرح‌نامه اولیه موضوعات'],
    estimatedDuration: '۲ تا ۳ هفته',
    responsibleRole: 'مسئول هسته و دبیرخانه',
  },
  {
    id: 'stage_drafting',
    order: 2,
    title: 'تدوین و تحویل مقالات پژوهشی',
    shortTitle: 'تدوین مقاله',
    description:
      'نگارش مقالات علمی توسط پژوهشگران هسته تحت نظارت استاد راهنما و تحویل نسخه اولیه به مؤسسه.',
    deliverables: ['فایل کامل مقاله (Word / PDF)', 'چکیده ساختاریافته', 'گزارش پیشرفت اولیه'],
    estimatedDuration: '۴ تا ۸ هفته',
    responsibleRole: 'پژوهشگران و استاد راهنما',
  },
  {
    id: 'stage_evaluation',
    order: 3,
    title: 'ارزیابی تخصصی و داوری علمی',
    shortTitle: 'ارزیابی تخصصی',
    description:
      'ارجاع مقالات به ارزیابان ۱، ۲ و ۳، جمع‌بندی فرم‌های داوری و ابلاغ اصلاحات احتمالی به پژوهشگران.',
    deliverables: ['فرم ارزیابی داور اول و دوم', 'فهرست اصلاحات علمی', 'نسخه ویرایش‌شده مقاله'],
    estimatedDuration: '۳ تا ۵ هفته',
    responsibleRole: 'اساتید ارزیاب و واحد پژوهش',
  },
  {
    id: 'stage_chair',
    order: 4,
    title: 'تکمیل فرم و برگزاری کرسی علمی',
    shortTitle: 'برگزاری کرسی',
    description:
      'اخذ تاییدیه نهایی داوران، تکمیل فرم برگزاری کرسی، هماهنگی ناقدان و برگزاری نشست علمی دفاع/ترویجی.',
    deliverables: ['فرم تکمیل‌شده کرسی', 'دعوت‌نامه ناقدان و دبیر نشست', 'صورت‌جلسه برگزاری کرسی'],
    estimatedDuration: '۲ تا ۴ هفته',
    responsibleRole: 'مسئول هسته و پژوهشگر',
  },
  {
    id: 'stage_publication',
    order: 5,
    title: 'چاپ مقاله، گواهی و تسویه نهایی',
    shortTitle: 'چاپ و تسویه',
    description:
      'ارسال به مجلات معتبر، اخذ گواهی پذیرش یا چاپ نهایی مقاله، ثبت گزارش پایانی هسته و تسویه مالی.',
    deliverables: ['گواهی پذیرش / چاپ مقاله', 'گزارش دوره‌ای اختتامیه هسته', 'اسناد تسویه مالی'],
    estimatedDuration: '۴ تا ۱۲ هفته',
    responsibleRole: 'واحد مالی و دبیرخانه علمی',
  },
];
