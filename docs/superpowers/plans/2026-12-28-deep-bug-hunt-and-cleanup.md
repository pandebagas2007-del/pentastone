# Deep Bug Hunt, Error Fix & Safe Code Cleanup Plan — Pentastone

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate every confirmed P0/P1 bug across Pentastone's Java 17 backend and Vanilla HTML5/JS/Three.js frontend, then perform conservative P2 dead-code and allocation cleanup without breaking any existing visuals, balance, DOM IDs, or tests.

**Architecture:** Fix root causes surgically across 8 files (`WebServer.java`, `Main.java`, `Inventory.java`, `renderer.js`, `main.js`, `input.js`, `ui.js`, `planet-map.html`, plus `assets.js` dead-code removal) and back every backend & frontend invariant with fresh JUnit 5 + Node ESM tests and live HTTP smoke verification.

**Tech Stack:** Java 17, Maven + JUnit 5, Vanilla ES6+ JS Modules, HTML5 Canvas 2D, Three.js (`planet-map.html`).

**Spec:** Master Prompt — Deep Bug Hunt, Error Fix & Code Cleanup (Pentastone).

## Global Constraints

- Never run `mvn clean` on Windows/OneDrive — always run `mvn test package`.
- Preserve all existing DOM IDs, hero dialogues/wording, game balance, Solar Paladin, Practice Mode, 3D Planets, Ultimates, Audio/Voice system, Touch Controls, and `--console` mode.
- Zero external npm runtime dependencies added to the vanilla frontend.

## Review Focus

