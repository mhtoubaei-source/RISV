import {AppDatabase, AppSettings, StatusOption, TableColumn} from '../types/research';

export const STORAGE_KEY = 'scientific_nucleus_research_db_v1';

export interface ThemeSkinPreset {
  id: string;
  name: string;
  primary: string;
  hover: string;
  soft: string;
  text: string;
}

export const THEME_SKINS: ThemeSkinPreset[] = [
  {
    id: 'slate',
    name: 'سرمه‌ای کلاسیک',
    primary: '#0F172A',
    hover: '#1E293B',
    soft: '#F1F5F9',
    text: '#0F172A',
  },
  {
    id: 'indigo',
    name: 'نیلی دانشگاهی',
    primary: '#4338CA',
    hover: '#3730A3',
    soft: '#EEF2FF',
    text: '#3730A3',
  },
  {
    id: 'emerald',
    name: 'زمردی علمی',
    primary: '#047857',
    hover: '#065F46',
    soft: '#ECFDF5',
    text: '#065F46',
  },
  {
    id: 'sky',
    name: 'آبی فیروزه‌ای',
    primary: '#0369A1',
    hover: '#075985',
    soft: '#F0F9FF',
    text: '#075985',
  },
  {
    id: 'crimson',
    name: 'زرشکی اصیل',
    primary: '#9F1239',
    hover: '#881337',
    soft: '#FFF1F2',
    text: '#9F1239',
  },
  {
    id: 'amber',
    name: 'کهربایی گرم',
    primary: '#B45309',
    hover: '#92400E',
    soft: '#FFFBEB',
    text: '#92400E',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  skinId: 'slate',
  fontFamily: 'Vazirmatn',
  fontSizePx: 14,
  delayThresholdDays: 10,
  numeralSystem: 'fa',
  tableDensity: 'comfortable',
};

export const COLOR_PALETTE: Array<{name: string; bgColor: string; textColor: string}> = [
  {name: 'زرد ملایم', bgColor: '#FDE68A', textColor: '#1E293B'},
  {name: 'آبی روشن', bgColor: '#BAE6FD', textColor: '#0C4A6E'},
  {name: 'سبز روشن', bgColor: '#BBF7D0', textColor: '#14532D'},
  {name: 'سبز تیره', bgColor: '#166534', textColor: '#FFFFFF'},
  {name: 'آبی تیره', bgColor: '#1D4ED8', textColor: '#FFFFFF'},
  {name: 'نارنجی ملایم', bgColor: '#FED7AA', textColor: '#7C2D12'},
  {name: 'صورتی / قرمز ملایم', bgColor: '#FECACA', textColor: '#991B1B'},
  {name: 'بنفش ملایم', bgColor: '#DDD6FE', textColor: '#4C1D95'},
  {name: 'خاکستری روشن', bgColor: '#E2E8F0', textColor: '#1E293B'},
  {name: 'سرمه‌ای تیره', bgColor: '#0F172A', textColor: '#FFFFFF'},
  {name: 'زرشکی تیره', bgColor: '#9F1239', textColor: '#FFFFFF'},
  {name: 'فیروزه‌ای ملایم', bgColor: '#A5F3FC', textColor: '#155E75'},
];

export const DEFAULT_INSTITUTION_OPTIONS: StatusOption[] = [
  {
    id: 'inst_awaiting_paper',
    label: 'در انتظار دریافت مقاله',
    bgColor: '#FDE68A',
    textColor: '#1E293B',
  },
  {
    id: 'inst_eval_1',
    label: 'در انتظار دریافت ارزیابی 1',
    bgColor: '#BAE6FD',
    textColor: '#0C4A6E',
  },
  {
    id: 'inst_eval_2',
    label: 'در انتظار دریافت ارزیابی 2',
    bgColor: '#BAE6FD',
    textColor: '#0C4A6E',
  },
  {
    id: 'inst_eval_3',
    label: 'در انتظار دریافت ارزیابی 3',
    bgColor: '#BAE6FD',
    textColor: '#0C4A6E',
  },
  {
    id: 'inst_eval_revision',
    label: 'در انتظار اصلاح ارزیابی',
    bgColor: '#166534',
    textColor: '#FFFFFF',
  },
  {
    id: 'inst_chair_followup',
    label: 'پیگیری برای برگزاری کرسی',
    bgColor: '#FED7AA',
    textColor: '#7C2D12',
  },
  {
    id: 'inst_print_cert',
    label: 'در انتظار گواهی چاپ مقاله',
    bgColor: '#BBF7D0',
    textColor: '#14532D',
  },
];

export const DEFAULT_RESEARCHER_OPTIONS: StatusOption[] = [
  {
    id: 'res_delivered',
    label: 'تحویل مقاله',
    bgColor: '#BBF7D0',
    textColor: '#14532D',
  },
  {
    id: 'res_awaiting_eval',
    label: 'در انتظار ارزیابی',
    bgColor: '#FDE68A',
    textColor: '#1E293B',
  },
  {
    id: 'res_revising',
    label: 'انجام اصلاحات',
    bgColor: '#1D4ED8',
    textColor: '#FFFFFF',
  },
  {
    id: 'res_chair_form',
    label: 'فرم کرسی',
    bgColor: '#FECACA',
    textColor: '#991B1B',
  },
  {
    id: 'res_awaiting_chair',
    label: 'در انتظار کرسی',
    bgColor: '#166534',
    textColor: '#FFFFFF',
  },
  {
    id: 'res_print_followup',
    label: 'پیگیری برای چاپ مقاله',
    bgColor: '#DDD6FE',
    textColor: '#4C1D95',
  },
];

export const DEFAULT_FINANCE_OPTIONS: StatusOption[] = [
  {
    id: 'fin_unpaid',
    label: 'بدون پرداخت',
    bgColor: '#F1F5F9',
    textColor: '#475569',
  },
  {
    id: 'fin_partial',
    label: 'پرداخت جزئی',
    bgColor: '#FDE68A',
    textColor: '#78350F',
  },
  {
    id: 'fin_settled',
    label: 'تسویه کامل',
    bgColor: '#BBF7D0',
    textColor: '#14532D',
  },
];

export const DEFAULT_COLUMNS: TableColumn[] = [
  {id: 'col_fullName', key: 'fullName', label: 'نام و نام خانوادگی', isCore: true, visible: true},
  {id: 'col_phone', key: 'phone', label: 'شماره تماس', isCore: false, visible: true},
  {id: 'col_title', key: 'title', label: 'عنوان پژوهش', isCore: true, visible: true},
  {
    id: 'col_institutionStatus',
    key: 'institutionStatus',
    label: 'وضعیت مؤسسه',
    isCore: true,
    visible: true,
  },
  {
    id: 'col_researcherStatus',
    key: 'researcherStatus',
    label: 'وضعیت پژوهشگر',
    isCore: true,
    visible: true,
  },
  {id: 'col_finance', key: 'finance', label: 'مالی', isCore: true, visible: true},
  {id: 'col_notes', key: 'notes', label: 'توضیحات', isCore: false, visible: true},
];

function daysAgoISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function dateOnlyDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialDatabase(): AppDatabase {
  return {
    version: 1,
    columns: DEFAULT_COLUMNS,
    institutionOptions: DEFAULT_INSTITUTION_OPTIONS,
    researcherOptions: DEFAULT_RESEARCHER_OPTIONS,
    financeOptions: DEFAULT_FINANCE_OPTIONS,
    activeNucleusId: 'nuc_1',
    settings: DEFAULT_SETTINGS,
    nuclei: [
      {
        id: 'nuc_1',
        name: 'هسته علمی مطالعات میان‌رشته‌ای و فناوری‌های نوین',
        supervisor: 'دکتر محمدحسین جعفری',
        establishedDate: dateOnlyDaysAgo(90),
        description:
          'تمرکز بر پژوهش‌های کاربردی، تدوین مقالات علمی-پژوهشی، ارزیابی تخصصی و برگزاری کرسی‌های علمی ترویجی و نظریه‌پردازی.',
        currentStageId: 'stage_evaluation',
        members: [
          {id: 'm1', name: 'دکتر محمدحسین جعفری', role: 'استاد راهنما / مسئول هسته', affiliation: 'هیئت علمی'},
          {id: 'm2', name: 'دکتر سارا کریمی', role: 'دبیر علمی هسته', affiliation: 'پژوهشگر پسادکتری'},
          {id: 'm3', name: 'مهدی رضایی', role: 'پژوهشگر اصلی', affiliation: 'دکتری تخصصی'},
          {id: 'm4', name: 'فاطمه احمدی', role: 'هماهنگ‌کننده پژوهش‌ها', affiliation: 'کارشناس پژوهشی'},
        ],
        reports: [
          {
            id: 'rep_1',
            title: 'گزارش پیشرفت سه‌ماهه اول و ارزیابی اولیه‌ی طرح‌ها',
            date: dateOnlyDaysAgo(14),
            author: 'دکتر محمدحسین جعفری',
            summary:
              'تاکنون ۶ عنوان پژوهش مصوب شده و ۳ مقاله وارد چرخه داوری و ارزیابی تخصصی شده‌اند. هماهنگی برای برگزاری اولین کرسی در ماه آینده در دست اقدام است.',
            createdAt: daysAgoISO(14),
          },
          {
            id: 'rep_2',
            title: 'صورت‌جلسه اول هسته و تصویب محورهای پژوهشی',
            date: dateOnlyDaysAgo(45),
            author: 'دکتر سارا کریمی',
            summary:
              'تقسیم‌کار میان اعضای هسته انجام شد و شاخص‌های زمان‌بندی تحویل مقاله و ارزیابی نهایی گردید.',
            createdAt: daysAgoISO(45),
          },
        ],
      },
    ],
    records: [
      {
        id: 'rec_1',
        fullName: 'علیرضا محمدی',
        phone: '09123456789',
        title: 'تحلیل تطبیقی مدل‌های حکمرانی داده در نظام پژوهش دانشگاهی',
        institutionStatusId: 'inst_eval_1',
        institutionAssignees: ['استاد جعفری'],
        institutionStatusChangedAt: daysAgoISO(12),
        researcherStatusId: 'res_awaiting_eval',
        researcherAssignees: ['دکتر حسینی'],
        researcherStatusChangedAt: daysAgoISO(12),
        financialStatusId: 'fin_partial',
        payments: [
          {
            id: 'pay_101',
            amount: 3500000,
            date: dateOnlyDaysAgo(20),
            paidTo: 'پژوهشگر',
            description: 'پیش‌پرداخت مرحله تحویل نسخه اولیه',
            createdAt: daysAgoISO(20),
          },
          {
            id: 'pay_102',
            amount: 1200000,
            date: dateOnlyDaysAgo(10),
            paidTo: 'ارزیاب ۱ (استاد جعفری)',
            description: 'حق‌الزحمه ارزیابی تخصصی اول',
            createdAt: daysAgoISO(10),
          },
        ],
        notes: 'نسخه اصلاح‌شده فایل پی‌دی‌اف برای ارزیاب اول ارسال شده و پیگیری تلفنی انجام شد.',
        customFields: {},
        createdAt: daysAgoISO(28),
        history: [
          {
            id: 'h_1',
            timestamp: daysAgoISO(28),
            fieldLabel: 'ثبت اولیه پرونده',
            previousValue: '—',
            newValue: 'در انتظار دریافت مقاله',
          },
          {
            id: 'h_2',
            timestamp: daysAgoISO(12),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'در انتظار دریافت مقاله',
            newValue: 'در انتظار دریافت ارزیابی 1',
            detail: 'اسامی مرتبط: استاد جعفری',
          },
          {
            id: 'h_3',
            timestamp: daysAgoISO(12),
            fieldLabel: 'وضعیت پژوهشگر',
            previousValue: 'تحویل مقاله',
            newValue: 'در انتظار ارزیابی',
            detail: 'اسامی مرتبط: دکتر حسینی',
          },
        ],
      },
      {
        id: 'rec_2',
        fullName: 'زهرا سادات حسینی',
        phone: '09128765432',
        title: 'الگوی بهینه‌سازی مشارکت نخبگان در هسته‌های مسئله‌محور',
        institutionStatusId: 'inst_chair_followup',
        institutionAssignees: ['دکتر کریمی', 'استاد طاهری'],
        researcherStatusId: 'res_chair_form',
        institutionStatusChangedAt: daysAgoISO(5),
        researcherAssignees: [],
        researcherStatusChangedAt: daysAgoISO(4),
        financialStatusId: 'fin_partial',
        payments: [
          {
            id: 'pay_201',
            amount: 5000000,
            date: dateOnlyDaysAgo(15),
            paidTo: 'پژوهشگر',
            description: 'پرداخت مرحله اول و دوم پس از تایید داوری',
            createdAt: daysAgoISO(15),
          },
        ],
        notes: 'فرم درخواست کرسی آماده تایید نهایی مدیر گروه است.',
        customFields: {},
        createdAt: daysAgoISO(34),
        history: [
          {
            id: 'h_201',
            timestamp: daysAgoISO(16),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'در انتظار دریافت ارزیابی 2',
            newValue: 'در انتظار اصلاح ارزیابی',
          },
          {
            id: 'h_202',
            timestamp: daysAgoISO(5),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'در انتظار اصلاح ارزیابی',
            newValue: 'پیگیری برای برگزاری کرسی',
            detail: 'اسامی مرتبط: دکتر کریمی، استاد طاهری',
          },
          {
            id: 'h_203',
            timestamp: daysAgoISO(4),
            fieldLabel: 'وضعیت پژوهشگر',
            previousValue: 'انجام اصلاحات',
            newValue: 'فرم کرسی',
          },
        ],
      },
      {
        id: 'rec_3',
        fullName: 'امیرحسین کاظمی',
        phone: '09351122334',
        title: 'کاربرد هوش مصنوعی مولد در مستندسازی میراث علمی معاصر',
        institutionStatusId: 'inst_eval_revision',
        institutionAssignees: ['استاد علوی'],
        institutionStatusChangedAt: daysAgoISO(14),
        researcherStatusId: 'res_revising',
        researcherAssignees: [],
        researcherStatusChangedAt: daysAgoISO(11),
        financialStatusId: 'fin_unpaid',
        payments: [],
        notes: 'پژوهشگر متعهد شده فایل اصلاحات را تا پایان هفته بارگذاری کند.',
        customFields: {},
        createdAt: daysAgoISO(40),
        history: [
          {
            id: 'h_301',
            timestamp: daysAgoISO(14),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'در انتظار دریافت ارزیابی 1',
            newValue: 'در انتظار اصلاح ارزیابی',
            detail: 'اسامی مرتبط: استاد علوی',
          },
          {
            id: 'h_302',
            timestamp: daysAgoISO(11),
            fieldLabel: 'وضعیت پژوهشگر',
            previousValue: 'در انتظار ارزیابی',
            newValue: 'انجام اصلاحات',
          },
        ],
      },
      {
        id: 'rec_4',
        fullName: 'مریم بهرامی',
        phone: '09134455667',
        title: 'واکاوی چالش‌های اخلاقی در پژوهش‌های علوم شناختی',
        institutionStatusId: 'inst_print_cert',
        institutionAssignees: ['فصلنامه مطالعات راهبردی'],
        institutionStatusChangedAt: daysAgoISO(3),
        researcherStatusId: 'res_print_followup',
        researcherAssignees: [],
        researcherStatusChangedAt: daysAgoISO(3),
        financialStatusId: 'fin_settled',
        payments: [
          {
            id: 'pay_401',
            amount: 8500000,
            date: dateOnlyDaysAgo(6),
            paidTo: 'پژوهشگر',
            description: 'تسویه کامل حق‌پژوهش پس از برگزاری موفق کرسی',
            createdAt: daysAgoISO(6),
          },
          {
            id: 'pay_402',
            amount: 2400000,
            date: dateOnlyDaysAgo(8),
            paidTo: 'ارزیاب ۱ و ۲',
            description: 'حق‌الزحمه کامل داوران',
            createdAt: daysAgoISO(8),
          },
        ],
        notes: 'کرسی با موفقیت برگزار شد؛ نامه پذیرش قطعی مجله صادر گردید.',
        customFields: {},
        createdAt: daysAgoISO(55),
        history: [
          {
            id: 'h_401',
            timestamp: daysAgoISO(3),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'پیگیری برای برگزاری کرسی',
            newValue: 'در انتظار گواهی چاپ مقاله',
            detail: 'اسامی مرتبط: فصلنامه مطالعات راهبردی',
          },
        ],
      },
      {
        id: 'rec_5',
        fullName: 'حسین رضوان‌فر',
        phone: '09159988776',
        title: 'طراحی شاخص‌های اثربخشی شبکه‌های علمی و نخبگانی',
        institutionStatusId: 'inst_awaiting_paper',
        institutionAssignees: [],
        institutionStatusChangedAt: daysAgoISO(7),
        researcherStatusId: 'res_delivered',
        researcherAssignees: ['دکتر فراهانی'],
        researcherStatusChangedAt: daysAgoISO(2),
        financialStatusId: 'fin_unpaid',
        payments: [],
        notes: 'نسخه اولیه توسط پژوهشگر ارسال شده، منتظر ثبت رسمی در دبیرخانه مؤسسه.',
        customFields: {},
        createdAt: daysAgoISO(7),
        history: [
          {
            id: 'h_501',
            timestamp: daysAgoISO(2),
            fieldLabel: 'وضعیت پژوهشگر',
            previousValue: 'در انتظار ارزیابی',
            newValue: 'تحویل مقاله',
          },
        ],
      },
      {
        id: 'rec_6',
        fullName: 'نرگس سلیمانی',
        phone: '09127744110',
        title: 'بررسی تطبیقی سیاست‌گذاری علم و فناوری در کشورهای در حال توسعه',
        institutionStatusId: 'inst_eval_2',
        institutionAssignees: ['دکتر شریفی', 'استاد موسوی'],
        institutionStatusChangedAt: daysAgoISO(6),
        researcherStatusId: 'res_awaiting_chair',
        researcherAssignees: [],
        researcherStatusChangedAt: daysAgoISO(6),
        financialStatusId: 'fin_partial',
        payments: [
          {
            id: 'pay_601',
            amount: 4000000,
            date: dateOnlyDaysAgo(18),
            paidTo: 'پژوهشگر',
            description: 'پیش‌پرداخت مصوب قرارداد',
            createdAt: daysAgoISO(18),
          },
        ],
        notes: 'ارزیاب اول نظر مثبت داده و منتظر جمع‌بندی ارزیاب دوم هستیم.',
        customFields: {},
        createdAt: daysAgoISO(22),
        history: [
          {
            id: 'h_601',
            timestamp: daysAgoISO(6),
            fieldLabel: 'وضعیت مؤسسه',
            previousValue: 'در انتظار دریافت ارزیابی 1',
            newValue: 'در انتظار دریافت ارزیابی 2',
            detail: 'اسامی مرتبط: دکتر شریفی، استاد موسوی',
          },
        ],
      },
    ],
  };
}
