# Realistic 60 FPS Fighting Animation Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dedicated ES6 animation engine (`animation.js`) integrated across `assets.js`, `fighter.js`, `combat.js`, `renderer.js`, and `main.js` that delivers immediate 60 FPS fighting-game realism on existing 4-frame hero atlases and enemy articulated puppets while supporting future 60–75 frame multi-strip sprite sheets with variable per-frame millisecond timing and zero 404 requests.

**Architecture:** Introduce `src/main/resources/web/js/animation.js` as the single source of truth for the 14-state fighting animation spec, variable millisecond frame timing, per-hero animation personality curves (`WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`), and an opt-in `CHARACTER_STRIP_REGISTRY` for future horizontal strips. Extend `Fighter` with normalized phase/sub-state telemetry (`stateProgress`, `phase`, `animAction`, `groundImpactTimer`, `recoilTimer`, `turnTimer`, `takeoffTimer`, `parryTimer`), upgrade `ArenaRenderer` with a reusable offscreen scratch canvas for silhouette-clipped hit flashes, hero-tailored procedural weapon smears, hierarchical enemy puppet phase-lag motion, and hit-stop freeze micro-vibration.

**Tech Stack:** Pure Vanilla ES6+ JavaScript Modules (`type="module"`), HTML5 Canvas 2D API, Java 17 + Maven (`WebServer.java`), JUnit 5 (31 existing tests).

**Spec:** Master Prompt — Realistic 60 FPS Fighting Animation Engine — Pentastone.

## Global Constraints
- Pure Vanilla ES6+ JS and HTML5 Canvas 2D; zero external npm packages or build bundlers.
- Preserve all gameplay balance: damage formulas, MP costs, 5 Cosmic Stone passives, 160ms Cosmic Parry window, Extreme unblockable boss attacks, Oblivion Sovereign Phase 2 triggers, and all 4 custom hero ultimates (`warrior_ultimate.js`, `mage_meteor.js`, `assassin_ultimate.js`, `paladin_ultimate.js`).
- Never allocate `document.createElement('canvas')` per frame inside the 60 FPS render loop; reuse scratch canvases owned by `ArenaRenderer`.
- All transforms must pivot at `(x, GROUND_Y / footY)` to guarantee zero foot sliding or floor sinking.
- Never spam 404 requests for missing optional strips or legacy enemy sheets; only load assets explicitly registered in `CHARACTER_STRIP_REGISTRY`.
- Never run `mvn clean` on Windows/OneDrive; always run `mvn test package`.

## Review Focus
1. **Hit-Stop Frame Freeze vs Micro-Shake:** During `combat.hitStop > 0`, `main.js` skips `player.update`/`enemy.update`, so animation frames freeze; micro-shake and held weapon smear glow must still animate via `combat.hitStopClock` rather than frozen `f.animTime`.
2. **Walk Forward vs Walk Backward Detection:** Fighters auto-face their opponent during idle/walk; `walk_forward` (`vx * facing > 0`) vs `walk_backward` (`vx * facing < 0`) must drive opposite torso lean (`+4°..+6°` vs `-4°`) and distinct cadence without snapping on direction flips (`turnTimer`).
3. **Silhouette Hit-Flash Scratch Canvas Sizing:** Offscreen scratch canvas must expand lazily only if a sprite exceeds its dimensions, never allocate per frame, and clear only the drawn region before `source-atop` compositing so no ghost pixels leak across frames.
4. **Future Horizontal Strip Registration Safety:** `extractHorizontalStrip(img, config)` must clamp frame counts cleanly, support optional green-screen chroma-key despill + tight-crop (`anchorX`, `footY`, `baseHeight`), and fall back cleanly to the atlas/puppet if a registered strip fails to load.
5. **Zero 404 Network Noise:** Removing blind `boss_planet_*_sheet` / `minion_planet_*_sheet` probes in `assets.js` and adding an inline SVG favicon in `index.html` must produce literal 0 failed network requests on load and during battle.

