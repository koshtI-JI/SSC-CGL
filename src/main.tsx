import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from '@app-entry';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { startLiveBuildWatcher } from './utils/autoReloadWatcher.ts';
import './index.css';

// Register VitePWA Workbox Service Worker for offline study & mobile installation
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

export function startAutoReloadWatcher(): () => void {
  if (!import.meta.env.PROD) {
    return () => {};
  }
  const watcher = startLiveBuildWatcher({
    baseUrl: import.meta.env.BASE_URL || '/',
    currentBuildId: import.meta.env.VITE_BUILD_ID || '',
  });
  return watcher.stop;
}

if (import.meta.env.PROD) {
  startAutoReloadWatcher();
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
