# AAA Title Screen Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `#screen-title` of **Pentastone: The Five Cosmic Stones** from a heavy dark card into an open, borderless, AAA cosmic fighting-RPG title screen matching the reference mockup, while preserving all existing DOM IDs, JS bindings, and game flows.

**Architecture:** Layered full-viewport HTML5/CSS3 composition over `/images/bg_title.jpeg` with (1) slow breathing background + vignette + non-boxed readability scrim, (2) lightweight pauseable HTML5 Canvas particle system (`#title-particles`), (3) non-destructive feathered transparent cutouts from `WebAssetLoader` for the 5 floating Cosmic Stones and 3 flanking heroes, (4) borderless metallic display branding and 3-button hierarchy (`#btn-start-game`, `#btn-info-title`, `#btn-exit-game`), and (5) chamfered bottom control HUD dock + corner footers.

**Tech Stack:** Vanilla HTML5, CSS3, ES6+ JS Modules (`type="module"`), Java 17 / Maven / JUnit 5 (no external npm packages or bundlers).

**Spec:** User Master Prompt (AAA Title Screen Redesign + reference mockup image).

## Global Constraints

- Do NOT add a "Tonton Backstory" button on `#screen-title`. Keep ONLY `MULAI PETUALANGAN`, `PANDUAN & KONTROL`, and `KELUAR GAME`.
- Preserve all existing DOM IDs and handlers: `#screen-title`, `#screen-setup`, `#screen-cutscene`, `#screen-map`, `#screen-battle`, `#info-modal`, `#btn-start-game`, `#btn-info-title`, `#btn-exit-game`.
- Never show raw square/rectangular `.jpeg` boxes for heroes or stones; use transparent cutouts from `assets.js`.
- Use SVG icons (no emoji UI icons), WCAG AA+ contrast, visible `:focus-visible` rings, `>= 48px` mobile touch targets, and `@media (prefers-reduced-motion: reduce)`.
- Pause title-screen ambient canvas animation when `#screen-title` is not active; resume cleanly on return.
- Run `mvn test package` (do NOT run `mvn clean`).

## Review Focus

- **Raw JPEG edges on stones/heroes:** Dark charcoal corners on `hero_*.jpeg` and `stone1..5.jpeg` could leave visible square boxes if rendered directly; solved by dedicated feathered flood-fill cutouts in `WebAssetLoader` plus soft drop-shadow/radial mask blending.
- **CPU/battery leak on inactive title screen:** `#title-particles` must cancel its `requestAnimationFrame` on `showScreen(other)` and cleanly restart on `showScreen('title')`.
- **Short landscape mobile (`844x390`):** Vertical padding, stones, and bottom HUD dock must compress gracefully so title logo and all 3 buttons stay fully visible without scrolling or overlap.
- **Offline / slow font loading:** `Cinzel` / `Cinzel Decorative` include clean local serif fallbacks so typography remains crisp even without Google Fonts access.
- **Text readability over glowing artwork:** A soft dark radial scrim behind center typography/buttons (without a visible border/card box) ensures high legibility across `1280x720`, `1920x1080`, `390x844`, and `844x390`.

---

### Task 1: Non-destructive Title Cutout Helpers in `assets.js`

**Files:**
- Modify: `src/main/resources/web/js/assets.js`

**Interfaces:**
- Produces: `WebAssetLoader.extractTitleCutout(img, options)` and cached sprites `title_hero_WARRIOR`, `title_hero_MAGE`, `title_hero_ASSASSIN`, `title_stone_POWER`, `title_stone_SPACE`, `title_stone_REALITY`, `title_stone_TIME`, `title_stone_MIND`.

- [x] **Step 1:** Add `extractTitleCutout(img, { tolerance, featherTol, maxDim, radialSoftEdge })` to flood-fill solid dark corners with smooth linear alpha feathering (0..1) and optional radial edge softening for glowing stones.
- [x] **Step 2:** Populate `title_hero_*` and `title_stone_*` inside `preloadConfigAssets(config)` without altering existing `extractTransparentSprite` behavior used by Setup/Cutscene/Battle.

### Task 2: AAA Title Screen Markup in `index.html`

**Files:**
- Modify: `src/main/resources/web/index.html`

**Interfaces:**
- Produces: Semantic layered `#screen-title` markup preserving `#btn-start-game`, `#btn-info-title`, `#btn-exit-game`, and adding `#title-particles`, `.title-stones-arc`, `.title-heroes`, `.title-center`, and `.title-bottom-hud` with inline SVG icons.

