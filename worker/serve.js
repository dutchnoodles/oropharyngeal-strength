import { advance } from '../shared/practice.js';
import { exercises } from '../shared/exercises.js';
import { practiceDate } from './practice-date.js';

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
const columns = 'date, step, reps, version, status';
const read = (db, date) =>
  db
    .prepare(
      'SELECT ' + columns + ', last_operation FROM sessions WHERE date = ?',
    )
    .bind(date)
    .first();

async function update(request, db, today) {
  if (
    request.headers.get('Origin') !== new URL(request.url).origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  )
    return json({ error: 'Invalid request origin or type.' }, 403);
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.operation !== 'string' ||
    !/^[a-f0-9-]{36}$/i.test(body.operation)
  )
    return json({ error: 'Invalid operation.' }, 400);
  if (body.date !== today)
    return json(
      { error: 'A new practice day has started.', code: 'new-day' },
      409,
    );
  if (body.action === 'start') {
    await db
      .prepare(
        'INSERT INTO sessions (date) VALUES (?) ON CONFLICT(date) DO NOTHING',
      )
      .bind(today)
      .run();
    return json({ session: await read(db, today) });
  }
  const current = await read(db, today);
  if (!current || !Number.isInteger(body.version))
    return json({ error: 'Start the session first.' }, 400);
  if (current.last_operation === body.operation)
    return json({ session: current });
  if (current.version !== body.version)
    return json({ code: 'stale', session: current }, 409);
  const next = advance(current, body.action);
  if (!next)
    return json({ error: 'This action is unavailable for this step.' }, 400);
  const status = next.step === exercises.length ? 'completed' : 'partial';
  const result = await db
    .prepare(
      'UPDATE sessions SET step=?, reps=?, version=version+1, status=?, last_operation=? WHERE date=? AND version=?',
    )
    .bind(next.step, next.reps, status, body.operation, today, current.version)
    .run();
  const saved = await read(db, today);
  if (!result.meta.changes && saved.last_operation !== body.operation)
    return json({ code: 'stale', session: saved }, 409);
  return json({ session: saved });
}

export async function serve(request, env) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith('/api/')) {
    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    response.headers.append('Content-Security-Policy', "frame-ancestors 'none'");
    response.headers.set('X-Frame-Options', 'DENY');
    return response;
  }
  const today = practiceDate();
  if (request.method === 'GET' && path === '/api/history') {
    const { results: sessions } = await env.DB.prepare(
      'SELECT date, status FROM sessions ORDER BY date',
    ).all();
    return json({ today, start: sessions[0]?.date || null, sessions });
  }
  if (request.method === 'GET' && path === '/api/today') {
    const start = await env.DB.prepare(
      'SELECT MIN(date) AS start FROM sessions',
    ).first('start');
    return json({ today, start, session: await read(env.DB, today) });
  }
  if (request.method === 'POST' && path === '/api/session')
    return update(request, env.DB, today);
  return json({ error: 'Unknown practice endpoint.' }, 404);
}
