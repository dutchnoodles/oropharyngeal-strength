import { exercises } from '../shared/exercises.js';
import { byId, get, loadError } from './common.js';

const panels = [...document.querySelectorAll('.exercise-step')];
const pendingKey = 'palate.pending-operation';
let today,
  session,
  pending,
  sending = false,
  shown = -1;
let timerId,
  remaining = 0,
  deadline = 0,
  duration = 0;
const speak = (message) => {
  byId('feedback').textContent = message;
};

function stopClock() {
  clearInterval(timerId);
  timerId = undefined;
}
function paintClock(panel) {
  panel.querySelector('.clock-value').textContent =
    Math.ceil(remaining / 1000) + 's';
  panel.querySelector('.toggle').textContent = timerId
    ? 'Pause timer'
    : remaining < duration && remaining > 0
      ? 'Resume timer'
      : 'Start timer';
}
function resetClock(panel, exercise) {
  stopClock();
  if (!exercise?.seconds) return;
  duration =
    Number(panel.querySelector('.duration')?.value || exercise.seconds) * 1000;
  remaining = duration;
  paintClock(panel);
}
function toggleClock(panel) {
  if (timerId) {
    remaining = Math.max(0, deadline - Date.now());
    stopClock();
  } else {
    speak('');
    deadline = Date.now() + (remaining || duration);
    timerId = setInterval(() => {
      remaining = Math.max(0, deadline - Date.now());
      if (!remaining) {
        stopClock();
        speak(
          exercises[session.step].id === 'vowel-elevation'
            ? 'Release. Say four quick “ah” sounds, then confirm the set.'
            : 'Release the hold. Confirm when you are ready.',
        );
      }
      paintClock(panel);
    }, 100);
  }
  paintClock(panel);
}
function display(focusStep = false) {
  panels.forEach((panel, i) => {
    panel.hidden = i !== session.step;
  });
  const exercise = exercises[session.step];
  byId('complete').hidden = Boolean(exercise);
  stopClock();
  if (!exercise) return;
  const panel = panels[session.step];
  if (focusStep || (shown !== -1 && shown !== session.step)) {
    const heading = panel.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus();
  }
  shown = session.step;
  resetClock(panel, exercise);
  let count = session.reps;
  let prefix = '';
  if (exercise.bilateral) {
    prefix = count < exercise.min ? 'Left cheek · ' : 'Right cheek · ';
    count %= exercise.min;
  }
  panel.querySelector('.rep-count').textContent = exercise.cue
    ? 'Acknowledge this reminder to continue.'
    : prefix +
      count +
      ' / ' +
      (exercise.max || exercise.min) +
      ' ' +
      (exercise.unit || 'rep') +
      's confirmed';
  const finish = panel.querySelector('.finish-range');
  if (finish) finish.hidden = count < exercise.min;
}
function lock(locked) {
  for (const el of document.querySelectorAll(
    '.exercise-step button, .exercise-step select',
  ))
    el.disabled = locked;
}
function clearPending() {
  pending = null;
  try {
    sessionStorage.removeItem(pendingKey);
  } catch {
    /* Memory still works when storage is unavailable. */
  }
  byId('retry').hidden = true;
  lock(false);
}
function offerRetry() {
  speak('Save unconfirmed. Your action is held for retry.');
  byId('retry').hidden = false;
}
async function save() {
  if (sending || !pending) return;
  sending = true;
  lock(true);
  byId('start').hidden = true;
  byId('retry').hidden = true;
  speak('Saving…');
  try {
    const response = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pending),
    });
    const data = await response.json();
    if (response.status === 409 && data.code === 'new-day') {
      clearPending();
      panels.forEach((p) => {
        p.hidden = true;
      });
      speak(
        'A new Amsterdam practice day has started. Return to Today to begin. Your previous progress is saved.',
      );
      return;
    }
    const stale = response.status === 409 && data.code === 'stale';
    if (!response.ok && !stale) throw new Error('Save failed');
    const starting = pending.action === 'start' && !session;
    session = data.session;
    clearPending();
    display(starting);
    speak(
      stale
        ? 'Progress changed on another device. The latest saved count is shown. Check it before confirming again.'
        : '',
    );
  } catch {
    offerRetry();
  } finally {
    sending = false;
  }
}
function act(action) {
  if (pending || sending) return;
  stopClock();
  pending = {
    operation: crypto.randomUUID(),
    action,
    date: today,
    version: session?.version ?? 0,
  };
  try {
    sessionStorage.setItem(pendingKey, JSON.stringify(pending));
  } catch {
    /* Keep the in-memory retry. */
  }
  save();
}
for (const [i, panel] of panels.entries()) {
  panel.querySelector('.confirm').onclick = () => act('confirm');
  panel
    .querySelector('.finish-range')
    ?.addEventListener('click', () => act('finish-range'));
  panel
    .querySelector('.toggle')
    ?.addEventListener('click', () => toggleClock(panel));
  panel.querySelector('.reset')?.addEventListener('click', () => {
    resetClock(panel, exercises[i]);
    speak('');
  });
  panel
    .querySelector('.duration')
    ?.addEventListener('change', () => resetClock(panel, exercises[i]));
}
byId('start').onclick = () => act('start');
byId('retry').onclick = save;
async function open() {
  const data = await get('/api/today');
  today = data.today;
  session = data.session;
  try {
    pending = JSON.parse(sessionStorage.getItem(pendingKey));
  } catch {
    pending = null;
  }
  byId('loading').hidden = true;
  if (session) display();
  if (pending) {
    lock(true);
    offerRetry();
  } else if (!session) {
    byId('start').hidden = false;
  }
}
open().catch(() => {
  byId('loading').hidden = true;
  loadError();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
