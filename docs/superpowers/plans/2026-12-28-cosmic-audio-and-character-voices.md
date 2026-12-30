# Cosmic Audio, Combat SFX, Adaptive BGM & Per-Character Voice System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete, zero-dependency Web Audio + Web Speech audio engine for Pentastone featuring dynamic adaptive BGM per screen/boss phase, realistic zero-latency fighting SFX, per-character battle vocalizations, and distinct per-character voice acting during backstory cutscenes and character selection.

**Architecture:** Split audio into two focused ES6 modules under `src/main/resources/web/js/`: `audio.js` (`AudioManager` for Web Audio API graph, dynamics limiter, volume buses, procedural combat/UI SFX, formant battle vocal synthesis, and lookahead-scheduled adaptive BGM) and `voice.js` (`CharacterVoiceDirector` for per-hero & boss Web Speech API `speechSynthesis` personas, Indonesian voice selection, typewriter formant fallback, and BGM auto-ducking). Keep `combat.js` decoupled via event callbacks and connect everything cleanly through `main.js`, `ui.js`, `index.html`, and `styles.css`.

**Tech Stack:** Pure Vanilla HTML5, CSS3, ES6+ JS Modules (`type="module"`), Web Audio API, Web Speech API (`speechSynthesis`), Java 17 (`WebServer.java`), JUnit 5 + Maven.

**Spec:** User request ("Mau lanjut buat sistem audio, buat kan juga suara per karakter saat menceritakan backstory nya dan juga saat bertarung gunakan skills superpowers").

## Global Constraints

- Pure Vanilla HTML5, CSS3, ES6+ JS Modules (`type="module"`). Zero external npm packages, CDNs, or build bundlers.
- Never run `mvn clean` on this Windows/OneDrive workspace; always run `mvn test package`.
- Preserve all existing DOM IDs, screen transitions (`title`, `setup`, `cutscene`, `map`, `battle`, `info-modal`), Title Screen 3-button rule (no Backstory button on Title), and all 31 existing JUnit tests.
- Zero console errors, zero 404 network requests, and zero UI overlaps across Desktop (`1920x1080`, `1280x720`) and Mobile (`390x844`).

## Review Focus

1. **Browser Autoplay Policy Block:** Calling `AudioContext` before user gesture must never throw or leave BGM permanently silent; the first `pointerdown`/`keydown`/`click` unlocks and resumes the active screen's BGM automatically.
2. **Missing or Asynchronous `speechSynthesis` Voices:** Browsers often return an empty `getVoices()` array initially or run without OS TTS voices (e.g., headless/minimal Linux); `CharacterVoiceDirector` must listen to `voiceschanged`, never throw when `speechSynthesis` is undefined, and seamlessly play synthesized per-character formant resonance during typewriter reveal.
3. **Speech Bleed on Fast Cutscene Skip/Advance:** Rapidly pressing Space/Enter/Skip or leaving `#screen-cutscene` must immediately cancel active `speechSynthesis` utterances, reset BGM ducking to `1.0`, and clear the speaking waveform state.
4. **Audio Clipping / Spam During Multi-Hit Ultimates & Practice Mode:** Rapid hits (e.g., Assassin 4-hit Void Ambush, footsteps, rapid light combos) must pass through a `DynamicsCompressorNode` master limiter with per-SFX micro-throttling so audio stays crisp and never distorts.
5. **Mute Shortcut Interference & Mobile Layout:** Pressing `M` must NOT toggle mute while typing inside `#hero-name-input`, and audio buttons/mixer popover must stay fully inside viewport bounds without overlapping Title, Setup, Cutscene, Map, or Battle HUDs.

---

### Task 1: Core Web Audio Engine (`audio.js`) — Mixer, Procedural SFX, Battle Formant Voices & Adaptive BGM

**Files:**
- Create: `src/main/resources/web/js/audio.js`
- Modify: `src/main/java/com/pentastone/engine/WebServer.java` (add `.mp3`, `.wav`, `.ogg` MIME types)

