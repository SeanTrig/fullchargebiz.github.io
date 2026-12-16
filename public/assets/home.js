// Home page: the disguise → backspace → punchline intro, the quote-track split,
// and the pinned story (free scroll picks the beat; the beat animates on its own).

const html = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const L1 = 'No one visits accounting websites for fun.';
const L2 = 'Something in your books is wrong.';
const SUB = 'Tell us which part.';

const hero = document.querySelector('.hero');
const h1 = hero.querySelector('.hero-h1');
const l1 = h1.querySelector('.l1');
const l2 = h1.querySelector('.l2');
const sub = hero.querySelector('.hero-sub');
const router = hero.querySelector('.router');
const exit = hero.querySelector('.router-exit');
const disguise = document.getElementById('disguise');
const skipBtn = document.querySelector('.intro-skip');
const selbox = document.querySelector('.selbox');

// ---------------------------------------------------------------------------
// cancellable timeline
// ---------------------------------------------------------------------------
class Skipped extends Error {}
let aborted = false;
let finished = false;
const timers = new Set();
const sleep = (ms) => new Promise((resolve, reject) => {
  if (aborted) return reject(new Skipped());
  const id = setTimeout(() => { timers.delete(id); aborted ? reject(new Skipped()) : resolve(); }, ms);
  timers.add(id);
});

function caret(solid = false) {
  const c = document.createElement('i');
  c.className = 'caret' + (solid ? ' solid' : '');
  c.setAttribute('aria-hidden', 'true');
  return c;
}

// Delete one [data-del] element's text. 'c' = held backspace, 'w' = word at a time.
async function backspace(el, { first = false, keepCaret = false } = {}) {
  const span = el.firstElementChild;
  if (!span) return null;
  const c = caret(true);
  el.appendChild(c);
  if (first) { c.classList.remove('solid'); await sleep(380); c.classList.add('solid'); }
  let text = span.textContent;
  const mode = el.dataset.del || 'c';
  let n = 0;
  while (text.length) {
    if (mode === 'w') {
      const m = text.match(/(\S+\s*|\s+)$/);
      text = text.slice(0, text.length - (m ? m[0].length : 1));
      span.textContent = text;
      await sleep(n === 0 ? 171 : n === 1 ? 117 : rand(47, 79));
    } else {
      text = text.slice(0, -1);
      span.textContent = text;
      await sleep(n === 0 ? 153 : n === 1 ? 108 : n === 2 ? 63 : rand(23, 34));
    }
    n++;
  }
  if (keepCaret) { c.classList.remove('solid'); return c; }
  c.remove();
  return null;
}

async function typeInto(target, text, { fast = false } = {}) {
  const c = caret(true);
  target.textContent = '';
  const node = document.createTextNode('');
  target.append(node, c);
  let prev = '';
  for (const ch of text) {
    node.data += ch;
    let d = fast ? rand(20, 38) : rand(29, 51);
    if (!fast) {
      if (prev === ' ' && Math.random() < 0.3) d += rand(24, 72);
      if (ch === ' ') d -= 6;
      if (Math.random() < 0.035) d += rand(64, 128);
    }
    prev = ch;
    await sleep(d);
  }
  c.classList.remove('solid');
  return c;
}

