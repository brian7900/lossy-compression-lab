// Lossy Compression lab: warm-up squeezer, image lab, lossless-or-lossy cards and a short quiz.
import { load as yamlLoad, CORE_SCHEMA } from '../vendor/js-yaml.mjs';
import { squeeze, byteLength, BLOCK_SIZES, imageBytes, pixelate, percentSmaller, formatPct, commas, imageAddress } from './lossy.js?v=2';
import * as store from './store.js?v=2';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LETTERS = ['A', 'B', 'C', 'D'];
const MAX_SIDE = 480; // longest side of a picture in the image lab, in pixels

// ---------- Content ----------
async function loadYaml(path) {
  try {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`The server answered ${res.status}.`);
    return yamlLoad(await res.text(), { schema: CORE_SCHEMA });
  } catch (err) {
    const where = err.mark ? ` near line ${err.mark.line + 1}` : '';
    showError(`There's a problem in ${path}${where}. That part of the page can't load until it's fixed.`, err.reason || err.message);
    return null;
  }
}
function showError(title, detail) {
  const box = $('content-errors');
  box.hidden = false;
  box.insertAdjacentHTML('beforeend', `<p><strong>${esc(title)}</strong></p>${detail ? `<pre>${esc(detail)}</pre>` : ''}`);
}

// ---------- 1. Warm-up ----------
function setupWarmUp(data) {
  const input = $('squeeze-in'), out = $('squeeze-out'), note = $('squeeze-note'), stats = $('squeeze-stats');
  const examples = (data?.examples || []).filter(e => e && typeof e.text === 'string' && e.text.trim());
  const box = $('examples');
  box.innerHTML = examples.map((e, i) => `<button class="example" type="button" data-i="${i}" aria-pressed="false">${esc(e.text)}</button>`).join('');

  function show() {
    const text = input.value;
    const squeezed = squeeze(text);
    out.textContent = squeezed || ' ';
    const a = byteLength(text), b = byteLength(squeezed);
    stats.innerHTML = a
      ? `Original <strong>${a}</strong> bytes → squeezed <strong>${b}</strong> bytes · <strong>${formatPct(percentSmaller(a, b))}</strong> smaller`
      : 'Type a sentence to squeeze it.';
    const match = examples.findIndex(e => e.text === text);
    box.querySelectorAll('.example').forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === match)));
    const n = match >= 0 ? examples[match].note : '';
    note.hidden = !n;
    note.textContent = n || '';
  }
  box.addEventListener('click', e => {
    const btn = e.target.closest('.example');
    if (!btn) return;
    input.value = examples[Number(btn.dataset.i)].text;
    show();
  });
  input.addEventListener('input', show);
  input.value = examples[0]?.text || 'Type any sentence here.';
  show();
}

// ---------- 2. Image lab ----------
const lab = {
  images: [], own: null, web: null, current: null, width: 0, height: 0, original: null, loadToken: 0,
  orig: $('orig-canvas'), comp: $('comp-canvas'), select: $('img-select'), slider: $('block'),
};

function setupImageLab(data) {
  lab.images = (data?.images || []).filter(im => im && typeof im.file === 'string' && typeof im.title === 'string');
  buildImageSelect();
  lab.select.addEventListener('change', () => chooseImage(lab.select.value));
  lab.slider.addEventListener('input', renderCompressed);
  $('own-btn').addEventListener('click', () => $('own-file').click());
  $('own-file').addEventListener('change', e => { const f = e.target.files?.[0]; if (f) useOwnPhoto(f, 'Your photo'); e.target.value = ''; });
  $('mystery').addEventListener('change', e => setMystery(e.target.checked));

  // Pictures from the web: type or paste an address, then Load (pasting loads it right away).
  const url = $('img-url');
  $('url-btn').addEventListener('click', () => loadWebImage(url.value));
  url.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); loadWebImage(url.value); } });
  url.addEventListener('paste', e => {
    if (pastedImage(e)) return;
    setTimeout(() => loadWebImage(url.value), 0);
  });
  // A copied picture (not its address) can be pasted anywhere on the page.
  document.addEventListener('paste', e => {
    if (e.target === url) return;
    const file = pastedImage(e);
    if (file) { e.preventDefault(); useOwnPhoto(file, 'Pasted picture'); }
  });

  if (lab.images.length) chooseImage('0');
  else $('img-credit').textContent = 'No pictures to show yet. Add some to content/images.yml.';
}

function pastedImage(e) {
  const item = [...(e.clipboardData?.items || [])].find(i => i.kind === 'file' && i.type.startsWith('image/'));
  const file = item?.getAsFile();
  if (file && e.target === $('img-url')) { e.preventDefault(); useOwnPhoto(file, 'Pasted picture'); }
  return file || null;
}

