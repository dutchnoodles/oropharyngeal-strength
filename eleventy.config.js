import assets from './dist/.vite/manifest.json' with { type: 'json' };
import { exercises, groups } from './shared/exercises.js';

export default function (config) {
  config.addPassthroughCopy({ 'site/.assetsignore': '.assetsignore' });
  config.addFilter('asset', (name) => '/' + assets['client/' + name].file);
  config.addGlobalData('exercises', exercises);
  config.addGlobalData(
    'groups',
    groups.map((group, i) => ({
      ...group,
      exercises: exercises.filter((e) => e.group === i),
    })),
  );
  return { dir: { input: 'site', output: 'dist', includes: '_includes' } };
}
