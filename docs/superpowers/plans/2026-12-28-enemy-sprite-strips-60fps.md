# Realistic Enemy Sprite Frames Generation & 60 FPS Integration Plan (Planets 1–6)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan planet-by-planet. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static 4-slice `drawArticulatedPuppet` visuals for all 12 Pentastone enemies (`boss_1..6` and `minion_1..6`) with 60 custom-generated, reference-faithful horizontal animation sprite strips (`idle`, `walk`, `attack`, `heavy`, `hurt_ko` — 24 poses per enemy) integrated cleanly into `assets.js`, `animation.js`, and `renderer.js` at 60 FPS with zero halo artifacts and zero floating/clipped feet.

**Architecture:**
1. Split each `src/main/resources/images/enemies_planet_1..6.jpeg` at `52%` width into 12 single-character reference crops in temporary workspace directory `tmp_enemy_refs/` (deleted before completion).
2. Generate 5 horizontal sprite strips per enemy (`<role>_idle.png` 4f, `<role>_walk.png` 6f, `<role>_attack.png` 4f, `<role>_heavy.png` 6f, `<role>_hurt_ko.png` 4f) passing each character's exact cropped reference image to `image-generator` (`#00FF00` green chroma-key for Planets 1, 2, 4, 5, 6; `#FF00FF` magenta chroma-key for Planet 3 emerald enemies). Every character strictly faces RIGHT so `ctx.scale(f.facing, 1)` flips them accurately in combat.
3. Run a deterministic Java 17 post-processor to perform green/magenta chroma-key despill, vertical-gap frame segmentation, uniform cell normalization (`320×320` per cell), and exact foot-baseline alignment, outputting clean true-alpha PNGs to `src/main/resources/images/strips/enemies/planet_<1..6>/`.
4. Extend `assets.js` (`chromaKeyColor`, `frameRange`, `idle`-anchored `baseHeight` normalization across all strips of an enemy), register all 60 strips in `animation.js` (`CHARACTER_STRIP_REGISTRY`), and wire `renderer.js` `drawFighter()` to prefer loaded enemy strips while preserving `drawArticulatedPuppet()` as automatic fallback, Phase 2 Oblivion Sovereign aura, Extreme unblockable telegraphing, and silhouette-clipped hurt flashes.

**Tech Stack:** Pure Vanilla ES6+ JS (`assets.js`, `animation.js`, `renderer.js`), HTML5 Canvas 2D, Java 17 (`ImageIO` post-processor & Maven build), JUnit 5.

**Spec:** Master Prompt — Realistic Enemy Sprite Frames Generation & 60 FPS Integration (Planets 1–6) — Pentastone.

## Global Constraints
- Strictly face RIGHT in every frame of every enemy strip (`ctx.scale(-1, 1)` handles left-facing in `renderer.js`).
- Planet 3 (`Mirage Citadel`) emerald enemies MUST use `#FF00FF` magenta chroma-key (never green) to preserve all jade crystals and foliage.
- All strips of a given enemy share a consistent `idle`-derived `baseHeight` so characters never shrink or balloon between animations.
- Remove `tmp_enemy_refs/` completely before finishing; never bundle temporary reference crops into `target/pentastone-1.0.0.jar`.
- Never run `mvn clean` on Windows/OneDrive; always run `mvn test package`.

## Review Focus
1. **Cell Separation & Zero Limb Clipping:** Horizontal alpha-projection segmentation must cleanly detect all `N` frames (`4` or `6`), verify frame count, and regenerate any strip with merged/cropped silhouettes.
2. **Zero Green/Magenta Spill Halos:** Despill pass must suppress green/magenta edge fringes on armor/fire/crystals without eating Planet 3 emerald crystals or Planet 4/6 violet armor.
3. **Foot-Baseline Alignment Across States:** `idle`, `walk`, `attack`, `heavy`, and `hurt` frames must share an identical ground footline (`footY`) while `ko` frame 3 rests naturally on the floor (and hovering enemies `minion_2`, `minion_4`, `boss_5`, `minion_5` keep consistent hover altitude!).
4. **Shared `hurt_ko.png` via `frameRange`:** `assets.js` must cache loaded strip images by URL so `hurt` (`[0, 1]`) and `ko` (`[2, 3]`) slice from one cached PNG without duplicate network requests.
5. **Boss Phase 2 & Extreme Telegraph Preservation:** `renderer.js` must preserve Oblivion Sovereign Phase 2 violet/crimson aura, Extreme unblockable crimson glint/glow, elemental spawn animation, and silhouette hit-flash on strip-animated enemies.

