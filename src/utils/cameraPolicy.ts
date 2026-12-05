import type { CameraPolicy, MockTestDoc } from '../types/exam';

export type ProctorEventKind =
  | 'camera_started'
  | 'camera_lost'
  | 'camera_muted'
  | 'camera_restored'
  | 'exam_paused_for_camera'
  | 'exam_resumed';

export interface ProctorEventRecord {
  id: string;
  kind: ProctorEventKind;
  detail: string;
  timestampMs: number;
}

export interface VideoTrackLike {
  readyState?: string;
  enabled?: boolean;
  muted?: boolean;
}

export interface CameraStreamLike {
  active?: boolean;
  getVideoTracks: () => VideoTrackLike[];
}

export const CAMERA_PROCTOR_LIMITATION_NOTE =
  'Browser-side camera enforcement detects permission denial, muted/disabled tracks, and device disconnection. Physical camera lens covering, OS-level virtual cameras, or secondary devices outside the browser remain beyond client-side sandboxing.';

export function resolveEffectiveCameraPolicy(
  test: Pick<MockTestDoc, 'cameraPolicy'>,
  options?: { studentStrictLock?: boolean; policyOverride?: CameraPolicy }
): CameraPolicy {
  if (test.cameraPolicy === 'required') return 'required';
  if (options?.policyOverride === 'required') return 'required';
  if (options?.studentStrictLock) return 'required';
  return 'optional';
}

export function isVideoTrackHealthy(track: VideoTrackLike | null | undefined): boolean {
  if (!track) return false;
  return track.readyState === 'live' && track.enabled !== false && track.muted !== true;
}

export function isCameraStreamHealthy(stream: CameraStreamLike | null | undefined): boolean {
  if (!stream || stream.active === false) return false;
  try {
    const tracks = stream.getVideoTracks();
    if (!Array.isArray(tracks) || tracks.length === 0) return false;
    return tracks.some((t) => isVideoTrackHealthy(t));
  } catch {
    return false;
  }
}

export function canLaunchExamWithCameraPolicy(params: {
  policy: CameraPolicy;
  streamHealthy: boolean;
  permissionDenied?: boolean;
}): { allowed: boolean; reason: string | null } {
  if (params.policy !== 'required') {
    return { allowed: true, reason: null };
  }
  if (params.permissionDenied || !params.streamHealthy) {
    return {
      allowed: false,
      reason:
        'Camera proctoring is required for this exam. Allow webcam access and ensure a live camera feed is active before starting.',
    };
  }
  return { allowed: true, reason: null };
}

export function computeCameraPauseTransition(params: {
  policy: CameraPolicy;
  streamHealthy: boolean;
  isPausedForCamera: boolean;
  completed: boolean;
  loaded: boolean;
}): { shouldPause: boolean; shouldResume: boolean } {
  if (params.policy !== 'required' || params.completed || !params.loaded) {
    return { shouldPause: false, shouldResume: false };
  }
  if (!params.streamHealthy && !params.isPausedForCamera) {
    return { shouldPause: true, shouldResume: false };
  }
  if (params.streamHealthy && params.isPausedForCamera) {
    return { shouldPause: false, shouldResume: true };
  }
  return { shouldPause: false, shouldResume: false };
}

export function buildProctorEvent(
  kind: ProctorEventKind,
  detail: string,
  timestampMs: number = Date.now()
): ProctorEventRecord {
  const safeTs = Number.isFinite(timestampMs) && timestampMs > 0 ? Math.round(timestampMs) : Date.now();
  return {
    id: `proc_${kind}_${safeTs}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    detail: detail.trim().slice(0, 240),
    timestampMs: safeTs,
  };
}
