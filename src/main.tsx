import { createRoot } from 'react-dom/client';
import App from '@app-entry';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { runLegacyServiceWorkerCleanup } from './utils/legacySwCleanup.ts';
import './index.css';

// Earliest-startup scoped cleanup: unregisters any legacy Path to CGL Service Worker
// and deletes ONLY owned Path to CGL Cache Storage entries. Never registers a new SW
// and never modifies IndexedDB, LocalStorage, or unrelated origin caches.
void runLegacyServiceWorkerCleanup();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
