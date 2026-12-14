// Actual process death at a controlled boundary; synthetic emulator projects only.
import fs from 'node:fs/promises';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { createFirestoreActionDeps } from '../../server/utils/aiActionFirestoreDeps.js';
import { createAiActionServerRuntime } from '../../server/utils/aiActionServerRuntime.js';
if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) throw Error('Loopback required');
const { body, boundary, projectId } = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
if (projectId !== 'demo-tamcam-action-recovery') throw Error('Synthetic project required');
const db = getFirestore(initializeApp({ projectId }));
const deps = createFirestoreActionDeps({ db, FieldValue });
const bind = deps.forExecution;
deps.forExecution = context => {
  if (boundary === 'before-mutation') process.exit(78);
  const scoped = bind(context);
  const method = { createTask: 'addTask', updateTask: 'updateTask', deleteTask: 'deleteTask',
    createCalendarEvent: 'addCalendarEvent', updateCalendarEvent: 'updateCalendarEvent', deleteCalendarEvent: 'deleteCalendarEvent' }[body.actionType];
  const mutate = scoped[method];
  scoped[method] = async (...args) => { await mutate(...args); process.exit(77); };
  return scoped;
};
await createAiActionServerRuntime(deps).execute({ authUser: { uid: 'owner' }, body });
throw Error('Fault boundary was not reached');
