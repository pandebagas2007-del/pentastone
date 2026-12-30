# Full-Viewport Battle Arena & Zero-Overlap HUD (`#screen-battle`) Fix Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate black pillarbox/letterbox bars in `#screen-battle` with true HiDPI full-viewport rendering (`100vw × 100dvh`), keep deterministic `1280×720` logical combat physics (`GROUND_Y = 585`), and permanently fix all three HUD overlaps (`99` timer vs utility bar, `TITAN READY` vs `Nova (Lv.1)`, and `KONTROL KEYBOARD` vs enemy portrait) across ultrawide, standard 16:9, and mobile viewports.

**Architecture:** Decouple `ArenaRenderer.render()` into three distinct coordinate layers: (1) full-viewport `aspect-cover` realm backdrop/video + full-width arena floor aligned to `floorScreenY`, (2) proportionally scaled `1280×720` combat world containing fighters, ultimates, projectiles, particles, and floating combat text, and (3) screen-space Tekken HUD exporting exact `--timer-bottom` CSS custom property onto `#screen-battle`. Anchor `.battle-top-controls` strictly below `--timer-bottom + 14px`, give `Nova (Lv.1)` and `TITAN READY` separate left/right slots on Row 3, and dock `.battle-keyboard-controls` as a slim desktop-only bottom floor strip hidden automatically when touch mode is active.

**Tech Stack:** Pure Vanilla HTML5, CSS3, ES6+ JS Modules (`type="module"`), Canvas 2D API, Java 17 + Maven, JUnit 5.

**Spec:** Master Fix Prompt — Full-Viewport Battle Arena & Zero-Overlap HUD (`#screen-battle`) — Pentastone.

## Global Constraints
- Pure Vanilla HTML/CSS/JS; zero external packages or build tools.
- Preserve deterministic logical `1280×720` combat physics (`ARENA_WIDTH = 1280`, `ARENA_HEIGHT = 720`, `GROUND_Y = 585`), hitboxes, hurtboxes, 160ms Cosmic Parry window, 5 Cosmic Stone passives, Oblivion Sovereign Phase 2, and all 4 hero ultimates.
- Maintain HiDPI sharpness via `dpr = Math.min(window.devicePixelRatio || 1, 2)` and zero per-frame canvas allocations.
- Never run `mvn clean` on Windows/OneDrive; always run `mvn test package`.

## Review Focus
1. **Ultrawide Screen-Shake Overscan:** On `2560×1080` during heavy screen shake (`shakeMag = 14px`), the full-viewport `aspect-cover` background and full-width floor must overscan by `±24px` so no black gap ever flashes at screen edges.
2. **Portrait Mobile (`390×844`) & Landscape Mobile (`844×390`) Floor Alignment:** Fighters must stand cleanly on the visual glowing floor line with room above for HUD + utility bar and room below for touch controls on portrait screens.
3. **Zero DOM Layout Thrashing:** Only update `--timer-bottom` CSS custom property on `#screen-battle` when the integer pixel value changes (e.g. on init/resize/rotate).
4. **Touch Mode vs Desktop Keyboard Strip:** Toggling `Touch Pad` (`#btn-toggle-touch`) or opening on a touch/compact viewport (`<= 900px`) must immediately hide `.battle-keyboard-controls` via `#screen-battle.touch-active` so it never collides with the virtual joystick or action buttons.
5. **Resize Listener Safety:** Replace single `window.onresize = resize` overwrite with a properly tracked `resize` listener in `main.js` so other screens (`#screen-title`, `#screen-setup`, `#screen-map`) never lose resize handling.

---

### Task 1: Full-Viewport HiDPI Canvas & Three-Layer Battle Renderer (`renderer.js`, `main.js`)

**Files:**
- Modify: `src/main/resources/web/js/renderer.js` (`render`, `drawArenaBackground`, `drawPlatform`, `drawTekkenHud`)
- Modify: `src/main/resources/web/js/main.js` (`startBattleLoop`, `syncTouchOverlay`)

**Interfaces:**
- Produces:
  - `renderer.render(ctx, canvas, battle, viewport)`: accepts CSS `{ width, height, dpr }`, renders Layer 1 (cover backdrop + full-width floor), Layer 2 (scaled `1280×720` combat stage), Layer 3 (screen-space Tekken HUD), and syncs `--timer-bottom` onto `#screen-battle`.
  - `#screen-battle.touch-active` class toggled in `main.js` `syncTouchOverlay()`.

- [ ] **Step 1:** Update `main.js` `startBattleLoop()` to compute HiDPI canvas backing size (`Math.round(vw * dpr) × Math.round(vh * dpr)`), keep a clean tracked `resize` listener, pass `{ width: vw, height: vh, dpr }` to `renderer.render(...)`, toggle `touch-active` on `#screen-battle` in `syncTouchOverlay()`, and wire `[H]` hotkey toggle for `.battle-keyboard-controls`.
- [ ] **Step 2:** Refactor `renderer.js` `render()`, `drawArenaBackground()`, `drawPlatform()`, and `drawTekkenHud()` for true full-viewport `aspect-cover` backdrop with shake overscan, full-width floor aligned to `GROUND_Y`, non-overlapping 3-row Left/Right Tekken HUD (`Nova (Lv.1)` left + `TITAN READY` pill right), and `--timer-bottom` sync.

---

### Task 2: Zero-Overlap Utility Bar & Bottom Desktop Keyboard Strip (`index.html`, `styles.css`)

**Files:**
- Modify: `src/main/resources/web/index.html` (`.battle-keyboard-controls` compact strip markup)
- Modify: `src/main/resources/web/css/styles.css` (`#screen-battle`, `#battle-canvas`, `.battle-top-controls`, `.battle-keyboard-controls`)

**Interfaces:**
- Consumes: `--timer-bottom` CSS custom property and `.touch-active` class on `#screen-battle`.

- [ ] **Step 1:** Update `.battle-keyboard-controls` in `index.html` into a sleek compact bottom-floor desktop hint strip (including `[H]` hide hint).
- [ ] **Step 2:** Update `styles.css` so `#screen-battle` & `#battle-canvas` fill `100vw × 100dvh`, `.battle-top-controls` anchors at `top: calc(var(--timer-bottom, 78px) + 14px)` with sleek cosmic-glass pill styling, and `.battle-keyboard-controls` anchors cleanly at bottom-center (`bottom: 12px`) on desktop while hiding on `<= 900px` or `.touch-active`.

---

### Task 3: Build, Test & Multi-Viewport Browser Verification (`superpowers:verification-before-completion`)

**Files:**
- Verify: `mvn test package` + Chrome headless screenshots across `2560x1080` (ultrawide), `1920x1080`, `1280x720`, `390x844` (mobile portrait), and `844x390` (mobile landscape).

- [ ] **Step 1:** Run `mvn test package` (no `mvn clean`) and confirm all 31 JUnit tests pass.
- [ ] **Step 2:** Inspect rendered screenshots and bounding boxes across all 5 viewports confirming zero black bars, zero timer/utility overlap, zero `TITAN READY`/`Nova (Lv.1)` overlap, zero keyboard overlay collision, intact fighter floor alignment, and zero console/404 errors.
