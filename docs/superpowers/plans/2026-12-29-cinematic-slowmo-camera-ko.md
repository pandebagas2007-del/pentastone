# Cinematic Ultimate Slow-Motion, Dynamic Camera & Dramatic KO Fall Sequence Plan

> **For agentic workers:** Follow `superpowers:executing-plans` step-by-step and finish with `superpowers:verification-before-completion`.

**Goal:** Add a AAA fighting-game time-dilation engine (`rawDt` vs `simDt`), clamped dynamic 2D world camera, 3-beat choreographed Ultimate slow-motion across all 4 Heroes (`WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`), and a full dramatic slow-motion KO launch/bounce/fall/settle sequence for both Enemy KO and Player KO (plus Practice Mode auto-revive) with zero instant-end cuts and zero HUD distortion.

**Architecture:**
1. **`src/main/resources/web/js/cinematic.js` (NEW):** Self-contained ES6 `CinematicController` managing:
   - Priority time-scale state machine (`ko` > `ultimate` > `normal`) with smooth `easeIn` / `hold` / `easeOut` curves, producing `simDt = (hitStop > 0) ? 0 : rawDt * timeScale` and exposing `isTimerFrozen()`, `isInputLocked()`, and `mode`.
   - Dynamic 2D camera (`zoom`, `focusX`, `focusY`, `letterbox`, `darkOverlay`, `speedLines`, exponential smoothing via `1 - Math.exp(-speed * rawDt)`), plus `computeClampedCamera(vw, vh, worldOffsetX, worldOffsetY, worldScale, floorScreenY)` guaranteeing zero black edge leaks at any zoom/pan.
   - Stylized canvas callout metadata (`K.O.!`, `COSMIC FINISH!`, Hero Ultimate activation callouts) and `prefers-reduced-motion` shake softening.
2. **`src/main/resources/web/js/fighter.js` & `animation.js`:**
   - Upgrade KO physics with realistic knockback launch, double-bounce ground slam (`koBounceCount`, `koGrounded`, `koRestTimer`, `justKoImpacted`, `koImpactStrength`), floor slide dust, and full flat collapse angle (`0 -> -88°`, `-1.535 rad`) for 4x3 fallback sheets & articulated enemy puppets.
   - Sync `ko` sprite strip frame selection (`animation.js`) directly to airborne (`frame 0`) vs bounced/grounded (`final fallen frame`) state so strips never snap flat mid-air.
3. **`src/main/resources/web/js/combat.js`:**
   - Emit rich KO metadata (`impactX`, `impactY`, `attackState`, `attacker`) via `onKo`, apply stronger cinematic upward launch arc (`vy < 0`) and clear `paladinUltimateRotation` cleanly on fatal hit, while strictly preserving Oblivion Sovereign Phase 2 trigger at `<= 50% HP`.
4. **`src/main/resources/web/js/renderer.js`:**
   - Layer clamped `CinematicController` camera transform strictly onto Arena Background, Floor, Fighters, Projectiles, and Battle VFX (overscan `38px` so zero black margins ever appear).
   - Never zoom/shift Tekken HUD, Timer `99`, utility buttons, or Touch Controls.
   - Draw sleek letterbox bars (underneath Tekken HUD so HP/Timer stay 100% legible), spotlight dimming, radial speed lines, Hero Ultimate / `K.O.!` / `COSMIC FINISH!` callout banners, and post-ground Boss cosmic embers without fading fallen sprites prematurely.
5. **`src/main/resources/web/js/main.js`:**
   - Wire `CinematicController` into `battleLoop` (`rawDt` vs `simDt`), pause battle timer during Ultimate & KO slow-mo, hook all 4 Hero Ultimates (`WARRIOR`, `MAGE` Special + Meteor, `ASSASSIN`, `PALADIN`) into 3-beat slow-mo, replace instant `handleStageWin()`/`handleBattleLose()`/`practice` reset with `ko_sequence` handoff, and guarantee clean `cinematic.reset()` on stage start, retry, flee, and pause.

**Tech Stack:** Pure Vanilla ES6+ JS Modules (`type="module"`), HTML5 Canvas 2D API, Java 17 / Maven (JUnit 5).

---

