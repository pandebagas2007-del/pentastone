# Pentastone Full-Stack Bug Fix, Logic Verification & Code Cleanup Plan

> **Workflow:** `superpowers:systematic-debugging` -> `superpowers:writing-plans` -> `superpowers:executing-plans` -> `superpowers:verification-before-completion`

**Goal:** Eliminate every P0 crash risk and P1 gameplay/UI/input/rendering bug across the Java 17 backend and Vanilla ES6+ Web frontend, then apply safe, behavior-preserving P2 code cleanup and verify all invariants end-to-end.

**Tech Stack:** Java 17, Maven, JUnit 5, JDK `HttpServer`, Vanilla HTML5/CSS3/ES6+ JS Modules, HTML5 Canvas 2D, Three.js (`planet-map.html` / `planets_3d.js`), Web Audio API.

---

## P0 — Critical Errors, Crashes & Race Conditions

### P0-1: Fatal `throw` inside `assets.js` `preloadConfigAssets()`
- **File:** `src/main/resources/web/js/assets.js`
- **Root Cause:** If any optional ultimate/fireball PNG (`warrior_titan_ultimate`, `mage_meteor`, `paladin_ultimate_sprite`, `mage_fireball`) fails to load, `preloadConfigAssets()` throws an uncaught error and aborts before extracting ANY hero sprite sheets, enemy strips, or planet sprites—even though `main.js` already uses `safeCreateUltimate()`.
- **Fix:** Downgrade those checks from `throw new Error(...)` to `console.warn(...)` so core sprites, sheets, enemy strips, and planet assets always finish loading cleanly.

### P0-2: Fatal `throw` inside 60 FPS Battle Render Loop (`renderer.js`)
- **File:** `src/main/resources/web/js/renderer.js` (`drawPaladinUltimateFighter`)
- **Root Cause:** `if (!sprite) throw new Error(...)` inside `render()` would permanently crash the `requestAnimationFrame` loop if invoked without the sprite loaded.
- **Fix:** Fall back cleanly to `drawSheetAnimatedFighter()` (or return safely) when `sprite` is absent.

### P0-3: Double-KO / Post-KO Same-Frame Hit Race Condition & NaN Guard
- **Files:** `src/main/resources/web/js/combat.js`, `src/main/resources/web/js/main.js`, `src/main/resources/web/js/fighter.js`
- **Root Cause:** `combat.resolveHit()` checks `defender.state === 'ko'` but NOT `attacker.state === 'ko'`, and `main.js` calls `resolveProjectileHits(enemy)`, `resolveHit(player, enemy)`, and `resolveHit(enemy, player)` sequentially without re-checking `cinematic.isKoActive()` between calls—allowing an enemy KO'd on frame $N$ to still strike the player on the same frame.
- **Fix:**
  - Guard `attacker.state === 'ko' || defender.state === 'ko'` at the top of `CombatSystem.resolveHit()`.
  - Re-check `!cinematic?.isKoActive()` before each hit resolution call in `main.js`.
  - Guard finite `dt`, `hp`, `x`, `vx`, `vy` in `Fighter.update()`.

---

## P1 — Logic, Gameplay, Camera, Input & Backend Edge Cases

### P1-1: Solar Paladin Ultimate Wall Escape, Duplicate `'FALL DAMAGE'` Text & Stale Rotation
- **Files:** `src/main/resources/web/js/paladin_ultimate.js`, `src/main/resources/web/js/main.js`
- **Root Cause:**
  1. `heroPose().x` is not clamped inside `[54, ARENA_WIDTH - 54]`, pushing Solar Paladin off-stage when triggered near arena walls.
  2. Both `paladin_ultimate.js` (`fallDamageText`) and `main.js` (`combat.spawnText(..., 'FALL DAMAGE')`) render `'FALL DAMAGE'` simultaneously.
  3. `interrupt()` skips resetting `defender.paladinUltimateRotation = 0` when `defender.state === 'ko'`.
- **Fix:** Clamp `heroPose().x` to `[54, ARENA_WIDTH - 54]`, export `PALADIN_FALL_DAMAGE` for `main.js`, remove duplicate `'FALL DAMAGE'` canvas draw from `paladin_ultimate.js`, and unconditionally reset `defender.paladinUltimateRotation = 0` in `interrupt()`.

