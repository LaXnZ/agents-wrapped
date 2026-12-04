// Makes docs/story.js: the same strips and pictures as the story, with the made up year, for the website.
// Run `npm run site` after changing the artwork.
import { readFileSync, writeFileSync } from 'node:fs';
import { demoDays } from '../skills/agents-wrapped/scripts/demo.mjs';
import { tell } from '../skills/agents-wrapped/scripts/story.mjs';

const at = (f) => new URL(`../skills/agents-wrapped/assets/${f}`, import.meta.url), read = (f) => readFileSync(at(f), 'utf8');
const story = tell(demoDays(2026), { from: new Date(2026, 0, 1), to: new Date(2026, 11, 31), name: 'Nilu', label: '2026', note: 'Sealed.' });
writeFileSync(new URL('../docs/story.js', import.meta.url), `// Made by scripts/site.mjs. Change the files in skills/agents-wrapped/assets instead.\nconst STORY=${JSON.stringify(story)};\nconst ICON=${read('icons.json')};\nconst LOGO=${read('logos.json')};\n${['strips.js', 'touch.js', 'chapters.js'].map(read).join('\n')}`);