---

### Task 1: Create `src/main/resources/web/js/animation.js` (14-State Registry, Variable Timing & Hero Profiles)

**Files:**
- Create: `src/main/resources/web/js/animation.js`

**Interfaces:**
- Produces:
  - `ANIMATION_STATES`: frozen array of the 14 canonical state names (`idle`, `walk_forward`, `walk_backward`, `dash`, `jump`, `crouch`, `light`, `heavy`, `special`, `block`, `parry`, `hurt`, `ko`, `victory`).
  - `DEFAULT_TIMING_TABLES`: per-state variable frame duration tables in milliseconds (for both high-frame multi-strips and 4-frame atlases).
  - `CHARACTER_STRIP_REGISTRY`: opt-in per-character strip manifest map (`WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`, `boss_1..6`, `minion_1..6`, default `availableStrips: {}` with inline documentation showing how to add 60–75 frame horizontal strips).
  - `HERO_ANIMATION_PROFILES`: distinct personality curves for `WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`, and `DEFAULT` (lean angles, hover glow, smear palette, afterimage style, recovery damping, walk cadence).
  - `getHeroProfile(heroClass)`: returns profile object.
  - `resolveAnimationAction(fighter)`: maps live fighter state/velocity/timers to one of the 14 canonical actions.
  - `resolveVariableFrameIndex(durationsMs, elapsedMs, loop)`: computes exact frame index from non-uniform per-frame millisecond durations.
  - `resolveStripOrAtlasFrame(sheet, strips, action, fighter)`: picks matching frame from registered horizontal strip first, falling back seamlessly to JSON atlas or legacy 4x3 grid.
  - `computeProceduralPose(fighter, action, profile)`: computes foot-locked `{ offsetX, offsetY, tilt, shearX, scaleX, scaleY, showChargeGlint, smearConfig, hoverGlowAlpha }`.

- [ ] **Step 1:** Create `src/main/resources/web/js/animation.js` exporting all interfaces above with clean JSDoc comments documenting how to register future 60–75 frame strips.
- [ ] **Step 2:** Verify ES6 module syntax cleanly via Node import/syntax check.

---

### Task 2: Integrate Opt-In Strip Loader & Eliminate 404 Probes in `assets.js` + `index.html`

**Files:**
- Modify: `src/main/resources/web/js/assets.js`
- Modify: `src/main/resources/web/index.html`

**Interfaces:**
- Consumes: `CHARACTER_STRIP_REGISTRY` from `./animation.js`.
- Produces:
  - `assets.getStrips(characterKey)`: returns map of loaded action strips (`{ [action]: { frames, frameDurationsMs, loop, baseHeight } }`) or `null`.
  - `assets.extractHorizontalStrip(img, stripCfg)`: slices a horizontal multi-frame strip with optional green-screen despill + auto-tight-crop (`anchorX`, `footY`, `baseHeight`).

- [ ] **Step 1:** Replace blind `boss_planet_*_sheet` and `minion_planet_*_sheet` 404 probes in `assets.js` with `loadRegisteredStrips()` reading `CHARACTER_STRIP_REGISTRY`.
- [ ] **Step 2:** Implement `extractHorizontalStrip(img, stripCfg)` and `getStrips(key)` in `assets.js`.
- [ ] **Step 3:** Add inline SVG `<link rel="icon">` in `src/main/resources/web/index.html` to eliminate `/favicon.ico` 404 noise.

---

### Task 3: Upgrade `Fighter` Sub-States & `CombatSystem` Hit-Stop Clock (`fighter.js`, `combat.js`, `main.js`)

**Files:**
- Modify: `src/main/resources/web/js/fighter.js`
- Modify: `src/main/resources/web/js/combat.js`
- Modify: `src/main/resources/web/js/main.js`