function buildImageSelect() {
  const yours = [
    lab.own && `<option value="own">${esc(lab.own.title)}</option>`,
    lab.web && '<option value="web">Picture from the web</option>',
  ].filter(Boolean).join('');
  lab.select.innerHTML = lab.images.map((im, i) => `<option value="${i}">${esc(im.title)}</option>`).join('')
    + (yours ? `<optgroup label="Yours">${yours}</optgroup>` : '');
}

function chooseImage(value) {
  if (value === 'own' && lab.own) { lab.current = lab.own; drawOriginal(lab.own.img); return; }
  if (value === 'web' && lab.web) { lab.current = lab.web; drawOriginal(lab.web.img); return; }
  const im = lab.images[Number(value)] || lab.images[0];
  const img = new Image();
  img.onload = () => { if (lab.current === im) drawOriginal(img); };
  img.onerror = () => { if (lab.current === im) $('img-credit').textContent = `Couldn't load ${im.file}. Check the file name in content/images.yml.`; };
  lab.current = im;
  img.src = im.file;
}

function showPicked(slot) {
  buildImageSelect();
  lab.select.value = slot;
  chooseImage(slot);
  document.querySelector('.pics').scrollIntoView({ block: 'nearest' });
}

function useOwnPhoto(file, title) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    lab.own = { title, credit: `${title}. It stays on your device.`, img };
    showPicked('own');
    setStatus('', '');
    URL.revokeObjectURL(url);
  };
  img.onerror = () => { URL.revokeObjectURL(url); setStatus('That file isn\'t a picture this browser can open. Try a JPG or PNG.', 'bad'); };
  img.src = url;
}

function setStatus(text, kind) {
  const s = $('url-status');
  s.hidden = !text;
  s.textContent = text;
  s.className = `url-status${kind ? ` ${kind}` : ''}`;
}

// Load a picture from another website. First ask the website to let the page read the picture's pixels;
// if it won't, load it anyway: it can still be shown and pixelated, just not read pixel by pixel.
function loadWebImage(raw) {
  const addr = imageAddress(raw);
  if (addr.error) { setStatus(addr.error, 'bad'); return; }
  const token = ++lab.loadToken;
  setStatus('Loading the picture…', '');
  const tryLoad = cors => new Promise((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => { img.src = ''; reject(new Error('timeout')); }, 15000);
    img.onload = () => { clearTimeout(timer); img.naturalWidth ? resolve(img) : reject(new Error('empty')); };
    img.onerror = () => { clearTimeout(timer); reject(new Error('error')); };
    img.src = addr.url;
  });
  tryLoad(true).catch(() => tryLoad(false)).then(img => {
    if (token !== lab.loadToken) return;
    lab.web = { title: 'Picture from the web', credit: addr.host ? `Picture from ${addr.host}. It's only shown in your browser.` : 'Picture from a pasted link.', img };
    showPicked('web');
    setStatus('Loaded! Now drag the block size slider.', 'good');
  }).catch(() => {
    if (token !== lab.loadToken) return;
    setStatus('That link didn\'t load as a picture. Make sure you copied the image address (it often ends in .jpg, .png or .webp), not the address of the web page. Some websites block their pictures from other sites: if so, try another picture, or save it and click Use your own photo.', 'bad');
  });
}

// Draw the picture at its working size (longest side at most 480 pixels) and keep its pixels if the browser allows it.
function drawOriginal(img) {
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
  lab.width = w; lab.height = h;
  for (const c of [lab.orig, lab.comp]) { c.width = w; c.height = h; }
  const ctx = lab.orig.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  try { lab.original = ctx.getImageData(0, 0, w, h); } catch { lab.original = null; } // the website didn't allow reading pixels
  $('orig-cap').textContent = `${w} × ${h} pixels`;
  $('img-credit').textContent = lab.current?.credit ? `Picture: ${lab.current.credit}` : '';
  renderCompressed();
}

