import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';

test('opening the guided session never submits a start or pending save', async (t) => {
  const today = '2026-11-29';
  const operations = [];
  const storage = new Map();
  let session = null;
  let saveUnavailable = true;

  t.mock.method(globalThis, 'fetch', async (path, options) => {
    if (path === '/api/today') return Response.json({ today, session });
    assert.equal(path, '/api/session');
    assert.equal(options.method, 'POST');
    operations.push(JSON.parse(options.body));
    if (saveUnavailable) return Response.json({}, { status: 503 });
    session = { step: 0, reps: 0, version: 0 };
    return Response.json({ session });
  });
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.window = { addEventListener() {} };
  t.after(() => {
    delete globalThis.sessionStorage;
    delete globalThis.window;
    delete globalThis.document;
  });

  async function openPage(load) {
    const elements = Object.fromEntries(
      ['start', 'retry', 'complete', 'feedback', 'loading'].map((id) => [
        id,
        { hidden: id !== 'loading' },
      ]),
    );
    const stepElements = {
      h2: { focus() {} },
      '.confirm': {},
      '.toggle': { addEventListener() {} },
      '.clock-value': {},
      '.rep-count': {},
    };
    const step = {
      hidden: true,
      querySelector: (selector) => stepElements[selector],
    };
    globalThis.document = {
      getElementById: (id) => elements[id],
      querySelectorAll: (selector) =>
        selector === '.exercise-step' ? [step] : [stepElements['.confirm']],
    };
    await import('../client/session.js?' + load);
    await setImmediate();
    return { ...elements, step };
  }

  const fresh = await openPage('fresh');
  assert.equal(fresh.loading.hidden, true);
  assert.equal(fresh.start.hidden, false);
  assert.equal(fresh.step.hidden, true);
  assert.equal(operations.length, 0);

  fresh.start.onclick();
  await setImmediate();
  assert.equal(operations.length, 1);
  assert.equal(operations[0].action, 'start');
  assert.equal(fresh.retry.hidden, false);

  const pending = await openPage('pending');
  assert.equal(pending.start.hidden, true);
  assert.equal(pending.retry.hidden, false);
  assert.equal(operations.length, 1);

  saveUnavailable = false;
  await pending.retry.onclick();
  assert.equal(operations.length, 2);
  assert.deepEqual(operations[0], operations[1]);
  assert.equal(pending.step.hidden, false);
  assert.equal(pending.retry.hidden, true);
  assert.equal(storage.size, 0);

  const resumed = await openPage('resumed');
  assert.equal(resumed.start.hidden, true);
  assert.equal(resumed.step.hidden, false);
  assert.equal(operations.length, 2);
});
