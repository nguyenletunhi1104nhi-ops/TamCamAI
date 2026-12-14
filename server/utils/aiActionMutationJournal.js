import { randomUUID } from 'node:crypto';
import { taskLifecycleFields } from '../../src/utils/taskState.js';

// A mutation and its receipt share one Firestore transaction. The lease only
// permits reclaiming a pre-mutation attempt; its token fences the old worker.
export const ACTION_LEASE_MS = 120000;
export function newExecutionAttempt(record, now) {
  return { ...record, executionProtocol: 3, attemptId: randomUUID(), leaseUntilMs: now + ACTION_LEASE_MS };
}
export function canReclaimExecution(existing, incoming, now) {
  return existing.executionProtocol === 3 && !existing.mutationReceipt &&
    existing.userId === incoming.userId && existing.actionType === incoming.actionType &&
    existing.requestFingerprint === incoming.requestFingerprint &&
    ['executing', 'failed'].includes(existing.status) &&
    Number.isFinite(existing.leaseUntilMs) && existing.leaseUntilMs <= now;
}
export function bindActionMutationJournal({ db, FieldValue, now, context, base }) {
  const ledger = db.collection('aiActionExecutions').doc(context.executionId);
  function check(record) {
    if (!record || record.userId !== context.userId || record.attemptId !== context.attemptId ||
        record.requestFingerprint !== context.requestFingerprint || record.status !== 'executing' ||
        record.mutationReceipt || record.leaseUntilMs <= now()) throw new Error('ACTION_ATTEMPT_FENCED');
  }
  async function mutate(collection, kind, id, fields, userId) {
    const ref = id ? db.collection(collection).doc(id) : db.collection(collection).doc();
    await db.runTransaction(async tx => {
      const execution = await tx.get(ledger);
      check(execution.data());
      const snapshot = kind === 'create' ? null : await tx.get(ref);
      if (kind === 'create') {
        if (fields.userId !== context.userId) throw new Error('FORBIDDEN');
      } else if (userId !== context.userId || !snapshot.exists || snapshot.data().userId !== context.userId) throw new Error('FORBIDDEN');
      let payload = fields;
      if (collection === 'tasks' && kind !== 'delete') {
        const lifecycle = taskLifecycleFields(snapshot?.data() || {}, fields, FieldValue.serverTimestamp());
        payload = { ...fields, completed: lifecycle.completed, completedAt: lifecycle.completedAt };
      }
      if (kind === 'create') tx.create(ref, payload);
      else if (kind === 'update') tx.update(ref, payload);
      else tx.delete(ref);
      tx.update(ledger, { resourceId: ref.id, mutationReceipt: {
        resourceId: ref.id, actionType: context.actionType, requestFingerprint: context.requestFingerprint,
        attemptId: context.attemptId, committedAt: FieldValue.serverTimestamp(),
      }, updatedAt: FieldValue.serverTimestamp() });
    });
    return { id: ref.id };
  }
  return { ...base,
    addTask: payload => mutate('tasks', 'create', '', payload),
    updateTask: (id, fields, uid) => mutate('tasks', 'update', id, fields, uid),
    deleteTask: (id, uid) => mutate('tasks', 'delete', id, {}, uid),
    addCalendarEvent: payload => mutate('calendarEvents', 'create', '', payload),
    updateCalendarEvent: (id, fields, uid) => mutate('calendarEvents', 'update', id, fields, uid),
    deleteCalendarEvent: (id, uid) => mutate('calendarEvents', 'delete', id, {}, uid),
    updateExecution: async (_id, patch) => {
      if (_id !== context.executionId) throw new Error('ACTION_ATTEMPT_FENCED');
      await db.runTransaction(async tx => {
        const snapshot = await tx.get(ledger), record = snapshot.data();
        if (!record || record.status !== 'executing' || record.attemptId !== context.attemptId || record.userId !== context.userId ||
            record.requestFingerprint !== context.requestFingerprint) throw new Error('ACTION_ATTEMPT_FENCED');
        tx.update(ledger, patch);
      });
    },
  };
}

export async function confirmReconciledAction({ db, FieldValue, executionId, userId, requestFingerprint, resourceId, audit, calendar, verifyResource }) {
  const ref = db.collection('aiActionExecutions').doc(executionId);
  await db.runTransaction(async tx => {
    const snapshot = await tx.get(ref), record = snapshot.data(), receipt = record?.mutationReceipt;
    if (!record || record.userId !== userId || record.requestFingerprint !== requestFingerprint ||
        receipt?.resourceId !== resourceId || receipt.requestFingerprint !== requestFingerprint) throw new Error('RECONCILIATION_MISMATCH');
    const resource = await tx.get(db.collection(calendar ? 'calendarEvents' : 'tasks').doc(resourceId));
    if (!verifyResource(resource.exists ? resource.data() : null)) throw new Error('REPLAY_RESULT_CHANGED');
    // Idempotent audit record: no repeated resource writes during reconciliation.
    tx.set(db.collection('aiActionLogs').doc(`reconciled_${executionId}`), audit);
    tx.update(ref, { status: 'completed', verified: true, auditOk: true, updatedAt: FieldValue.serverTimestamp() });
  });
}
