import { createRoot } from 'react-dom/client';
import App from '@app-entry';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { startLiveBuildWatcher } from './utils/autoReloadWatcher.ts';
import { runLegacyServiceWorkerCleanup } from './utils/legacySwCleanup.ts';
import './index.css';

// Earliest-startup scoped cleanup: unregisters any legacy Path to CGL Service Worker
// and deletes ONLY owned Path to CGL Cache Storage entries. Never registers a new SW
// and never modifies IndexedDB, LocalStorage, or unrelated origin caches.
void runLegacyServiceWorkerCleanup();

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
