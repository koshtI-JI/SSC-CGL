import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProctorEvent,
  canLaunchExamWithCameraPolicy,
  computeCameraPauseTransition,
  isCameraStreamHealthy,
  isVideoTrackHealthy,
  resolveEffectiveCameraPolicy,
} from './cameraPolicy';

test('resolveEffectiveCameraPolicy honors admin required policy and never lets optional flag downgrade it', () => {
  assert.equal(resolveEffectiveCameraPolicy({ cameraPolicy: 'required' }), 'required');
  assert.equal(
    resolveEffectiveCameraPolicy({ cameraPolicy: 'required' }, { studentStrictLock: false }),
    'required'
  );
  assert.equal(resolveEffectiveCameraPolicy({ cameraPolicy: 'optional' }), 'optional');
  assert.equal(
    resolveEffectiveCameraPolicy({ cameraPolicy: undefined }, { studentStrictLock: true }),
    'required'
  );
  assert.equal(
    resolveEffectiveCameraPolicy({ cameraPolicy: 'optional' }, { policyOverride: 'required' }),
    'required'
  );
});

test('isVideoTrackHealthy and isCameraStreamHealthy detect live, ended, disabled, and muted tracks', () => {
  assert.equal(isVideoTrackHealthy({ readyState: 'live', enabled: true, muted: false }), true);
  assert.equal(isVideoTrackHealthy({ readyState: 'ended', enabled: true, muted: false }), false);
  assert.equal(isVideoTrackHealthy({ readyState: 'live', enabled: false, muted: false }), false);
  assert.equal(isVideoTrackHealthy({ readyState: 'live', enabled: true, muted: true }), false);

  assert.equal(
    isCameraStreamHealthy({
      active: true,
      getVideoTracks: () => [{ readyState: 'live', enabled: true, muted: false }],
    }),
    true
  );
  assert.equal(
    isCameraStreamHealthy({
      active: false,
      getVideoTracks: () => [{ readyState: 'live', enabled: true, muted: false }],
    }),
    false
  );
  assert.equal(
    isCameraStreamHealthy({
      active: true,
      getVideoTracks: () => [{ readyState: 'ended', enabled: true, muted: false }],
    }),
    false
  );
  assert.equal(
    isCameraStreamHealthy({
      active: true,
      getVideoTracks: () => [{ readyState: 'live', enabled: true, muted: true }],
    }),
    false
  );
  assert.equal(isCameraStreamHealthy(null), false);
});

test('canLaunchExamWithCameraPolicy blocks required-camera exams without live stream while allowing optional', () => {
  const blocked = canLaunchExamWithCameraPolicy({
    policy: 'required',
    streamHealthy: false,
    permissionDenied: true,
  });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.reason && blocked.reason.includes('required'));

  const allowedRequired = canLaunchExamWithCameraPolicy({
    policy: 'required',
    streamHealthy: true,
    permissionDenied: false,
  });
  assert.equal(allowedRequired.allowed, true);
  assert.equal(allowedRequired.reason, null);

  const allowedOptional = canLaunchExamWithCameraPolicy({
    policy: 'optional',
    streamHealthy: false,
    permissionDenied: true,
  });
  assert.equal(allowedOptional.allowed, true);
});

test('computeCameraPauseTransition pauses on camera loss and resumes on restoration only during active required exams', () => {
  // Active required exam loses camera -> pause
  assert.deepEqual(
    computeCameraPauseTransition({
      policy: 'required',
      streamHealthy: false,
      isPausedForCamera: false,
      completed: false,
      loaded: true,
    }),
    { shouldPause: true, shouldResume: false }
  );

  // Already paused and still unhealthy -> no double pause
  assert.deepEqual(
    computeCameraPauseTransition({
      policy: 'required',
      streamHealthy: false,
      isPausedForCamera: true,
      completed: false,
      loaded: true,
    }),
    { shouldPause: false, shouldResume: false }
  );

  // Camera restored while paused -> resume
  assert.deepEqual(
    computeCameraPauseTransition({
      policy: 'required',
      streamHealthy: true,
      isPausedForCamera: true,
      completed: false,
      loaded: true,
    }),
    { shouldPause: false, shouldResume: true }
  );

  // Optional exam never pauses
  assert.deepEqual(
    computeCameraPauseTransition({
      policy: 'optional',
      streamHealthy: false,
      isPausedForCamera: false,
      completed: false,
      loaded: true,
    }),
    { shouldPause: false, shouldResume: false }
  );

  // Completed exam never pauses
  assert.deepEqual(
    computeCameraPauseTransition({
      policy: 'required',
      streamHealthy: false,
      isPausedForCamera: false,
      completed: true,
      loaded: true,
    }),
    { shouldPause: false, shouldResume: false }
  );
});

test('buildProctorEvent produces structured timestamped event records', () => {
  const evt = buildProctorEvent('exam_paused_for_camera', 'Camera track ended mid-exam', 1731920000000);
  assert.equal(evt.kind, 'exam_paused_for_camera');
  assert.equal(evt.detail, 'Camera track ended mid-exam');
  assert.equal(evt.timestampMs, 1731920000000);
  assert.ok(evt.id.startsWith('proc_exam_paused_for_camera_'));
});