**Interfaces:**
- Consumes: `resolveAnimationAction` from `./animation.js`.
- Produces:
  - `fighter.stateProgress` (`0.0 -> 1.0`), `fighter.phase` (`'windup' | 'active' | 'recovery' | 'neutral'`), `fighter.animAction` (one of 14 states), `fighter.verticalVel`, `fighter.groundImpactTimer`, `fighter.recoilTimer`, `fighter.turnTimer`, `fighter.takeoffTimer`, `fighter.parryTimer`, `fighter.victoryMode`.
  - `fighter.triggerParryDeflect()` & `fighter.triggerVictory()`.
  - `combat.hitStopClock` (advances during `hitStop > 0` for frozen-frame defender vibration) & `combat.hitStopTarget` (tracks which fighter should vibrate during hit-stop).

- [ ] **Step 1:** Add granular animation telemetry properties, `takeoffTimer` (~65ms jump takeoff squash), `walk_forward`/`walk_backward` turn detection (`turnTimer`), `parryTimer` (`triggerParryDeflect()`), `groundImpactTimer`, `recoilTimer`, and `victory` state to `fighter.js`.
- [ ] **Step 2:** Update `combat.js` to track `hitStopClock` & `hitStopTarget`, call `defender.triggerParryDeflect()` on Cosmic Parry, and keep all damage/parry/Phase 2 rules untouched.
- [ ] **Step 3:** Wire victory trigger & delta-time clamping cleanly in `main.js`.

---

### Task 4: Upgrade `ArenaRenderer` with Offscreen Silhouette Hit-Flash, Hero Smears, Mage Hover Glow & Hierarchical Enemy Puppets (`renderer.js`)

**Files:**
- Modify: `src/main/resources/web/js/renderer.js`

**Interfaces:**
- Consumes: `getHeroProfile`, `resolveAnimationAction`, `resolveStripOrAtlasFrame`, `computeProceduralPose` from `./animation.js`, `assets.getStrips(key)` from `assets.js`, and `combat.hitStop` / `combat.hitStopClock` / `combat.hitStopTarget` from `combat.js`.

- [ ] **Step 1:** Initialize reusable offscreen scratch canvas (`this.fxCanvas`, `this.fxCtx`) in `ArenaRenderer` constructor and add `drawSilhouetteFlash(ctx, drawFn, width, height, tintColor, alpha)` using `source-atop` compositing (zero per-frame canvas allocations).
- [ ] **Step 2:** Refactor `drawSheetAnimatedFighter` to use `animation.js` (`resolveStripOrAtlasFrame` + `computeProceduralPose`), render Chrono Mage foot-glow hover halo, Solar Paladin golden parry dome, Void Assassin twin-blade razor arcs, Aether Warrior broad golden-cyan cleave smears, and hit-stop freeze micro-shake.
- [ ] **Step 3:** Upgrade `drawArticulatedPuppet` with hierarchical overlapping phase-lag motion (legs → pelvis/torso → head/shoulders → weapon arm inertia), crimson/magenta unblockable telegraphing, silhouette hurt flash, and smooth KO collapse/dissolve.

---

### Task 5: Build, Test & Full Interactive Browser Verification (`superpowers:verification-before-completion`)

**Files:**
- Verify: `mvn test package` + live Chrome verification script across Desktop (`1280x720`) and Mobile (`390x844`).

- [ ] **Step 1:** Run `mvn test package` (no `mvn clean`) and verify all 31 JUnit tests pass.
- [ ] **Step 2:** Verify interactively in headless Chrome across **all 4 heroes** (`WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`) in Training Mode (`LATIHAN KARAKTER`) + Planet Battle (Minion/Boss puppet) + Mobile viewport (`390x844`): confirm smooth 60 FPS frame timing, zero JS exceptions, and literal zero 404 network requests.
- [ ] **Step 3:** Visually inspect captured screenshots across heroes & combat states and summarize modified files + how to register future 60–75 frame sprite strips.