### Task 1: Build `src/main/resources/web/js/cinematic.js`
- [x] Implement `CinematicController` with `CINEMATIC_TUNING` exported constants (so timing/zoom can be tweaked easily).
- [x] Implement `triggerUltimate(opts)` (3-beat envelope: Beat 1 activation flash `0.15x` / `1.24x` zoom, Beat 2 execution slow-mo `0.36–0.42x` / `1.16–1.20x` zoom, Beat 3 smooth recovery `0.35s`).
- [x] Implement `triggerKo(opts)` (Phase A impact freeze `0.22s`, Phase B slow-mo launch/fall/bounce `0.22 -> 0.38x` tracking defeated fighter at `1.26x–1.30x` zoom, Phase C settle & winner beat `0.38 -> 1.0x`, Phase D `onComplete` handoff; seamless escalation if triggered mid-Ultimate; shorter `1.55s` Practice Mode dummy KO).
- [x] Implement framerate-independent camera damping, `computeScreenCamera(...)` clamped pan math, and `reset()`.

### Task 2: Upgrade KO Launch, Bounce & Strip Sync (`fighter.js`, `combat.js`, `animation.js`)
- [x] Add `koBounceCount`, `koGrounded`, `koRestTimer`, `justKoImpacted`, `koImpactStrength`, and `justKoSkidded` to `Fighter` (`fighter.js`) with double-bounce (`vy = -Math.max(155, Math.abs(prevVy) * 0.34)`, `vx *= 0.55`) and flat `-88°` (`-1.535 rad`) floor collapse.
- [x] Sync `animation.js` `ko` strip frames to airborne vs grounded physics.
- [x] Update `combat.js` lethal KO velocity (`vx`/`vy`), clear `paladinUltimateRotation`, emit rich `onKo` payload, and preserve Oblivion Sovereign Phase 2 guard (`phase === 1 && hp > 0 && hp <= maxHp * 0.5`).

### Task 3: Integrate Clamped Camera & Cinematic Overlays (`renderer.js`)
- [x] Apply clamped `CinematicController` camera transform to Layer 1 (overscanned background + floor) and Layer 2 (logical 1280×720 stage) ONLY.
- [x] Render spotlight dim, radial speed lines, letterbox bars (underneath Layer 3 Tekken HUD), Ultimate callout banner, `K.O.!` / `COSMIC FINISH!` starburst banner, and post-ground Boss rising cosmic embers.
- [x] Keep defeated fighters 100% visible on the floor (`koAlpha = 1.0`) and lay articulated puppets/4x3 heroes completely flat at `GROUND_Y`.

### Task 4: Wire Time-Scale, 4 Hero Ultimates & KO State Machine (`main.js`)
- [x] Split `rawDt` vs `simDt` in `updateBattle(rawDt)`, freeze `b.timer` when `cinematic.isTimerFrozen()`, lock inputs/AI when `cinematic.isInputLocked()`.
- [x] Trigger `cinematic.triggerUltimate(...)` for `WARRIOR`, `MAGE` (`L` Special + `R` Meteor), `ASSASSIN`, and `PALADIN` (keeping audio/voice lines at normal pitch/speed).
- [x] Trigger `cinematic.triggerKo(...)` on fatal hit (`enemy.hp <= 0` or `player.hp <= 0`), spawning ground-slam dust + shockwave + thud shake on `justKoImpacted`, and hand off to `handleStageWin()`, `handleBattleLose()`, or Practice dummy revive ONLY after `onComplete`.
- [x] Reset `cinematic` cleanly in `runStage`, `stopBattleLoop`, `exitBattleToMap`, and pause handling.

### Task 5: Verification Before Completion
- [x] `node --check` on all non-vendor `.js` files (including `cinematic.js`).
- [x] Create & run `scratch/test_cinematic_ko.mjs` + existing `test_runtime_invariants.mjs`, `test_audio_system.mjs`, `audit_pentastone.mjs`.
- [x] Run `mvn test package` (NO `mvn clean`) and verify 35/35 JUnit tests pass.
- [x] Launch `java -jar target\pentastone-1.0.0.jar` on `http://localhost:8080`, verify HTTP 200 (including `/js/cinematic.js`), and perform live Chrome visual/functional verification across Ultimate slow-mo, KO fall/bounce, Practice Mode, and Pause.