---

### Task 1: Extract 12 Single-Character Reference Crops (`tmp_enemy_refs/`)
- [x] **Step 1:** Run Java 17 crop script splitting `enemies_planet_1..6.jpeg` at `52%` width into `tmp_enemy_refs/ref_boss_1..6.png` and `tmp_enemy_refs/ref_minion_1..6.png` (tightly cropped with clean dark margin).
- [x] **Step 2:** Verify all 12 reference PNGs exist and have valid dimensions.

### Task 2: Planet-by-Planet Strip Generation & Normalization (Planets 1 → 6)
- [x] **Step 1 — Planet 1 (`Nebula of Destruction`):** Generate 10 strips (`boss_1`, `minion_1` × 5 actions, `#00FF00`), normalize to `src/main/resources/images/strips/enemies/planet_1/`, inspect visually & verify frame slicing.
- [x] **Step 2 — Planet 2 (`Dimensional Rift`):** Generate 10 strips (`boss_2`, `minion_2` × 5 actions, `#00FF00`), normalize to `planet_2/`, inspect visually & verify frame slicing.
- [x] **Step 3 — Planet 3 (`Mirage Citadel`):** Generate 10 strips (`boss_3`, `minion_3` × 5 actions, **`#FF00FF` magenta**), normalize to `planet_3/`, inspect visually & verify zero emerald loss.
- [x] **Step 4 — Planet 4 (`Chronos Sanctuary`):** Generate 10 strips (`boss_4`, `minion_4` × 5 actions, `#00FF00`), normalize to `planet_4/` (`hover` baseline for `minion_4`), inspect visually & verify frame slicing.
- [x] **Step 5 — Planet 5 (`Sanctum of the Astral Mind`):** Generate 10 strips (`boss_5`, `minion_5` × 5 actions, `#00FF00`), normalize to `planet_5/` (`hover` + `isWarmGold`), inspect visually & verify frame slicing.
- [x] **Step 6 — Planet 6 (`The Singularity Throne`):** Generate 10 strips (`boss_6`, `minion_6` × 5 actions, `#00FF00`), normalize to `planet_6/`, inspect visually & verify frame slicing.
- [x] **Step 7:** Delete `tmp_enemy_refs/` once all 60 strips are verified.

### Task 3: Engine Integration (`assets.js`, `animation.js`, `renderer.js`)
- [x] **Step 1 (`assets.js`):** Add `chromaKeyColor` (`'green' | 'magenta' | false`), `frameRange` (`[startIdx, endIdx]`), image URL deduplication cache, and `idle`-normalized `baseHeight` across all strips of the same character.
- [x] **Step 2 (`animation.js`):** Register all 60 strips across `boss_1..6` and `minion_1..6` in `CHARACTER_STRIP_REGISTRY` with variable `frameDurationsMs`, `loop`, and `frameRange` (`idle`, `walk_forward`, `walk_backward`, `light`, `heavy`, `special`, `block`, `hurt`, `ko`).
- [x] **Step 3 (`renderer.js`):** Enhance `drawSheetAnimatedFighter` for non-player enemies (`boss_*` / `minion_*`): Phase 2 violet aura, Extreme unblockable crimson telegraph glint, silhouette hurt flash, and foot-locked 60 FPS strip rendering with automatic fallback to `drawArticulatedPuppet`.

### Task 4: Verification Before Completion
- [x] **Step 1:** Run `node --check` on every `.js` file in `src/main/resources/web/js/`.
- [x] **Step 2:** Verify all 60 strip PNGs exist, are non-empty, and `tmp_enemy_refs/` is deleted.
- [x] **Step 3:** Run `mvn test package` (no `mvn clean`) and verify 35/35 JUnit tests pass.
- [x] **Step 4:** Verify HTTP 200 on enemy strips across all 6 planets with zero console/404 errors.
