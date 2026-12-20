import React, {useState} from 'react';
import {
  Check,
  Moon,
  Palette,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sun,
  Type,
  X,
} from 'lucide-react';
import {DEFAULT_SETTINGS, THEME_SKINS} from '../data/defaults';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {AppSettings, PersianFontFamily} from '../types/research';
import {toPersianDigits} from '../utils/dateAndFormat';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSampleData: () => void;
  onClearAllTables: () => void;
  onClose: () => void;
}

const FONT_OPTIONS: Array<{
  id: PersianFontFamily;
  label: string;
  sample: string;
  description: string;
}> = [
  {
    id: 'Vazirmatn',
    label: 'وزیرمتن (Vazirmatn)',
    sample: 'مدیریت پژوهش‌های علمی هسته',
    description: 'خوانا، مدرن و استاندارد برای داشبوردهای فارسی',
  },
  {
    id: 'IBM Plex Sans Arabic',
    label: 'آی‌بی‌ام پلکس (IBM Plex)',
    sample: 'مدیریت پژوهش‌های علمی هسته',
    description: 'حرفه‌ای، فنی و بسیار تمیز در جداول داده‌ای',
  },
  {
    id: 'Readex Pro',
    label: 'ریدکس پرو (Readex Pro)',
    sample: 'مدیریت پژوهش‌های علمی هسته',
    description: 'هندسی، نرم و متعادل برای نمایشگرهای دسکتاپ و موبایل',
  },
  {
    id: 'Noto Sans Arabic',
    label: 'نوتو سنس (Noto Sans)',
    sample: 'مدیریت پژوهش‌های علمی هسته',
    description: 'استاندارد، کلاسیک و با کنتراست بالا',
  },
  {
    id: 'Noto Naskh Arabic',
    label: 'نوتو نسخ (Noto Naskh)',
    sample: 'مدیریت پژوهش‌های علمی هسته',
    description: 'سبک نگارشی و پژوهشی مناسب متون علمی',
  },
];

