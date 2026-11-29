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
  const strokes = $$('[stroke]:not([stroke="none"])', svg);
  const fills = $$('[fill]:not([fill="none"]):not(svg)', svg).filter((el) => !strokes.includes(el));
  gsap.set(strokes, { drawSVG: '0%' });
  gsap.set(fills, { opacity: 0 });
  tl.to(strokes, { drawSVG: '100%', duration, stagger, ease: 'power2.inOut' }, 0)
    .to(fills, { opacity: 1, duration: 0.8 }, duration * 0.4);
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
  gsap.set('.ab-hero__big span', { yPercent: 105 });

  tl.to('.ab-corner', { x: 0, y: 0, autoAlpha: 1, duration: 1.4, stagger: 0.06 }, 0)
    .to(verticals, { drawSVG: '100%', duration: 1.2, stagger: 0.08, ease: 'power2.inOut' }, 0.2)
    .to(horizontals, { drawSVG: '100%', duration: 1.2, stagger: 0.1, ease: 'power2.inOut' }, 0.8)
    .to(diamonds, { scale: 1, duration: 0.5, stagger: { each: 0.03, from: 'random' }, ease: 'back.out(2.4)' }, 1.5)
    .to(title.lines, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.35)
    .to('.ab-hero__sub', { autoAlpha: 1, y: 0, duration: 1.4 }, 0.9)
    .to('.ab-hero__big span', { yPercent: 0, duration: 1.6 }, 0.7);

  if (desktopMotion) {
    gsap.to('.ab-hero__big span', {
      y: () => window.innerHeight * 0.18, ease: 'none',
      scrollTrigger: { trigger: '.ab-hero__big', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
  }
  return tl;
}

// ---------------------------------------------------------------------------
// 02 · Numbers: the crosshair draws outward from the centre diamond, the icons draw in one
// after another and the figures count up (2021 from 2000)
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
    const tl = gsap.timeline({ paused: true })
      .to('.ab-num__diamond', { scale: 1, duration: 0.6, ease: 'back.out(2)' }, 0)
      .to(v, { scaleY: 1, duration: 1.6 }, 0.25)
      .to(h, { scaleX: 1, duration: 1.6 }, 0.25);
    onEnter(sec, () => tl.play(), 'top 65%');
  }
  quads.forEach((q, i) => {
    const icon = drawIn($('svg.ab-num__icon', q), { duration: 2 });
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
// 04 · Map: the states fade in from Assam outwards, each flashing gold before it settles;
// a gold dot pulses at Guwahati; hovering a state lights it and names it. The stat cards
// rise in, their icons sweep in and numeric values count up.
function buildMap() {
  const stage = $('.ab-map__stage');
  const svg = $('svg.ab-map__svg', stage);
  const order = ['assam', 'meghalaya', 'arunachal', 'nagaland', 'manipur', 'tripura', 'mizoram', 'sikkim'];
  const states = svg ? order.map((s) => $(`#state-${s}`, svg)).filter(Boolean) : [];
  const dot = $('.ab-map__dot', stage);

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

  if (!reduced) {
    const pulse = gsap.fromTo($('i', dot), { scale: 1, opacity: 0.9 }, { scale: 3.2, opacity: 0, duration: 1.8, ease: 'power1.out', repeat: -1, repeatDelay: 0.4, paused: true });
    whileVisible(stage, pulse);
    if (states.length) {
      gsap.set(states, { opacity: 0, color: GOLD });
      gsap.set(dot, { scale: 0 });
      const tl = gsap.timeline({ paused: true });
      states.forEach((g, i) => {
        tl.to(g, { opacity: 1, duration: 0.45, ease: 'power2.out' }, i * 0.2)
          .to(g, { color: TEXT, duration: 0.9, ease: 'power1.inOut' }, i * 0.2 + 0.4);
      });
      tl.to(dot, { scale: 1, duration: 0.6, ease: 'back.out(2.5)' }, 0.5);
      onEnter(stage, () => tl.play(), 'top 70%');
    }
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
