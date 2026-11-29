import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  advance,
  calendar,
  dateAt,
  programWeek,
} from '../shared/practice.js';
import { serve } from '../worker/serve.js';
import production from '../worker/index.js';
import { practiceDate } from '../worker/practice-date.js';

test('Amsterdam midnight and both daylight-saving transitions', () => {
  for (const [utc, expected] of [
    ['2026-03-28T22:59Z', '2026-03-28'],
    ['2026-03-28T23:00Z', '2026-03-29'],
    ['2026-03-29T01:00Z', '2026-03-29'],
    ['2026-03-29T22:00Z', '2026-03-30'],
    ['2026-10-24T22:00Z', '2026-10-25'],
    ['2026-10-25T01:00Z', '2026-10-25'],
    ['2026-10-25T22:59Z', '2026-10-25'],
    ['2026-10-25T23:00Z', '2026-10-26'],
  ])
    assert.equal(practiceDate(Date.parse(utc)), expected);
});

test('84-day calendar retains the original program and future dates stay upcoming', () => {
  const start = '2026-03-27';
  const dates = calendar(start, dateAt(start, 3), [
    { date: start, status: 'completed' },
    { date: dateAt(start, 2), status: 'partial' },
  ]);
  assert.equal(dates.length, 84);
  assert.deepEqual(
    dates.slice(0, 4).map((d) => d.status),
    ['completed', 'missed', 'partial', 'today'],
  );
  assert.ok(dates.slice(4).every((d) => d.status === 'upcoming'));
  assert.equal(programWeek(dates[83].date, start), 12);
  assert.equal(programWeek(dateAt(start, 84), start), 13);
  assert.equal(
    calendar(start, dateAt(start, 90), []).at(-1).date,
    dates[83].date,
  );
});

test('range completion and bilateral boundaries', () => {
  assert.equal(advance({ step: 2, reps: 9 }, 'finish-range'), null);
  for (let n = 10; n < 15; n++)
    assert.deepEqual(advance({ step: 2, reps: n }, 'finish-range'), {
      step: 3,
      reps: 0,
    });
  assert.deepEqual(advance({ step: 2, reps: 14 }, 'confirm'), {
    step: 3,
    reps: 0,
  });
  assert.deepEqual(advance({ step: 3, reps: 4 }, 'confirm'), {
    step: 3,
    reps: 5,
  });
  assert.deepEqual(advance({ step: 3, reps: 9 }, 'confirm'), {
    step: 4,
    reps: 0,
  });
});

// Run the production SQL and migration against an isolated, in-memory SQLite database.
function d1Binding(sqlite) {
  sqlite.exec(
    readFileSync(
      new URL('../migrations/0001_practice.sql', import.meta.url),
      'utf8',
    ),
  );
  function statement(sql, args = []) {
    return {
      bind: (...values) => statement(sql, values),
      first: async (key) => {
        using stmt = sqlite.prepare(sql);
        const row = stmt.get(...args);
        return key ? row?.[key] : row || null;
      },
      all: async () => {
        using stmt = sqlite.prepare(sql);
        return { results: stmt.all(...args) };
      },
      run: async () => {
        using stmt = sqlite.prepare(sql);
        return { meta: { changes: stmt.run(...args).changes } };
      },
    };
  }
  return { prepare: statement };
}

test('same-day session resumes across clients, retries once and rejects conflicting updates', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-10-25T22:59Z') });
  using sqlite = new DatabaseSync(':memory:');
  const env = { DB: d1Binding(sqlite) };
  const origin = 'https://practice.example';
  const get = (path) =>
    serve(new Request(origin + path), env).then((r) => r.json());
  const today = '2026-10-25';
  const command = (action, version = 0) => ({
    date: today,
    action,
    version,
    operation: crypto.randomUUID(),
  });
  const post = (data, source = origin) =>
    serve(
      new Request(origin + '/api/session', {
        method: 'POST',
        headers: { Origin: source, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
      env,
    );
  assert.equal((await get('/api/today')).start, null);
  assert.equal(
    (await post(command('start'), 'https://elsewhere.example')).status,
    403,
  );
  await Promise.all([post(command('start')), post(command('start'))]);
  const op = command('confirm');
  await post(op); // Drop the reply as if the connection failed after the commit.
  assert.equal((await (await post(op)).json()).session.reps, 1);
  assert.equal((await get('/api/today')).session.reps, 1);
  assert.equal((await post(command('confirm', 0))).status, 409);
  const competing = await Promise.all([
    post(command('confirm', 1)),
    post(command('confirm', 1)),
  ]);
  assert.deepEqual(competing.map((r) => r.status).sort(), [200, 409]);
  assert.equal(
    (await post({ ...command('confirm', 2), date: '2020-01-01' })).status,
    409,
  );
  let { session } = await get('/api/today');
  while (session.status !== 'completed') {
    assert.ok(session.version < 100);
    const response = await post(command('confirm', session.version));
    assert.equal(response.status, 200);
    session = (await response.json()).session;
  }
  assert.equal((await post(command('confirm', session.version))).status, 400);
  assert.deepEqual((await get('/api/history')).sessions, [
    { date: today, status: 'completed' },
  ]);
  assert.equal(
    (await (await post(command('start'))).json()).session.status,
    'completed',
  );
  t.mock.timers.tick(60_000);
  assert.equal((await post(command('start'))).status, 409);
  assert.deepEqual(await get('/api/today'), {
    today: '2026-10-26',
    start: today,
    session: null,
  });
});

test('session page denies framing and preserves the asset response', async () => {
  const page = '<main>Practice session</main>';
  const asset = new Response(page, {
    headers: {
      'Content-Type': 'text/html',
      'Content-Security-Policy': "script-src 'self'",
    },
  });
  const response = await serve(
    new Request('http://127.0.0.1:8787/session/'),
    { ASSETS: { fetch: async () => asset } },
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Content-Type'), 'text/html');
  assert.equal(response.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(
    response.headers.get('Content-Security-Policy'),
    "script-src 'self', frame-ancestors 'none'",
  );
  assert.equal(await response.text(), page);
});

test('production rejects unconfigured, missing and invalid credentials before serving assets or data', async () => {
  const env = {
    ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com',
    ACCESS_AUD: 'audience',
    OWNER_EMAIL: 'owner@example.com',
  };
  for (const path of [
    '/',
    '/assets/style.css',
    '/api/history',
    '/api/session',
  ]) {
    const request = new Request('https://practice.example' + path);
    assert.equal((await production.fetch(request, {})).status, 503);
    assert.equal((await production.fetch(request, env)).status, 403);
    request.headers.set('Cf-Access-Jwt-Assertion', 'invalid');
    assert.equal((await production.fetch(request, env)).status, 403);
  }
});