### P1-2: Ultrawide Backdrop/Flash Cutoff Seams During Ultimates
- **Files:** `src/main/resources/web/js/warrior_ultimate.js`, `src/main/resources/web/js/mage_meteor.js`, `src/main/resources/web/js/paladin_ultimate.js`
- **Root Cause:** Full-screen dimming and impact flash rects use `(-50, -50, ARENA_WIDTH + 100, ARENA_HEIGHT + 100)`, leaving visible dark/white rectangle borders on wide monitors (`21:9` / ultrawide).
- **Fix:** Expand overscan fill rects to `(-900, -450, ARENA_WIDTH + 1800, ARENA_HEIGHT + 900)`.

### P1-3: Input & Touch Controls Active During `#battle-overlay` / `#info-modal`
- **File:** `src/main/resources/web/js/input.js`
- **Root Cause:** `_isBattleInputActive()` does not check `#battle-overlay`, and `bindTouchControls()` does not call `_isBattleInputActive()`, allowing stray touch presses/joystick drags while overlays or modals are open.
- **Fix:** Check `#battle-overlay` visibility in `_isBattleInputActive()` and guard joystick & touch button press handlers with `_isBattleInputActive()`.

### P1-4: Battle RAF Loop Lifecycle Hygiene
- **File:** `src/main/resources/web/js/main.js`
- **Root Cause:** `startBattleLoop()` unconditionally calls `requestAnimationFrame(tick)` even if `this.battle` is cleared or `#screen-battle` becomes inactive.
- **Fix:** Stop rescheduling RAF when `!this.battle || !battleScreen.classList.contains('active')`, and ensure `stopBattleLoop()` hides `#overlay-stone-card` and interrupts active ultimates cleanly.

### P1-5: JSON Tab Escaping & HTTP 405 Test Coverage (`WebServer.java`)
- **Files:** `src/main/java/com/pentastone/engine/WebServer.java`, `src/test/java/com/pentastone/WebServerTest.java`
- **Root Cause:** `WebServer.escape()` escapes `\\`, `"`, `\n`, `\r` but not `\t`.
- **Fix:** Add `.replace("\t", "\\t")` in `WebServer.escape()` and add JUnit regression tests covering HTTP `405 Method Not Allowed` and complete `/api/config` JSON fields.

---

## P2 — Safe, Behavior-Preserving Code Cleanup & Refactoring

1. **`assets.js`:** Extract duplicated alpha bounding-box scanning & canvas cropping loops (repeated 6 times across `processGreenScreenCell`, `extractTransparentSprite`, `extractTrimmedRegion`, `extractTitleCutout`, `processMagentaScreenCell`, `processAlphaTrimmedCell`) into shared `_findOpaqueBounds()` and `_cropToBounds()` helpers.
2. **`paladin_ultimate.js` + `main.js`:** Replace duplicate `(320 - 80) * 1.5` magic formula with exported `PALADIN_FALL_DAMAGE`.
3. **`main.js` + `ui.js`:** Consolidate repeated inline `stoneColors` literals into top-level `STONE_COLORS` constants.
4. **`animation.js`:** Replace concrete nonexistent paths in JSDoc example comments with `<hero>` placeholders so automated asset integrity scans report 0 false-positive missing URLs.

---

## Verification Plan
1. `node --check` on every `.js` file under `src/main/resources/web/js/` + `planet-map.html` inline script.
2. Run focused Node ESM logic verification script testing:
   - All 4 hero classes, stat/skill definitions, and 5 Cosmic Stone passives
   - Combat damage, parry, block, double-KO guard, Oblivion Sovereign Phase 2 trigger (no premature KO)
   - Slow-mo `simDt` scaling, `ko_sequence` deferral & completion, Paladin wall clamp, clean state reset
   - Zero missing runtime assets (`audit_pentastone.mjs`)
3. Run `mvn test package` (never `mvn clean`) with 100% JUnit 5 tests passing.
4. Restart packaged JAR on `http://localhost:8080` and run `smoke_test_live.mjs` confirming HTTP `200` + accurate `Content-Type` headers across all routes and assets.
