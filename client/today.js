import { dateAt, programWeek } from '../shared/practice.js';
import { byId, formatDate, get, labels, loadError } from './common.js';

async function showToday() {
  const { today, start, sessions } = await get('/api/history');
  const statuses = new Map(sessions.map((s) => [s.date, s.status]));
  const week = programWeek(today, start);
  const first = dateAt(start || today, (week - 1) * 7);
  const continued = week > 12;
  byId('today-date').textContent = formatDate(today, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  byId('today-date').dateTime = today;
  byId('week-label').textContent = continued
    ? 'Continued practice'
    : 'Week ' + String(week).padStart(2, '0') + ' / 12';
  byId('week-number').textContent = 'Week ' + week;
  let count = 0;
  const marks = {
    completed: '✓',
    partial: '◐',
    missed: '–',
    upcoming: '·',
    today: '○',
  };
  for (let i = 0; i < 7; i++) {
    const date = dateAt(first, i);
    const state =
      statuses.get(date) ||
      (date > today ? 'upcoming' : date === today ? 'today' : 'missed');
    if (state === 'completed') count++;
    const tile = document.createElement('div');
    tile.className = 'mini-day ' + state + (date === today ? ' current' : '');
    tile.title =
      formatDate(date, { day: 'numeric', month: 'short' }) +
      ' · ' +
      labels[state];
    tile.setAttribute('aria-label', tile.title);
    const mark = document.createElement('b');
    mark.textContent = marks[state];
    tile.append(formatDate(date, { weekday: 'short' }), mark);
    byId('week-strip').append(tile);
  }
  byId('week-count').textContent = count;
  const status = statuses.get(today);
  byId('session-action').querySelector('span').textContent =
    status === 'completed'
      ? 'View session'
      : status === 'partial'
        ? 'Resume session'
        : 'Open guided session';
  byId('session-status').textContent =
    status === 'completed'
      ? 'Completed today'
      : status === 'partial'
        ? 'In progress'
        : 'Ready to start';
}
showToday().catch(loadError);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