const FONT_SIZE_PRESETS = [
  {label: 'کوچک', value: 13},
  {label: 'استاندارد', value: 14},
  {label: 'متوسط', value: 15},
  {label: 'بزرگ', value: 16},
  {label: 'خیلی بزرگ', value: 18},
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetSampleData,
  onClearAllTables,
  onClose,
}) => {
  const [confirmAction, setConfirmAction] = useState<'none' | 'sample' | 'clear'>('none');

  useEscapeKey(onClose);

  const patch = (partial: Partial<AppSettings>) => {
    onUpdateSettings({...settings, ...partial});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات ظاهری و عمومی سامانه"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent dark:bg-slate-800 dark:text-slate-100">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تنظیمات ظاهری و عمومی سامانه
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                شخصی‌سازی اندازه فونت، نوع قلم، رنگ پوسته و قواعد هشدار
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن تنظیمات"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* 1. Theme Mode & Skin Color */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Palette className="h-4 w-4 text-slate-500" />
              <span>حالت نمایش و رنگ پوسته</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => patch({themeMode: 'light'})}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition cursor-pointer ${
                  settings.themeMode === 'light'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>حالت روشن (روز)</span>
              </button>
              <button
                type="button"
                onClick={() => patch({themeMode: 'dark'})}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition cursor-pointer ${
                  settings.themeMode === 'dark'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>حالت تیره (شب)</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="mb-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                انتخاب رنگ اصلی پوسته (دکمه‌ها و شاخص‌های فعال):
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {THEME_SKINS.map((skin) => {
                  const selected = settings.skinId === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => patch({skinId: skin.id})}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'border-slate-900 bg-white shadow-xs dark:border-slate-200 dark:bg-slate-900'
                          : 'border-slate-200 bg-white/80 hover:bg-white dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                        style={{backgroundColor: skin.primary}}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200">{skin.name}</span>
                    </button>
                  );
                })}

                <label
                  className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.skinId === 'custom'
                      ? 'border-slate-900 bg-white shadow-xs dark:border-slate-200 dark:bg-slate-900'
                      : 'border-slate-200 bg-white/80 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <input
                    type="color"
                    value={settings.customSkinColor || '#2563EB'}
                    onChange={(e) =>
                      patch({skinId: 'custom', customSkinColor: e.target.value})
                    }
                    className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="text-slate-800 dark:text-slate-200">رنگ دلخواه</span>
                </label>
              </div>
            </div>
          </section>

          {/* 2. Font Family & Font Size */}
          <section className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Type className="h-4 w-4 text-slate-500" />
              <span>نوع فونت و اندازه نوشته‌ها</span>
            </div>

            {/* Font Size Controls */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  اندازه پایه فونت کل برنامه:
                </span>
                <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-slate-900 tabular-nums border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  {toPersianDigits(settings.fontSizePx)} پیکسل
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FONT_SIZE_PRESETS.map((preset) => {
                  const active = settings.fontSizePx === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => patch({fontSizePx: preset.value})}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'bg-accent text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {preset.label} ({toPersianDigits(preset.value)})
                    </button>
                  );
                })}
              </div>

              <input
                type="range"
                min={12}
                max={20}
                step={1}
                value={settings.fontSizePx}
                onChange={(e) => patch({fontSizePx: Number(e.target.value)})}
                className="w-full accent-slate-900 dark:accent-slate-200 cursor-pointer"
              />
            </div>

            {/* Font Family Selector */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FONT_OPTIONS.map((font) => {
                const selected = settings.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => patch({fontFamily: font.id})}
                    style={{fontFamily: `'${font.id}', Vazirmatn, sans-serif`}}
                    className={`flex flex-col items-start rounded-xl border p-3 text-right transition cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 dark:border-slate-200 dark:bg-slate-800 dark:ring-slate-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {font.label}
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-slate-900 dark:text-white shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                      {font.sample}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{font.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. General Settings */}
          <section className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <span>تنظیمات عمومی و نمایش جدول</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Delay Threshold */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  تعداد روز پیش‌فرض یادآور جدید
                </label>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  مقدار پیشنهادی هنگام ثبت یادآور جدید برای هر ردیف
                </p>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={settings.delayThresholdDays}
                  onChange={(e) =>
                    patch({
                      delayThresholdDays: Math.max(1, Number(e.target.value) || 10),
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 tabular-nums focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Numeral System */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  فرمت نمایش اعداد
                </span>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  اعداد آمار، مبالغ و تاریخ‌ها
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => patch({numeralSystem: 'fa'})}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      settings.numeralSystem === 'fa'
                        ? 'bg-accent text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    فارسی (۱۲۳)
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({numeralSystem: 'en'})}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      settings.numeralSystem === 'en'
                        ? 'bg-accent text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    لاتین (123)
                  </button>
                </div>
              </div>

              {/* Table Density */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  تراکم ردیف‌های جدول
                </span>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  فاصله عمودی سلول‌ها در دسکتاپ
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => patch({tableDensity: 'comfortable'})}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      settings.tableDensity === 'comfortable'
                        ? 'bg-accent text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    استاندارد
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({tableDensity: 'compact'})}
                    className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                      settings.tableDensity === 'compact'
                        ? 'bg-accent text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    فشرده
                  </button>
                </div>
              </div>
            </div>

            {/* Reset & Clear Controls */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>بازگردانی تنظیمات ظاهری به پیش‌فرض</span>
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmAction('clear')}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
                  >
                    پاکسازی کامل جدول‌ها (شروع از صفر)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('sample')}
                    className="text-xs font-medium text-slate-600 hover:underline dark:text-slate-300 cursor-pointer"
                  >
                    بازگشت به داده‌های نمونه
                  </button>
                </div>
              </div>

              {confirmAction !== 'none' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2.5 dark:border-rose-800 dark:bg-slate-900">
                  <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    {confirmAction === 'clear'
                      ? 'همه ردیف‌های جدول پژوهش، اعضا و گزارش‌ها پاک شود تا از نو وارد کنید؟'
                      : 'اطلاعات فعلی با داده‌های نمونه اولیه جایگزین شود؟'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmAction === 'clear') {
                          onClearAllTables();
                        } else {
                          onResetSampleData();
                        }
                        setConfirmAction('none');
                      }}
                      className="rounded-md bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      بله، انجام شود
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('none')}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                    >
                      لغو
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            ذخیره و بستن
          </button>
        </div>
      </div>
    </div>
  );
};