function placeSel(el, pad = 12) {
  const r = el.getBoundingClientRect();
  Object.assign(selbox.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
}

// ---------------------------------------------------------------------------
// the intro — plays once per browser; "See It Again" above the headline replays it
// ---------------------------------------------------------------------------
function addReplay() {
  if (l1.querySelector('.replay')) return;
  const i = L1.indexOf('visits') + 2; // the first "s" in "visits"
  const anchor = document.createElement('span');
  anchor.className = 'replay-anchor';
  anchor.textContent = L1[i];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'replay';
  btn.textContent = 'See It Again';
  btn.addEventListener('click', () => location.assign(`${location.pathname}?again`));
  anchor.appendChild(btn);
  l1.textContent = '';
  l1.append(L1.slice(0, i), anchor, L1.slice(i + 1));
  h1.setAttribute('aria-label', `${L1} ${L2}`);
}

async function runIntro() {
  if (/[?&]again\b/.test(location.search)) history.replaceState(null, '', location.pathname);
  if (document.visibilityState !== 'visible') {
    await new Promise((r) => document.addEventListener('visibilitychange', function f() {
      if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); r(); }
    }));
  }
  scrollTo(0, 0);
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);

  // 1. Let them believe it. They start reading.
  await sleep(2100);

  // 2. Everything backspaces: first where they're reading, then the rest.
  disguise.querySelectorAll('.tpl-copy > *, .tpl-svc h3, .tpl-svc p').forEach((n) => { n.style.minHeight = `${n.offsetHeight}px`; });
  const first = disguise.querySelector('[data-first]');
  const main = disguise.querySelector('[data-main]');
  const jobs = [backspace(first, { first: true })];
  await sleep(380);

  const schedule = (at, fn) => jobs.push(sleep(at * 900).then(fn));
  let mainCaret = null;
  for (const g of disguise.querySelectorAll('[data-collapse]')) {
    schedule(Number(g.dataset.at || 0), async () => {
      await Promise.all([...g.querySelectorAll('[data-del]')].map((d) => backspace(d)));
      g.classList.add('gone');
    });
  }
  for (const el of disguise.querySelectorAll('[data-del][data-at]')) {
    if (el.closest('[data-collapse]') || el === first || el === main) continue;
    schedule(Number(el.dataset.at || 0), () => backspace(el));
  }
  schedule(Number(main.dataset.at || 0.45), async () => { mainCaret = await backspace(main, { keepCaret: true }); });
  await Promise.all(jobs);
  disguise.classList.add('emptied');
  await sleep(200);

  // 3. The real headline, typed in place: final font, final size, final position.
  hero.classList.add('tpl-mode');
  l1.textContent = '';
  l2.textContent = '';
  l1.style.visibility = 'visible';
  l2.style.visibility = 'visible';
  disguise.classList.add('clear');
  mainCaret?.remove();
  const c0 = caret();
  l1.appendChild(c0);
  await sleep(650);
  c0.remove();

  let c = await typeInto(l1, L1);
  await sleep(2300);
  c.remove();
  const c2 = caret();
  l2.appendChild(c2);
  await sleep(380);
  c2.remove();
  c = await typeInto(l2, L2);
  await sleep(950);

  // 4. Select it. Nothing moves; only the colour and the page change.
  placeSel(h1);
  selbox.classList.add('on');
  await sleep(420);
  c.remove();
  sub.textContent = '';
  router.classList.add('reveal');
  exit.style.opacity = '0';
  hero.classList.remove('tpl-mode');
  html.classList.remove('intro');
  [l1, l2].forEach((n) => n.removeAttribute('style'));
  disguise.style.transition = 'opacity .5s';
  disguise.style.opacity = '0';
  await sleep(700);
  selbox.classList.remove('on');
  disguise.remove();

  // 5. The question, then the answers.
  sub.style.visibility = 'visible';
  const c3 = await typeInto(sub, SUB, { fast: true });
  c3.remove();
  for (const li of router.children) { li.classList.add('in'); await sleep(50); }
  exit.style.transition = 'opacity .6s';
  exit.style.opacity = '1';
  done();
}

function done() {
  finished = true;
  try { localStorage.setItem('fc-intro-seen', '1'); } catch (e) { /* storage blocked: it just plays again next time */ }
  addReplay();
  skipBtn?.remove();
  sub.removeAttribute('style');
  removeIntroListeners();
  startWorld();
}

// Skip / jump: everything to its final state, immediately.
function finalize(targetSel) {
  if (finished) return;
  aborted = true;
  timers.forEach(clearTimeout);
  timers.clear();
  document.querySelectorAll('.caret').forEach((n) => n.remove());
  selbox.classList.remove('on');
  hero.classList.remove('tpl-mode');
  [l1, l2, exit].forEach((n) => n.removeAttribute('style'));
  l1.textContent = L1;
  l2.textContent = L2;
  sub.textContent = SUB;
  router.classList.remove('reveal');
  [...router.children].forEach((li) => li.classList.remove('in'));
  disguise?.remove();
  html.classList.remove('intro');
  done();
  const t = targetSel && document.querySelector(targetSel);
  if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: 'auto', block: 'start' }));
  else scrollTo(0, 0);
}

// Scroll is locked during the intro. Trying to scroll points at the Skip button instead.
function onAttempt(e) {
  if (e.type === 'keydown') {
    if (e.key === 'Escape') { finalize(); return; }
    if (!['ArrowDown', 'PageDown', ' ', 'End', 'Spacebar'].includes(e.key)) return;
  }
  skipBtn.classList.add('on');
  skipBtn.classList.remove('nudge');
  void skipBtn.offsetWidth;
  skipBtn.classList.add('nudge');
}
function removeIntroListeners() {
  removeEventListener('wheel', onAttempt);
  removeEventListener('touchmove', onAttempt);
  removeEventListener('keydown', onAttempt);
}

