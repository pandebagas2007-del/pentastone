# Void Assassin Voice System & Exact Intonation Mastering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Master the user's exact Void Assassin reference voice clip (`"I won't just end you. I'll end your whole world."`) and synthesize/master matching dark gravelly voice clips for Void Assassin's verbatim in-game lines, integrated through a zero-dependency Web Audio `VoiceAudioEngine` with full backend MIME testing and browser verification.

**Architecture:** Use Priority 1 Direct Reference Mastering on `src/main/tmp_voice_ref/void_assassin_ref.wav` (`4.26s`, 48kHz PCM) to produce `src/main/resources/web/audio/void_assassin/ultimate_line.mp3` (and `.wav` backup) preserving 100% of the exact delivery and intonation. Synthesize verbatim Indonesian lines (`select.mp3`, `cutscene_1.mp3`, `cutscene_2.mp3`, `cutscene_3.mp3`, `victory.mp3`, `ko.mp3`) via `edge-tts` (`id-ID-ArdiNeural`) and process them through a custom FFmpeg Dark Void Assassin DSP mastering chain (pitch/formant drop, parallel vocal-fry grit layer, EQ sculpting, compression, dark hall reverb, `-14 LUFS` loudness normalization). Expose `VoiceAudioEngine` inside `src/main/resources/web/js/audio.js` routed into `AudioManager`'s Master Bus, and prioritize pre-rendered clips inside `CharacterVoiceDirector` (`voice.js`) while keeping all other heroes and existing BGM/SFX intact.

**Tech Stack:** Python 3.13 (`edge-tts`, `imageio-ffmpeg`), FFmpeg DSP, Java 17 (`WebServer.java`), JUnit 5, Vanilla ES6 Web Audio API (`audio.js`, `voice.js`, `ui.js`, `main.js`).

**Spec:** User Master Prompt — Void Assassin Voice System & Exact Intonation Synthesis (Pentastone).

## Global Constraints

- **Verbatim Text Preservation:** Never change, shorten, or translate `"I won't just end you. I'll end your whole world."` or any existing Void Assassin strings in `HeroClass.java` and `ui.js` (`INTRO_STORIES.ASSASSIN`).
- Pure Vanilla HTML5/CSS3/ES6 JS on the frontend; zero npm packages or bundlers.
- Never run `mvn clean` on Windows/OneDrive — always run `mvn test package`.
- Do not break existing BGM, combat SFX, 31+ JUnit tests, or other heroes (`WARRIOR`, `MAGE`, `PALADIN`).

## Review Focus

1. **Exact Reference Intonation Preservation:** `ultimate_line.mp3` must preserve the exact two-beat menacing delivery (`I won't just end YOU.` -> 0.45s tense pause -> `I'll end your WHOLE WORLD!`) from `void_assassin_ref.wav` with zero clipping (`<= -1.0 dBTP`) and clean loudness (`~-14 LUFS`).
2. **Single Active Voice Channel & Zero Overlap:** Triggering Ultimate, Hero Select, or Cutscene Next rapidly must immediately stop any currently playing `AudioBufferSourceNode` and clear its `onended` handler so two voice lines never play simultaneously.
3. **Autoplay Unlock & Missing-File Resilience:** Attempting `playVoice()` before gesture unlock or for an uncached/missing clip must never throw, hang battle entry, or leave BGM permanently ducked.
4. **Clean Cutscene & Battle Lifecycle Cleanup:** Skipping cutscene, fleeing battle, or returning to Title/Setup must stop active `VoiceAudioEngine` playback immediately and restore BGM gain to `1.0`.
5. **Non-Overlapping UI Controls:** Adding the Setup Showcase voice replay/test button (`#btn-showcase-voice-preview`) must stay crisp and inside bounds on Desktop (`1280x720`, `1920x1080`) and Mobile (`390x844`), and Battle `#btn-audio-battle` must remain clear of the timer and HUD bars.

---

### Task 1: Voice Asset Generation & FFmpeg Dark Void Assassin DSP Mastering

**Files:**
- Input Reference: `src/main/tmp_voice_ref/void_assassin_ref.wav`
- Create: `src/main/resources/web/audio/void_assassin/ultimate_line.mp3`
- Create: `src/main/resources/web/audio/void_assassin/select.mp3`
- Create: `src/main/resources/web/audio/void_assassin/cutscene_1.mp3`
- Create: `src/main/resources/web/audio/void_assassin/cutscene_2.mp3`
- Create: `src/main/resources/web/audio/void_assassin/cutscene_3.mp3`
- Create: `src/main/resources/web/audio/void_assassin/victory.mp3`
- Create: `src/main/resources/web/audio/void_assassin/ko.mp3`
- Scratch Script: `<artifactDir>/scratch/generate_void_assassin_voices.py`

- [ ] **Step 1: Master `void_assassin_ref.wav` -> `ultimate_line.mp3`**
  Preserve 100% exact delivery/intonation; apply clean high-pass (`55Hz`), EQ (`+3dB @ 110Hz`, `-2dB @ 320Hz`, `+3dB @ 2.6kHz`), gentle dynamic compression, subtle dark void hall reflection (`aecho`), and `loudnorm=I=-14:TP=-1.5:LRA=9`, exporting high-bitrate `192k` MP3.
