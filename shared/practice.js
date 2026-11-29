import { exercises } from './exercises.js';

export function dayOffset(date, start) {
  return Math.round((Date.parse(date) - Date.parse(start)) / 86400000);
}
export function dateAt(start, offset) {
  return new Date(Date.parse(start) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function programWeek(date, start) {
  return start ? Math.floor(dayOffset(date, start) / 7) + 1 : 1;
}
export function calendar(start, today, sessions) {
  const statuses = new Map(sessions.map((s) => [s.date, s.status]));
  return Array.from({ length: 84 }, (_, i) => {
    const date = dateAt(start || today, i);
    return {
      date,
      status:
        statuses.get(date) ||
        (date > today ? 'upcoming' : date === today ? 'today' : 'missed'),
    };
  });
}
export function advance(state, action) {
  const exercise = exercises[state.step];
  if (!exercise) return null;
  const nextStep = { step: state.step + 1, reps: 0 };
  if (action === 'finish-range') {
    return exercise.max && state.reps >= exercise.min ? nextStep : null;
  }
  if (action !== 'confirm') return null;
  const target = (exercise.max || exercise.min) * (exercise.bilateral ? 2 : 1);
  const reps = state.reps + 1;
  return reps === target ? nextStep : { step: state.step, reps };
}