**Interfaces:**
- Produces: `export class AudioManager` with:
  - `unlock(): boolean`
  - `getSettings(): { muted, master, bgm, sfx, voice, ttsEnabled }`
  - `setMuted(muted: boolean): void`, `toggleMute(): boolean`
  - `setVolume(channel: 'master'|'bgm'|'sfx'|'voice', value: number): void`
  - `setTtsEnabled(enabled: boolean): void`
  - `setDucking(active: boolean): void`
  - `playBgm(trackName: 'title'|'setup'|'cutscene'|'map'|'battle'|'boss'|'boss_phase2', realmId?: number): void`, `stopBgm(): void`
  - `playUi(type: 'click'|'hover'|'select'|'confirm'|'back'|'open'|'error'): void`
  - `playHeroSelectSignature(heroClass: string): void`
  - `playMove(type: 'step'|'jump'|'land'|'skid'|'dash', opts?: { heroClass?, isBoss?, impact? }): void`
  - `playAttackSwing(heroClass: string, attackType: 'light'|'heavy'|'special', opts?: { comboStep?, isBoss?, realmId?, unblockable? }): void`
  - `playHit(type: 'light'|'finisher'|'heavy'|'special'|'block'|'parry'|'ko', opts?: { unblockable? }): void`
  - `playUltimateEvent(heroClass: string, phase: 'start'|'charge'|'strike'|'impact'|'launch'|'land'): void`
  - `playFireball(): void`
  - `playPotion(type: 'hp'|'mp'): void`
  - `playBanner(type: 'boss_warning'|'phase2'|'stone'|'victory'|'defeat'|'level_up'): void`
  - `playBattleVoice(actor: { isPlayer, heroClass?, realmId?, isBoss?, isFinalBoss? }, cue: 'light'|'heavy'|'special'|'parry'|'hurt'|'ko'|'victory'|'enrage'): void`
  - `playTypewriterVoiceBlip(heroClass: string, isQuote: boolean): void`

- [ ] **Step 1: Add audio MIME types to `WebServer.java`**
  Update `detectContentType(String path)` to recognize `.mp3` (`audio/mpeg`), `.wav` (`audio/wav`), and `.ogg` (`audio/ogg`).
- [ ] **Step 2: Implement `AudioManager` in `src/main/resources/web/js/audio.js`**
  - Implement safe `AudioContext` lazy creation, `DynamicsCompressorNode` master limiter, separate `bgmGain`, `sfxGain`, `voiceGain`, and `bgmDuckGain`, plus `localStorage` persistence (`pentastone_audio_prefs`).
  - Implement shared noise buffer caching (white/pink/brown noise generated once on init) for zero-GC-pressure combat impacts and swooshes.
  - Implement procedural combat SFX with per-hero weapon timbres, unblockable warning chime, cosmic parry clang, ultimate sound sequences, and micro-throttling (`lastPlayedAt` map) to prevent overlap distortion.
  - Implement formant-filtered battle vocal synthesis (`F1/F2/F3` bandpass filters + glottal sawtooth/pulse + breath noise) with distinct pitch/timbre profiles for `WARRIOR`, `MAGE`, `ASSASSIN`, `PALADIN`, and Planet 1–6 enemies/bosses.
  - Implement lookahead-scheduled (`setInterval` 80ms tick, 180ms schedule horizon) adaptive BGM sequencer with 7 distinct themes (`title`, `setup`, `cutscene`, `map`, `battle`, `boss`, `boss_phase2`) and subtle realm harmonic tinting.
- [ ] **Step 3: Syntax check**
  Run: `node --check src/main/resources/web/js/audio.js`
  Expected: exit 0.

---

### Task 2: Per-Character Backstory & Battle Voice Director (`voice.js`)

**Files:**
- Create: `src/main/resources/web/js/voice.js`

**Interfaces:**
- Consumes: `AudioManager` (`setDucking`, `playBattleVoice`, `playTypewriterVoiceBlip`, `getSettings`)
- Produces: `export class CharacterVoiceDirector` with:
  - `constructor(audioManager)`
  - `onSpeakingChange: ((isSpeaking: boolean, speakerId: string|null) => void) | null`
  - `speakBackstoryScene(heroClass: string, sceneIndex: number, text: string, opts?: { isQuote?: boolean, heroName?: string }): void`
  - `speakHeroSelect(heroClass: string, heroName?: string): void`
  - `speakBattleCallout(heroClass: string, cue: 'special'|'meteor'|'parry'|'victory'|'ko'): void`
  - `speakBossLine(realmId: number, text: string, isFinalBoss?: boolean): void`
  - `stop(): void`
  - `isSpeaking(): boolean`

