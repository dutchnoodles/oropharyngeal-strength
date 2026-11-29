export const byId = (id) => document.getElementById(id);
export const formatDate = (date, options) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(
    new Date(date),
  );
export async function get(path) {
  const response = await fetch(path, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Practice data unavailable');
  return response.json();
}
export function loadError() {
  const feedback = byId('feedback');
  const retry = document.createElement('button');
  retry.className = 'secondary';
  retry.textContent = 'Try again';
  retry.onclick = () => location.reload();
  feedback.replaceChildren(
    'Couldn’t load practice data. Check your connection or sign in again. ',
    retry,
  );
}
export const labels = {
  completed: 'Done',
  partial: 'Partial',
  missed: 'Missed',
  upcoming: 'Upcoming',
  today: 'Today',
};
