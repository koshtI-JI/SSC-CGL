/**
 * Plans Firestore write strategy when replaying queued offline mutations.
 * Prevents `PERMISSION_DENIED` on immutable `createdAt` rules by using `updateDoc`
 * whenever a document already exists remotely, and handles offline-created resolved
 * support tickets / reported queries via two-step create('open') -> update('resolved').
 */

export type SyncMutationStrategy = 'create' | 'update' | 'create_then_resolve';

export function planSyncDocMutation(params: {
  remoteExists: boolean;
  entity:
    | 'vipInvite'
    | 'student'
    | 'question'
    | 'test'
    | 'revisionItem'
    | 'task'
    | 'supportTicket'
    | 'reportedQuery';
  status?: 'open' | 'resolved' | string;
}): SyncMutationStrategy {
  if (params.remoteExists) {
    return 'update';
  }
  if (
    (params.entity === 'supportTicket' || params.entity === 'reportedQuery') &&
    params.status &&
    params.status !== 'open'
  ) {
    return 'create_then_resolve';
  }
  return 'create';
}
