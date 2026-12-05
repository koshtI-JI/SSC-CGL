import { RemoteControlScreen } from './components/RemoteControlScreen';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useRemoteControl } from './hooks/useRemoteControl';
import { APP_VERSION } from './utils/appVersion';

/**
 * Minimal Maintenance-Only Application Entry (APP_RELEASE_MODE=maintenance).
 *
 * Intentionally excludes StudentDashboard, TcsIonTestEngine, AdminControlCenter,
 * Firebase SDK, and question banks so disabled/maintenance releases never expose
 * the full application while using standard network-direct delivery (ZERO Service Workers)
 * and preserving 100% of IndexedDB & LocalStorage student data.
 */
export default function MaintenanceApp() {
  const { isOnline } = useNetworkStatus();
  const remoteControl = useRemoteControl({
    baseUrl: import.meta.env.BASE_URL || '/',
    installedVersion: APP_VERSION,
  });

  // If app-control.json is unreachable on a brand-new maintenance release load,
  // default visually to MAINTENANCE rather than exposing any app routes.
  const effectiveState =
    remoteControl.state.source === 'default_active'
      ? {
          ...remoteControl.state,
          status: 'MAINTENANCE' as const,
          message:
            'Path to CGL is temporarily unavailable for scheduled maintenance. Your locally saved study progress is safe.',
        }
      : remoteControl.state;

  return (
    <RemoteControlScreen
      controlState={effectiveState}
      checking={remoteControl.checking}
      isOnline={isOnline}
      onRecheckStatus={() => void remoteControl.checkNow()}
      updateReady={false}
      onApplyUpdate={() => {
        window.location.reload();
      }}
    />
  );
}
