# AAA Solar System & 6 Cosmic Planets Redesign (`#screen-map`) Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate `#screen-map` ("Tata Surya Pentastone") into an AAA Cosmic Solar System experience combining the 6 high-detail transparent 3D planet PNGs (`planet_1.png`–`planet_6.png`) with live orbiting elemental VFX, luminous comet-tail orbit trails, collision-free screen-space chamfered nameplate pills, a unified AAA Top HUD bar with 5 circular Cosmic Stone sockets, and a dynamic chamfered bottom-right Planet Info / Arena Selection Card displaying live Stage 1–3 enemy/boss checklists from `/api/config`.

**Architecture:** Preserve the existing Three.js iframe (`planet-map.html` + `planet_map_vendor.bundle.js`) and parent HUD (`index.html`, `styles.css`, `ui.js`, `main.js`). Sync live `/api/config` realms & stones from `ui.js` to `planet-map.html` via `window.setMapConfig(config)` and `window.setClearedPlanets(ids)`. Replace world-space label sprites with GPU-accelerated `translate3d` chamfered dark-glass nameplate pills featuring pairwise 2D screen-space collision avoidance. Keep `#map-canvas` fallback synchronized with the same 6 planet assets and chamfered card styling.

**Tech Stack:** Pure Vanilla HTML5, CSS3, ES6+ JS Modules (`type="module"`), local bundled Three.js (`planet_map_vendor.bundle.js`), Java 17 + Maven, JUnit 5.

**Spec:** Master Prompt — AAA Solar System & 6 Cosmic Planets Redesign (`#screen-map`) — Pentastone.

## Global Constraints
- Zero external npm packages, bundlers, or CDN links (`cdn.jsdelivr.net` forbidden by `WebServerTest`).
- Preserve all `WebServerTest.testServesInteractivePlanetMap` contracts (`<title>Pentastone: Pilih Map</title>`, `/js/planet_map_vendor.bundle.js`, `window.setClearedPlanets`, `type:'planet-selected'`).
- Preserve all existing DOM IDs (`#screen-map`, `#map-hero-portrait`, `#map-hero-name`, `#map-hero-stats`, `#map-stones-bar`, `#map-hp-pot`, `#btn-map-heal`, `#btn-info-map`, `#btn-toggle-touch-map`, `#btn-map-restart`, `#planet-map-frame`, `#planet-info-card`, `#btn-close-planet`, `#btn-enter-realm`), realm IDs `1..6`, and the 5-Cosmic-Stone unlock rule for Planet 6.
- Pre-build all Three.js geometries, textures, and particle buffers once during initialization (zero per-frame allocations); pause loop automatically when `#screen-map` is inactive.
- Never run `mvn clean` on Windows/OneDrive; always run `mvn test package`.

## Review Focus
1. **Duplicate Header Elimination:** When `planet-map.html` runs inside `#planet-map-frame`, its overview header must yield to the parent AAA Top HUD center emblem (`THE COSMIC ORBITS / Tata Surya Pentastone`) so no stacked double headers steal vertical orbit room.
2. **Label Collision Avoidance Across All Aspect Ratios:** At `1920x1080`, `1280x720`, and `390x844` mobile, screen-space nameplate pills must resolve vertical/horizontal overlaps cleanly and clamp inside safe bounds above the bottom-right Planet Info Card.
3. **Dynamic `/api/config` Stage 1–3 Sync:** Clicking any planet in `planet-map.html` must show live Minion 1, Minion 2, Guardian Boss (with `2 Fase` for Oblivion Sovereign), and Guardian Stone circular icon from `/api/config`, while degrading cleanly if opened standalone.
4. **Locked vs Awakened Singularity Throne:** Planet 6 must visibly show a dark-violet sealed barrier ring & lock status when `< 5` stones are collected, and transform into an awakened crimson-violet surge connected by glowing energy beams when planets are conquered.
5. **Zero Console Errors & Zero 404 Requests:** Inline SVG favicon in both `index.html` and `planet-map.html`, zero external blocking font requests inside `planet-map.html`, and valid `/images/planet_1..6.png` + `/images/stone1..5.jpeg` references.

---

### Task 1: Redesign AAA Top HUD Bar & Cosmic Stone Sockets (`index.html`, `styles.css`, `ui.js`)

