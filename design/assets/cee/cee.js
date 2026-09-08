/**
 * Cee — a small wrapper around lottie-web for the dashboard.
 *
 * The animations are plain Lottie JSON, so you do not need this file. It exists
 * because three things about them are easy to get wrong, and all three are
 * silent failures rather than errors:
 *
 *   1. The renderer MUST be 'svg'. lottie-web's canvas renderer ignores
 *      gradient opacity stops, and Cee's glow becomes a hard orange disc.
 *   2. The comp is 1200x1200 but the ball is only 415 px of it (34.6%). The box
 *      is deliberately oversized so Idea's bulb and the glow are not clipped, so
 *      sizing naively makes Cee much smaller than the slot you gave it.
 *   3. Expressions are one-shots that need to return to a loop. Swapping the
 *      JSON mid-flight without handling the hand-off makes Cee stutter.
 *
 * Usage:
 *
 *   import { mountCee } from './cee.js';
 *   const cee = mountCee(document.querySelector('#cee'), { size: 120 });
 *   cee.play('yes');            // plays once, then falls back to idle
 *   cee.setIdle('looking');     // change what it rests on
 *   cee.destroy();
 *
 * Requires lottie-web 5.12+ on the page (window.lottie) or passed in as
 * `options.lottie`.
 */

export const EXPRESSIONS = {
  idle:    { frames: 51,  fps: 24, seconds: 2.13, loops: true },
  looking: { frames: 100, fps: 24, seconds: 4.17, loops: true },
  yes:     { frames: 60,  fps: 24, seconds: 2.50, loops: false },
  idea:    { frames: 100, fps: 24, seconds: 4.17, loops: false, holdFrame: 92 },
};

const BALL_FRACTION = 0.346;          // the ball's share of the 1200 px comp
const LOOPING = new Set(['idle', 'looking']);
const ONE_SHOT = new Set(['yes', 'idea']);

/**
 * @param {HTMLElement} host        where to mount; it is emptied
 * @param {object}      options
 * @param {number}      options.size        rendered ball size in px (default 120)
 * @param {string}      options.idle        resting expression (default 'idle')
 * @param {string}      options.basePath    where the JSON lives (default '/cee')
 * @param {boolean}     options.glow        false loads the _noglow set (default true)
 * @param {string}      options.colourway   '' or 'amber' (default '')
 * @param {object}      options.lottie      lottie-web, if not on window
 */
export function mountCee(host, options = {}) {
  const opt = {
    size: 120, idle: 'idle', basePath: '/cee', glow: true, colourway: '',
    lottie: (typeof window !== 'undefined' ? window.lottie : null), ...options,
  };
  if (!opt.lottie) throw new Error('cee.js: lottie-web not found — pass options.lottie');
  if (!host) throw new Error('cee.js: no host element');

  host.innerHTML = '';
  host.style.position = 'relative';
  host.style.overflow = 'visible';
  const stage = document.createElement('div');
  stage.style.position = 'absolute';
  host.appendChild(stage);

  let anim = null;
  let idleName = opt.idle;
  let size = opt.size;
  let destroyed = false;
  let handback = null;

  const url = (name) => {
    const parts = [name];
    if (opt.colourway) parts.push(opt.colourway);
    if (!opt.glow) parts.push('noglow');
    return `${opt.basePath.replace(/\/$/, '')}/cee_${parts.join('_')}.json`;
  };

  function applySize() {
    const box = size / BALL_FRACTION;          // the comp, scaled so the ball is `size`
    const off = -(box - size) / 2;             // recentre the oversized box on the slot
    host.style.width = host.style.height = `${size}px`;
    stage.style.width = stage.style.height = `${box}px`;
    stage.style.left = stage.style.top = `${off}px`;
  }

  function load(name, { loop, onComplete, onLoopComplete, initialSegment }) {
    if (anim) anim.destroy();
    const config = {
      container: stage,
      renderer: 'svg',                          // required — see the note above
      loop,
      autoplay: true,
      path: url(name),
    };
    if (initialSegment) config.initialSegment = initialSegment;
    anim = opt.lottie.loadAnimation(config);
    if (onComplete) anim.addEventListener('complete', onComplete);
    if (onLoopComplete) anim.addEventListener('loopComplete', onLoopComplete);
    applySize();
    return anim;
  }

  function toIdle() {
    clearTimeout(handback);
    handback = null;
    if (!destroyed) load(idleName, { loop: true });
  }

  applySize();
  toIdle();

  return {
    /** Play an expression. One-shots hand back to idle when they finish. */
    play(name) {
      if (destroyed) return;
      if (LOOPING.has(name)) { idleName = name; toIdle(); return; }
      if (!ONE_SHOT.has(name)) throw new Error(`cee.js: unknown expression "${name}"`);
      load(name, { loop: false, onComplete: toIdle });
      // 'complete' is driven by requestAnimationFrame, which the browser pauses
      // in a hidden tab. Without a fallback, a one-shot started just before the
      // user switches away never finishes and Cee is stuck on it when they come
      // back. This lands on the same state 'complete' would, a beat later.
      clearTimeout(handback);
      handback = setTimeout(toIdle, EXPRESSIONS[name].seconds * 1000 + 400);
    },
    /** Play a one-shot and keep its final frame visible until another expression starts. */
    playAndHold(name) {
      if (destroyed) return;
      if (!ONE_SHOT.has(name)) throw new Error(`cee.js: "${name}" is not a one-shot expression`);
      const frame = EXPRESSIONS[name].holdFrame ?? EXPRESSIONS[name].frames - 1;
      let held = false;
      function holdFinalFrame() {
        if (held || destroyed || !anim) return;
        held = true;
        clearTimeout(handback);
        handback = null;
        anim.goToAndStop(frame, true);
      }
      load(name, { loop: false, initialSegment: [0, frame + 1], onComplete: holdFinalFrame });
      clearTimeout(handback);
      handback = setTimeout(holdFinalFrame, ((frame + 1) / EXPRESSIONS[name].fps) * 1000 + 200);
    },
    /** Play a looping expression a fixed number of times, then hand control back. */
    playLoops(name, count, onComplete) {
      if (destroyed) return;
      if (!LOOPING.has(name)) throw new Error(`cee.js: "${name}" is not a looping expression`);
      const target = Math.max(1, Math.round(count));
      let loops = 0;
      let finished = false;
      function finish() {
        if (finished || destroyed) return;
        finished = true;
        clearTimeout(handback);
        handback = null;
        if (onComplete) onComplete();
        else toIdle();
      }
      clearTimeout(handback);
      load(name, {
        loop: true,
        onLoopComplete() {
          loops += 1;
          if (loops >= target) finish();
        },
      });
      handback = setTimeout(finish, EXPRESSIONS[name].seconds * target * 1000 + 600);
    },
    /** Change the resting loop without interrupting a one-shot. */
    setIdle(name) {
      if (!LOOPING.has(name)) throw new Error(`cee.js: "${name}" is not a looping expression`);
      idleName = name;
      if (anim && anim.loop) toIdle();
    },
    setSize(px) { size = px; applySize(); },
    get element() { return host; },
    destroy() { destroyed = true; if (anim) anim.destroy(); anim = null; host.innerHTML = ''; },
  };
}