- [ ] **Step 2: Synthesize & master Void Assassin's verbatim Indonesian clips**
  Use `edge-tts` (`id-ID-ArdiNeural`, deep paced rate/pitch) for verbatim `HeroClass.ASSASSIN.motivation` (`select.mp3`), `INTRO_STORIES.ASSASSIN[0..2]` (`cutscene_1..3.mp3`), `victory.mp3`, and `ko.mp3`. Process through FFmpeg Dark Void Assassin Gravelly DSP chain (formant/pitch drop, parallel `800–3200Hz` soft-clipped grit blend, EQ sculpting, compression, dark hall echo, `-14 LUFS` normalization).
- [ ] **Step 3: Auditory & file integrity check**
  Verify all 7 MP3 files are non-empty, check durations & peak levels via FFmpeg `volumedetect`, and listen to `ultimate_line.mp3` + `select.mp3` via `read_file` to confirm zero distortion and faithful tone.

---

### Task 2: `VoiceAudioEngine` & `CharacterVoiceDirector` Integration (`audio.js`, `voice.js`)

**Files:**
- Modify: `src/main/resources/web/js/audio.js`
- Modify: `src/main/resources/web/js/voice.js`

**Interfaces:**
- Produces in `audio.js`: `export class VoiceAudioEngine` with:
  - `constructor(audioManager = null)`
  - `unlock(): boolean`
  - `preloadHeroClips(heroClass: string): Promise<void>`
  - `hasClip(heroClass: string, cueName: string): boolean`
  - `playVoice(heroClass: string, cueName: string, options?: { force?: boolean, cooldownMs?: number, onStart?: Function, onEnd?: Function }): Promise<boolean>`
  - `stopVoice(): void`
  - `setMuted(muted: boolean): void`
  - `isMuted(): boolean`
  - `isPlaying(): boolean`
- Consumed by `voice.js`: `CharacterVoiceDirector(audioManager, voiceEngine)` checks `voiceEngine.hasClip(heroClass, cueName)` first for backstory scenes (`cutscene_1..3`), hero select (`select` / `ultimate_line`), ultimate (`ultimate_line`), victory (`victory`), and KO (`ko`), seamlessly falling back to Web Speech / Formant synth for other heroes or missing clips.

- [ ] **Step 1: Implement `VoiceAudioEngine` in `src/main/resources/web/js/audio.js`**
  Route decoded `AudioBuffer` clips (with `HTMLAudioElement` fallback if `decodeAudioData` fails) through `AudioManager.voiceGain` + subtle Web Audio stereo void reflection send, enforce single active voice channel with monotonic play token, and respect mute/volume/localStorage state.
- [ ] **Step 2: Wire `VoiceAudioEngine` into `CharacterVoiceDirector` in `src/main/resources/web/js/voice.js`**
  Prefer real pre-rendered clips for `ASSASSIN` across `speakBackstoryScene`, `speakHeroSelect`, `speakBattleCallout`, and add `speakVoiceCue(heroClass, cueName, opts)` for direct signature preview/boss-entry triggers.

---

### Task 3: Wire Void Assassin Triggers, Showcase Preview Button & Backend JUnit Test

**Files:**
- Modify: `src/main/resources/web/js/ui.js`
- Modify: `src/main/resources/web/js/main.js`
- Modify: `src/main/resources/web/css/styles.css`
- Modify: `src/test/java/com/pentastone/WebServerTest.java`

- [ ] **Step 1: Add Hero Showcase Voice Preview Button (`#btn-showcase-voice-preview`) in `ui.js` & `styles.css`**
  Render a sleek compact speaker/preview pill inside `#hero-showcase` so clicking it plays Void Assassin's signature `"I won't just end you. I'll end your whole world."` (`ultimate_line`) when `ASSASSIN` is selected (or the active hero's signature line for other heroes), without overlapping the hero art or stat bars.
- [ ] **Step 2: Wire Void Assassin triggers in `main.js`**
  - Preload `ASSASSIN` voice clips non-blockingly during init.
  - On `ASSASSIN` Special / Ultimate (`L` -> `assassin_ultimate.js`): play `ultimate_line` (`"I won't just end you. I'll end your whole world."`).
  - On `ASSASSIN` entering Final Boss Stage 3 vs Oblivion Sovereign: play `ultimate_line` cleanly during the pre-battle confrontation.
  - Ensure `stopVoice()` fires cleanly on Flee Battle, Skip Cutscene, and returning to Title/Setup.
- [ ] **Step 3: Add JUnit audio asset MIME test in `WebServerTest.java`**
  Verify `/audio/void_assassin/ultimate_line.mp3` (plus `select.mp3`, `cutscene_1.mp3`, `cutscene_2.mp3`, `cutscene_3.mp3`) return HTTP `200` with `Content-Type: audio/mpeg` and non-empty bytes.

---

### Task 4: Full Verification (`superpowers:verification-before-completion`)

- [ ] **Step 1: Verify JS syntax (`node --check`) on all 16 non-vendor JS files**
- [ ] **Step 2: Run updated Node unit tests covering `VoiceAudioEngine` single-channel interrupt, fallback, and `ASSASSIN` cue routing**
- [ ] **Step 3: Run `mvn test package` (NO `mvn clean`) and verify 100% JUnit tests pass (33/33)**
- [ ] **Step 4: Start packaged JAR and run headless Chrome verification confirming HTTP 200 `audio/mpeg`, zero console errors, Showcase voice preview button rendering cleanly, and Void Assassin Cutscene + Ultimate battle playback**
