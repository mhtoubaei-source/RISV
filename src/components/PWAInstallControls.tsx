import React, {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, Download, RefreshCw, Share, WifiOff, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export const PWA_EVENT_NEED_REFRESH = 'risv:sw-need-refresh';
export const PWA_EVENT_OFFLINE_READY = 'risv:sw-offline-ready';
export const PWA_EVENT_REGISTER_ERROR = 'risv:sw-register-error';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEscapeKey(() => setShowIOSGuide(false), showIOSGuide);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        <span>نصب اپلیکیشن</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>نصب در آیفون</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="راهنمای نصب در آیفون و آیپد"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  نصب در آیفون و آیپد
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="بستن راهنمای نصب"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <p className="flex flex-wrap items-center gap-1.5">
                  <span>۱. در نوار مرورگر Safari دکمه</span>
                  <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                    <Share className="h-3 w-3" /> Share
                  </span>
                  <span>را بزنید.</span>
                </p>
                <p>
                  ۲. به پایین اسکرول کنید و گزینه <strong>Add to Home Screen</strong> را انتخاب
                  نمایید.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-accent py-2 text-xs font-medium text-white cursor-pointer"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-lg dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <span>حالت آفلاین — تغییرات فقط در حافظه این دستگاه ذخیره می‌شود.</span>
    </div>
  );
};

export const PWAUpdateBanner: React.FC = () => {
  const [applyUpdate, setApplyUpdate] = useState<(() => Promise<void>) | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    const handleNeedRefresh = (e: Event) => {
      const detail = (e as CustomEvent<{updateSW: () => Promise<void>}>).detail;
      if (detail?.updateSW) {
        setApplyUpdate(() => detail.updateSW);
      }
    };
    const handleOfflineReady = () => {
      setOfflineReady(true);
      window.setTimeout(() => setOfflineReady(false), 4500);
    };
    const handleRegisterError = (e: Event) => {
      const detail = (e as CustomEvent<{message?: string}>).detail;
      setRegisterError(
        detail?.message || 'فعال‌سازی حالت آفلاین در این مرورگر با خطا مواجه شد.',
      );
    };

    window.addEventListener(PWA_EVENT_NEED_REFRESH, handleNeedRefresh);
    window.addEventListener(PWA_EVENT_OFFLINE_READY, handleOfflineReady);
    window.addEventListener(PWA_EVENT_REGISTER_ERROR, handleRegisterError);
    return () => {
      window.removeEventListener(PWA_EVENT_NEED_REFRESH, handleNeedRefresh);
      window.removeEventListener(PWA_EVENT_OFFLINE_READY, handleOfflineReady);
      window.removeEventListener(PWA_EVENT_REGISTER_ERROR, handleRegisterError);
    };
  }, []);

  if (applyUpdate) {
    return (
      <div
        role="alert"
        className="fixed bottom-16 left-4 z-50 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-950 shadow-lg dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100"
      >
        <RefreshCw className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
        <span>نسخه جدید سامانه آماده است.</span>
        <button
          type="button"
          onClick={() => {
            void applyUpdate();
          }}
          className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
        >
          به‌روزرسانی
        </button>
        <button
          type="button"
          onClick={() => setApplyUpdate(null)}
          aria-label="بستن اعلان نسخه جدید"
          className="rounded p-0.5 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-900 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (registerError) {
    return (
      <div
        role="status"
        className="fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 shadow-lg dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200"
      >
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <span>{registerError}</span>
        <button
          type="button"
          onClick={() => setRegisterError(null)}
          aria-label="بستن اعلان خطا"
          className="rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (offlineReady) {
    return (
      <div
        role="status"
        className="fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 shadow-lg dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>سامانه برای باز شدن بدون اینترنت آماده شد.</span>
      </div>
    );
  }

  return null;
};