**Files:**
- Modify: `src/main/resources/web/index.html` (`#screen-map > header.map-hud`)
- Modify: `src/main/resources/web/css/styles.css` (`.map-hud`, `.hud-hero-info`, `.map-title-emblem`, `.stones-bar`, `.stone-slot`, `.hud-actions`, responsive `<= 900px`)
- Modify: `src/main/resources/web/js/ui.js` (`updateMapHud`, `startSolarSystemMap`)

**Interfaces:**
- Consumes: `state`, `config` (`/api/config`) and `assets.getSprite('setup_hero_...')` / `stone1..5.jpeg`.
- Produces: Calls `mapFrame.contentWindow.setMapConfig(config)` and `mapFrame.contentWindow.setClearedPlanets(state.clearedRealms)` whenever `#screen-map` activates or updates.

- [ ] **Step 1:** Update `#screen-map > header.map-hud` in `index.html` with 3-column AAA layout: Left Hero Glass Badge Pill, Center Ornate Chamfered Emblem (`THE COSMIC ORBITS` / `Tata Surya Pentastone`) + 5 circular Cosmic Stone sockets directly beneath it, Right High-Contrast Glass Utility Buttons (preserving all existing IDs).
- [ ] **Step 2:** Style the Top HUD Bar and responsive mobile compact layout in `styles.css` with WCAG AA+ contrast, chamfered borders, glowing acquired Cosmic Stone sockets, and `prefers-reduced-motion` support.
- [ ] **Step 3:** Update `ui.js` `updateMapHud` & `startSolarSystemMap` to pass `config` (`setMapConfig`) and cleared realms (`setClearedPlanets`) to `#planet-map-frame` and use crisp hero portrait + stone icons.

---

### Task 2: Upgrade 3D Solar System Scene, Elemental Planet VFX, Comet Trails, Anti-Overlap Nameplates & Chamfered Info Card (`planet-map.html`)

**Files:**
- Modify: `src/main/resources/web/planet-map.html`

**Interfaces:**
- Produces:
  - `window.setMapConfig(config)`: binds live realm names, descriptions, Stage 1–3 enemies/bosses, and Guardian Stone icons from `/api/config`.
  - `window.setClearedPlanets(ids)`: updates conquered status, Planet 6 sealed-vs-awakened barrier, and animated energy beams.
  - `window.setMapActive(active)`: cleanly pauses/resumes `requestAnimationFrame`.
  - Emits `parent.postMessage({type:'planet-selected', id}, location.origin)` upon arena launch.

- [ ] **Step 1:** Add inline SVG favicon, embedded-mode detection (`document.body.classList.toggle('embedded', parent !== window)` to avoid duplicate header), and chamfered cosmic-glass styling for `#p` (Idle + Selected state with Stone badge, Stage 1–3 checklist, status pill, and glowing `▶ MASUK ARENA` CTA) + chamfered elemental nameplate pills (`.planet-pill`, `.planet-pill-center`).
- [ ] **Step 2:** Upgrade Three.js orbital scene with:
  - Wide non-colliding elliptical orbits (`RAD = [6.2, 8.8, 11.4, 14.0, 16.6]`) + luminous color-coded **comet-tail arc highlights** trailing directly behind each planet.
  - Pre-allocated **orbiting elemental VFX** per planet (P1 rising ember particles, P2 orbiting cyan ice shards, P3 drifting emerald aurora motes, P4 counter-rotating golden astrolabe rune halo, P5 shimmering golden starlight ring & monoliths, P6 swirling violet-crimson accretion vortex + sealed dark-violet barrier hex/ring when locked vs awakened surge when unlocked).
  - Real-time 3D-to-2D projected screen-space nameplate pills with pairwise collision avoidance so no two pills ever overlap or clip into `#p`.
  - Smooth hover orbit slowdown (`~0.2x`), animated targeting reticle, keyboard (`Arrow` / `Enter` / `Escape`) & mobile touch ergonomics (`>= 48px` hit targets).

---

### Task 3: Build, Test & Multi-Viewport Visual Verification (`superpowers:verification-before-completion`)

**Files:**
- Verify: `mvn test package` + Chrome headless QA across `1920x1080`, `1280x720`, and `390x844` mobile.

- [ ] **Step 1:** Run `mvn test package` (no `mvn clean`) and confirm all 31 JUnit tests pass.
- [ ] **Step 2:** Capture and visually inspect live screenshots across `1920x1080`, `1280x720` (overview, conquered energy beams + unlocked Planet 6, selected Planet 1 & Planet 4 card with Stage 1–3 checklist), and `390x844` mobile; verify zero overlapping labels, zero JS errors, and zero 404 requests.
