import { calendar, dateAt } from '../shared/practice.js';
import { byId, formatDate, get, labels, loadError } from './common.js';

async function showHistory() {
  const { today, start, sessions } = await get('/api/history');
  const days = calendar(start, today, sessions);
  byId('summary').textContent =
    days.filter((d) => d.status === 'completed').length +
    ' / 84 days completed';
  byId('calendar-note').textContent = start
    ? formatDate(start, { dateStyle: 'medium' }) +
      ' – ' +
      formatDate(days.at(-1).date, { dateStyle: 'medium' })
    : 'Your 12 weeks begin when you start your first session. These dates show a preview starting today.';
  for (let i = 0; i < days.length; i += 7) {
    const row = document.createElement('section');
    row.className = 'calendar-row';
    const heading = document.createElement('h3');
    heading.textContent = 'Week ' + (1 + i / 7);
    row.append(heading);
    for (const { date, status } of days.slice(i, i + 7)) {
      const day = document.createElement('div');
      day.className = 'day ' + status + (date === today ? ' current' : '');
      const time = document.createElement('time');
      time.dateTime = date;
      time.textContent = formatDate(date, { day: 'numeric', month: 'short' });
      const label = document.createElement('small');
      label.textContent = labels[status];
      day.append(time, label);
      row.append(day);
    }
    byId('calendar').append(row);
  }
  const extra = start
    ? sessions.filter((s) => s.date >= dateAt(start, 84))
    : [];
  if (extra.length) {
    byId('continued').hidden = false;
    for (const entry of extra.reverse()) {
      const li = document.createElement('li');
      li.textContent =
        formatDate(entry.date, { dateStyle: 'medium' }) +
        ' · ' +
        labels[entry.status];
      byId('continued').querySelector('ul').append(li);
    }
  }
}
showHistory().catch(loadError);
