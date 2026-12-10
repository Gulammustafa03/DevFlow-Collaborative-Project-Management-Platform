import assert from 'node:assert/strict';
import test from 'node:test';
import { enqueueToast, removeToast, visibleToasts } from '../src/ui/feedback/toastQueue.js';

test('normalizes messages and drops duplicates without replacing the original', () => {
  const initial = enqueueToast([], { id: 1, title: 'Saved', message: 'Settings updated.' });
  const duplicate = enqueueToast(initial, {
    id: 2,
    title: '  Saved ',
    message: 'Settings updated. ',
    variant: 'success'
  });

  assert.equal(duplicate, initial);
  assert.equal(duplicate[0].id, 1);
  assert.equal(enqueueToast(initial, { id: 3, message: '  ' }), initial);
});

test('allows messages with different titles or variants to stack', () => {
  const message = 'Try again.';
  let queue = enqueueToast([], { id: 1, title: 'Profile', message, variant: 'error' });
  queue = enqueueToast(queue, { id: 2, title: 'Project', message, variant: 'error' });
  queue = enqueueToast(queue, { id: 3, title: 'Project', message, variant: 'success' });

  assert.deepEqual(visibleToasts(queue).map(({ id }) => id), [1, 2, 3]);
});

test('promotes queued notifications in order and deduplicates them before display', () => {
  let queue = [];
  for (let id = 1; id <= 4; id++) {
    queue = enqueueToast(queue, { id, message: `Notification ${id}` });
  }

  assert.deepEqual(visibleToasts(queue).map(({ id }) => id), [1, 2, 3]);
  assert.equal(enqueueToast(queue, { id: 5, message: 'Notification 4' }), queue);

  queue = removeToast(queue, 2);
  assert.deepEqual(visibleToasts(queue).map(({ id }) => id), [1, 3, 4]);

  queue = enqueueToast(queue, { id: 6, message: 'Notification 2' });
  assert.deepEqual(queue.map(({ id }) => id), [1, 3, 4, 6]);
});