- [ ] **Step 1: Implement `CharacterVoiceDirector` in `src/main/resources/web/js/voice.js`**
  - Define distinct Indonesian vocal personas (`HERO_VOICE_PROFILES` & `BOSS_VOICE_PROFILES`):
    - `WARRIOR`: deep resolute baritone (`pitch: 0.78`, `rate: 0.94`, `gender: 'male'`, select line: *"Pedang Aether siap membelah kegelapan."*, ult callout: *"Aether Titan!"*)
    - `MAGE`: calm ethereal arcane voice (`pitch: 1.18`, `rate: 0.96`, `gender: 'female'`, select line: *"Aliran waktu berada dalam genggamanku."*, ult callout: *"Chrono Nova!"* / *"Chrono Meteor!"*)
    - `ASSASSIN`: cold sharp shadow cadence (`pitch: 0.68`, `rate: 1.06`, `gender: 'male'`, select line: *"Bayangan tak pernah meleset."*, ult callout: *"Void Ambush!"*)
    - `PALADIN`: noble radiant knightly voice (`pitch: 0.90`, `rate: 0.92`, `gender: 'male'`, select line: *"Cahaya matahari adalah perisaiku."*, ult callout: *"Solar Judgment!"*)
    - `NARRATOR`: warm dramatic storyteller (`pitch: 0.88`, `rate: 0.93`) for non-quoted backstory exposition, switching cleanly to the hero's own persona on quoted scenes (or coloring narration subtly with the hero's voice so each character tells their own backstory!).
    - **User requirement emphasis:** Make each character themselves narrate their backstory in their own distinct character voice across all 3 scenes (Scene 1–2 calm reflective storytelling pace in character voice, Scene 3 heightened passionate oath pitch/energy), plus distinct boss voice for Oblivion Sovereign!
  - Implement smart voice selection preferring `id-ID` / `id` voices (matching gender hints across Windows Microsoft Ardi/Gadis & Chrome Google Bahasa Indonesia), with graceful fallback to any available voice or pure Web Audio formant resonance if TTS is disabled/unavailable.
  - Wire `onstart` / `onend` / `onerror` with safety timeout fallback so `audio.setDucking(false)` and `onSpeakingChange(false, null)` ALWAYS recover even if a browser drops the `onend` event.
  - Add per-callout cooldowns (`>= 2200ms`) so combat TTS callouts never spam or collide.
- [ ] **Step 2: Syntax check**
  Run: `node --check src/main/resources/web/js/voice.js`
  Expected: exit 0.

---

### Task 3: Audio Mixer UI & Cutscene Voice Controls (`index.html`, `styles.css`, `ui.js`)

**Files:**
- Modify: `src/main/resources/web/index.html`
- Modify: `src/main/resources/web/css/styles.css`
- Modify: `src/main/resources/web/js/ui.js`

**Interfaces:**
- Consumes: `AudioManager`, `CharacterVoiceDirector`
- Produces:
  - Synced audio buttons: `#btn-audio-title`, `#btn-audio-setup`, `#btn-audio-cutscene`, `#btn-audio-map`, `#btn-audio-battle`
  - Shared floating mixer panel: `#audio-mixer-popover` (mute toggle, Master/BGM/SFX/Voice range sliders, TTS Narration toggle)
  - Cutscene voice controls: `#cutscene-voice-wave` (5-bar live equalizer) & `#btn-cutscene-replay-voice`

- [ ] **Step 1: Add audio toggle buttons, cutscene voice visualizer/replay button, and shared `#audio-mixer-popover` to `index.html`**
  - Keep Title Screen CTA area strictly 3 buttons (`MULAI PETUALANGAN`, `PANDUAN & KONTROL`, `KELUAR GAME`); place `#btn-audio-title` discreetly in the top-right corner.
  - Place `#btn-audio-setup` cleanly inside `.setup-topbar` right alongside `.setup-name-dock`.
  - Place `#btn-audio-cutscene` at top-left of `#screen-cutscene`, and add `#cutscene-voice-wave` + `#btn-cutscene-replay-voice` inside `.cutscene-meta` / `.cutscene-actions`.
  - Place `#btn-audio-map` in `.hud-actions` and `#btn-audio-battle` in `.battle-top-controls`.
- [ ] **Step 2: Add cosmic glassmorphism styles in `styles.css`**
  - Style `.audio-btn-pill`, `.audio-mixer-popover`, sliders, muted state indicator, `.voice-wave` bars animation (`prefers-reduced-motion` safe), and responsive mobile sizing so zero overlap occurs at `1920x1080`, `1280x720`, and `390x844`.
- [ ] **Step 3: Upgrade `UIManager` in `src/main/resources/web/js/ui.js`**
  - Accept `(assets, audio = null, voice = null)` in constructor.
  - In `showScreen(name)`: cancel any active cutscene voice when leaving `cutscene` and switch BGM (`title`, `setup`, `cutscene`, `map`).
  - In `playIntroCutscene()`: speak each scene via `voice.speakBackstoryScene(heroClassId, idx, sc.text, ...)`, emit gentle `audio.playTypewriterVoiceBlip()` during typewriter when TTS is off/unavailable, wire `#btn-cutscene-replay-voice`, animate `#cutscene-voice-wave` while speaking, and call `voice.stop()` immediately on scene advance, skip, or finish.
  - Play subtle UI click/select SFX on difficulty/hero selection and `voice.speakHeroSelect(heroId)` when user actively clicks a hero card.

