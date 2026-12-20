import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary';
import {
  PWA_EVENT_NEED_REFRESH,
  PWA_EVENT_OFFLINE_READY,
  PWA_EVENT_REGISTER_ERROR,
} from './components/PWAInstallControls';
import './index.css';

const updateSW = registerSW({
  onNeedRefresh() {
    window.dispatchEvent(
      new CustomEvent(PWA_EVENT_NEED_REFRESH, {
        detail: {
          updateSW: () => updateSW(true),
        },
      }),
    );
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent(PWA_EVENT_OFFLINE_READY));
  },
  onRegisterError(error) {
    const message =
      error instanceof Error ? error.message : 'خطا در ثبت سرویس‌ورکر حالت آفلاین.';
    window.dispatchEvent(
      new CustomEvent(PWA_EVENT_REGISTER_ERROR, {
        detail: {message},
      }),
    );
  },
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