if (html.classList.contains('intro') && disguise) {
  addEventListener('wheel', onAttempt, { passive: true });
  addEventListener('touchmove', onAttempt, { passive: true });
  addEventListener('keydown', onAttempt);
  skipBtn.addEventListener('click', () => finalize());
  disguise.addEventListener('click', (e) => {
    const a = e.target.closest('[data-skip]');
    if (a) { e.preventDefault(); finalize(a.dataset.skip === '#top' ? null : a.dataset.skip); }
  });
  runIntro().catch((err) => { if (!(err instanceof Skipped)) { console.error(err); finalize(); } });
} else {
  disguise?.remove();
  skipBtn?.remove();
  html.classList.remove('intro');
  finished = true;
  addReplay();
  queueMicrotask(() => startWorld());
}

// ---------------------------------------------------------------------------
// quote tracks: two worlds, one line you can drag
// ---------------------------------------------------------------------------
const split = document.querySelector('[data-split]');
if (split) {
  const div = split.querySelector('.divider');
  const set = (x) => {
    x = clamp(x, 4, 96);
    split.style.setProperty('--x', `${x}%`);
    split.style.setProperty('--ai-o', clamp((x - 20) / 26, 0, 1).toFixed(3));
    split.style.setProperty('--hu-o', clamp((80 - x) / 26, 0, 1).toFixed(3));
    div.setAttribute('aria-valuenow', String(Math.round(x)));
    div.setAttribute('aria-valuetext', x > 60 ? 'Mostly AI-Accelerated' : x < 40 ? 'Mostly 100% Human-Only' : 'Even split');
  };
  let dragging = false;
  const fromEvent = (e) => { const r = split.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  div.addEventListener('pointerdown', (e) => { dragging = true; div.setPointerCapture(e.pointerId); });
  div.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
  div.addEventListener('pointerup', () => { dragging = false; });
  div.addEventListener('pointercancel', () => { dragging = false; });
  div.addEventListener('keydown', (e) => {
    const cur = Number(div.getAttribute('aria-valuenow'));
    const step = e.shiftKey ? 15 : 5;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(cur - step); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(cur + step); e.preventDefault(); }
    if (e.key === 'Home') { set(4); e.preventDefault(); }
    if (e.key === 'End') { set(96); e.preventDefault(); }
  });
  set(50);
}

// ---------------------------------------------------------------------------
// the story: native scroll picks a beat; the beat plays out on its own
// ---------------------------------------------------------------------------
const story = document.querySelector('.story');
const cards = story ? [...story.querySelectorAll('.beat-card')] : [];
const railBtns = story ? [...story.querySelectorAll('[data-goto]')] : [];
const stageEl = story?.querySelector('.stage');
let beat = 0;
let world = null;
// play state (the play code itself is further down)
const playBtn = story?.querySelector('[data-play]');
const playLabel = playBtn?.querySelector('[data-play-label]');
const HOLD = 2500;      // reading time after the scene comes to rest
let playing = false; let playTok = 0; let autoScrollAt = -1e9; let watchLabel = 'Watch';
const pauseFor = (ms) => new Promise((r) => setTimeout(r, ms));


function beatTop(i) {
  const top = story.getBoundingClientRect().top + scrollY;
  const per = (story.offsetHeight - innerHeight) / cards.length;
  return top + per * i + per * 0.25;
}

function setBeat(i, { instant = false } = {}) {
  if (i === beat && !instant) return;
  const prev = beat;
  beat = i;
  cards.forEach((c, k) => c.classList.toggle('on', k === i));
  railBtns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  if (!playing) playUI();
  // the next stop plays through at its own pace; any other jump travels quickly
  world?.setTarget(Number(cards[i].dataset.t), { instant, from: i === prev + 1 ? Number(cards[prev].dataset.t) : null });
}

function readBeat() {
  const r = story.getBoundingClientRect();
  const scrollable = r.height - innerHeight;
  const f = clamp(-r.top / scrollable, 0, 0.99999) * cards.length;
  const cand = Math.floor(f);
  // a little hysteresis so a wheel notch resting on a boundary doesn't flicker between beats
  if (cand > beat && f - cand < 0.06 && cand === beat + 1) return;
  if (cand < beat && beat - f < 0.06 && cand === beat - 1) return;
  setBeat(cand);
}

