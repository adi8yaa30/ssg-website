# Claude Code prompt — Build the SSG About Us page

Paste everything below the line into Claude Code, from the root of the `ssg-website` repo.

---

## Task
Build the **About Us page** (`website/about.html`) for the Shree Shyam Group site. The Figma exports in the asset folder are the design source of truth. Follow them for layout, spacing and type scale. Where this prompt gives copy, it **replaces** the placeholder copy in Figma.

Read `instructions.md` first (especially §12 "Golden Dusk") and reuse the existing nav, footer, tokens, fonts and utilities from the home page. Don't duplicate them.

Work on a new branch `about-page`. Don't push to `main`.

## Assets
The folder `2. About-Us-Page-Assets/` is in the repo root (I'll drop it there). Copy everything into `website/assets/about/` using clean kebab-case names:

- Unzip the nested zips: `side-corner-edges.zip`, `location-svg.zip`, `divisions-svg.zip`, `product-lines-svg.zip`, `quality-check-svg.zip`, `northeast-map-svg.zip`.
- Each multi-part icon arrives as several `Vector NNN.svg` pieces. **Merge each set into one inline SVG** (match the Figma image for positioning), so each icon can animate as one unit with DrawSVG.
- The NE map comes as 8 separate state SVGs (`Assam.svg`, `Arunachal.svg` …). Combine them into **one SVG with one `<path id="state-assam">` per state**, positioned to match `Map-Section-figma-design-image.png`.
- The Figma PNGs are huge (6912px wide, and the full page is 32768px tall). Use them only as visual reference. **Never ship them.** The director image (`director-image.png`) ships: export it to WebP, about 900px wide, with a JPG fallback.
- `what-ssg-stands-for-inspo-vid.mp4` is the motion reference for section 06 (described below). Don't ship it.

## Global
- Background: `linear-gradient(180deg, #12171E 0%, #1E2630 50%, #2E3742 75%)` across the whole page.
- Fonts and tokens come from `instructions.md`: Unbounded (display), Instrument Sans (body, 5% tracking), Space Mono (labels).
- GSAP 3.13 (ScrollTrigger, SplitText, DrawSVGPlugin) and Lenis smooth scroll, both already set up on home. **No custom cursor.**
- Respect `prefers-reduced-motion`: show everything statically with no pinning.
- Mobile-first responsive at breakpoints 1440, 1024, 768 and 390. Test that there is no horizontal overflow.
- Keep every placeholder number in one config object at the top of `about.js`:
  ```js
  const ABOUT_STATS = { statesServed: 8, projectsCompleted: 'XXXX', lightsInstalled: 'XXXX' };
  ```
  Only count up a value if it's numeric.

## Sections (in this order)

### 01 · Hero (`Hero.png`, `NAV.png`)
- Use the shared nav, with "About Us" active.
- The four corner brackets (`side-corner-edges`) frame the headline block. The thin grid (`grid.svg`) with diamond nodes sits behind the text.
- Headline: **Built in Guwahati. Lighting the Northeast.**
- Sub: *Shree Shyam Group, a unit of Shyam Infratech, plans, supplies and installs sustainable infrastructure for communities, industries and government bodies across India.*
- Then the giant full-width **About SSG** display type.
- **Motion:** the brackets slide in from the corners, the grid lines draw with DrawSVG (verticals first, then horizontals, then the diamonds pop in), and the headline reveals line by line with SplitText. "About SSG" rises from a mask and parallaxes slightly slower than scroll.

### 02 · Numbers (`Number-Sections-figma-design-image.png`)
- A 2×2 grid split by a crosshair with a diamond at the centre. Text sits on the outer edges, mirrored left and right as in Figma.
- Contents: **2021** Founded in, with location icon · **3** Divisions, with divisions icon · **6+** Product Lines, with product-lines icon · **100%** Quality Checked, with quality-check icon. Use the Figma copy as written.
- **Motion:** the crosshair draws outward from the centre diamond. The icons draw in with DrawSVG, staggered. The numbers count up (2021 counts from 2000).

### 03 · Director's message (`Director's-Message-figma-design-image.png`, `director-image.png`)
Use this copy in place of the duplicated placeholder text:

- **Name:** Shri Vinay Kumar Choudhary
- **Title:** Managing Director, Shree Shyam Group
- **Message, paragraph 1:** *When we started Shree Shyam Group in Guwahati in 2021, the goal was simple: bring reliable, modern infrastructure to the places that need it most. The Northeast has unique terrain, weather and challenges, and we believe it deserves solutions built with that in mind.*
- **Message, paragraph 2:** *Every pole we plant and every product we deliver carries our promise of quality. As our customers' needs evolve, so do we, embracing new technology while staying true to the values that brought us here. Together, we look forward to a brighter, more sustainable tomorrow.*
- **Quote:** *"Quality creates trust, and trust builds lasting relationships."*
- Keep the small LinkedIn link under the name from the full-page design. Leave its href as `#` for now.
- **Motion:** the photo reveals with a clip-path wipe from bottom to top, plus slow parallax inside its frame. The paragraphs fade up line by line. The quote marks scale in, then the quote reveals word by word.

### 04 · Map (`Map-Section-figma-design-image.png`)
- Heading: **ROOTED IN NORTHEAST. LIGHTING ALL THE EIGHT STATES.**
- The combined NE map SVG, with this caption below it: *Trusted by government bodies, institutions and communities across Assam, Arunachal, Meghalaya, Nagaland, Manipur, Mizoram, Tripura and Sikkim.*
- Three stat cards with the notched corner shape from Figma: **8** States Served (`8-states-svg.svg`) · **XXXX** Projects Completed (`projects-completed-svg.svg`) · **XXXX** Lights Installed (`lights-installed-svg.svg`). Values come from `ABOUT_STATS`.
- **Motion:** the states fade in one by one, from Assam outward, each flashing gold (`#E9A94A`) and then settling to white. Add a small pulsing gold dot at Guwahati. The cards rise in with a stagger, the icons draw in, and the numeric values count up.
- **Hover a state (desktop):** fill it gold and show a small Space Mono tooltip with the state name.

### 05 · Mission & Vision (`Mission Vision-section-figma-design-image.png`)
The two glass cards sit on a large soft gold radial glow. Recreate the glow with a CSS radial-gradient plus a blur, not the PNG. Use this copy:

- **OUR MISSION:** *To deliver reliable, sustainable infrastructure, from solar street lighting to clean water and outdoor fitness, that serves communities, institutions and industries for years, not seasons.*
- **OUR VISION:** *To be the Northeast's most trusted name in sustainable infrastructure, bringing modern, energy-efficient technology to every corner of the region and beyond.*
- **Motion:** the glow fades and scales up as the section enters. The cards slide in from the left and right and meet in the middle. The diamonds rotate 45° into place.

### 06 · What SSG Stands For — "The Reel" (`what-ssg-stands-for-figma-design-image.png`, inspo video)
Figma shows only value 01. Build all six.

**Inspo video behaviour:** this is a pinned section. A vertical list of values scrolls upward like a slot reel through a fixed centre line. The active value is bright, with its description beside it, and the values above and below fade out. On the left, a circular progress ring holds an icon that swaps for each value. A small counter on the far left shows the index. When the last item finishes, the pin releases.

**Layout (from Figma):** heading "WHAT SSG STANDS FOR" at top left, then a row: index (`01.`) on the far left · the ring with the icon · the value title (2 lines, Unbounded) · the description (Space Mono or uppercase Instrument Sans, small) on the right.

**Assets:** `circle-bar-svg-icon.svg` is the ring. The six icons are `quality-first-svg.svg`, `built-on-trust-svg-icon.svg`, `on-time-every-time-svg-icon.svg`, `solar-forward-svg-icon.svg`, `local-first-svg-icon.svg` and `service-after-sale-svg-icon.svg`.

**Values:**
| # | Title | Description |
|---|---|---|
| 01 | QUALITY FIRST | Every product inspected before it leaves our store. |
| 02 | BUILT ON TRUST | Long-term relationships over one-time orders. |
| 03 | ON TIME, EVERY TIME | Delivered when promised. No excuses. |
| 04 | SOLAR FORWARD | Clean energy that pays for itself, night after night. |
| 05 | LOCAL FIRST | Built in Guwahati, for the terrain and weather of the Northeast. |
| 06 | SERVICE AFTER SALE | We stay long after the lights go on. |

**Motion:**
- Pin the section for about 600vh with `scrub: true`, and snap to each of the 6 steps.
- The title column is a reel. The active row is at opacity 1, the rows next to it at 0.35, and rows further out at 0.1. It moves one row per step.
- When a title becomes active, it gets a gold fill sweep from left to right using a `background-clip:text` gradient, then settles to `--text`.
- The description swaps with a SplitText line fade-up, starting about 150ms after the title lands.
- The ring's arc (a stroke-dashoffset on the ring SVG's progress path) fills 1/6 more per step, in gold.
- Icons cross-fade inside the ring: the old one scales to 0.8 and fades out, and the new one draws in with DrawSVG.
- The index rolls like an odometer (`01.` → `06.`).
- At value 06 the ring closes fully and pulses one soft gold glow, then the pin releases.
- **Mobile (< 768px):** no pin. Stack the six rows, each revealing on enter with the gold sweep and the icon above the title.