1. **Boss Phase vs Animation Phase Separation:** `Fighter.phase` (`1`/`2`) and `Fighter.animPhase` (`windup`/`active`/`recovery`/`neutral`) must never collide; Extreme unblockable wind-up glow must fire cleanly during `animPhase === 'windup'`.
2. **Path Traversal & Malformed Range Requests:** Encoded `..` (`%2e%2e`), backslashes (`\`), and out-of-range HTTP `Range` headers must be safely rejected or clamped without throwing exceptions.
3. **Missing Optional Ultimate Sprites:** Battle entry must never crash if an ultimate sprite fails to load; gameplay continues cleanly with safe null guards.
4. **Input & Lifecycle Cleanliness:** Browser keyboard shortcuts (`Ctrl+Shift+R`, `Ctrl+L`) and non-battle screen keypresses must never queue phantom combat actions; cutscene `keyHandler`/`typeTimer` and fallback map RAF loops must never leak.
5. **5-Stone Lock Count Accuracy:** Planet 6 lock label must always report `clearedStoneCount()/5 BATU` (counting only Realms 1–5, never `clearedPlanets.size`).

---

## Prioritized Findings

### P0 — Critical Bugs
1. **`renderer.js:613` (`f.phase === 'windup'`):** Checked numeric boss phase (`1`/`2`) instead of `f.animPhase === 'windup'`, disabling the crimson Extreme unblockable wind-up telegraph glow on strip-animated bosses.
2. **`WebServer.java:101–145` (Path Traversal & Range Overflow):** Only checked decoded `rawPath.contains("..")`; missed encoded `%2e%2e` / backslash traversal on `getRawPath()` and `Integer.parseInt` could fail on large `Range` end values.
3. **`main.js:401–414` & `updateBattle` (Uncaught Ultimate Sprite Crash):** `createWarriorUltimate` / `createMageMeteor` / `createPaladinUltimate` threw uncaught errors if a sprite was missing, and `b.warriorUltimate.active` / `b.assassinUltimate.active` / `b.paladinUltimate.active` dereferenced without optional chaining.
4. **`Main.java:24` (Invalid CLI Port Crash):** Out-of-range `--port` (e.g., `-1` or `99999`) threw uncaught `IllegalArgumentException` instead of safely falling back to default port `8080`.

### P1 — Logic, Lifecycle & UX Bugs
5. **`planet-map.html:785` (Planet 6 Stone Counter Bug):** Locked button used `${clearedPlanets.size}/5 BATU` instead of `${clearedStoneCount()}/5 BATU`.
6. **`input.js:23–45, 121–133` (Phantom Queued Inputs & Shortcut Leakage):** Enqueued combat inputs even when `#screen-battle` was inactive or when Ctrl/Alt/Meta modifiers were held (e.g., `Ctrl+L`, `Ctrl+Shift+R`); mouse press didn't guard primary button.
7. **`ui.js:760, 854, 909` (Cutscene & Fallback Map Listener/RAF Leaks):** `playIntroCutscene` didn't clean up an active previous cutscene on re-entry/screen-switch, and the fallback 2D solar map kept spinning `requestAnimationFrame` while inactive and never removed its `resize` listener.
8. **`main.js:560` (Lingering `#battle-overlay` on Flee):** `stopBattleLoop()` didn't hide `#battle-overlay` when fleeing mid-overlay.
9. **`Inventory.java:20–34` (Potion Waste Guard):** `Inventory.useItem()` consumed items even when `item.canApplyTo(hero)` was `false`.

### P2 — Safe Code Hygiene & Refactoring
10. **`renderer.js:22`:** Remove dead unused `HERO_PALETTES` constant.
11. **`ui.js:91`:** Remove dead unused `this.setupParticlesInit = false;` field.
12. **`assets.js:80`:** Remove dead unused `loadFirstAvailable()` helper (if unreferenced).
13. **`planet-map.html` (`updateFallingMeteors`):** Hoist reusable `THREE.Vector3()` outside per-frame loop to eliminate per-frame GC allocation.

---

### Task 1: Fix P0/P1 Java Backend & Domain Bugs + Add Regression Tests
- [ ] **Step 1:** Harden `WebServer.java` path traversal (`getRawPath()` + `getPath()` + `\`/`%2e`/`%2f`/`%5c`/`\0` checks) and `Long.parseLong` in `sendStaticWithRange()`.
- [ ] **Step 2:** Validate port range `0..65535` in `Main.java` with safe fallback to `8080`.
- [ ] **Step 3:** Enforce `item.canApplyTo(hero)` inside `Inventory.useItem()`.
- [ ] **Step 4:** Add JUnit 5 regression tests in `WebServerTest.java` (encoded traversal returns `400`, HTTP `206` Range works cleanly) and `InventoryTest.java` (`useItem` at full HP/MP returns `false` and preserves stack count).

### Task 2: Fix P0/P1 Frontend Combat, Input, Lifecycle & Map Bugs + P2 Cleanup
- [ ] **Step 1:** Fix `renderer.js:613` (`f.animPhase === 'windup'`) and remove dead `HERO_PALETTES`.
- [ ] **Step 2:** Guard ultimate creation & `.active` checks in `main.js`, and hide `#battle-overlay` inside `stopBattleLoop()`.
- [ ] **Step 3:** Harden `input.js` (`#screen-battle` active guard, ignore Ctrl/Alt/Meta modifiers, guard `e.button === 0` on touch button mouse fallback).
- [ ] **Step 4:** Fix `ui.js` cutscene cleanup (`this.cutsceneCleanup`), fallback map RAF/resize cleanup (`stopFallbackMap()`), and remove dead `setupParticlesInit`.
- [ ] **Step 5:** Fix `planet-map.html` line 785 (`clearedStoneCount()`) and hoist `meteorDir` vector outside `updateFallingMeteors`.
- [ ] **Step 6:** Remove dead `loadFirstAvailable()` in `assets.js`.

### Task 3: Full Verification (`superpowers:verification-before-completion`)
- [ ] **Step 1:** Validate syntax (`node --check`) on all 16 non-vendor JS files + inline `<script>` inside `planet-map.html`.
- [ ] **Step 2:** Run Node ESM runtime verification suite covering all 4 hero classes, Oblivion Sovereign Phase 2 trigger/multipliers, `animPhase` vs `phase` separation, cooldowns/MP checks, parry/block/hitstun, and zero missing asset paths.
- [ ] **Step 3:** Run `mvn test package` (NO `mvn clean`) and verify 100% of JUnit tests pass.
- [ ] **Step 4:** Start freshly packaged `target/pentastone-1.0.0.jar` on `http://localhost:8080` (replacing any stale Pentastone process) and run full live HTTP smoke tests on `/`, `/api/config`, `/planet-map.html`, `/css/styles.css`, `/js/*`, `/images/*`, `/models/*`, `/videos/*`, `/audio/*`.
