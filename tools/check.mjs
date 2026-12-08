// Checks the content files and the compression math. Run with: node tools/check.mjs
// (Needs Node.js 18 or newer. Students never see this file.)
import { readFileSync, existsSync } from 'node:fs';
import { load as yamlLoad, CORE_SCHEMA } from '../assets/vendor/js-yaml.mjs';
import { squeeze, imageBytes, pixelate, percentSmaller, formatPct, imageAddress } from '../assets/js/lossy.js';

let failures = 0;
const ok = (cond, msg) => { if (!cond) { failures++; console.log('FAIL', msg); } };
const eq = (got, want, msg) => ok(got === want, `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const read = f => yamlLoad(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), { schema: CORE_SCHEMA });

// 1. The squeezer keeps each word's first letter and drops a, e, i, o, u from the rest.
eq(squeeze('Meet me by the main gate after school.'), 'Mt m by th mn gt aftr schl.', 'squeeze sentence');
for (const w of ['bat', 'bet', 'bit', 'beat', 'but', 'boat']) eq(squeeze(w), 'bt', `squeeze ${w}`);
eq(squeeze('I am Okay'), 'I am Oky', 'capital vowels at the start stay');
eq(squeeze('AEIOU aeiou'), 'A a', 'only the first letter survives');

// 2. Image sizes: one 3-byte color per block.
eq(imageBytes(400, 300, 1), 360000, 'original 400 x 300');
eq(imageBytes(400, 300, 4), 22500, 'block 4 on 400 x 300');
eq(imageBytes(451, 300, 4), 113 * 75 * 3, 'partial blocks round up');
eq(formatPct(percentSmaller(360000, 22500)), '93.8%', 'percent smaller');
{ // pixelate averages each block
  const px = new Uint8ClampedArray([0, 0, 0, 255, 100, 50, 20, 255, 200, 100, 40, 255, 100, 50, 20, 255]); // 2 x 2
  const out = pixelate(px, 2, 2, 2);
  eq([...out.slice(0, 4)].join(','), '100,50,20,255', 'block average');
  eq(new Set([0, 4, 8, 12].map(i => out.slice(i, i + 3).join(','))).size, 1, 'whole block one color');
}

// 3. Pasted picture links.
eq(imageAddress('https://upload.wikimedia.org/a/b.jpg').url, 'https://upload.wikimedia.org/a/b.jpg', 'plain image link');
eq(imageAddress('  http://example.com/cat.png ').url, 'http://example.com/cat.png', 'spaces trimmed');
eq(imageAddress('https://www.google.com/imgres?imgurl=https%3A%2F%2Fexample.org%2Fx.jpg&imgrefurl=https%3A%2F%2Fexample.org').url, 'https://example.org/x.jpg', 'Google Images link unwrapped');
eq(imageAddress('https://www.bing.com/images/search?q=cat&mediaurl=https%3a%2f%2fexample.net%2fy.png').url, 'https://example.net/y.png', 'Bing link unwrapped');
eq(imageAddress('data:image/png;base64,AAAA').url, 'data:image/png;base64,AAAA', 'data link kept');
ok(imageAddress('').error && imageAddress('cat picture').error && imageAddress('file:///C:/cat.jpg').error, 'bad links get a message');

// 4. Content files.
const warm = read('content/warm-up.yml');
ok(Array.isArray(warm.examples) && warm.examples.length, 'warm-up.yml has examples');
for (const e of warm.examples) ok(typeof e.text === 'string' && e.text.trim(), 'every warm-up example has text');

const images = read('content/images.yml');
for (const im of images.images) {
  ok(im.title && im.file && im.credit, `image "${im.title}" needs title, file and credit`);
  ok(existsSync(new URL(`../${im.file}`, import.meta.url)), `image file missing: ${im.file}`);
}

const scen = read('content/scenarios.yml');
const ids = new Set();
for (const s of scen.scenarios) {
  ok(s.id && !/\s/.test(s.id) && !ids.has(s.id), `scenario id "${s.id}" must be unique with no spaces`); ids.add(s.id);
  ok(['lossless', 'lossy'].includes(s.best), `scenario "${s.id}" best must be lossless or lossy`);
  ok(s.situation && s.why, `scenario "${s.id}" needs situation and why`);
}

const quiz = read('content/quiz.yml');
const letters = { A: 0, B: 0, C: 0, D: 0 };
const qids = new Set();
for (const q of quiz.questions) {
  ok(q.id && !qids.has(q.id), `question id "${q.id}" must be unique`); qids.add(q.id);
  ok(Array.isArray(q.choices) && q.choices.length === 4, `question "${q.id}" needs exactly 4 choices`);
  ok(q.choices.every(c => c.text && c.why), `every choice in "${q.id}" needs text and why`);
  ok(q.answer in letters, `question "${q.id}" answer must be A, B, C or D`);
  letters[q.answer]++;
  const right = q.choices['ABCD'.indexOf(q.answer)];
  ok(/^Right\./.test(right.why), `"${q.id}": the correct choice's explanation should start with "Right."`);
  q.choices.forEach((c, i) => { if (i !== 'ABCD'.indexOf(q.answer)) ok(!/^Right\./.test(c.why), `"${q.id}": wrong choice ${'ABCD'[i]} says "Right."`); });
}
const n = quiz.questions.length;
for (const [L, c] of Object.entries(letters)) ok(c / n <= 0.35, `answer ${L} is correct ${c} of ${n} times (over 35%)`);

// The keys, worked out independently:
const key = Object.fromEntries(quiz.questions.map(q => [q.id, q.answer]));
eq(key['block-bytes'], 'ABCD'[quiz.questions.find(q => q.id === 'block-bytes').choices.findIndex(c => c.text.startsWith(Number(imageBytes(400, 300, 4)).toLocaleString('en-US')))], 'block-bytes key matches the math');
const sq = quiz.questions.find(q => q.id === 'squeezer');
ok(['bat', 'bet', 'bit', 'beat', 'but'].every(w => squeeze(w) === 'bt'), 'squeezer question: all five words squeeze to bt');
eq(sq.answer, 'C', 'squeezer key');

console.log(`Answer letters: ${Object.entries(letters).map(([L, c]) => `${L} ${c}`).join(', ')} (of ${n})`);
console.log(failures ? `${failures} problem(s) found.` : 'All checks passed.');
process.exit(failures ? 1 : 0);
