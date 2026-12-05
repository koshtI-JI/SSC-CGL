import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../utils/appVersion';
import {
  applyAuthoritativeRemoteControl,
  applyFailedRemoteControlCheck,
  createInitialRemoteControlState,
  fetchRemoteControlDocument,
  loadPersistedRemoteControl,
  REMOTE_CONTROL_POLL_INTERVAL_MS,
  savePersistedRemoteControl,
  shouldBlockNormalAppUsage,
  type RemoteControlState,
} from '../utils/remoteControl';

export interface RemoteControlController {
  state: RemoteControlState;
  checking: boolean;
  isBlocked: boolean;
  checkNow: () => Promise<void>;
}

export function useRemoteControl(options?: {
  baseUrl?: string;
  installedVersion?: string;
  pollIntervalMs?: number;
}): RemoteControlController {
  const baseUrl = options?.baseUrl ?? (import.meta.env.BASE_URL || '/');
  const installedVersion = options?.installedVersion ?? APP_VERSION;
  const pollIntervalMs = options?.pollIntervalMs ?? REMOTE_CONTROL_POLL_INTERVAL_MS;

  const [state, setState] = useState<RemoteControlState>(() =>
    createInitialRemoteControlState(
      installedVersion,
      loadPersistedRemoteControl(),
      typeof navigator !== 'undefined' ? navigator.onLine : true
    )
  );
  const [checking, setChecking] = useState(false);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const checkNow = useCallback(async () => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const run = (async () => {
      setChecking(true);
      const nowMs = Date.now();
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;

      if (!online) {
        setState((prev) =>
          applyFailedRemoteControlCheck(prev, 'Offline — using last-known control policy.', false, nowMs)
        );
        setChecking(false);
        return;
      }

      const result = await fetchRemoteControlDocument({
        baseUrl,
        nowMs,
      });

      if (result.ok) {
        savePersistedRemoteControl({
          document: result.document,
          receivedAtMs: nowMs,
        });
        setState((prev) =>
          applyAuthoritativeRemoteControl(prev, result.document, installedVersion, nowMs)
        );
      } else {
        setState((prev) =>
          applyFailedRemoteControlCheck(prev, result.error, online, nowMs)
        );
      }
      setChecking(false);
    })();

    inFlightRef.current = run;
    try {
      await run;
    } finally {
      inFlightRef.current = null;
    }
  }, [baseUrl, installedVersion]);

  useEffect(() => {
    // 1. Check immediately at application startup
    void checkNow();

    // 2. Recheck when tab becomes visible
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkNow();
      }
    };

    // 3. Recheck on network reconnection
    const handleOnline = () => {
      void checkNow();
    };

    // 4. Conservative periodic poll while online
    const intervalId = window.setInterval(() => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        void checkNow();
      }
    }, pollIntervalMs);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [checkNow, pollIntervalMs]);

  return {
    state,
    checking,
    isBlocked: shouldBlockNormalAppUsage(state),
    checkNow,
  };
}