function renderCompressed() {
  const block = BLOCK_SIZES[Number(lab.slider.value)] || 1;
  $('block-out').textContent = block === 1 ? '1 × 1 (none)' : `${block} × ${block}`;
  lab.slider.setAttribute('aria-valuetext', block === 1 ? 'No compression' : `${block} by ${block} pixel blocks`);
  if (!lab.width) return;
  const { width: w, height: h } = lab;
  const cols = Math.ceil(w / block), rows = Math.ceil(h / block);
  const ctx = lab.comp.getContext('2d');
  if (block === 1) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(lab.orig, 0, 0);
  } else if (lab.original) {
    ctx.putImageData(new ImageData(pixelate(lab.original.data, w, h, block), w, h), 0, 0);
  } else {
    shrinkAndGrow(ctx, w, h, cols, rows);
  }

  const orig = imageBytes(w, h, 1), comp = imageBytes(w, h, block);
  $('comp-cap').textContent = block === 1 ? 'same as the original' : `${cols} × ${rows} blocks`;
  $('img-pct').textContent = formatPct(percentSmaller(orig, comp));
  $('img-num-orig').textContent = `${commas(orig)} bytes`;
  $('img-num-comp').textContent = `${commas(comp)} bytes`;
  $('img-bar-orig').style.width = '100%';
  $('img-bar-comp').style.width = `${(comp / orig) * 100}%`;
  $('img-math').innerHTML = block === 1
    ? `Every pixel is kept: <strong>${w} × ${h}</strong> pixels × 3 bytes = <strong>${commas(orig)}</strong> bytes.`
    : `Each ${block} × ${block} block (${block * block} pixels) becomes 1 color: <strong>${cols} × ${rows}</strong> blocks × 3 bytes = <strong>${commas(comp)}</strong> bytes.`;
}

// For pictures whose pixels can't be read: shrink the picture to one pixel per block by halving it
// step by step (each step averages 2 × 2 pixels), then stretch it back up without smoothing.
function shrinkAndGrow(ctx, w, h, cols, rows) {
  let src = lab.orig, sw = w, sh = h;
  while (sw / 2 >= cols && sh / 2 >= rows) {
    const half = document.createElement('canvas');
    half.width = Math.max(cols, Math.round(sw / 2)); half.height = Math.max(rows, Math.round(sh / 2));
    const hc = half.getContext('2d');
    hc.imageSmoothingQuality = 'high';
    hc.drawImage(src, 0, 0, sw, sh, 0, 0, half.width, half.height);
    src = half; sw = half.width; sh = half.height;
  }
  const small = document.createElement('canvas');
  small.width = cols; small.height = rows;
  const sc = small.getContext('2d');
  sc.imageSmoothingQuality = 'high';
  sc.drawImage(src, 0, 0, sw, sh, 0, 0, cols, rows);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(small, 0, 0, cols, rows, 0, 0, cols * (w / cols), rows * (h / rows));
}

function setMystery(on) {
  $('hidden-pic').hidden = !on;
  $('pick-label').hidden = on;
  $('mystery-name').hidden = !on;
  $('web-row').hidden = on;
  $('orig-cap').hidden = on;
  $('img-credit').hidden = on;
  if (on) { lab.slider.value = String(BLOCK_SIZES.length - 1); renderCompressed(); }
}

