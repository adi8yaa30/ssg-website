/* ==========================================================================
   SSG About page. Shared setup (GSAP, Lenis, preloader, nav, links, page
   transition, reveals) comes from core.js; the footer landscape from
   scanlines.js. Each section has one builder below.
   ========================================================================== */

// Placeholder figures live here. A value only counts up when it is numeric.
const ABOUT_STATS = { statesServed: 8, projectsCompleted: 'XXXX', lightsInstalled: 'XXXX' };

(function () {
const core = window.SSG.initCore?.({ page: 'about' });
window.__ssgBooted = true;
if (!core) return;
const {
  gsap, ScrollTrigger, SplitText, $, $$, reduced, finePointer, desktopMotion, toggle,
  whileVisible, setProgress, openPreloader, fontsReady, pageFonts, basicReveals, buildNav,
} = core;
const { initFooterLandscape } = window.SSG;
const GOLD = '#E9A94A';
const TEXT = '#F2EEE6';
const isNum = (v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(+v));

// ---------------------------------------------------------------------------
// SVG icons ship as files (cached, and they work as plain <img> without JS). To animate
// their parts, each <img data-inline> is swapped for its inline SVG before the page builds.
// Opened from disk (file://) the fetch fails and the images simply stay.
async function fetchSvg(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const svg = new DOMParser().parseFromString(await res.text(), 'image/svg+xml').documentElement;
  if (svg.nodeName.toLowerCase() !== 'svg') throw new Error(`${url}: not an SVG`);
  return document.importNode(svg, true);
}
function inlineSvgs() {
  return Promise.all($$('img[data-inline]').map(async (img) => {
    try {
      const svg = await fetchSvg(img.getAttribute('src'));
      img.classList.forEach((c) => svg.classList.add(c));
      if (img.alt) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', img.alt); svg.removeAttribute('aria-hidden'); }
      img.replaceWith(svg);
    } catch (e) { console.warn('[SSG] inline svg:', e.message); }
  }));
}

// Line icons draw in with DrawSVG; any filled parts fade in with them
function drawIn(svg, { duration = 1.8, stagger = 0.012 } = {}) {
  const tl = gsap.timeline({ paused: true });
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') return tl;
  const strokes = $$('[stroke]:not([stroke="none"]):not(.ab-gold)', svg);
  const fills = $$('[fill]:not([fill="none"]):not(svg):not(.ab-gold)', svg).filter((el) => !strokes.includes(el));
  gsap.set(strokes, { drawSVG: '0%' });
  tl.to(strokes, { drawSVG: '100%', duration, stagger, ease: 'power2.inOut' }, 0);
  if (fills.length) {
    gsap.set(fills, { opacity: 0 });
    tl.to(fills, { opacity: 1, duration: 0.8 }, duration * 0.4);
  }
  return tl;
}
// The scanline icons are made of horizontal stripes: they "draw" by each stripe sweeping in
// from the left, top to bottom
function stripesIn(svg, { duration = 0.55, amount = 0.6 } = {}) {
  const tl = gsap.timeline({ paused: true });
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') return tl;
  const stripes = $$('path', svg);
  tl.fromTo(stripes, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration, ease: 'power2.out', stagger: { amount } });
  return tl;
}
function countTo(el, to, { from = 0, suffix = '', duration = 1.8 } = {}) {
  const o = { v: from };
  el.textContent = `${from}${suffix}`;
  return gsap.to(o, { v: to, duration, ease: 'power2.out', paused: true, onUpdate: () => { el.textContent = `${Math.round(o.v)}${suffix}`; } });
}
const onEnter = (trigger, fn, start = 'top 75%') => ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

// ---------------------------------------------------------------------------
// 01 · Hero: the brackets slide in from the corners, the grid draws (verticals, then
// horizontals, then the diamonds pop), the headline rises line by line, and "About SSG"
// rises from its mask, then lags slightly behind the scroll
function buildHero() {
  const tl = gsap.timeline({ paused: true });
  if (reduced) return tl;
  const corners = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] };
  Object.entries(corners).forEach(([k, [x, y]]) => gsap.set(`.ab-corner--${k}`, { x: x * 70, y: y * 70, autoAlpha: 0 }));
  const grid = $('svg.ab-hero__grid');
  const lines = grid ? $$('path[stroke]', grid) : [];
  const isVertical = (p) => { const b = p.getBBox(); return b.height > b.width; };
  const verticals = lines.filter(isVertical);
  const horizontals = lines.filter((p) => !isVertical(p));
  const diamonds = grid ? $$('path[fill]:not([fill="none"])', grid) : [];
  gsap.set(lines, { drawSVG: '0%' });
  gsap.set(diamonds, { scale: 0, transformOrigin: '50% 50%' });
  const title = SplitText.create('.ab-hero__title', { type: 'lines', mask: 'lines' });
  gsap.set(title.lines, { yPercent: 110 });
  gsap.set('.ab-hero__sub', { autoAlpha: 0, y: 24 });
  // "About SSG" rises letter by letter from below its mask (the <p> clips it)
  const letters = SplitText.create('.ab-hero__big span', { type: 'chars', charsClass: 'ab-hero__char' }).chars;
  gsap.set(letters, { yPercent: 115, rotation: 8, transformOrigin: '0% 100%' });

  tl.to('.ab-corner', { x: 0, y: 0, autoAlpha: 1, duration: 1.4, stagger: 0.06 }, 0)
    .to(verticals, { drawSVG: '100%', duration: 1.2, stagger: 0.08, ease: 'power2.inOut' }, 0.2)
    .to(horizontals, { drawSVG: '100%', duration: 1.2, stagger: 0.1, ease: 'power2.inOut' }, 0.8)
    .to(diamonds, { scale: 1, duration: 0.5, stagger: { each: 0.03, from: 'random' }, ease: 'back.out(2.4)' }, 1.5)
    .to(title.lines, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.35)
    .to('.ab-hero__sub', { autoAlpha: 1, y: 0, duration: 1.4 }, 0.9)
    .to(letters, { yPercent: 0, rotation: 0, duration: 1.3, stagger: 0.075, ease: 'expo.out' }, 0.75);

  if (desktopMotion) {
    // the whole line (its mask included) lags behind the scroll, starting from rest at the top
    // of the page, so nothing is clipped while the hero is on screen
    gsap.to('.ab-hero__big', {
      y: () => window.innerHeight * 0.18, ease: 'none',
      scrollTrigger: { trigger: '.ab-hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
  }

  // Once drawn, the grid stays alive: soft gold light runs along a few of its lines (down the
  // verticals, across the horizontals) and the diamonds glint gold in turn. Only while on screen.
  if (grid && lines.length) {
    const live = gsap.timeline({ repeat: -1, paused: true });
    const runs = [...gsap.utils.shuffle(verticals.slice()), ...gsap.utils.shuffle(horizontals.slice())];
    gsap.utils.shuffle(runs).forEach((p, i) => {
      live.add(trace(p, { duration: 2.8, length: 0.24, reverse: i % 3 === 2, ease: 'sine.inOut' }), i * 1.1);
    });
    gsap.utils.shuffle(diamonds.slice()).forEach((d, i) => {
      live.to(d, { fill: GOLD, fillOpacity: 0.85, duration: 0.4, ease: 'power2.out' }, 0.5 + i * 0.75)
        .to(d, { fill: TEXT, fillOpacity: 0.12, duration: 1.2, ease: 'power1.inOut' }, 0.9 + i * 0.75);
    });
    tl.eventCallback('onComplete', () => whileVisible($('.ab-hero'), live));
  }
  return tl;
}

// ---------------------------------------------------------------------------
// Ambient helpers for the line icons.
// Each stitched icon part is a <g data-part="vNNN">; a part's path can hold many subpaths, so
// `split` breaks one into separate paths that can animate on their own.
const part = (svg, n) => svg && $(`[data-part="v${n}"]`, svg);
const partPath = (svg, n) => part(svg, n)?.querySelector('path');
function split(path) {
  if (!path) return [];
  const pieces = path.getAttribute('d').split(/(?=M)/).map((d) => d.trim()).filter(Boolean);
  if (pieces.length < 2) return [path];
  const out = pieces.map((d) => { const c = path.cloneNode(); c.setAttribute('d', d); return c; });
  path.replaceWith(...out);
  return out;
}
// A gold copy of a line, laid over it, for light that travels along the line
const golds = new WeakMap();
function gold(path) {
  if (!golds.has(path)) {
    const g = path.cloneNode();
    g.setAttribute('class', 'ab-gold');
    g.removeAttribute('stroke-dasharray');
    path.after(g);
    gsap.set(g, { drawSVG: '0% 0%' });
    golds.set(path, g);
  }
  return golds.get(path);
}
// A short gold segment runs the length of the line (reverse: from its end back to its start)
function trace(path, { duration = 1.6, length = 0.22, reverse = false, ease = 'power1.inOut' } = {}) {
  const g = gold(path);
  const o = { t: 0 };
  return gsap.to(o, {
    t: 1 + length, duration, ease,
    onUpdate: () => {
      let a = Math.max(0, o.t - length);
      let b = Math.min(1, o.t);
      if (reverse) [a, b] = [1 - b, 1 - a];
      gsap.set(g, { drawSVG: `${a * 100}% ${b * 100}%` });
    },
  });
}
const GLOW_ON = 'drop-shadow(0 0 5px rgba(233,169,74,.85))';
const GLOW_OFF = 'drop-shadow(0 0 0px rgba(233,169,74,0))';
// light a part gold for a moment, then let it settle back
const flash = (els, hold = 0.5) => gsap.timeline()
  .to(els, { color: GOLD, filter: GLOW_ON, duration: 0.35, ease: 'power2.out' })
  .to(els, { color: TEXT, filter: GLOW_OFF, duration: 0.9, ease: 'power1.inOut' }, `+=${hold}`);

// Each icon keeps moving once it has drawn in (only while the section is on screen)
const ambient = {
  // Founded in: gold light runs along the contour lines, the pin bobs, the ring under it pulses
  location(svg) {
    const contours = split(partPath(svg, 199));
    const tl = gsap.timeline({ repeat: -1 });
    const picks = gsap.utils.shuffle(contours.slice()).slice(0, 14);
    picks.forEach((p, i) => tl.add(trace(p, { duration: 2.4, length: 0.28, reverse: i % 2 === 1, ease: 'none' }), i * 0.7));
    const pin = [part(svg, 201), part(svg, 202)].filter(Boolean);
    const bob = gsap.to(pin, { y: '-=7', duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    const ring = part(svg, 200);
    const pulse = ring && gsap.timeline({ repeat: -1, repeatDelay: 0.2 })
      .set(ring, { color: GOLD, filter: GLOW_ON, transformOrigin: '50% 50%' })
      .fromTo(ring, { scale: 0.85, opacity: 1 }, { scale: 1.25, opacity: 0.25, duration: 1.4, ease: 'sine.out' })
      .to(ring, { scale: 1, opacity: 1, color: TEXT, filter: GLOW_OFF, duration: 0.6 });
    return [tl, bob, pulse];
  },
  // Divisions: a pulse climbs the stem, splits along the branches, and each division lights in turn
  divisions(svg) {
    const stem = partPath(svg, 232);
    const branches = split(partPath(svg, 231));
    const base = part(svg, 227);
    const circles = [
      [part(svg, 233), part(svg, 239)],
      [part(svg, 234), part(svg, 237), part(svg, 238), part(svg, 230)],
      [part(svg, 235), part(svg, 228), part(svg, 229), part(svg, 240)],
    ].map((c) => c.filter(Boolean));
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    if (base) tl.add(flash(base, 0.1), 0);
    if (stem) tl.add(trace(stem, { duration: 1.2, length: 0.3, reverse: true }), 0.2);
    branches.forEach((b) => tl.add(trace(b, { duration: 0.9, length: 0.4, reverse: true }), 0.9));
    tl.add(flash(circles[0]), 1.5).add(flash(circles[1]), 1.15).add(flash(circles[2]), 1.65);
    return [tl];
  },
  // Product lines: the lights switch on one after another, smallest to the 30 m mast
  product(svg) {
    const lamps = [253, 251, 252, 255, 250, 256].map((n) => part(svg, n)).filter(Boolean);
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
    lamps.forEach((l, i) => tl.add(flash(l, 0.9), i * 0.32));
    const rise = split(partPath(svg, 249)).filter((p) => p.getTotalLength() > 60);
    rise.slice(0, 3).forEach((p, i) => tl.add(trace(p, { duration: 2, length: 0.25 }), 0.2 + i * 0.4));
    return [tl];
  },
  // Quality checked: a light sweeps round the dial, tick by tick, and the check mark traces gold
  quality(svg) {
    const pieces = split(partPath(svg, 264));
    const ticks = pieces.filter((p) => p.getTotalLength() < 20);
    if (ticks.length) {
      const box = ticks.reduce((b, t) => { const r = t.getBBox(); return { x0: Math.min(b.x0, r.x), y0: Math.min(b.y0, r.y), x1: Math.max(b.x1, r.x + r.width), y1: Math.max(b.y1, r.y + r.height) }; }, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
      const cx = (box.x0 + box.x1) / 2;
      const cy = (box.y0 + box.y1) / 2;
      ticks.sort((a, b) => {
        const ang = (p) => { const r = p.getBBox(); const v = Math.atan2(r.x + r.width / 2 - cx, -(r.y + r.height / 2 - cy)); return v < 0 ? v + Math.PI * 2 : v; };
        return ang(a) - ang(b);
      });
    }
    const tl = gsap.timeline({ repeat: -1 });
    const step = 3.2 / Math.max(ticks.length, 1);
    ticks.forEach((t, i) => tl.to(t, { color: GOLD, duration: 0.15 }, i * step).to(t, { color: TEXT, duration: 0.9 }, i * step + 0.15));
    const check = split(partPath(svg, 262));
    check.forEach((c, i) => tl.add(trace(c, { duration: 1.3, length: 0.35 }), 0.4 + i * 0.25));
    const bold = part(svg, 266);
    if (bold) tl.add(flash(bold, 0.3), 1.6);
    return [tl];
  },
};

// ---------------------------------------------------------------------------
// 02 · Numbers: the crosshair draws outward from the centre diamond, the icons draw in one
// after another and the figures count up (2021 from 2000). Afterwards the icons keep moving
// with gold light, and a gold spark runs out from the centre along the crosshair now and then.
function buildNumbers() {
  const sec = $('.ab-num');
  const quads = $$('.ab-num__q', sec);
  if (reduced) return;
  if (desktopMotion) {
    const v = $$('.ab-num__line--v i', sec);
    const h = $$('.ab-num__line--h i', sec);
    gsap.set('.ab-num__diamond', { rotation: 45, scale: 0 });
    gsap.set(v, { scaleY: 0 });
    gsap.set(h, { scaleX: 0 });
    // sparks: one per half-line, each running from the centre outwards
    const sparks = [...v, ...h].map((half, i) => {
      const b = document.createElement('b');
      b.className = `ab-num__spark ab-num__spark--${['up', 'down', 'left', 'right'][i]}`;
      half.appendChild(b);
      return b;
    });
    // from the centre end of each half-line to its far end (sparks are 28% / 26% long)
    const out = { up: { top: ['72%', '0%'] }, down: { top: ['0%', '72%'] }, left: { left: ['74%', '0%'] }, right: { left: ['0%', '74%'] } };
    const spark = gsap.timeline({ repeat: -1, repeatDelay: 2.6, paused: true })
      .to('.ab-num__diamond', { backgroundColor: GOLD, boxShadow: '0 0 14px rgba(233,169,74,.8)', duration: 0.3 }, 0)
      .to('.ab-num__diamond', { backgroundColor: TEXT, boxShadow: '0 0 0 rgba(233,169,74,0)', duration: 0.8 }, 0.6);
    sparks.forEach((b) => {
      const [prop, [from, to]] = Object.entries(out[b.className.split('--')[1]])[0];
      spark.fromTo(b, { [prop]: from, opacity: 1 }, { [prop]: to, duration: 1.6, ease: 'power1.in' }, 0.15)
        .to(b, { opacity: 0, duration: 0.6, ease: 'power1.in' }, 1.15);
    });
    const tl = gsap.timeline({ paused: true, onComplete: () => whileVisible(sec, spark) })
      .to('.ab-num__diamond', { scale: 1, duration: 0.6, ease: 'back.out(2)' }, 0)
      .to(v, { scaleY: 1, duration: 1.6 }, 0.25)
      .to(h, { scaleX: 1, duration: 1.6 }, 0.25);
    onEnter(sec, () => tl.play(), 'top 65%');
  }
  const kinds = ['location', 'divisions', 'product', 'quality'];
  quads.forEach((q, i) => {
    const svg = $('svg.ab-num__icon', q);
    // the ambient loops are prepared up front (they split some paths), then start once drawn
    let loops = [];
    try { loops = svg ? ambient[kinds[i]](svg).filter(Boolean) : []; } catch (e) { console.warn('[SSG] icon motion:', e); }
    loops.forEach((l) => l.pause(0));
    const icon = drawIn(svg, { duration: 2 });
    icon.eventCallback('onComplete', () => loops.forEach((l) => whileVisible(q, l)));
    const val = $('.ab-num__value', q);
    const count = countTo(val, +val.dataset.count, { from: +(val.dataset.from || 0), suffix: val.dataset.suffix || '' });
    gsap.set($$('.ab-num__desc, .ab-num__label', q), { autoAlpha: 0, y: 20 });
    const play = () => {
      gsap.to($$('.ab-num__desc, .ab-num__label', q), { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1 });
      count.play();
      icon.play();
    };
    // on desktop the four play together, a beat apart; on phones each as it comes into view
    if (desktopMotion) onEnter(sec, () => gsap.delayedCall(0.4 + i * 0.25, play), 'top 65%');
    else onEnter(q, play, 'top 80%');
  });
}

// ---------------------------------------------------------------------------
// 03 · Director: the photo wipes up and drifts inside its frame, the message fades up line
// by line, the quote marks scale in and the quote reveals word by word
function buildDirector() {
  if (reduced) return;
  const photo = $('.ab-dir__photo');
  const img = $('img', photo);
  gsap.set(photo, { clipPath: 'inset(100% 0% 0% 0%)' });
  onEnter(photo, () => gsap.to(photo, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8 }), 'top 80%');
  if (desktopMotion) {
    gsap.fromTo(img, { scale: 1.14, yPercent: -5 }, {
      yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
  $$('.ab-dir__msg p').forEach((p) => {
    const split = SplitText.create(p, { type: 'lines' });
    gsap.set(split.lines, { autoAlpha: 0, y: 18 });
    onEnter(p, () => gsap.to(split.lines, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.07 }), 'top 85%');
  });
  gsap.set('.ab-dir__who > *', { autoAlpha: 0, y: 18 });
  onEnter('.ab-dir__who', () => gsap.to('.ab-dir__who > *', { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1 }), 'top 85%');
  const words = SplitText.create('.ab-dir__quote p', { type: 'words' }).words;
  gsap.set(words, { autoAlpha: 0, y: 14 });
  gsap.set('.ab-dir__mark', { scale: 0, transformOrigin: '50% 50%' });
  onEnter('.ab-dir__quote', () => gsap.timeline()
    .to('.ab-dir__mark--open', { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 0)
    .to('.ab-dir__mark--close', { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 0.12)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07 }, 0.3), 'top 80%');
}

// ---------------------------------------------------------------------------
// 04 · Map: the states start as faint outlines. A gold dot lands on Guwahati and Assam lights
// up; then gold arcs fly out from Guwahati to each of the other seven states, nearest first,
// and each state switches on (a gold flash, then warm white) as its arc lands. The arcs stay
// as a faint network and a pulse runs along one of them now and then. Hovering a state lights
// it and names it. The stat cards rise in, their icons sweep in and numeric values count up.
function buildMap() {
  const stage = $('.ab-map__stage');
  const svg = $('svg.ab-map__svg', stage);
  const states = svg ? $$('[id^="state-"]', svg) : [];
  const dot = $('.ab-map__dot', stage);
  const HOME = { x: 230, y: 187 }; // Guwahati, in map units (matches .ab-map__dot)

  // hover: gold fill + a small mono label that follows the pointer (desktop)
  if (finePointer && states.length) {
    const tip = $('.ab-map__tip', stage);
    states.forEach((g) => {
      g.style.cursor = 'pointer';
      g.addEventListener('pointerenter', () => { g.classList.add('is-hover'); tip.textContent = g.dataset.state; tip.classList.add('is-on'); });
      g.addEventListener('pointerleave', () => { g.classList.remove('is-hover'); tip.classList.remove('is-on'); });
      g.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        tip.style.left = `${e.clientX - r.left}px`;
        tip.style.top = `${e.clientY - r.top}px`;
      });
    });
  }

  if (!reduced && states.length) {
    const NS = 'http://www.w3.org/2000/svg';
    const shapes = states.map((g) => $('path', g));
    // each state's centre in map units (its bounding box plus its group's offset)
    const centre = (g) => {
      const b = $('path', g).getBBox();
      const m = g.transform.baseVal.consolidate()?.matrix;
      return { x: b.x + b.width / 2 + (m?.e || 0), y: b.y + b.height / 2 + (m?.f || 0) };
    };
    const assam = states.find((g) => g.id === 'state-assam');
    const others = states.filter((g) => g !== assam)
      .map((g) => ({ g, c: centre(g) }))
      .map((o) => ({ ...o, d: Math.hypot(o.c.x - HOME.x, o.c.y - HOME.y) }))
      .sort((a, b) => a.d - b.d);
    // arcs: a curve from Guwahati that bows upward to each state's centre
    const layer = document.createElementNS(NS, 'g');
    layer.setAttribute('class', 'ab-map__arcs');
    svg.appendChild(layer);
    const arcs = others.map(({ c, d }) => {
      const mx = (HOME.x + c.x) / 2;
      const my = (HOME.y + c.y) / 2 - d * 0.35;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${HOME.x} ${HOME.y}Q${mx.toFixed(1)} ${my.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`);
      p.setAttribute('class', 'ab-map__arc');
      layer.appendChild(p);
      const ping = document.createElementNS(NS, 'circle');
      Object.entries({ cx: c.x, cy: c.y, r: 10, class: 'ab-map__ping' }).forEach(([k, v]) => ping.setAttribute(k, v));
      layer.appendChild(ping);
      return { p, ping };
    });

    // unlit: faint fill, a thin outline
    gsap.set(shapes, { fillOpacity: 0.06, stroke: 'currentColor', strokeOpacity: 0.45, strokeWidth: 1, attr: { 'vector-effect': 'non-scaling-stroke' } });
    gsap.set(arcs.map((a) => a.p), { drawSVG: '0%' });
    gsap.set(arcs.map((a) => a.ping), { scale: 0, opacity: 0, transformOrigin: '50% 50%' });
    gsap.set(dot, { scale: 0 });
    const light = (g) => gsap.timeline()
      .to(g, { color: GOLD, duration: 0.25 }, 0)
      .to($('path', g), { fillOpacity: 1, strokeOpacity: 0, duration: 0.5, ease: 'power2.out' }, 0)
      .to(g, { color: TEXT, duration: 1, ease: 'power1.inOut' }, 0.45);

    const tl = gsap.timeline({ paused: true })
      .to(dot, { scale: 1, duration: 0.6, ease: 'back.out(2.5)' }, 0)
      .add(light(assam), 0.25);
    others.forEach(({ g }, i) => {
      const at = 0.6 + i * 0.32;
      tl.to(arcs[i].p, { drawSVG: '100%', duration: 0.75, ease: 'power2.inOut' }, at)
        .fromTo(arcs[i].ping, { scale: 0.2, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, at + 0.7)
        .add(light(g), at + 0.62);
    });
    // the arcs settle to a faint network
    tl.to(arcs.map((a) => a.p), { opacity: 0.22, duration: 1.2 }, '+=0.3');

    // Guwahati keeps pulsing; now and then a gold pulse runs out along one arc
    const pulse = gsap.fromTo($('i', dot), { scale: 1, opacity: 0.9 }, { scale: 3.2, opacity: 0, duration: 1.8, ease: 'power1.out', repeat: -1, repeatDelay: 0.4, paused: true });
    whileVisible(stage, pulse);
    const runner = gsap.delayedCall(3, function run() {
      const a = arcs[(Math.random() * arcs.length) | 0];
      trace(a.p, { duration: 1.2, length: 0.3 });
      gsap.fromTo(a.ping, { scale: 0.2, opacity: 0.8 }, { scale: 2, opacity: 0, duration: 0.9, delay: 1, ease: 'power2.out' });
      runner.restart(true);
    }).pause();
    tl.eventCallback('onComplete', () => whileVisible(stage, runner));
    onEnter(stage, () => tl.play(), 'top 70%');
  }

  // stat cards
  const cards = $$('.ab-stat');
  cards.forEach((card) => {
    const val = $('.ab-stat__value', card);
    const v = ABOUT_STATS[val.dataset.stat];
    val.textContent = v;
    card.count = !reduced && isNum(v) ? countTo(val, +v) : null;
    card.icon = reduced ? null : stripesIn($('svg.ab-stat__icon', card), { amount: 0.5 });
  });
  if (reduced) return;
  gsap.set(cards, { autoAlpha: 0, y: 60 });
  onEnter('.ab-stats', () => {
    gsap.to(cards, { autoAlpha: 1, y: 0, duration: 1.4, stagger: 0.15 });
    cards.forEach((c, i) => gsap.delayedCall(0.35 + i * 0.15, () => { c.icon?.play(); c.count?.play(); }));
  }, 'top 85%');
}

// ---------------------------------------------------------------------------
// 05 · Mission & Vision: the glow swells as the section enters, the cards slide in from
// either side to meet in the middle and their diamonds turn 45° into place
function buildMissionVision() {
  if (reduced) return;
  const glow = $('.ab-mv__glow');
  gsap.set(glow, { x: 0, y: 0, xPercent: -50, yPercent: -50 });
  const enter = { trigger: '.ab-mv', start: 'top 85%', end: 'center 55%' };
  if (desktopMotion) gsap.fromTo(glow, { scale: 0.55, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { ...enter, scrub: true } });
  else gsap.fromTo(glow, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.8, scrollTrigger: { trigger: '.ab-mv', start: 'top 75%', toggleActions: toggle } });
  const dist = desktopMotion ? 180 : 60;
  gsap.set('.ab-mv__diamond', { rotation: 0 });
  const tl = gsap.timeline({ paused: true })
    .fromTo('.ab-mv__card--l', { x: -dist, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.6 }, 0)
    .fromTo('.ab-mv__card--r', { x: dist, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.6 }, 0)
    .to('.ab-mv__diamond', { rotation: 45, duration: 1, ease: 'back.out(1.8)' }, 0.9);
  onEnter('.ab-mv__cards', () => tl.play(), 'top 80%');
}

// ---------------------------------------------------------------------------
// 06 · What SSG stands for. Desktop: a pinned reel. The six titles scroll through a fixed
// centre line one step at a time (snapped); the ring fills a sixth per step in gold while
// the icon inside it swaps, the index rolls like an odometer and the description swaps.
// At 06 the ring closes, glows once and the pin lets go.
// Phones and reduced motion: the six rows stacked (each reveals as it enters on phones).
async function buildValues() {
  const sec = $('.ab-values');
  const rows = $$('.ab-value', sec);
  const data = rows.map((li) => ({
    name: $('.ab-value__name', li).innerHTML,
    desc: $('.ab-value__desc', li).textContent,
    icon: $('.ab-value__icon', li),
  }));
  if (reduced) return;
  if (!desktopMotion) {
    rows.forEach((li) => {
      const icon = stripesIn($('svg.ab-value__icon', li));
      const name = $('.ab-value__name', li);
      gsap.set([$('.ab-value__idx', li), $('.ab-value__desc', li)], { autoAlpha: 0, y: 16 });
      onEnter(li, () => {
        icon.play();
        gsap.fromTo(name, { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 1.4, ease: 'power2.inOut', delay: 0.2 });
        gsap.to([$('.ab-value__idx', li), $('.ab-value__desc', li)], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, delay: 0.35 });
      }, 'top 82%');
    });
    return;
  }

  let ringSvg;
  try { ringSvg = await fetchSvg('assets/about/values/ring.svg'); } catch { ringSvg = null; }
  const reel = document.createElement('div');
  reel.className = 'ab-reel';
  reel.setAttribute('aria-hidden', 'true');
  reel.innerHTML = `
    <div class="ab-reel__row">
      <div class="ab-reel__idx"><span>0</span><span class="ab-reel__digits">${data.map((_, i) => `<span>${i + 1}</span>`).join('')}</span><span>.</span></div>
      <div class="ab-reel__ring"><div class="ab-reel__icons"></div></div>
      <div class="ab-reel__titles"><div class="ab-reel__track">${data.map((d) => `<p class="ab-reel__name">${d.name}</p>`).join('')}</div></div>
      <p class="ab-reel__desc"></p>
    </div>`;
  $('.ab-values__pin', sec).appendChild(reel);
  const ring = $('.ab-reel__ring', reel);
  if (ringSvg) ring.prepend(ringSvg);
  const iconBox = $('.ab-reel__icons', reel);
  const icons = data.map((d) => {
    const el = d.icon.cloneNode(true);
    el.setAttribute('class', 'ab-reel__icon');
    el.removeAttribute('role'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true');
    iconBox.appendChild(el);
    return el;
  });
  const names = $$('.ab-reel__name', reel);
  const track = $('.ab-reel__track', reel);
  const digits = $('.ab-reel__digits', reel);
  const desc = $('.ab-reel__desc', reel);
  sec.classList.add('is-reel');

  // ring stripes, ordered clockwise from 12 o'clock
  let stripes = [];
  if (ringSvg) {
    const vb = ringSvg.viewBox.baseVal;
    const cx = vb.width / 2;
    const cy = vb.height / 2;
    stripes = $$('path', ringSvg).map((p) => {
      const b = p.getBBox();
      const a = Math.atan2(b.x + b.width / 2 - cx, -(b.y + b.height / 2 - cy));
      return { p, f: (a < 0 ? a + Math.PI * 2 : a) / (Math.PI * 2) };
    }).sort((a, b) => a.f - b.f);
  }
  const ringState = { v: 0 };
  const paintRing = () => stripes.forEach(({ p, f }) => {
    const on = f <= ringState.v + 0.0001;
    p.style.fill = on ? GOLD : '';
    p.style.opacity = on ? 1 : 0.1;
  });
  paintRing();

  // reel geometry: titles one row apart; the row's centre sits on the centre line
  let rowH = 0;
  const layout = () => {
    rowH = names[0].offsetHeight * 1.5;
    names.forEach((n, i) => { n.style.top = `${i * rowH}px`; });
  };
  layout();
  const renderReel = (pos) => {
    gsap.set(track, { y: -pos * rowH });
    names.forEach((n, i) => {
      const d = Math.abs(i - pos);
      const o = d <= 1 ? 1 - 0.65 * d : d <= 2 ? 0.35 - 0.25 * (d - 1) : Math.max(0, 0.1 - 0.1 * (d - 2));
      n.style.opacity = o;
    });
  };

  gsap.set(icons, { autoAlpha: 0 });
  let active = -1;
  let descSplit = null;
  let descTl = null;
  let sweep = null;
  function activate(i) {
    const prev = active;
    active = i;
    // title: a gold band sweeps across it, then it settles to --text
    sweep?.progress(1).kill();
    sweep = gsap.fromTo(names[i], { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 1.1, ease: 'power2.inOut' });
    // description: new lines fade up ~150ms after the title lands
    descTl?.kill();
    descSplit?.revert();
    desc.textContent = data[i].desc;
    descSplit = SplitText.create(desc, { type: 'lines', mask: 'lines' });
    descTl = gsap.fromTo(descSplit.lines, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, delay: 0.15 });
    // ring: one sixth more per step, in gold
    gsap.to(ringState, { v: (i + 1) / data.length, duration: 0.8, ease: 'power2.inOut', overwrite: true, onUpdate: paintRing });
    // icon: the old one shrinks and fades, the new one sweeps in stripe by stripe
    if (prev >= 0) gsap.to(icons[prev], { scale: 0.8, autoAlpha: 0, duration: 0.45, transformOrigin: '50% 50%', overwrite: true });
    gsap.set(icons[i], { autoAlpha: 1, scale: 1, overwrite: true });
    stripesIn(icons[i], { duration: 0.5, amount: 0.45 }).play();
    // index: the odometer rolls to the new digit
    gsap.to(digits, { yPercent: (-100 / data.length) * i, duration: 0.7, ease: 'power3.inOut', overwrite: true });
    // the last value: the ring has closed, so it glows once
    if (i === data.length - 1 && ringSvg) {
      gsap.fromTo(ringSvg, { filter: 'drop-shadow(0 0 0px rgba(233,169,74,0))' }, { filter: 'drop-shadow(0 0 22px rgba(233,169,74,.8))', duration: 0.6, delay: 0.6, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    }
  }

  const steps = data.length - 1;
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: () => `+=${window.innerHeight * 6}`,
    pin: true,
    scrub: true,
    snap: { snapTo: 1 / steps, duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power2.inOut' },
    onRefresh: () => layout(),
    onUpdate: (self) => {
      const pos = self.progress * steps;
      renderReel(pos);
      const i = Math.round(pos);
      if (i !== active) activate(i);
    },
  });
  renderReel(0);
  activate(0);
}

// ---------------------------------------------------------------------------
// 07 · Certifications. The logo fades up, the branches draw out from it and the tags pop in
// at their ends, left and right in turn. Hover (tap on touch) opens a tag into a card, its
// branch turns gold and a gold dot runs down it to the logo while the rest dim. When idle a
// faint pulse runs along a random branch every 4 s.
function buildCerts() {
  const sec = $('.ab-certs');
  const tags = $$('.ab-tag', sec);
  const branch = (id) => $(`.ab-branch[data-for="${id}"]`, sec);
  const dot = $('.ab-certs__pulse', sec);
  const diagram = () => getComputedStyle($('.ab-certs__branches', sec)).display !== 'none';
  let open = null;
  let run = null;

  // a dot from the tag's end of the branch back to the logo
  function travel(path, { opacity = 1, duration = 1.1 } = {}) {
    if (!path || !diagram()) return null;
    run?.kill();
    const L = path.getTotalLength();
    const o = { t: 0 };
    const place = () => { const p = path.getPointAtLength(L * (1 - o.t)); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); };
    place();
    run = gsap.timeline()
      .set(dot, { opacity })
      .to(o, { t: 1, duration: reduced ? 0 : duration, ease: 'power1.inOut', onUpdate: place })
      .to(dot, { opacity: 0, duration: 0.3 });
    return run;
  }
  function show(li) {
    if (open === li) return;
    if (open) hide(open, true);
    open = li;
    li.classList.add('is-open');
    $('button', li).setAttribute('aria-expanded', 'true');
    sec.classList.add('has-open');
    const b = branch(li.dataset.id);
    b?.classList.add('is-on');
    travel(b);
  }
  function hide(li, swapping = false) {
    li.classList.remove('is-open');
    $('button', li).setAttribute('aria-expanded', 'false');
    branch(li.dataset.id)?.classList.remove('is-on');
    if (open === li) open = null;
    if (!swapping) sec.classList.remove('has-open');
  }

  tags.forEach((li) => {
    const btn = $('button', li);
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(li); });
    li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(li); });
    btn.addEventListener('focus', () => show(li));
    btn.addEventListener('blur', () => { if (!li.matches(':hover')) hide(li); });
    // touch (and keyboard Enter/Space): toggle, one open at a time
    btn.addEventListener('click', (e) => {
      if (e.pointerType === 'mouse') return;
      if (li.classList.contains('is-open') && e.detail !== 0) hide(li); else show(li);
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (open && e.pointerType !== 'mouse' && !e.target.closest('.ab-tag')) hide(open);
  });

  if (reduced) return;
  const branches = $$('.ab-branch', sec);
  const order = ['iso', 'bis', 'rohs', 'qt', 'msme', 'gem'];
  const ordered = order.map((id) => tags.find((t) => t.dataset.id === id));
  gsap.set('.ab-certs__logo', { autoAlpha: 0, y: 30 });
  gsap.set(ordered, { autoAlpha: 0, scale: 0.7 });
  ordered.forEach((t) => gsap.set(t, { transformOrigin: t.classList.contains('ab-tag--l') ? '100% 50%' : '0% 50%' }));
  gsap.set('.ab-certs__body', { autoAlpha: 0, y: 24 });
  // DrawSVG would replace the branches' dashes, so it draws a solid copy of each branch in a
  // mask instead, and the dashed line shows through as the mask grows out from the logo
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = $('.ab-certs__branches', sec);
  const defs = svgEl.insertBefore(document.createElementNS(NS, 'defs'), svgEl.firstChild);
  const reveals = order.map((id) => {
    const b = branch(id);
    const mask = document.createElementNS(NS, 'mask');
    mask.id = `ab-branch-mask-${id}`;
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    Object.entries({ x: 0, y: 0, width: 2000, height: 1000 }).forEach(([k, v]) => mask.setAttribute(k, v));
    const p = b.cloneNode();
    p.removeAttribute('class');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', '#fff');
    p.setAttribute('stroke-width', '12');
    mask.appendChild(p);
    defs.appendChild(mask);
    b.setAttribute('mask', `url(#${mask.id})`);
    return p;
  });
  gsap.set(reveals, { drawSVG: '0%' });
  const tl = gsap.timeline({ paused: true, onComplete: () => order.forEach((id) => branch(id).removeAttribute('mask')) })
    .to('.ab-certs__logo', { autoAlpha: 1, y: 0, duration: 1.2 }, 0)
    .to(reveals, { drawSVG: '100%', duration: 1, stagger: 0.12, ease: 'power2.inOut' }, 0.5)
    .to(ordered, { autoAlpha: 1, scale: 1, duration: 0.6, stagger: 0.12, ease: 'back.out(2)' }, 1.15)
    .to('.ab-certs__body', { autoAlpha: 1, y: 0, duration: 1.2 }, 1.4);
  onEnter('.ab-certs__stage', () => tl.play(), 'top 75%');

  // idle pulse along a random branch, every 4 s, while the section is on screen and nothing is open
  const idle = gsap.delayedCall(4, function tick() {
    if (!open && tl.progress() === 1) travel(branches[(Math.random() * branches.length) | 0], { opacity: 0.45, duration: 1.6 });
    idle.restart(true);
  }).pause();
  whileVisible(sec, idle);
}

// ---------------------------------------------------------------------------
// Boot: a short preloader (no 3D here), the SVGs go inline, the page builds and the hero plays
async function boot() {
  const fill = setProgress(1, 0.6);
  await Promise.all([fontsReady, pageFonts(), inlineSvgs(), new Promise((r) => fill.eventCallback('onComplete', r))]);
  const heroIntro = buildHero();
  buildNumbers();
  buildDirector();
  buildMap();
  buildMissionVision();
  await buildValues();
  buildCerts();
  basicReveals();
  ScrollTrigger.create({ trigger: '.footer', start: 'top 250%', once: true, onEnter: () => initFooterLandscape({ gsap, ScrollTrigger, reduced, finePointer, whileVisible }) });
  buildNav();
  ScrollTrigger.refresh();
  await new Promise((r) => setTimeout(r, 120));
  await openPreloader({ onOpen: () => heroIntro.play() });
}

boot().catch((err) => {
  core.staticFallback(err);
  core.lenis?.start();
});
})();