### 07 · Our Certifications (static and hovered Figma images)
- The SSG logo sits in the centre. Six angled tags connect to it with dashed branch lines: ISO 9001:2015, RoHS Compliant and MSME Registered on the left; BIS / IS Standards, Quality Tested and GeM Seller on the right.
- **Body text under the logo:** *Every SSG product meets national quality and safety standards, certified, tested and trusted by government bodies across the Northeast.*
- **Hover state (match the hovered Figma image):** the tag expands into a dark card (`#1E2630`, 1px light border, same chamfered corner). The title stays at the top and the description appears below it, aligned toward the logo side. That tag's branch line turns gold, and a small gold dot travels along it to the logo. The other tags and branches dim to 30%.
- **Hover copy:**
  | Tag | Expanded description |
  |---|---|
  | ISO 9001:2015 | Certified quality management, from sourcing to installation. |
  | RoHS Compliant | Free of hazardous substances, so safe for people and the planet. |
  | MSME Registered | A Government of India registered enterprise. |
  | BIS / IS Standards | Products built to Bureau of Indian Standards specifications. |
  | Quality Tested | Every unit inspected and tested before dispatch. |
  | GeM Seller | Listed for direct government procurement on GeM. |
- On touch devices, a tap toggles the expanded state (only one open at a time), and a tap outside closes it.
- **Motion on enter:** the logo fades up, the branches draw out from the logo with DrawSVG, and the tags pop in at the branch ends, alternating left and right. While idle, a faint gold pulse travels a random branch every 4 seconds.
- Add a code comment: `<!-- TODO: client to confirm BIS + GeM -->`.

### 08 · Footer
Go straight from certifications to the shared footer. **No CTA block** (match Figma). Reuse the home page footer as-is, including the scanline landscape.

## Done when
- The page matches the Figma exports at 1440px. Check by screenshotting each section next to its Figma PNG.
- It works at 390px with no overflow and no pinning on mobile.
- Lighthouse performance is 85+ on desktop. Inline SVGs are optimised with SVGO. Nothing over 300 KB ships except the director photo.
- Every link works. "About Us" is active in the nav, and the nav "About Us" link on home points to `about.html`.
- Commit to `about-page` with a clear message. Don't merge.
