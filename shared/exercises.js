export const groups = [
  { name: 'Tongue movements', short: 'Tongue', icon: 'tongue' },
  { name: 'Soft palate & uvula', short: 'Soft palate', icon: 'palate' },
  { name: 'Facial & lip muscles', short: 'Face & lips', icon: 'lips' },
  { name: 'Swallowing & rest position', short: 'Swallow & rest', icon: 'rest' },
];

export const exercises = [
  {
    id: 'palatal-press',
    group: 0,
    name: 'Palatal press',
    instruction:
      'Gently press the flat surface of your tongue against the hard roof of your mouth. Hold comfortably, then relax.',
    min: 10,
    seconds: 5,
  },
  {
    id: 'backward-slide',
    group: 0,
    name: 'Backward tongue slide',
    instruction:
      'Place the tip of your tongue just behind your upper front teeth. Slowly slide it back along the roof of your mouth as far as feels comfortable, then return.',
    min: 10,
  },
  {
    id: 'tongue-suction',
    group: 0,
    name: 'Tongue suction',
    instruction:
      'Flatten your tongue against the roof of your mouth and draw it upward with suction. Hold, then release with a gentle pop.',
    min: 10,
    max: 15,
    seconds: 5,
  },
  {
    id: 'cheek-resistance',
    group: 0,
    name: 'Cheek resistance',
    instruction:
      'Press your tongue against the inside of your cheek while a finger gently resists from the outside. Hold, then release. Complete the left side first, then the right.',
    min: 5,
    seconds: 5,
    bilateral: true,
  },
  {
    id: 'vowel-elevation',
    group: 1,
    name: 'Vowel elevation',
    instruction:
      'Say “ah” steadily as you lift your soft palate. A mirror can help you see it move. After the hold, say four quick “ah” sounds to finish the set.',
    min: 10,
    seconds: 5,
    unit: 'set',
  },
  {
    id: 'palatal-yawn',
    group: 1,
    name: 'Palatal yawn',
    instruction:
      'Gently mimic the start of a yawn and notice the movement at the back of your mouth. Keep breathing comfortably, then relax.',
    min: 5,
    seconds: 5,
  },
  {
    id: 'lip-seal',
    group: 2,
    name: 'Lip seal press',
    instruction:
      'Gently press your lips together. Hold comfortably, then let your lips relax.',
    min: 5,
    seconds: 10,
  },
  {
    id: 'cheek-inflation',
    group: 2,
    name: 'Cheek inflation',
    instruction:
      'Fill your mouth with air. With your lips sealed, move the air from one cheek to the other for the selected time, then release.',
    min: 5,
    seconds: 10,
    secondsMax: 15,
  },
  {
    id: 'n-spot',
    group: 3,
    name: 'N-spot rest position',
    instruction:
      'This cue refers to the ridge just behind the upper front teeth, where the tongue tip can rest.',
    min: 1,
    cue: 'Position reminder',
  },
  {
    id: 'palatal-swallow',
    group: 3,
    name: 'Palatal swallow',
    instruction:
      'This is a reminder for a swallowing technique already taught to you by a qualified clinician. You can acknowledge the reminder without performing a swallow.',
    min: 1,
    cue: 'Technique reminder',
  },
].map((exercise) => {
  const { min, max, seconds, secondsMax, bilateral, unit, cue } = exercise;
  const count = max ? min + '–' + max : min;
  const hold = seconds
    ? ' · ' + seconds + (secondsMax ? '–' + secondsMax : '') + ' sec'
    : '';
  const target =
    cue ||
    count + ' ' + (unit || 'rep') + 's' + (bilateral ? ' per side' : '') + hold;
  return { ...exercise, target };
});