if (story && cards.length) {
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; if (!html.classList.contains('no-world')) readBeat(); });
  }, { passive: true });
  railBtns.forEach((b) => b.addEventListener('click', () => {
    stopPlay();
    scrollTo({ top: beatTop(Number(b.dataset.goto)), behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  story.querySelector('.story-skip')?.addEventListener('click', stopPlay);
  playBtn?.addEventListener('click', () => (playing ? stopPlay() : startPlay()));
  // the visitor always has the wheel: any scroll of their own pauses the playback
  addEventListener('wheel', stopPlay, { passive: true });
  addEventListener('touchmove', stopPlay, { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('button, a, input, textarea, select')) stopPlay();
  });
  addEventListener('scroll', () => { if (playing && performance.now() - autoScrollAt > 1500) stopPlay(); }, { passive: true });
  // the light perks up when "Keep it clean" is under the pointer
  const keep = story.querySelector('[data-keep]');
  if (keep) {
    const on = () => world?.setPerk(1); const off = () => world?.setPerk(0);
    keep.addEventListener('pointerenter', on); keep.addEventListener('pointerleave', off);
    keep.addEventListener('focus', on); keep.addEventListener('blur', off);
  }
  // keyboard users tabbing into a card's link: bring that beat on screen
  story.addEventListener('focusin', (e) => {
    const c = e.target.closest('.beat-card');
    if (c && !html.classList.contains('no-world')) scrollTo({ top: beatTop(Number(c.dataset.beat)) });
  });
}

// ---------------------------------------------------------------------------
// play: the story in order, with time to read each card. It works by scrolling the page from stop to stop,
// so the scroll position is always true and the visitor can take over at any point.
// ---------------------------------------------------------------------------
function playUI() {
  if (!playBtn) return;
  playBtn.classList.toggle('playing', playing);
  playBtn.setAttribute('aria-pressed', String(playing));
  playLabel.textContent = playing ? 'Pause' : beat >= cards.length - 1 ? 'Watch again' : beat > 0 ? 'Resume' : watchLabel;
}
function stopPlay() {
  if (!playing) return;
  playing = false; playTok++;
  playUI();
}
function autoGo(i, smooth = true) {
  autoScrollAt = performance.now();
  scrollTo({ top: beatTop(i), behavior: smooth ? 'smooth' : 'auto' });
}
async function startPlay() {
  if (playing || !world) return;
  playing = true; const tok = ++playTok;
  if (beat >= cards.length - 1) { autoGo(0, false); setBeat(0, { instant: true }); }
  playUI();
  while (tok === playTok) {
    // let the scene come to rest at this stop, then leave time to read the card
    const target = Number(cards[beat].dataset.t);
    while (world.moving || Math.abs(world.t - target) > 1e-3) { await pauseFor(120); if (tok !== playTok) return; }
    if (beat >= cards.length - 1) break;
    await pauseFor(HOLD);
    if (tok !== playTok) return;
    const next = beat + 1;
    autoGo(next);
    for (let n = 0; beat < next && n < 50; n++) { await pauseFor(60); if (tok !== playTok) return; }
    if (beat < next) setBeat(next);
  }
  if (tok === playTok) { playing = false; playUI(); }
}
// offered only once the scene is running; the label says how long it takes
function readyToPlay() {
  if (!playBtn || !world) return;
  let secs = (cards.length - 1) * (HOLD / 1000);
  for (let i = 0; i < cards.length - 1; i++) secs += world.seconds(Number(cards[i].dataset.t), Number(cards[i + 1].dataset.t));
  watchLabel = `Watch · ${Math.round(secs / 5) * 5} sec`;
  playBtn.hidden = false;
  playUI();
}

function webglOK() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
}

// Started only after the intro, so building it never stutters the typing.
let worldStarted = false;
function startWorld() {
  if (worldStarted || !story) return;
  worldStarted = true;
  const canvas = document.getElementById('world-canvas');
  if (reduceMotion || !webglOK() || !canvas) {
    html.classList.add('no-world');
    canvas?.remove();
    return;
  }
  readBeat();
  const load = () => import('./world.js')
    .then((m) => {
      // the scene says when it is night and when it is day
      let lastNight = true;
      return m.initWorld({
        canvas, stage: stageEl,
        onState: ({ day }) => {
          const night = day < 0.5;
          if (night !== lastNight) { lastNight = night; stageEl.classList.toggle('night', night); }
        },
      });
    })
    .then((w) => { world = w; readyToPlay(); if (/[?&]fcdebug\b/.test(location.search)) window.__fcWorld = w; world.setTarget(Number(cards[beat].dataset.t), { instant: true }); })
    .catch((err) => { console.error('world failed', err); html.classList.add('no-world'); canvas.remove(); });
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 }); else setTimeout(load, 600);
}
