import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  GitCommitHorizontal,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  Settings,
  Upload,
} from 'lucide-react';
import {SaveStatus} from '../types/research';
import {PWAInstallButton} from './PWAInstallControls';

interface HeaderBarProps {
  activeNucleusName: string;
  saveStatus: SaveStatus;
  saveError?: string | null;
  hasRecoverySnapshot?: boolean;
  onRestoreRecovery?: () => void;
  onOpenNucleusModal: () => void;
  onOpenTimelineModal: () => void;
  onOpenSettingsModal: () => void;
  onAddNewRecord: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeNucleusName,
  saveStatus,
  saveError,
  hasRecoverySnapshot = false,
  onRestoreRecovery,
  onOpenNucleusModal,
  onOpenTimelineModal,
  onOpenSettingsModal,
  onAddNewRecord,
  onExportJSON,
  onImportJSON,
}) => {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by iframe policy
    }
  };

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex w-full flex-wrap items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
        {/* Brand & Active Nucleus Context */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-amber-200">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(30 12 12)" />
              <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-30 12 12)" />
              <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(90 12 12)" />
              <circle cx="12" cy="12" r="1.8" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                مدیریت یکپارچه پژوهش‌های هسته‌های علمی
              </h1>
              <span
                role="status"
                title={
                  saveStatus === 'error'
                    ? saveError || 'خطا در ذخیره‌سازی در حافظه مرورگر'
                    : 'تغییرات به صورت محلی در حافظه این مرورگر ذخیره می‌شوند'
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                  saveStatus === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
                    : saveStatus === 'saving'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                }`}
              >
                {saveStatus === 'error' ? (
                  <>
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>خطا در ذخیره</span>
                  </>
                ) : saveStatus === 'saving' ? (
                  <>
                    <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    <span>ذخیره محلی</span>
                  </>
                )}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {activeNucleusName}
            </p>
          </div>
        </div>

        {/* Nucleus Icons + Backup + Settings + Fullscreen + PWA + Primary Action */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenNucleusModal}
            title="مشخصات هسته علمی، اعضا و گزارش‌های دوره‌ای"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>مشخصات هسته</span>
          </button>

          <button
            type="button"
            onClick={onOpenTimelineModal}
            title="نمای تایم‌لاین سیر کلی فعالیت هسته"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GitCommitHorizontal className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>سیر کلی هسته</span>
          </button>

          <div className="hidden h-5 w-px bg-slate-200 dark:bg-slate-700 sm:block" aria-hidden="true" />

          {/* Full JSON Backup / Restore */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={onExportJSON}
              title="دریافت فایل پشتیبان کامل (JSON) برای انتقال بین دستگاه‌ها"
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              <span className="hidden md:inline">پشتیبان‌گیری کامل</span>
              <span className="md:hidden">پشتیبان</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              title="بازیابی اطلاعات از فایل پشتیبان (JSON)"
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              <span className="hidden md:inline">بازیابی</span>
            </button>
            {hasRecoverySnapshot && onRestoreRecovery && (
              <button
                type="button"
                onClick={onRestoreRecovery}
                title="بازگردانی آخرین نسخه پشتیبان خودکار پیش از پاکسازی یا ورود انبوه"
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">بازگشت به پشتیبان</span>
              </button>
            )}
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJSON(file);
                  e.target.value = '';
                }
              }}
            />
          </div>

          <button
            type="button"
            onClick={onOpenSettingsModal}
            title="تنظیمات اندازه فونت، نوع قلم، رنگ پوسته و تنظیمات عمومی"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-4 w-4 text-slate-600 dark:text-slate-300" />
            <span>تنظیمات</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'خروج از حالت تمام‌صفحه' : 'نمایش تمام‌صفحه در مرورگر'}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden lg:inline">خروج از تمام‌صفحه</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                <span className="hidden lg:inline">تمام‌صفحه</span>
              </>
            )}
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={onAddNewRecord}
            className="flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>ثبت پژوهش جدید</span>
          </button>
        </div>
      </div>
    </header>
  );
};