// ---------- 3. Lossless or lossy? ----------
let scenarios = [];
function setupScenarios(data) {
  scenarios = (data?.scenarios || []).filter(s => s && s.id && s.situation && /^(lossless|lossy)$/.test(s.best));
  const box = $('scenarios');
  box.innerHTML = scenarios.map(s => `
    <article class="card panel" data-id="${esc(s.id)}">
      <p class="situation">${esc(s.situation)}</p>
      <div class="choice-row" role="group" aria-label="Your choice">
        <button class="btn" type="button" data-choice="lossless" aria-pressed="false">Lossless</button>
        <button class="btn" type="button" data-choice="lossy" aria-pressed="false">Lossy</button>
      </div>
      <div class="verdict" hidden aria-live="polite"></div>
    </article>`).join('');
  box.addEventListener('click', e => {
    const btn = e.target.closest('[data-choice]');
    if (!btn) return;
    store.setScenario(btn.closest('.card').dataset.id, btn.dataset.choice);
    renderScenarios();
  });
  renderScenarios();
}
function renderScenarios() {
  let decided = 0, matched = 0;
  document.querySelectorAll('#scenarios .card').forEach(card => {
    const s = scenarios.find(x => x.id === card.dataset.id);
    const pick = store.getScenario(s.id);
    card.querySelectorAll('[data-choice]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.choice === pick)));
    const v = card.querySelector('.verdict');
    v.hidden = !pick;
    if (!pick) return;
    decided++;
    const same = pick === s.best;
    if (same) matched++;
    v.className = `verdict ${same ? 'match' : 'differ'}`;
    v.innerHTML = `<strong>${same ? `Most people would pick ${s.best} too.` : `Most people would pick ${s.best} here.`}</strong>${esc(s.why)}`;
  });
  $('scenario-tally').textContent = !scenarios.length ? ''
    : decided < scenarios.length ? `You've decided ${decided} of ${scenarios.length}.`
    : `You matched the usual choice on ${matched} of ${scenarios.length}. Where you differed, could you defend your reasoning?`;
}

// ---------- 4. Quiz ----------
let questions = [];
function setupQuiz(data) {
  const problems = [];
  questions = (data?.questions || []).filter((q, n) => {
    const okay = q && q.id && q.prompt && Array.isArray(q.choices) && q.choices.length === 4 && LETTERS.includes(String(q.answer).trim().toUpperCase());
    if (!okay) problems.push(`Question #${n + 1} needs an id, a prompt, exactly 4 choices and an answer letter (A to D).`);
    return okay;
  });
  if (problems.length) showError('Some questions in content/quiz.yml were skipped:', problems.join('\n'));
  $('quiz').innerHTML = questions.map(q => `
    <li class="q panel" data-id="${esc(q.id)}">
      <p class="q-prompt">${esc(q.prompt)}</p>
      <ol class="opts">${q.choices.map((c, i) => `
        <li><button class="opt" type="button" data-letter="${LETTERS[i]}"><span class="letter">${LETTERS[i]}</span><span>${esc(c.text)}</span><span class="opt-why" hidden>${esc(c.why)}</span></button></li>`).join('')}
      </ol>
      <p class="q-result" hidden aria-live="polite"></p>
    </li>`).join('');
  $('quiz').addEventListener('click', e => {
    const btn = e.target.closest('.opt');
    if (!btn || btn.disabled) return;
    const id = btn.closest('.q').dataset.id;
    if (store.getQuiz(id)) return;
    store.setQuiz(id, btn.dataset.letter);
    renderQuiz();
  });
  renderQuiz();
}
function renderQuiz() {
  let answered = 0, right = 0;
  document.querySelectorAll('#quiz .q').forEach(li => {
    const q = questions.find(x => x.id === li.dataset.id);
    const key = String(q.answer).trim().toUpperCase();
    const pick = store.getQuiz(q.id);
    const result = li.querySelector('.q-result');
    li.querySelectorAll('.opt').forEach(btn => {
      const L = btn.dataset.letter;
      btn.disabled = Boolean(pick);
      btn.classList.toggle('right', Boolean(pick) && L === key);
      btn.classList.toggle('wrong', Boolean(pick) && L === pick && L !== key);
      btn.querySelector('.opt-why').hidden = !pick;
    });
    result.hidden = !pick;
    if (!pick) return;
    answered++;
    if (pick === key) right++;
    result.className = `q-result ${pick === key ? 'good' : 'bad'}`;
    result.textContent = pick === key ? 'Correct!' : `Not quite. The answer is ${key}.`;
  });
  const n = questions.length;
  $('quiz-score').textContent = !n ? ''
    : !answered ? `${n} questions to go.`
    : answered < n ? `Score: ${right} of ${answered} answered (${n - answered} to go)`
    : `Score: ${right} of ${n}${right === n ? '. Every one right!' : ''}`;
}

// ---------- Buttons that wipe answers ask for a second click ----------
function twoStep(btn, label, armedLabel, action) {
  let timer = 0;
  btn.addEventListener('click', () => {
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed');
      btn.textContent = armedLabel;
      timer = setTimeout(() => { btn.classList.remove('armed'); btn.textContent = label; }, 3500);
      return;
    }
    clearTimeout(timer);
    btn.classList.remove('armed');
    btn.textContent = label;
    action();
  });
}
twoStep($('quiz-reset'), 'Try the questions again', 'Click again to clear your answers', () => { store.resetQuiz(); renderQuiz(); });
twoStep($('reset-btn'), 'Reset my progress', 'Click again to erase everything', () => { store.resetAll(); renderScenarios(); renderQuiz(); });

// ---------- Theme ----------
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
};
function applyTheme() {
  const t = store.getTheme();
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme = t;
  const label = { auto: 'Theme: match device', light: 'Theme: light', dark: 'Theme: dark' }[t];
  const btn = $('theme-btn');
  btn.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[{ auto: 'auto', light: 'sun', dark: 'moon' }[t]]}</svg><span class="sr-only">${label}. Change theme.</span>`;
  btn.title = label;
}
$('theme-btn').addEventListener('click', () => {
  const order = ['auto', 'light', 'dark'];
  store.setTheme(order[(order.indexOf(store.getTheme()) + 1) % 3]);
  applyTheme();
});

// ---------- Start ----------
applyTheme();
if (!store.canSave()) $('save-note').textContent = 'This browser is blocking saved answers, so they won\'t be kept after you leave.';
const [warm, images, scen, quiz] = await Promise.all(['content/warm-up.yml', 'content/images.yml', 'content/scenarios.yml', 'content/quiz.yml'].map(loadYaml));
setupWarmUp(warm);
setupImageLab(images);
setupScenarios(scen);
setupQuiz(quiz);