---

### Task 4: Wire Combat, Movement, Ultimate & Boss Audio Hooks (`combat.js`, `main.js`, `ai.js`, ultimates)

**Files:**
- Modify: `src/main/resources/web/js/combat.js`
- Modify: `src/main/resources/web/js/main.js`
- Modify: `src/main/resources/web/js/ai.js`
- Modify: `src/main/resources/web/js/warrior_ultimate.js`
- Modify: `src/main/resources/web/js/mage_meteor.js`
- Modify: `src/main/resources/web/js/assassin_ultimate.js`
- Modify: `src/main/resources/web/js/paladin_ultimate.js`

- [ ] **Step 1: Add audio callback hooks to `CombatSystem` (`combat.js`)**
  - Add optional `onFireball`, `onParry`, `onBlock`, `onHit`, `onKo` callbacks invoked cleanly at each exact combat resolution point (no audio imports inside `combat.js`).
- [ ] **Step 2: Add optional `onAttackStart` / `onDash` hooks to `EnemyAI` (`ai.js`)**
  - Invoke callbacks when an enemy starts a light/heavy/special attack (including `unblockable` flag) or dashes, so enemies emit elemental weapon swings, unblockable warning chimes, and vocal battle cries!
- [ ] **Step 3: Add optional `onEvent` audio cue hooks to the 4 ultimate modules**
  - `warrior_ultimate.js` (`start`, `impact`)
  - `mage_meteor.js` (`start`, `fall`, `impact`)
  - `assassin_ultimate.js` (`start`, `strike`)
  - `paladin_ultimate.js` (`start`, `charge`, `launch`, `land`)
- [ ] **Step 4: Wire `AudioManager` + `CharacterVoiceDirector` + Audio Mixer Popover in `main.js`**
  - Instantiate `this.audio = new AudioManager()`, `this.voice = new CharacterVoiceDirector(this.audio)`, pass into `new UIManager(this.assets, this.audio, this.voice)`.
  - Unlock audio on first user gesture (`pointerdown`, `keydown`, `touchstart`).
  - Bind all 5 audio toggle buttons, mixer sliders, TTS checkbox, outside-click close, and keyboard `M` mute toggle (ignoring `<input>` focus).
  - Wire player attacks, dash, jump, footsteps, skid, landing, potions, fireball, 4 hero ultimates, combat hits/blocks/parries/KO, boss warning/Phase 2 enrage (switching BGM to `boss` / `boss_phase2` + Oblivion Sovereign voice line), Cosmic Stone acquired fanfare, Victory, and Game Over.
  - Ensure `stopBattleLoop()` / `exitBattleToMap()` stop active battle callouts cleanly and restore Map/Setup BGM.

---

### Task 5: Automated Tests, Build Verification & Live Browser QA

**Files:**
- Create: scratch Node unit test verifying Review Focus edge cases (`AudioManager` & `CharacterVoiceDirector`)
- Modify: `src/test/java/com/pentastone/WebServerTest.java` (add assertion verifying `/js/audio.js` and `/js/voice.js` serve HTTP 200)

- [ ] **Step 1: Run JS syntax checks across all non-vendor JS modules**
  Run: `Get-ChildItem "src/main/resources/web/js/*.js" -Exclude "planet_map_vendor*" | ForEach-Object { node --check $_.FullName }`
  Expected: exit 0 for every file.
- [ ] **Step 2: Run unit test covering Review Focus cases**
  Verify autoplay unlock, missing `speechSynthesis` fallback, rapid cutscene cancel restoring BGM ducking, mixer volume/mute persistence, and hit throttling.
- [ ] **Step 3: Run `mvn test package`**
  Run: `mvn test package` (NO `mvn clean`)
  Expected: BUILD SUCCESS, all JUnit tests pass (32/32).
- [ ] **Step 4: Live Browser QA (Desktop `1280x720` & Mobile `390x844`)**
  Start packaged JAR on temporary test port, open in headless/live Chrome, verify:
  - Zero console errors, zero 404 requests.
  - Title Screen still has strictly 3 main action buttons + clean top-right Audio button.
  - Setup Screen clicking all 4 heroes updates showcase & triggers audio/voice hooks with zero overlap.
  - Cutscene Screen displays `#cutscene-voice-wave`, `#btn-cutscene-replay-voice`, `#btn-audio-cutscene`, and advancing/skipping cleanly cancels speech.
  - Audio Mixer Popover opens, adjusts sliders/mute/TTS, and closes cleanly.
  - Map & Battle Screens display Audio button with zero HUD overlap (including Timer `99` and `Nova (Lv.1)` vs `TITAN READY`).
  - Stop temporary server cleanly.
