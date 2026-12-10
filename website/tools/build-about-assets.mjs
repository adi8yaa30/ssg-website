#!/usr/bin/env node
/* Build the About page assets from the client's Figma exports.

   Source:  ../assets/2. About-Us-Page-Assets/   (never edited)
   Output:  assets/about/

   - Multi-part icons arrive as loose `Vector NNN.svg` pieces with no positions. Each piece's
     place was found by template-matching it against the Figma section image (the result is
     stored in about-icon-positions.json, in 1x Figma px), so here they are just stitched into
     one SVG per icon: one unit that animates as a whole.
   - The eight NE state SVGs become one map with a <g id="state-…"> per state.
   - Everything is made lighter (numbers rounded, whitespace dropped) and recoloured from
     white to currentColor, so CSS sets the colour (--text) and gold states.
   - The director's portrait ships as WebP (~900px) with a JPG fallback. The Figma PNGs and
     the inspo video are reference only and are not copied.

   Run from website/:  node tools/build-about-assets.mjs  */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(here, '..');
const SRC = path.resolve(WEB, '../assets/2. About-Us-Page-Assets');
const OUT = path.join(WEB, 'assets/about');
const positions = JSON.parse(fs.readFileSync(path.join(here, 'about-icon-positions.json'), 'utf8'));

fs.mkdirSync(path.join(OUT, 'values'), { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssg-about-'));

function unzip(rel) {
  const name = path.basename(rel, '.zip');
  const dest = path.join(tmp, name);
  fs.mkdirSync(dest, { recursive: true });
  execFileSync('unzip', ['-o', '-q', path.join(SRC, rel), '-d', dest]);
  return dest;
}

// Round every number to `dp` decimals, drop needless zeros and whitespace, white -> currentColor
function optimise(svg, dp = 2) {
  return svg
    .replace(/<\?xml[^>]*>/g, '')
    .replace(/-?\d*\.\d+(e-?\d+)?/gi, (n) => String(+(+n).toFixed(dp)))
    .replace(/(stroke|fill)="(white|#fff|#ffffff|#FFF|#FFFFFF)"/g, '$1="currentColor"')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim() + '\n';
}
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
const viewBox = (svg) => svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
// Drop the fixed width/height so the SVG sizes from CSS; keep the viewBox
const fluid = (svg, cls) => svg.replace(/<svg([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')}${cls ? ` class="${cls}"` : ''} aria-hidden="true" focusable="false">`);

function stitch(group, dir, { ids = false } = {}) {
  const pos = positions[group];
  const parts = Object.entries(pos).map(([name, [x, y]]) => {
    const svg = fs.readFileSync(path.join(dir, `${name}.svg`), 'utf8');
    const [w, h] = viewBox(svg);
    return { name, x, y, w, h, svg };
  });
  const minX = Math.floor(Math.min(...parts.map((p) => p.x)));
  const minY = Math.floor(Math.min(...parts.map((p) => p.y)));
  const W = Math.ceil(Math.max(...parts.map((p) => p.x + p.w))) - minX;
  const H = Math.ceil(Math.max(...parts.map((p) => p.y + p.h))) - minY;
  const body = parts.map((p, i) => {
    let s = inner(p.svg).replace(/id="([^"]+)"/g, `id="${group}${i}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${group}${i}-$1)`);
    // each part keeps its source name (data-part="v199") so about.js can animate it on its own
    const id = ids ? ` id="state-${p.name.toLowerCase()}" data-state="${p.name === 'Arunachal' ? 'Arunachal Pradesh' : p.name}"` : ` data-part="v${p.name.replace(/\D/g, '')}"`;
    return `<g${id} transform="translate(${+(p.x - minX).toFixed(2)} ${+(p.y - minY).toFixed(2)})">${s}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none">${body}</svg>`;
}

const write = (rel, svg) => {
  fs.writeFileSync(path.join(OUT, rel), svg);
  console.log(`${rel.padEnd(32)} ${(svg.length / 1024).toFixed(1)} KB`);
};

// ---- 02 · Numbers: four stitched icons
const icons = {
  location: ['2. numbers-section-assets/location-svg.zip', 'location-svg'],
  divisions: ['2. numbers-section-assets/divisions-svg.zip', 'divisions-svg'],
  product: ['2. numbers-section-assets/product-lines-svg.zip', 'product-lines-svg'],
  quality: ['2. numbers-section-assets/quality-check-svg.zip', 'quality-check-svg'],
};
const fileName = { location: 'num-location', divisions: 'num-divisions', product: 'num-product-lines', quality: 'num-quality-check' };
for (const [group, [zip, folder]] of Object.entries(icons)) {
  const dir = path.join(unzip(zip), folder);
  write(`${fileName[group]}.svg`, optimise(fluid(stitch(group, fs.existsSync(dir) ? dir : path.dirname(dir)), 'ab-draw')));
}

// ---- 04 · Map: one SVG, a group per state
{
  const root = unzip('4. map-section-assets/northeast-map-svg.zip');
  const dir = fs.existsSync(path.join(root, 'northeast-map-svg')) ? path.join(root, 'northeast-map-svg') : root;
  write('ne-map.svg', optimise(fluid(stitch('map', dir, { ids: true }), 'ab-map__svg'), 1));
}

// ---- Single-file SVGs, recoloured and made lighter
const singles = {
  'hero-grid.svg': '1. hero-section-assets/grid.svg',
  'stat-states.svg': '4. map-section-assets/8-states-svg.svg',
  'stat-projects.svg': '4. map-section-assets/projects-completed-svg.svg',
  'stat-lights.svg': '4. map-section-assets/lights-installed-svg.svg',
  'values/ring.svg': '6. what-ssg-stands-for-section-assets/circle-bar-svg-icon.svg',
  'values/quality-first.svg': '6. what-ssg-stands-for-section-assets/quality-first-svg.svg',
  'values/built-on-trust.svg': '6. what-ssg-stands-for-section-assets/built-on-trust-svg-icon.svg',
  'values/on-time.svg': '6. what-ssg-stands-for-section-assets/on-time-every-time-svg-icon.svg',
  'values/solar-forward.svg': '6. what-ssg-stands-for-section-assets/solar-forward-svg-icon.svg',
  'values/local-first.svg': '6. what-ssg-stands-for-section-assets/local-first-svg-icon.svg',
  'values/service-after-sale.svg': '6. what-ssg-stands-for-section-assets/service-after-sale-svg-icon.svg',
};
for (const [out, src] of Object.entries(singles)) {
  const big = viewBox(fs.readFileSync(path.join(SRC, src), 'utf8'))[0] > 400;
  write(out, optimise(fluid(fs.readFileSync(path.join(SRC, src), 'utf8')), big ? 1 : 2));
}

// ---- 03 · Director portrait: WebP + JPG fallback, ~900px wide
{
  const src = path.join(SRC, '3. directors-message-section-assets/director-image.png');
  const img = sharp(src).resize({ width: 900, withoutEnlargement: true }).flatten({ background: '#12171E' });
  await img.clone().webp({ quality: 80 }).toFile(path.join(OUT, 'director.webp'));
  await img.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(OUT, 'director.jpg'));
  const { width, height } = await sharp(path.join(OUT, 'director.webp')).metadata();
  console.log(`director.webp / .jpg            ${width}×${height}`);
}

fs.rmSync(tmp, { recursive: true, force: true });