- [ ] **Step 1:** Add Google Fonts (`Cinzel`, `Cinzel Decorative`, `Rajdhani`) `<link>` tags with `preconnect` in `<head>`.
- [ ] **Step 2:** Rebuild `#screen-title` with:
  - `.title-bg` (Ken Burns artwork layer) + `.title-vignette` + `#title-particles` canvas
  - `.title-stones-arc` with 5 stone slots (`POWER`/red, `SPACE`/blue, `TIME`/purple, `REALITY`/green, `MIND`/gold)
  - `.title-heroes` flank containers (`WARRIOR`, `MAGE` left; `ASSASSIN` right flipped inward)
  - `.title-center` (no box container): 2 status pills, metallic `PENTASTONE` logo, star-flared `THE FIVE COSMIC STONES` subtitle, tagline, primary CTA `#btn-start-game`, secondary row `#btn-info-title` & `#btn-exit-game`
  - `.title-bottom-hud`: left footer (`PENTASTONE © 2026`), chamfered center control strip with `<kbd>` keycaps, right footer (`v1.0.0 • 60 FPS` / `HTML5 Canvas Engine`).

### Task 3: Title Ambient Particle Loop & Sprite Hydration in `ui.js` / `main.js`

**Files:**
- Modify: `src/main/resources/web/js/ui.js`
- Modify: `src/main/resources/web/js/main.js`

**Interfaces:**
- Produces: `UIManager.populateTitleAssets()`, `UIManager.startTitleAmbient()`, `UIManager.stopTitleAmbient()`.

- [ ] **Step 1:** Implement `populateTitleAssets()` in `UIManager` to hydrate the 3 hero flank `<img>` elements and 5 floating stone `<img>` elements from `title_hero_*` / `title_stone_*` transparent cutouts (with `.is-ready` class fade-in).
- [ ] **Step 2:** Implement pauseable 60 FPS `#title-particles` ambient loop (drifting stardust, subtle colored embers, occasional shooting stars, static single-frame fallback under `prefers-reduced-motion: reduce`, full resize handling).
- [ ] **Step 3:** Wire `startTitleAmbient()` / `stopTitleAmbient()` cleanly inside `showScreen(name)` so switching to Setup/Cutscene/Map/Battle stops the loop and returning to Title restarts it. Call `this.ui.populateTitleAssets()` inside `PentastoneApp.init()` before showing Title.

### Task 4: AAA Visual Styling, Responsive Breakpoints & Motion Choreography in `styles.css`

**Files:**
- Modify: `src/main/resources/web/css/styles.css`

**Interfaces:**
- Styles `#screen-title` and all its scoped `.title-*` descendants without affecting other screens.

- [ ] **Step 1:** Replace the old `.title-overlay` card rules with full-viewport borderless layered styling (`100vw x 100dvh`), slow Ken Burns bg, vignette, radial readability scrim, floating stone arc + colored glow halos, grounded hero flanks with subtle mist + breathing idle motion.
- [ ] **Step 2:** Style top frosted status pills, metallic `PENTASTONE` display serif logo with subtle periodic gleam shimmer, star-flared subtitle rules, high-contrast tagline, ornate cyan-gold beveled `#btn-start-game` CTA with corner notches & hover sheen, frosted-navy `#btn-info-title`, deep-crimson `#btn-exit-game`, chamfered bottom dock with styled `<kbd>` keycaps, and corner footers.
- [ ] **Step 3:** Add responsive breakpoints (`<= 1200px`, `<= 1023px`, `<= 640px`, compact landscape `max-height: 520px`), `:focus-visible` glowing rings, and `@media (prefers-reduced-motion: reduce)` overrides.

### Task 5: Build, Test & Visual Verification

- [ ] **Step 1:** Run `mvn test package` in `Projects/pentastone` (no `mvn clean`) and confirm all 27 JUnit tests pass and JAR packages cleanly.
- [ ] **Step 2:** Run the packaged server and verify in a real browser (`browser` subagent) across `1280x720`, `1920x1080`, `390x844`, and `844x390`:
  - Zero console errors, zero broken `/images/*` requests
  - All 3 buttons (`MULAI PETUALANGAN`, `PANDUAN & KONTROL`, `KELUAR GAME`) work properly (note: do not actually kill the server during check before screenshot verification, inspect handler/modal first)
  - No "Tonton Backstory" button on `#screen-title`
  - Clean transparent cutouts for heroes and stones with zero square boxes
  - Clean visual layout with no clipping or vertical scrollbars.
