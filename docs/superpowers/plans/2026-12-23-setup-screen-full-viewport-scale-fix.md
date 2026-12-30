# Setup Screen Full-Viewport Scale, Hero Showcase & Pedestal Fix Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all 6 visual proportion issues in `#screen-setup` so the preparation screen fills `100vw × 100dvh` edge-to-edge with a huge grounded Showcase hero & wide rock pedestal, zero top void, zero right-column gap, and crisp large banner cards & typography matching the reference mockup.

**Architecture:** Pure CSS layout & proportion refactor scoped to `#screen-setup` in `styles.css`, reusing the already tight-cropped transparent cutouts (`setup_hero_*` and `title_ledge_left` from `batu_pijakan.png`) in `assets.js` and dynamic `/api/config` bindings in `ui.js`.

**Tech Stack:** Vanilla HTML5, CSS3 Grid/Flexbox, ES6+ JS Modules, Java 17 / Maven / JUnit 5.

**Spec:** Master Fix Prompt (`#screen-setup` Full-Viewport Scale, Hero Showcase & Pedestal Proportion) + attached reference image.

## Global Constraints

- Preserve all 4 active heroes (`WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`) and dynamic `/api/config` bindings.
- Preserve all DOM IDs and handlers (`#screen-setup`, `#hero-name-input`, `#hero-showcase`, `#difficulty-grid`, `#hero-grid`, `#btn-back-title`, `#btn-start-practice`, `#btn-confirm-setup`).
- Zero npm packages or bundlers; pure Vanilla HTML/CSS/JS.
- Keep `<= 980px` mobile/tablet gracefully scrollable with `>= 48px` touch targets and honor `prefers-reduced-motion`.
- Run `mvn test package` (do NOT run `mvn clean`).

## Review Focus

- **Ultrawide / high-res displays (`2560x1440`, `2560x1080`):** Removing `min(1680px, 100%)` must expand cleanly edge-to-edge while keeping Hero Showcase and Hero Banner Cards proportional (percentage-based stage heights so no top void reappears).
- **Compact laptops (`1280x720`, `1366x768`, `1440x900`):** Larger fonts, taller difficulty cards, and expanded hero cards must still fit cleanly inside `100dvh` with zero vertical clipping or overflow.
- **Hero artwork inside `.hero-card`:** Dramatic right-half banner fill must keep every hero's head & upper armor clearly framed (`object-fit: cover; object-position: center 15%` or enlarged fill with soft left gradient fade) without awkward decapitation.
- **Pedestal grounding across all 4 heroes:** Wide rock pedestal (`title_ledge_left`, tight-cropped RGBA PNG) + contact shadow must ground Warrior, Mage, Assassin, and Paladin cleanly without floating or sinking.
- **Mobile (`390x844`):** Single-column scrollable layout must preserve full hero showcase head-to-toe visibility and clean card spacing.

---

### Task 1: Full-Viewport Grid & Upscaled Header Bar in `styles.css`

**Files:**
- Modify: `src/main/resources/web/css/styles.css`

- [ ] **Step 1:** Update `.setup-shell` to `width: 100%; max-width: 100%; height: 100dvh; display: grid; grid-template-rows: auto minmax(0, 1fr); padding: clamp(14px, 1.8vh, 24px) clamp(18px, 2.2vw, 34px); gap: clamp(12px, 1.5vh, 18px); overflow: hidden;`.
- [ ] **Step 2:** Upscale `.setup-title-group h2` (`clamp(1.7rem, 2.4vw, 2.5rem)`) and `.setup-name-dock` (`min-width: clamp(270px, 23vw, 380px)`).
- [ ] **Step 3:** Update `.setup-columns` to `grid-template-columns: minmax(380px, 37.5%) minmax(0, 1fr); gap: clamp(16px, 1.8vw, 26px); height: 100%; min-height: 0; align-items: stretch;`.

### Task 2: Dominant Hero Showcase, Wide Stone Pedestal & Zero Top Void in `styles.css`

**Files:**
- Modify: `src/main/resources/web/css/styles.css`

- [ ] **Step 1:** Refactor `.showcase-stage` so hero, rotating arcane rune ring, and wide rock pedestal scale proportionally to `.showcase-stage` height (`flex: 1 1 auto; min-height: 0;`):
  - `.showcase-rune-ring`: `height: 68%; aspect-ratio: 1; width: auto; max-width: 82%; top: 44%;`
  - `.showcase-pedestal-wrap`: `width: clamp(320px, 90%, 620px); max-width: 96%; height: 34%; bottom: -4%;` with contact shadow on its flat top deck.
  - `.showcase-hero-img`: `height: 86%; max-height: 92%; max-width: 96%; width: auto; margin-bottom: 13%;`
- [ ] **Step 2:** Upscale `.showcase-info` typography (`h3` `clamp(1.75rem, 2.25vw, 2.4rem)`), subtle readability scrim, 2-col stat bars (`height: 10px`), and Skill Pill (`padding: 9px 16px`, `clamp(0.82rem, 0.92vw, 0.98rem)`).

### Task 3: Full-Height Right Column Fill & Dramatic Hero Banner Cards in `styles.css`

**Files:**
- Modify: `src/main/resources/web/css/styles.css`

- [ ] **Step 1:** Enlarge `1. Tingkat Kesulitan` cards (`min-height: clamp(118px, 15vh, 156px)`, larger title & description).
- [ ] **Step 2:** Expand `.setup-hero-panel` (`flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column;`) and `.hero-grid` (`flex: 1 1 auto; min-height: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr));`).
- [ ] **Step 3:** Style `.hero-card` (`height: 100%;`) with bold left text (`clamp(1.18rem, 1.45vw, 1.65rem)`) and full-height right dramatic artwork (`width: 62%; height: 100%; object-fit: cover; object-position: center 15%;` with smooth left-fade CSS mask + subtle hover scale).
- [ ] **Step 4:** Enlarge `.setup-footer` buttons (`min-height: clamp(50px, 6.2vh, 62px)`, wider `min-width`) and verify `<= 980px` mobile overrides remain crisp and scrollable.

### Task 4: Build, Test & Multi-Viewport Verification

- [ ] **Step 1:** Run `mvn test package` (no `mvn clean`) and confirm all 31 JUnit tests pass.
- [ ] **Step 2:** Verify visually via headless Chrome CDP across `1920x1080`, `1440x900`, `1366x768`, `1280x720`, `2560x1080` ultrawide, and `390x844` mobile, confirming zero console errors, zero 404 image requests, all 4 hero switches, and clean proportions.
