/**
 * Pentastone Cosmic Audio Engine (Pure Web Audio API, zero external dependencies).
 * Menangani:
 * - Master limiter + mixer terpisah (Master, BGM, SFX, Voice) + localStorage persistence
 * - Auto-unlock saat interaksi pertama & BGM auto-ducking saat karakter berbicara
 * - Procedural Combat & UI SFX (langkah, lompat, dash, tebasan per hero, parry, ultimate, potion)
 * - Formant Vocal Synthesizer 0ms untuk suara bertarung per karakter & musuh/bos
 * - Adaptive Procedural BGM Sequencer (title, setup, cutscene, map, battle, boss, boss_phase2)
 */

const STORAGE_KEY = 'pentastone_audio_prefs_v1';

const DEFAULT_PREFS = {
    muted: false,
    master: 0.85,
    bgm: 0.45,
    sfx: 0.82,
    voice: 0.90,
    ttsEnabled: true
};

// Profil vokal formant untuk 4 Hero (suara bertarung & resonansi backstory)
const HERO_VOCAL_PROFILES = {
    WARRIOR: {
        f0: 132,
        f0Range: 34,
        wave: 'sawtooth',
        breath: 0.22,
        timbre: 'brass',
        vowels: {
            light: [700, 1220, 2550],
            heavy: [780, 1100, 2400],
            special: [640, 1050, 2600],
            hurt: [540, 980, 2300],
            ko: [460, 880, 2100],
            parry: [520, 1450, 2650],
            victory: [660, 1280, 2700],
            blip: [520, 1180, 2450]
        },
        signatureNotes: [220, 277.18, 329.63, 440]
    },
    MAGE: {
        f0: 278,
        f0Range: 52,
        wave: 'triangle',
        breath: 0.14,
        timbre: 'crystal',
        vowels: {
            light: [420, 2150, 2950],
            heavy: [580, 1920, 2850],
            special: [500, 2050, 3100],
            hurt: [650, 1780, 2700],
            ko: [480, 1450, 2400],
            parry: [390, 2250, 3050],
            victory: [560, 2100, 3150],
            blip: [450, 1980, 2900]
        },
        signatureNotes: [329.63, 493.88, 659.25, 783.99]
    },
    ASSASSIN: {
        f0: 178,
        f0Range: 26,
        wave: 'sawtooth',
        breath: 0.42,
        timbre: 'shadow',
        vowels: {
            light: [360, 1820, 2750],
            heavy: [480, 1650, 2600],
            special: [390, 1950, 2900],
            hurt: [510, 1320, 2350],
            ko: [380, 960, 2050],
            parry: [340, 1980, 2850],
            victory: [440, 1720, 2650],
            blip: [390, 1680, 2550]
        },
        signatureNotes: [233.08, 277.18, 349.23, 466.16]
    },
    PALADIN: {
        f0: 152,
        f0Range: 38,
        wave: 'sawtooth',
        breath: 0.16,
        timbre: 'radiant',
        vowels: {
            light: [620, 1380, 2650],
            heavy: [720, 1240, 2550],
            special: [680, 1420, 2850],
            hurt: [520, 1080, 2350],
            ko: [430, 920, 2150],
            parry: [560, 1520, 2800],
            victory: [650, 1480, 2900],
            blip: [560, 1340, 2600]
        },
        signatureNotes: [261.63, 329.63, 392.0, 523.25]
    }
};

// Profil vokal monster / boss Planet 1–6
const ENEMY_VOCAL_PROFILES = {
    1: { f0: 82, wave: 'sawtooth', breath: 0.35, modHz: 24, formantShift: 0.78 },  // Lava Titan / Magma Goblin
    2: { f0: 235, wave: 'triangle', breath: 0.28, modHz: 68, formantShift: 1.25 }, // Crystal / Ice Rift
    3: { f0: 148, wave: 'sawtooth', breath: 0.25, modHz: 18, formantShift: 0.95 }, // Emerald Mirage
    4: { f0: 190, wave: 'square', breath: 0.12, modHz: 92, formantShift: 1.12 },   // Clockwork Automaton
    5: { f0: 260, wave: 'sine', breath: 0.18, modHz: 12, formantShift: 1.18 },     // Astral Psychic
    6: { f0: 62, wave: 'sawtooth', breath: 0.32, modHz: 34, formantShift: 0.68 }   // Oblivion Sovereign
};

// Skala & aransemen BGM adaptif
const BGM_THEMES = {
    title: {
        bpm: 84,
        stepsPerBeat: 2,
        length: 16,
        padRoot: [146.83, 146.83, 116.54, 130.81], // Dm - Dm - Bb - C
        arp: [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 349.23,
              233.08, 293.66, 349.23, 440.0, 261.63, 329.63, 392.0, 523.25],
        bass: [73.42, 0, 0, 0, 73.42, 0, 0, 0, 58.27, 0, 0, 0, 65.41, 0, 0, 0],
        lead: [0, 0, 587.33, 0, 659.25, 0, 523.25, 0, 0, 0, 466.16, 0, 523.25, 0, 440.0, 0],
        drums: false,
        padGain: 0.12,
        arpGain: 0.06,
        leadGain: 0.055,
        bassGain: 0.13
    },
    setup: {
        bpm: 96,
        stepsPerBeat: 2,
        length: 16,
        padRoot: [146.83, 130.81, 116.54, 164.81], // Dm - C - Bb - E/A
        arp: [293.66, 440.0, 349.23, 523.25, 261.63, 392.0, 329.63, 493.88,
              233.08, 349.23, 293.66, 440.0, 220.0, 329.63, 440.0, 554.37],
        bass: [73.42, 0, 73.42, 0, 65.41, 0, 65.41, 0, 58.27, 0, 58.27, 0, 55.0, 0, 82.41, 0],
        lead: [0, 0, 0, 440.0, 0, 0, 392.0, 0, 0, 0, 349.23, 0, 329.63, 0, 0, 0],
        drums: false,
        padGain: 0.10,
        arpGain: 0.065,
        leadGain: 0.04,
        bassGain: 0.14
    },
    cutscene: {
        bpm: 72,
        stepsPerBeat: 2,
        length: 16,
        padRoot: [130.81, 110.0, 87.31, 98.0], // Cm/Am emotional space
        arp: [261.63, 0, 392.0, 0, 220.0, 0, 329.63, 0, 174.61, 0, 261.63, 0, 196.0, 0, 293.66, 0],
        bass: [65.41, 0, 0, 0, 55.0, 0, 0, 0, 43.65, 0, 0, 0, 49.0, 0, 0, 0],
        lead: [523.25, 0, 0, 0, 493.88, 0, 440.0, 0, 392.0, 0, 0, 0, 329.63, 0, 0, 0],
        drums: false,
        padGain: 0.13,
        arpGain: 0.045,
        leadGain: 0.05,
        bassGain: 0.11
    },
    map: {
        bpm: 92,
        stepsPerBeat: 2,
        length: 32,
        // 32-step epic cosmic exploration soundtrack: Em -> D -> Cmaj7 -> Bm7 -> Am -> C -> D -> Em
        padRoot: [164.81, 146.83, 130.81, 123.47, 110.0, 130.81, 146.83, 164.81],
        arp: [
            329.63, 493.88, 659.25, 783.99, 293.66, 440.0, 587.33, 739.99,
            261.63, 392.0, 523.25, 659.25, 246.94, 369.99, 493.88, 587.33,
            220.0, 329.63, 440.0, 523.25, 261.63, 392.0, 523.25, 659.25,
            293.66, 440.0, 587.33, 739.99, 329.63, 493.88, 659.25, 987.77
        ],
        bass: [
            82.41, 0, 82.41, 0, 73.42, 0, 73.42, 0,
            65.41, 0, 65.41, 0, 61.74, 0, 61.74, 0,
            55.0, 0, 55.0, 0, 65.41, 0, 65.41, 0,
            73.42, 0, 73.42, 82.41, 82.41, 0, 73.42, 0
        ],
        lead: [
            0, 659.25, 0, 783.99, 739.99, 0, 587.33, 0,
            523.25, 0, 659.25, 0, 587.33, 0, 493.88, 0,
            440.0, 0, 523.25, 0, 659.25, 0, 587.33, 0,
            739.99, 0, 880.0, 0, 987.77, 0, 783.99, 0
        ],
        chime: [
            1318.5, 0, 0, 0, 0, 0, 1174.66, 0,
            1046.5, 0, 0, 0, 0, 0, 987.77, 0,
            880.0, 0, 0, 0, 1046.5, 0, 0, 0,
            1174.66, 0, 0, 0, 1318.5, 0, 0, 0
        ],
        drums: false,
        padGain: 0.17,
        arpGain: 0.095,
        leadGain: 0.09,
        bassGain: 0.18,
        chimeGain: 0.055
    },
    battle: {
        bpm: 132,
        stepsPerBeat: 4,
        length: 16,
        padRoot: [146.83, 146.83, 116.54, 130.81],
        arp: [293.66, 349.23, 440.0, 349.23, 293.66, 440.0, 523.25, 440.0,
              233.08, 293.66, 349.23, 293.66, 261.63, 329.63, 392.0, 440.0],
        bass: [73.42, 0, 73.42, 73.42, 0, 73.42, 87.31, 0, 58.27, 0, 58.27, 58.27, 65.41, 0, 73.42, 82.41],
        lead: [587.33, 0, 0, 523.25, 587.33, 0, 659.25, 0, 698.46, 0, 659.25, 587.33, 523.25, 0, 440.0, 0],
        drums: true,
        drumIntensity: 0.85,
        padGain: 0.085,
        arpGain: 0.055,
        leadGain: 0.075,
        bassGain: 0.18
    },
    boss: {
        bpm: 144,
        stepsPerBeat: 4,
        length: 16,
        padRoot: [138.59, 130.81, 116.54, 123.47], // Dark Phrygian tension
        arp: [277.18, 329.63, 415.30, 554.37, 261.63, 329.63, 392.0, 523.25,
              233.08, 277.18, 349.23, 466.16, 246.94, 311.13, 369.99, 493.88],
        bass: [69.30, 69.30, 0, 69.30, 65.41, 0, 65.41, 69.30, 58.27, 58.27, 0, 58.27, 61.74, 0, 65.41, 69.30],
        lead: [554.37, 0, 587.33, 554.37, 493.88, 0, 415.30, 0, 466.16, 0, 554.37, 0, 622.25, 554.37, 493.88, 0],
        drums: true,
        drumIntensity: 1.0,
        padGain: 0.095,
        arpGain: 0.06,
        leadGain: 0.088,
        bassGain: 0.21
    },
    boss_phase2: {
        bpm: 156,
        stepsPerBeat: 4,
        length: 16,
        padRoot: [130.81, 138.59, 116.54, 155.56],
        arp: [523.25, 622.25, 783.99, 622.25, 554.37, 659.25, 830.61, 659.25,
              466.16, 554.37, 698.46, 554.37, 622.25, 739.99, 932.33, 783.99],
        bass: [65.41, 65.41, 65.41, 0, 69.30, 69.30, 0, 69.30, 58.27, 58.27, 58.27, 0, 77.78, 73.42, 69.30, 65.41],
        lead: [622.25, 0, 698.46, 783.99, 830.61, 0, 783.99, 698.46, 622.25, 554.37, 622.25, 0, 932.33, 0, 830.61, 783.99],
        drums: true,
        drumIntensity: 1.15,
        padGain: 0.105,
        arpGain: 0.068,
        leadGain: 0.098,
        bassGain: 0.23
    }
};

// Faktor transpos kecil per planet agar musik pertarungan terasa unik tiap realm
const REALM_PITCH_FACTORS = {
    1: 1.00,
    2: 1.06,
    3: 0.94,
    4: 1.12,
    5: 1.18,
    6: 0.89
};

// File BGM MP3 kustom (loop terus menerus sampai berhenti saat transisi / KO)
export const CUSTOM_BGM_FILES = {
    map: '/audio/game/sound_galaxy.mp3',
    battle: '/audio/game/sound_ingame.mp3',
    boss: '/audio/game/sound_ingame.mp3',
    boss_phase2: '/audio/game/sound_ingame.mp3'
};

export const PLANET_ENTER_SFX_URL = '/audio/game/masuk_planet.mp3';

export class AudioManager {
    constructor() {
        this.prefs = this._loadPrefs();
        this.ctx = null;
        this.compressor = null;
        this.masterGain = null;
        this.bgmGain = null;
        this.bgmDuckGain = null;
        this.sfxGain = null;
        this.voiceGain = null;
        this.noiseBuffer = null;

        this.unlocked = false;
        this.ducking = false;
        this.currentTrack = null;
        this.currentRealmId = 1;
        this.bgmTimerId = null;
        this.bgmStep = 0;
        this.bgmNextTime = 0;

        // Custom MP3 looping BGM + one-shot transition audio cache & active handles
        this.audioRawBytes = new Map();
        this.audioFetchPromises = new Map();
        this.audioBuffers = new Map();
        this.bgmFileUrl = null;
        this.bgmFileToken = 0;
        this.bgmFileSource = null;
        this.bgmFileGain = null;
        this.bgmFileElement = null;
        this.transitionToken = 0;
        this.transitionSource = null;
        this.transitionElement = null;

        this.lastPlayedAt = new Map();
        this.listeners = new Set();
    }

    _loadPrefs() {
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    return {
                        muted: Boolean(parsed.muted),
                        master: this._clamp01(parsed.master, DEFAULT_PREFS.master),
                        bgm: this._clamp01(parsed.bgm, DEFAULT_PREFS.bgm),
                        sfx: this._clamp01(parsed.sfx, DEFAULT_PREFS.sfx),
                        voice: this._clamp01(parsed.voice, DEFAULT_PREFS.voice),
                        ttsEnabled: parsed.ttsEnabled !== undefined ? Boolean(parsed.ttsEnabled) : DEFAULT_PREFS.ttsEnabled
                    };
                }
            }
        } catch (_) {
            // Ignore restricted storage environments.
        }
        return { ...DEFAULT_PREFS };
    }

    _savePrefs() {
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
            }
        } catch (_) {
            // Ignore restricted storage environments.
        }
    }

    _clamp01(value, fallback) {
        const num = Number(value);
        if (!Number.isFinite(num)) return fallback;
        return Math.max(0, Math.min(1, num));
    }

    subscribe(listener) {
        if (typeof listener === 'function') {
            this.listeners.add(listener);
        }
        return () => this.listeners.delete(listener);
    }

    _notify() {
        const snapshot = this.getSettings();
        for (const fn of this.listeners) {
            try { fn(snapshot); } catch (_) { /* noop */ }
        }
    }

    getSettings() {
        return { ...this.prefs };
    }

    _ensureContext() {
        if (this.ctx) return this.ctx;
        const AudioCtx = (typeof window !== 'undefined')
            ? (window.AudioContext || window.webkitAudioContext)
            : (typeof globalThis !== 'undefined' ? (globalThis.AudioContext || globalThis.webkitAudioContext) : null);
        if (!AudioCtx) return null;

        try {
            this.ctx = new AudioCtx();
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -14;
            this.compressor.knee.value = 18;
            this.compressor.ratio.value = 6;
            this.compressor.attack.value = 0.004;
            this.compressor.release.value = 0.16;

            this.masterGain = this.ctx.createGain();
            this.bgmGain = this.ctx.createGain();
            this.bgmDuckGain = this.ctx.createGain();
            this.sfxGain = this.ctx.createGain();
            this.voiceGain = this.ctx.createGain();

            this.bgmGain.connect(this.bgmDuckGain);
            this.bgmDuckGain.connect(this.compressor);
            this.sfxGain.connect(this.compressor);
            this.voiceGain.connect(this.compressor);
            this.compressor.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            this.noiseBuffer = this._createNoiseBuffer(this.ctx, 1.5);
            this._applyGains(true);
            return this.ctx;
        } catch (_) {
            this.ctx = null;
            return null;
        }
    }

    _createNoiseBuffer(ctx, durationSec) {
        const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    _applyGains(immediate = false) {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const setParam = (param, target, ramp = 0.04) => {
            if (immediate || typeof param.setTargetAtTime !== 'function') {
                param.value = target;
            } else {
                param.setTargetAtTime(target, now, ramp);
            }
        };
        setParam(this.masterGain.gain, this.prefs.muted ? 0 : this.prefs.master, 0.03);
        setParam(this.bgmGain.gain, this.prefs.bgm, 0.06);
        setParam(this.bgmDuckGain.gain, this.ducking ? 0.30 : 1.0, 0.09);
        setParam(this.sfxGain.gain, this.prefs.sfx, 0.03);
        setParam(this.voiceGain.gain, this.prefs.voice, 0.03);
        this._syncElementVolumes();
    }

    _syncElementVolumes() {
        const bgmVol = this.prefs.muted ? 0 : Math.max(0, Math.min(1, this.prefs.master * this.prefs.bgm * (this.ducking ? 0.30 : 1.0)));
        if (this.bgmFileElement) {
            try { this.bgmFileElement.volume = bgmVol; } catch (_) { /* noop */ }
        }
        const sfxVol = this.prefs.muted ? 0 : Math.max(0, Math.min(1, this.prefs.master * this.prefs.sfx));
        if (this.transitionElement) {
            try { this.transitionElement.volume = sfxVol; } catch (_) { /* noop */ }
        }
    }

    unlock() {
        const ctx = this._ensureContext();
        if (!ctx) return false;
        this.unlocked = true;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            ctx.resume().catch(() => {});
        }
        if (this.currentTrack) {
            const customUrl = CUSTOM_BGM_FILES[this.currentTrack];
            if (customUrl) {
                if (!this.bgmFileSource && !this.bgmFileElement) {
                    this._startCustomBgmFile(customUrl);
                }
            } else if (!this.bgmTimerId) {
                this._startBgmLoop();
            }
        }
        return true;
    }

    setMuted(muted) {
        this.prefs.muted = Boolean(muted);
        this._savePrefs();
        this._applyGains();
        this._notify();
    }

    toggleMute() {
        this.setMuted(!this.prefs.muted);
        return this.prefs.muted;
    }

    setVolume(channel, value) {
        if (!['master', 'bgm', 'sfx', 'voice'].includes(channel)) return;
        this.prefs[channel] = this._clamp01(value, this.prefs[channel]);
        if (this.prefs[channel] > 0 && channel === 'master' && this.prefs.muted) {
            this.prefs.muted = false;
        }
        this._savePrefs();
        this._applyGains();
        this._notify();
    }

    setTtsEnabled(enabled) {
        this.prefs.ttsEnabled = Boolean(enabled);
        this._savePrefs();
        this._notify();
    }

    setDucking(active) {
        const next = Boolean(active);
        if (this.ducking === next) return;
        this.ducking = next;
        this._applyGains();
    }

    _canTrigger(key, minGapMs = 35) {
        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const prev = this.lastPlayedAt.get(key);
        if (prev !== undefined && now - prev < minGapMs) return false;
        this.lastPlayedAt.set(key, now);
        return true;
    }

    _readyForSound(bus = 'sfx') {
        if (this.prefs.muted || this.prefs.master <= 0.001) return null;
        if (bus === 'sfx' && this.prefs.sfx <= 0.001) return null;
        if (bus === 'voice' && this.prefs.voice <= 0.001) return null;
        if (bus === 'bgm' && this.prefs.bgm <= 0.001) return null;
        const ctx = this._ensureContext();
        if (!ctx) return null;
        if (ctx.state === 'suspended') {
            if (this.unlocked && typeof ctx.resume === 'function') {
                ctx.resume().catch(() => {});
            } else {
                return null;
            }
        }
        return ctx;
    }

    // ---------- LOW-LEVEL SYNTH HELPERS ----------

    _playTone(ctx, dest, opts) {
        const now = opts.time ?? ctx.currentTime;
        const dur = Math.max(0.015, opts.duration || 0.14);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = opts.type || 'sine';
        osc.frequency.setValueAtTime(Math.max(20, opts.freq || 220), now);
        if (opts.freqEnd && opts.freqEnd > 0) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
        }

        const peak = opts.gain ?? 0.25;
        const attack = Math.min(dur * 0.45, opts.attack ?? 0.008);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        let node = osc;
        if (opts.filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = opts.filterType || 'lowpass';
            filter.frequency.setValueAtTime(opts.filterFreq, now);
            if (opts.filterEnd) {
                filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEnd), now + dur);
            }
            if (opts.filterQ) filter.Q.value = opts.filterQ;
            node.connect(filter);
            node = filter;
        }
        node.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    _playNoise(ctx, dest, opts) {
        if (!this.noiseBuffer) return;
        const now = opts.time ?? ctx.currentTime;
        const dur = Math.max(0.02, opts.duration || 0.12);
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = opts.filterType || 'bandpass';
        filter.frequency.setValueAtTime(Math.max(60, opts.filterFreq || 1200), now);
        if (opts.filterEnd) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.filterEnd), now + dur);
        }
        filter.Q.value = opts.filterQ ?? 1.2;

        const gain = ctx.createGain();
        const peak = opts.gain ?? 0.22;
        const attack = Math.min(dur * 0.4, opts.attack ?? 0.006);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        const offset = Math.random() * Math.max(0.01, this.noiseBuffer.duration - dur - 0.05);
        src.start(now, offset, dur + 0.02);
    }

    // ---------- UI & HERO SIGNATURE SFX ----------

    playUi(type = 'click') {
        if (!this._canTrigger(`ui_${type}`, 35)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;

        if (type === 'hover') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 680, freqEnd: 820, duration: 0.045, gain: 0.05 });
        } else if (type === 'select') {
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 440, freqEnd: 660, duration: 0.09, gain: 0.14 });
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 880, duration: 0.12, gain: 0.08, time: now + 0.03 });
        } else if (type === 'confirm') {
            [440, 554.37, 659.25, 880].forEach((freq, i) => {
                this._playTone(ctx, this.sfxGain, {
                    type: 'triangle',
                    freq,
                    duration: 0.22,
                    gain: 0.12,
                    time: now + i * 0.045
                });
            });
        } else if (type === 'back') {
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 520, freqEnd: 310, duration: 0.11, gain: 0.12 });
        } else if (type === 'open') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 380, freqEnd: 620, duration: 0.13, gain: 0.10 });
        } else if (type === 'error') {
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 190, freqEnd: 130, duration: 0.16, gain: 0.12, filterFreq: 700 });
        } else {
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 560, freqEnd: 740, duration: 0.065, gain: 0.11 });
        }
    }

    playHeroSelectSignature(heroClass) {
        if (!this._canTrigger(`hero_sig_${heroClass}`, 120)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const profile = HERO_VOCAL_PROFILES[heroClass] || HERO_VOCAL_PROFILES.WARRIOR;
        const now = ctx.currentTime;
        const wave = heroClass === 'MAGE' ? 'sine' : (heroClass === 'ASSASSIN' ? 'sawtooth' : 'triangle');

        profile.signatureNotes.forEach((freq, idx) => {
            this._playTone(ctx, this.sfxGain, {
                type: wave,
                freq,
                duration: 0.28,
                gain: 0.09,
                filterFreq: heroClass === 'ASSASSIN' ? 1400 : 3200,
                time: now + idx * 0.055
            });
        });
    }

    // ---------- MOVEMENT & COMBAT SFX ----------

    playMove(type, opts = {}) {
        if (!this._canTrigger(`move_${type}_${opts.isBoss ? 'b' : 'p'}`, type === 'step' ? 85 : 55)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const isBoss = Boolean(opts.isBoss);
        const heroClass = opts.heroClass || 'WARRIOR';

        if (type === 'step') {
            const base = isBoss ? 68 : (heroClass === 'ASSASSIN' ? 145 : (heroClass === 'MAGE' ? 180 : 105));
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: base, freqEnd: 38, duration: isBoss ? 0.09 : 0.055, gain: isBoss ? 0.17 : 0.08 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: isBoss ? 360 : 620, duration: 0.05, gain: isBoss ? 0.09 : 0.045 });
        } else if (type === 'jump') {
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 180, freqEnd: 460, duration: 0.14, gain: 0.12 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 750, filterEnd: 1850, duration: 0.13, gain: 0.09 });
        } else if (type === 'land') {
            const impact = Math.max(0.5, Math.min(1.6, opts.impact || 1));
            const base = isBoss ? 72 : 115;
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: base * impact, freqEnd: 32, duration: 0.15, gain: Math.min(0.32, 0.16 * impact) });
            this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: 480, duration: 0.11, gain: Math.min(0.22, 0.10 * impact) });
        } else if (type === 'skid') {
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1400, filterEnd: 520, filterQ: 2.2, duration: 0.12, gain: 0.09 });
        } else if (type === 'dash') {
            const hi = heroClass === 'ASSASSIN' ? 2900 : (heroClass === 'MAGE' ? 2400 : 1650);
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: hi, filterEnd: 420, filterQ: 1.5, duration: 0.19, gain: 0.21 });
            this._playTone(ctx, this.sfxGain, {
                type: heroClass === 'MAGE' ? 'sine' : 'triangle',
                freq: heroClass === 'ASSASSIN' ? 520 : 320,
                freqEnd: 110,
                duration: 0.16,
                gain: 0.12
            });
        }
    }

    playAttackSwing(heroClass, attackType = 'light', opts = {}) {
        const key = `swing_${heroClass || opts.realmId}_${attackType}`;
        if (!this._canTrigger(key, 45)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;

        if (opts.unblockable) {
            // Sinyal peringatan jelas untuk serangan Unblockable (Extreme Boss)
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 520, freqEnd: 1140, duration: 0.26, gain: 0.16, filterFreq: 2600 });
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 780, freqEnd: 1480, duration: 0.22, gain: 0.11, time: now + 0.04 });
        }

        const isHeavy = attackType === 'heavy' || attackType === 'special' || opts.comboStep === 3;
        const dur = attackType === 'special' ? 0.30 : (isHeavy ? 0.24 : 0.14);

        if (heroClass === 'MAGE') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: isHeavy ? 620 : 840, freqEnd: isHeavy ? 280 : 1220, duration: dur, gain: 0.15 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'highpass', filterFreq: 2200, filterEnd: 900, duration: dur, gain: 0.11 });
        } else if (heroClass === 'ASSASSIN') {
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 3600, filterEnd: 1100, filterQ: 2.6, duration: dur * 0.85, gain: 0.20 });
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 1180, freqEnd: 420, duration: dur * 0.7, gain: 0.08, filterFreq: 2800 });
        } else if (heroClass === 'PALADIN') {
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1650, filterEnd: 460, filterQ: 1.6, duration: dur, gain: 0.20 });
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 440, freqEnd: 660, duration: dur, gain: 0.12 });
        } else {
            // WARRIOR atau Enemy heavy blade / slam
            const startF = opts.isBoss ? 920 : 1950;
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: startF, filterEnd: 280, filterQ: 1.3, duration: dur, gain: isHeavy ? 0.26 : 0.18 });
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: isHeavy ? 230 : 320, freqEnd: 78, duration: dur * 0.9, gain: isHeavy ? 0.14 : 0.08, filterFreq: 1100 });
        }
    }

    playFireball() {
        if (!this._canTrigger('fireball', 60)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 980, filterEnd: 280, filterQ: 1.4, duration: 0.28, gain: 0.24 });
        this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 420, freqEnd: 130, duration: 0.25, gain: 0.16, filterFreq: 1600 });
        this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 880, freqEnd: 440, duration: 0.20, gain: 0.10 });
    }

    playHit(type = 'light', opts = {}) {
        if (!this._canTrigger(`hit_${type}`, 30)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;

        if (type === 'parry') {
            // Iconic Cosmic Parry clang + crystalline time chime + sub shockwave
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 1480, freqEnd: 1460, duration: 0.42, gain: 0.24 });
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 2217, freqEnd: 2960, duration: 0.36, gain: 0.16, time: now + 0.015 });
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 155, freqEnd: 42, duration: 0.28, gain: 0.30 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'highpass', filterFreq: 2600, duration: 0.11, gain: 0.18 });
            return;
        }

        if (type === 'block') {
            this._playTone(ctx, this.sfxGain, { type: 'square', freq: 310, freqEnd: 160, duration: 0.11, gain: 0.14, filterFreq: 950 });
            this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 720, freqEnd: 540, duration: 0.09, gain: 0.10 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1200, duration: 0.07, gain: 0.12 });
            return;
        }

        if (type === 'ko') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 150, freqEnd: 28, duration: 0.65, gain: 0.42 });
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 240, freqEnd: 48, duration: 0.50, gain: 0.20, filterFreq: 650 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: 950, filterEnd: 140, duration: 0.48, gain: 0.30 });
            return;
        }

        if (type === 'special') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 175, freqEnd: 36, duration: 0.34, gain: 0.36 });
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 440, freqEnd: 110, duration: 0.24, gain: 0.18, filterFreq: 2200 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1850, filterEnd: 260, duration: 0.26, gain: 0.28 });
            return;
        }

        if (type === 'heavy' || type === 'finisher') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 165, freqEnd: 42, duration: 0.22, gain: 0.32 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1600, filterEnd: 350, duration: 0.16, gain: 0.24 });
            if (type === 'finisher' || opts.unblockable) {
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 780, freqEnd: 1120, duration: 0.14, gain: 0.12 });
            }
            return;
        }

        // Light hit
        this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 190, freqEnd: 62, duration: 0.11, gain: 0.22 });
        this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 2200, filterEnd: 600, duration: 0.08, gain: 0.18 });
    }

    playUltimateEvent(heroClass, phase = 'start') {
        if (!this._canTrigger(`ult_${heroClass}_${phase}`, 45)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;

        if (heroClass === 'WARRIOR') {
            if (phase === 'start') {
                this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 98, freqEnd: 146.83, duration: 0.75, gain: 0.22, filterFreq: 720, filterEnd: 1800 });
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 196, freqEnd: 293.66, duration: 0.70, gain: 0.16, time: now + 0.05 });
            } else if (phase === 'impact') {
                this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 140, freqEnd: 28, duration: 0.60, gain: 0.44 });
                this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: 1400, filterEnd: 160, duration: 0.52, gain: 0.34 });
            }
        } else if (heroClass === 'MAGE') {
            if (phase === 'start') {
                [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
                    this._playTone(ctx, this.sfxGain, { type: 'sine', freq, duration: 0.35, gain: 0.12, time: now + i * 0.07 });
                });
            } else if (phase === 'fall') {
                this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 2200, filterEnd: 320, filterQ: 2.0, duration: 0.75, gain: 0.22 });
                this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 580, freqEnd: 120, duration: 0.72, gain: 0.14, filterFreq: 1500 });
            } else if (phase === 'impact') {
                this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 130, freqEnd: 24, duration: 0.78, gain: 0.46 });
                this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: 1800, filterEnd: 120, duration: 0.72, gain: 0.36 });
            }
        } else if (heroClass === 'ASSASSIN') {
            if (phase === 'start') {
                this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 620, freqEnd: 180, duration: 0.24, gain: 0.16, filterFreq: 1800 });
            } else if (phase === 'strike') {
                this._playNoise(ctx, this.sfxGain, { filterType: 'highpass', filterFreq: 2400, filterEnd: 700, duration: 0.13, gain: 0.24 });
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 1380, freqEnd: 360, duration: 0.12, gain: 0.14 });
            }
        } else if (heroClass === 'PALADIN') {
            if (phase === 'start') {
                [523.25, 659.25, 783.99].forEach((freq, i) => {
                    this._playTone(ctx, this.sfxGain, { type: 'triangle', freq, duration: 0.45, gain: 0.13, time: now + i * 0.05 });
                });
            } else if (phase === 'charge') {
                this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 180, freqEnd: 52, duration: 0.26, gain: 0.34 });
                this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1500, duration: 0.18, gain: 0.24 });
            } else if (phase === 'launch') {
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 260, freqEnd: 1040, duration: 0.36, gain: 0.22 });
                this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 800, filterEnd: 2600, duration: 0.30, gain: 0.20 });
            } else if (phase === 'land') {
                this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 135, freqEnd: 26, duration: 0.58, gain: 0.45 });
                this._playNoise(ctx, this.sfxGain, { filterType: 'lowpass', filterFreq: 1200, filterEnd: 140, duration: 0.45, gain: 0.32 });
            }
        }
    }

    playPotion(type = 'hp') {
        if (!this._canTrigger(`potion_${type}`, 120)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;
        const notes = type === 'mp'
            ? [523.25, 659.25, 783.99, 1046.5]
            : [392.0, 493.88, 587.33, 783.99];
        notes.forEach((freq, idx) => {
            this._playTone(ctx, this.sfxGain, {
                type: 'sine',
                freq,
                duration: 0.26,
                gain: 0.14,
                time: now + idx * 0.06
            });
        });
    }

    playMeteorStreak() {
        if (!this._canTrigger('map_meteor', 4200)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        this._playNoise(ctx, this.sfxGain, {
            filterType: 'bandpass',
            filterFreq: 2400,
            filterEnd: 460,
            filterQ: 2.2,
            duration: 0.45,
            attack: 0.04,
            gain: 0.055
        });
        this._playTone(ctx, this.sfxGain, {
            type: 'sine',
            freq: 1480,
            freqEnd: 520,
            duration: 0.42,
            attack: 0.03,
            gain: 0.045
        });
    }

    playBanner(type) {
        if (!this._canTrigger(`banner_${type}`, 220)) return;
        const ctx = this._readyForSound('sfx');
        if (!ctx) return;
        const now = ctx.currentTime;

        if (type === 'boss_warning') {
            [0, 0.26].forEach((offset) => {
                this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 146.83, freqEnd: 138.59, duration: 0.22, gain: 0.18, filterFreq: 900, time: now + offset });
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq: 587.33, freqEnd: 466.16, duration: 0.20, gain: 0.10, time: now + offset });
            });
        } else if (type === 'phase2') {
            this._playTone(ctx, this.sfxGain, { type: 'sine', freq: 160, freqEnd: 32, duration: 0.9, gain: 0.38 });
            this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq: 130.81, freqEnd: 155.56, duration: 0.85, gain: 0.20, filterFreq: 1400 });
            this._playNoise(ctx, this.sfxGain, { filterType: 'bandpass', filterFreq: 1200, filterEnd: 240, duration: 0.8, gain: 0.22 });
        } else if (type === 'stone' || type === 'level_up') {
            [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq, duration: 0.42, gain: 0.15, time: now + idx * 0.08 });
            });
        } else if (type === 'victory') {
            [293.66, 369.99, 440.0, 587.33, 739.99, 880.0].forEach((freq, idx) => {
                this._playTone(ctx, this.sfxGain, { type: 'triangle', freq, duration: 0.48, gain: 0.15, time: now + idx * 0.085 });
            });
        } else if (type === 'defeat') {
            [293.66, 261.63, 233.08, 196.0].forEach((freq, idx) => {
                this._playTone(ctx, this.sfxGain, { type: 'sawtooth', freq, duration: 0.45, gain: 0.13, filterFreq: 950, time: now + idx * 0.14 });
            });
        }
    }

    // ---------- FORMANT CHARACTER BATTLE VOICE SYNTHESIZER ----------

    playBattleVoice(actor, cue = 'light') {
        const id = actor?.isPlayer ? (actor.heroClass || 'WARRIOR') : `enemy_${actor?.realmId || 1}`;
        const minGap = cue === 'light' ? 140 : 190;
        if (!this._canTrigger(`voice_${id}_${cue}`, minGap)) return;
        const ctx = this._readyForSound('voice');
        if (!ctx) return;

        const now = ctx.currentTime;
        const isPlayer = Boolean(actor?.isPlayer);
        const heroProfile = HERO_VOCAL_PROFILES[actor?.heroClass] || HERO_VOCAL_PROFILES.WARRIOR;
        const enemyProfile = ENEMY_VOCAL_PROFILES[actor?.realmId] || ENEMY_VOCAL_PROFILES[1];

        const baseF0 = isPlayer
            ? heroProfile.f0
            : enemyProfile.f0 * (actor?.isBoss ? 0.84 : 1.12);
        const wave = isPlayer ? heroProfile.wave : enemyProfile.wave;
        const breathAmt = isPlayer ? heroProfile.breath : enemyProfile.breath;
        const shift = isPlayer ? 1.0 : enemyProfile.formantShift;

        const vowelBase = (isPlayer && heroProfile.vowels[cue])
            ? heroProfile.vowels[cue]
            : [620 * shift, 1250 * shift, 2400 * shift];

        // Kontur nada & durasi untuk tiap jenis aksi bertarung
        let dur = 0.16;
        let fStart = baseF0 * 1.06;
        let fPeak = baseF0 * 1.24;
        let fEnd = baseF0 * 0.88;
        let volume = 0.24;

        if (cue === 'heavy') {
            dur = 0.27;
            fStart = baseF0 * 0.94;
            fPeak = baseF0 * 1.32;
            fEnd = baseF0 * 0.78;
            volume = 0.30;
        } else if (cue === 'special' || cue === 'enrage') {
            dur = 0.42;
            fStart = baseF0 * 0.92;
            fPeak = baseF0 * 1.42;
            fEnd = baseF0 * 0.98;
            volume = 0.34;
        } else if (cue === 'hurt') {
            dur = 0.19;
            fStart = baseF0 * 1.28;
            fPeak = baseF0 * 1.14;
            fEnd = baseF0 * 0.72;
            volume = 0.26;
        } else if (cue === 'ko') {
            dur = 0.56;
            fStart = baseF0 * 1.15;
            fPeak = baseF0 * 0.95;
            fEnd = baseF0 * 0.46;
            volume = 0.32;
        } else if (cue === 'parry' || cue === 'victory') {
            dur = 0.24;
            fStart = baseF0 * 1.02;
            fPeak = baseF0 * 1.34;
            fEnd = baseF0 * 1.12;
            volume = 0.28;
        }

        // Glottal oscillator + slight jitter pitch
        const jitter = 0.97 + Math.random() * 0.06;
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(Math.max(35, fStart * jitter), now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(35, fPeak * jitter), now + dur * 0.32);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd * jitter), now + dur);

        // Optional FM growl / metallic ring untuk monster & bos
        if (!isPlayer && enemyProfile.modHz) {
            const mod = ctx.createOscillator();
            const modGain = ctx.createGain();
            mod.frequency.value = enemyProfile.modHz;
            modGain.gain.value = actor?.isBoss ? 22 : 12;
            mod.connect(modGain);
            modGain.connect(osc.frequency);
            mod.start(now);
            mod.stop(now + dur + 0.04);
        }

        const sourceBus = ctx.createGain();
        sourceBus.gain.setValueAtTime(0.0001, now);
        sourceBus.gain.linearRampToValueAtTime(volume, now + Math.min(0.028, dur * 0.18));
        sourceBus.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(sourceBus);

        // Breathy aspiration noise layer
        if (this.noiseBuffer && breathAmt > 0.05) {
            const noise = ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;
            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.0001, now);
            nGain.gain.linearRampToValueAtTime(volume * breathAmt, now + 0.02);
            nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            noise.connect(nGain);
            nGain.connect(sourceBus);
            noise.start(now, Math.random() * 0.5, dur + 0.03);
        }

        // 3 Parallel Vowel Formant Bandpass Filters (F1, F2, F3)
        const formantGains = [0.75, 0.45, 0.22];
        const formantQs = [5.2, 7.5, 9.5];
        vowelBase.forEach((fFreq, idx) => {
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(Math.max(120, Math.min(4800, fFreq)), now);
            bp.frequency.exponentialRampToValueAtTime(
                Math.max(120, Math.min(4800, fFreq * (cue === 'ko' ? 0.78 : 1.06))),
                now + dur
            );
            bp.Q.value = formantQs[idx] || 6;
            const fg = ctx.createGain();
            fg.gain.value = formantGains[idx] || 0.3;
            sourceBus.connect(bp);
            bp.connect(fg);
            fg.connect(this.voiceGain);
        });

        osc.start(now);
        osc.stop(now + dur + 0.04);
    }

    /**
     * Blip vokal formant halus per karakter saat typewriter backstory berjalan
     * (dipakai jika TTS dimatikan atau browser tidak memiliki suara speechSynthesis).
     */
    playTypewriterVoiceBlip(heroClass = 'WARRIOR', isQuote = false) {
        if (!this._canTrigger('type_blip', 58)) return;
        const ctx = this._readyForSound('voice');
        if (!ctx) return;
        const profile = HERO_VOCAL_PROFILES[heroClass] || HERO_VOCAL_PROFILES.WARRIOR;
        const now = ctx.currentTime;
        const jitter = 0.92 + Math.random() * 0.16;
        const f0 = profile.f0 * (isQuote ? 1.06 : 0.96) * jitter;
        const formants = profile.vowels.blip;

        const osc = ctx.createOscillator();
        osc.type = profile.wave;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.94, now + 0.055);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = formants[1] * jitter;
        bp.Q.value = 4.2;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(isQuote ? 0.11 : 0.075, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

        osc.connect(bp);
        bp.connect(gain);
        gain.connect(this.voiceGain);
        osc.start(now);
        osc.stop(now + 0.07);
    }

    // ---------- CUSTOM MP3 BGM & TRANSITION AUDIO ----------

    async preloadGameTracks() {
        const urls = new Set([
            ...Object.values(CUSTOM_BGM_FILES),
            PLANET_ENTER_SFX_URL
        ]);
        await Promise.allSettled([...urls].map((u) => this._fetchAudioBytes(u)));
    }

    async _fetchAudioBytes(url) {
        if (!url || typeof fetch !== 'function') return null;
        if (this.audioRawBytes.has(url)) return this.audioRawBytes.get(url);
        if (this.audioFetchPromises.has(url)) return this.audioFetchPromises.get(url);
        const p = fetch(url)
            .then((resp) => (resp.ok ? resp.arrayBuffer() : null))
            .then((buf) => {
                if (buf && buf.byteLength > 0) this.audioRawBytes.set(url, buf);
                return buf;
            })
            .catch(() => null);
        this.audioFetchPromises.set(url, p);
        return p;
    }

    async _getDecodedAudioBuffer(ctx, url) {
        if (!ctx || typeof ctx.decodeAudioData !== 'function') return null;
        if (this.audioBuffers.has(url)) return this.audioBuffers.get(url);
        const bytes = await this._fetchAudioBytes(url);
        if (!bytes) return null;
        try {
            const decoded = await ctx.decodeAudioData(bytes.slice(0));
            this.audioBuffers.set(url, decoded);
            return decoded;
        } catch (_) {
            return null;
        }
    }

    _stopCustomBgmFile(fadeSec = 0) {
        this.bgmFileToken += 1;
        this.bgmFileUrl = null;
        const src = this.bgmFileSource;
        const gain = this.bgmFileGain;
        this.bgmFileSource = null;
        this.bgmFileGain = null;
        if (src) {
            try {
                if (fadeSec > 0 && gain && this.ctx && typeof gain.gain?.linearRampToValueAtTime === 'function') {
                    const now = this.ctx.currentTime;
                    gain.gain.cancelScheduledValues(now);
                    gain.gain.setValueAtTime(gain.gain.value, now);
                    gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
                    src.stop(now + fadeSec + 0.02);
                } else {
                    src.stop();
                    src.disconnect();
                    gain?.disconnect();
                }
            } catch (_) {
                // Already stopped
            }
        }
        if (this.bgmFileElement) {
            try {
                this.bgmFileElement.pause();
                this.bgmFileElement.currentTime = 0;
            } catch (_) { /* noop */ }
            this.bgmFileElement = null;
        }
    }

    async _startCustomBgmFile(url) {
        this._stopCustomBgmFile(0);
        this.bgmFileUrl = url;
        const token = ++this.bgmFileToken;

        const ctx = this._ensureContext();
        if (ctx && this.bgmGain && typeof ctx.createBufferSource === 'function') {
            const buffer = await this._getDecodedAudioBuffer(ctx, url);
            if (token !== this.bgmFileToken || this.bgmFileUrl !== url) return;
            if (buffer) {
                try {
                    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
                        await ctx.resume().catch(() => {});
                    }
                    if (token !== this.bgmFileToken || this.bgmFileUrl !== url) return;
                    const src = ctx.createBufferSource();
                    src.buffer = buffer;
                    src.loop = true;
                    const gain = ctx.createGain();
                    const now = ctx.currentTime;
                    if (typeof gain.gain?.setValueAtTime === 'function' && typeof gain.gain?.linearRampToValueAtTime === 'function') {
                        gain.gain.setValueAtTime(0.001, now);
                        gain.gain.linearRampToValueAtTime(1.0, now + 0.22);
                    } else {
                        gain.gain.value = 1.0;
                    }
                    src.connect(gain);
                    gain.connect(this.bgmGain);
                    this.bgmFileSource = src;
                    this.bgmFileGain = gain;
                    src.start(0);
                    return;
                } catch (_) {
                    // Fall back to HTMLAudioElement below
                }
            }
        }

        if (typeof Audio !== 'undefined' && token === this.bgmFileToken && this.bgmFileUrl === url) {
            try {
                const el = new Audio(url);
                el.loop = true;
                this.bgmFileElement = el;
                this._syncElementVolumes();
                await el.play();
            } catch (_) {
                if (this.bgmFileElement && token === this.bgmFileToken) {
                    this.bgmFileElement = null;
                }
            }
        }
    }

    stopPlanetEnterTransition() {
        this.transitionToken += 1;
        if (this.transitionSource) {
            try {
                this.transitionSource.onended = null;
                this.transitionSource.stop();
                this.transitionSource.disconnect();
            } catch (_) { /* noop */ }
            this.transitionSource = null;
        }
        if (this.transitionElement) {
            try {
                this.transitionElement.pause();
                this.transitionElement.currentTime = 0;
            } catch (_) { /* noop */ }
            this.transitionElement = null;
        }
    }

    async playPlanetEnterTransition() {
        this.stopPlanetEnterTransition();
        if (this.prefs.muted || this.prefs.master <= 0.001 || this.prefs.sfx <= 0.001) return false;
        const token = ++this.transitionToken;
        const url = PLANET_ENTER_SFX_URL;

        const ctx = this._ensureContext();
        if (ctx && this.sfxGain && typeof ctx.createBufferSource === 'function') {
            const buffer = await this._getDecodedAudioBuffer(ctx, url);
            if (token !== this.transitionToken) return false;
            if (buffer) {
                try {
                    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
                        await ctx.resume().catch(() => {});
                    }
                    if (token !== this.transitionToken) return false;
                    const src = ctx.createBufferSource();
                    src.buffer = buffer;
                    src.loop = false;
                    const gain = ctx.createGain();
                    gain.gain.value = 1.05;
                    src.connect(gain);
                    gain.connect(this.sfxGain);
                    this.transitionSource = src;
                    src.onended = () => {
                        if (this.transitionSource === src) this.transitionSource = null;
                    };
                    src.start(0);
                    return true;
                } catch (_) {
                    // Fall back to HTMLAudioElement
                }
            }
        }

        if (typeof Audio !== 'undefined' && token === this.transitionToken) {
            try {
                const el = new Audio(url);
                el.loop = false;
                this.transitionElement = el;
                this._syncElementVolumes();
                el.onended = () => {
                    if (this.transitionElement === el) this.transitionElement = null;
                };
                await el.play();
                return true;
            } catch (_) {
                return false;
            }
        }
        return false;
    }

    // ---------- ADAPTIVE BGM SEQUENCER (CUSTOM MP3 + PROCEDURAL) ----------

    playBgm(trackName, realmId = 1) {
        if (!BGM_THEMES[trackName] && !CUSTOM_BGM_FILES[trackName]) return;
        const customUrl = CUSTOM_BGM_FILES[trackName] || null;
        const changed = this.currentTrack !== trackName || this.currentRealmId !== realmId;
        this.currentTrack = trackName;
        this.currentRealmId = realmId || 1;

        if (customUrl) {
            if (this.bgmTimerId) {
                clearInterval(this.bgmTimerId);
                this.bgmTimerId = null;
            }
            // Keep same looping MP3 playing uninterrupted (e.g. boss -> boss_phase2)
            if (this.bgmFileUrl === customUrl && (this.bgmFileSource || this.bgmFileElement)) {
                return;
            }
            if (this.unlocked) {
                this._startCustomBgmFile(customUrl);
            }
            return;
        }

        this._stopCustomBgmFile(0);
        if (!changed && this.bgmTimerId) return;

        this.bgmStep = 0;
        const ctx = this._ensureContext();
        if (!ctx) return;
        this.bgmNextTime = ctx.currentTime + 0.06;
        if (!this.bgmTimerId && this.unlocked) {
            this._startBgmLoop();
        }
    }

    stopBgm(fadeSec = 0) {
        this.currentTrack = null;
        this._stopCustomBgmFile(fadeSec);
        if (this.bgmTimerId) {
            clearInterval(this.bgmTimerId);
            this.bgmTimerId = null;
        }
    }

    _startBgmLoop() {
        if (this.bgmTimerId) clearInterval(this.bgmTimerId);
        if (this.ctx) {
            this.bgmNextTime = this.ctx.currentTime + 0.05;
        }
        this.bgmTimerId = setInterval(() => this._scheduleBgmWindow(), 75);
    }

    _scheduleBgmWindow() {
        if (!this.currentTrack) return;
        const ctx = this._readyForSound('bgm');
        if (!ctx) return;
        const theme = BGM_THEMES[this.currentTrack];
        if (!theme) return;

        const stepDur = 60 / theme.bpm / theme.stepsPerBeat;
        const horizon = ctx.currentTime + 0.20;
        if (this.bgmNextTime < ctx.currentTime - 0.1) {
            this.bgmNextTime = ctx.currentTime + 0.04;
        }

        const pitchMul = (this.currentTrack === 'battle' || this.currentTrack === 'boss')
            ? (REALM_PITCH_FACTORS[this.currentRealmId] || 1.0)
            : 1.0;

        while (this.bgmNextTime < horizon) {
            this._scheduleBgmStep(ctx, theme, this.bgmStep, this.bgmNextTime, stepDur, pitchMul);
            this.bgmNextTime += stepDur;
            this.bgmStep = (this.bgmStep + 1) % theme.length;
        }
    }

    _scheduleBgmStep(ctx, theme, step, time, stepDur, pitchMul) {
        // 1. Pad chord every 4 steps
        if (step % 4 === 0) {
            const chordIdx = Math.floor(step / 4) % theme.padRoot.length;
            const root = theme.padRoot[chordIdx] * pitchMul;
            const fifth = root * 1.498;
            const padDur = stepDur * 4.15;
            this._playTone(ctx, this.bgmGain, {
                type: 'triangle',
                freq: root,
                duration: padDur,
                attack: 0.18,
                gain: theme.padGain,
                filterFreq: 820,
                time
            });
            this._playTone(ctx, this.bgmGain, {
                type: 'sine',
                freq: fifth,
                duration: padDur,
                attack: 0.22,
                gain: theme.padGain * 0.65,
                time
            });
        }

        // 2. Arpeggio shimmer
        const arpNote = theme.arp[step % theme.arp.length];
        if (arpNote > 0) {
            this._playTone(ctx, this.bgmGain, {
                type: theme.drums ? 'triangle' : 'sine',
                freq: arpNote * pitchMul,
                duration: stepDur * 1.5,
                attack: 0.012,
                gain: theme.arpGain,
                filterFreq: 2400,
                time
            });
        }

        // 3. Bassline
        const bassNote = theme.bass[step % theme.bass.length];
        if (bassNote > 0) {
            this._playTone(ctx, this.bgmGain, {
                type: theme.drums ? 'sawtooth' : 'triangle',
                freq: bassNote * pitchMul,
                duration: stepDur * (theme.drums ? 0.9 : 2.6),
                attack: 0.01,
                gain: theme.bassGain,
                filterFreq: theme.drums ? 460 : 320,
                time
            });
        }

        // 4. Cosmic Lead melody
        const leadNote = theme.lead[step % theme.lead.length];
        if (leadNote > 0) {
            this._playTone(ctx, this.bgmGain, {
                type: theme.drums ? 'sawtooth' : 'triangle',
                freq: leadNote * pitchMul,
                duration: stepDur * 1.85,
                attack: 0.02,
                gain: theme.leadGain,
                filterFreq: theme.drums ? 1850 : 1400,
                time
            });
        }

        // 4b. Celestial Star Chimes (Solar System Map shimmer)
        if (theme.chime) {
            const chimeNote = theme.chime[step % theme.chime.length];
            if (chimeNote > 0) {
                this._playTone(ctx, this.bgmGain, {
                    type: 'sine',
                    freq: chimeNote * pitchMul,
                    duration: stepDur * 2.8,
                    attack: 0.015,
                    gain: theme.chimeGain ?? 0.05,
                    time
                });
            }
        }

        // 5. Percussion (battle / boss / boss_phase2)
        if (theme.drums) {
            const p = theme.drumIntensity || 1;
            // Kick on 0, 4, 8, 12 (+ extra syncopation on 10 for boss)
            if (step % 4 === 0 || (p >= 1.0 && step === 10)) {
                this._playTone(ctx, this.bgmGain, {
                    type: 'sine',
                    freq: 132,
                    freqEnd: 38,
                    duration: 0.11,
                    attack: 0.003,
                    gain: 0.24 * p,
                    time
                });
            }
            // Snare on 4 and 12
            if (step === 4 || step === 12) {
                this._playNoise(ctx, this.bgmGain, {
                    filterType: 'bandpass',
                    filterFreq: 1850,
                    filterQ: 1.0,
                    duration: 0.09,
                    attack: 0.003,
                    gain: 0.13 * p,
                    time
                });
            }
            // Crisp Hi-Hat on odd steps (or every step in Phase 2)
            if (step % 2 === 1 || p >= 1.1) {
                this._playNoise(ctx, this.bgmGain, {
                    filterType: 'highpass',
                    filterFreq: 6800,
                    duration: 0.035,
                    attack: 0.002,
                    gain: 0.045 * p,
                    time
                });
            }
        }
    }
}

/**
 * Registry of pre-rendered, mastered character voice clips served from /audio/<hero>/.
 * Users can drop custom .mp3/.wav recordings into these exact paths to override clips directly.
 */
export const HERO_VOICE_CLIPS = {
    WARRIOR: {
        ultimate_line: '/audio/aether_warrior/ultimate_line.mp3',
        select: '/audio/aether_warrior/select.mp3',
        cutscene_1: '/audio/aether_warrior/cutscene_1.mp3',
        cutscene_2: '/audio/aether_warrior/cutscene_2.mp3',
        cutscene_3: '/audio/aether_warrior/cutscene_3.mp3',
        victory: '/audio/aether_warrior/victory.mp3',
        ko: '/audio/aether_warrior/ko.mp3'
    },
    ASSASSIN: {
        ultimate_line: '/audio/void_assassin/ulti_assasinv2.wav',
        select: '/audio/void_assassin/hero_assasin.wav',
        cutscene_1: '/audio/void_assassin/cutscene_1.mp3',
        cutscene_2: '/audio/void_assassin/cutscene_2.mp3',
        cutscene_3: '/audio/void_assassin/cutscene_3.mp3',
        victory: '/audio/void_assassin/victory.wav',
        ko: '/audio/void_assassin/ko.mp3'
    }
};

/**
 * VoiceAudioEngine — Dedicated single-channel Web Audio voice playback engine for mastered
 * character voice acting clips (e.g. Void Assassin's signature ultimate & backstory lines).
 *
 * Features:
 * - Preloads clips into decoded AudioBuffer cache with HTMLAudioElement fallback
 * - Routes through AudioManager's Master Compressor + Voice Gain Bus + subtle Void Reflection
 * - Strictly enforces a single active voice channel (interrupting prior lines cleanly)
 * - Per-cue cooldown guard & automatic BGM ducking while speaking
 */
export class VoiceAudioEngine {
    constructor(audioManager = null) {
        this.audio = audioManager;
        this.rawBytes = new Map();
        this.buffers = new Map();
        this.fetchPromises = new Map();

        this.activeSource = null;
        this.activeElement = null;
        this.activeGain = null;
        this.playToken = 0;
        this.playing = false;
        this.lastCueAt = new Map();
        this.standaloneMuted = false;

        this.voidSendConnected = false;
        this.voidDelay = null;
        this.voidFilter = null;
        this.voidWetGain = null;

        if (this.audio && typeof this.audio.subscribe === 'function') {
            this.audio.subscribe((settings) => {
                if (settings.muted || settings.master <= 0.005 || settings.voice <= 0.005) {
                    this.stopVoice();
                } else if (this.activeElement) {
                    this.activeElement.volume = Math.max(0, Math.min(1, settings.master * settings.voice));
                }
            });
        }
    }

    unlock() {
        if (this.audio && typeof this.audio.unlock === 'function') {
            return this.audio.unlock();
        }
        return true;
    }

    isMuted() {
        if (this.audio && typeof this.audio.getSettings === 'function') {
            const s = this.audio.getSettings();
            return Boolean(s.muted || s.master <= 0.005 || s.voice <= 0.005);
        }
        return this.standaloneMuted;
    }

    setMuted(muted) {
        this.standaloneMuted = Boolean(muted);
        if (this.audio && typeof this.audio.setMuted === 'function') {
            this.audio.setMuted(this.standaloneMuted);
        }
        if (this.standaloneMuted) {
            this.stopVoice();
        }
    }

    isPlaying() {
        return this.playing;
    }

    getClipUrl(heroClass, cueName) {
        return HERO_VOICE_CLIPS[heroClass]?.[cueName] || null;
    }

    hasClip(heroClass, cueName) {
        return Boolean(this.getClipUrl(heroClass, cueName));
    }

    async preloadHeroClips(heroClass) {
        const map = HERO_VOICE_CLIPS[heroClass];
        if (!map) return;
        const tasks = Object.values(map).map((url) => this._fetchClipBytes(url));
        await Promise.allSettled(tasks);
    }

    async _fetchClipBytes(url) {
        if (!url || typeof fetch !== 'function') return null;
        if (this.rawBytes.has(url)) return this.rawBytes.get(url);
        if (this.fetchPromises.has(url)) return this.fetchPromises.get(url);

        const promise = fetch(url)
            .then((resp) => {
                if (!resp.ok) return null;
                return resp.arrayBuffer();
            })
            .then((buf) => {
                if (buf && buf.byteLength > 0) {
                    this.rawBytes.set(url, buf);
                }
                return buf;
            })
            .catch(() => null);

        this.fetchPromises.set(url, promise);
        return promise;
    }

    async _getDecodedBuffer(ctx, url) {
        if (!ctx || typeof ctx.decodeAudioData !== 'function') return null;
        if (this.buffers.has(url)) return this.buffers.get(url);
        const bytes = await this._fetchClipBytes(url);
        if (!bytes) return null;
        try {
            // Slice a copy so decodeAudioData can safely detach its buffer
            const copy = bytes.slice(0);
            const decoded = await ctx.decodeAudioData(copy);
            this.buffers.set(url, decoded);
            return decoded;
        } catch (_) {
            return null;
        }
    }

    _ensureVoidBus(ctx, dest) {
        if (!ctx || !dest || this.voidSendConnected || typeof ctx.createDelay !== 'function') {
            return null;
        }
        try {
            this.voidDelay = ctx.createDelay(0.5);
            this.voidDelay.delayTime.value = 0.044;
            this.voidFilter = ctx.createBiquadFilter();
            this.voidFilter.type = 'lowpass';
            this.voidFilter.frequency.value = 1750;
            this.voidWetGain = ctx.createGain();
            this.voidWetGain.gain.value = 0.12;

            this.voidDelay.connect(this.voidFilter);
            this.voidFilter.connect(this.voidWetGain);
            this.voidWetGain.connect(dest);
            this.voidSendConnected = true;
            return this.voidDelay;
        } catch (_) {
            return null;
        }
    }

    stopVoice() {
        this.playToken += 1;
        this.playing = false;

        if (this.activeSource) {
            try {
                this.activeSource.onended = null;
                this.activeSource.stop();
                this.activeSource.disconnect();
            } catch (_) {
                // Already stopped
            }
            this.activeSource = null;
        }
        if (this.activeGain) {
            try {
                this.activeGain.disconnect();
            } catch (_) {
                // ignore
            }
            this.activeGain = null;
        }
        if (this.activeElement) {
            try {
                this.activeElement.onended = null;
                this.activeElement.onerror = null;
                this.activeElement.pause();
                this.activeElement.currentTime = 0;
            } catch (_) {
                // ignore
            }
            this.activeElement = null;
        }
        if (this.audio && typeof this.audio.setDucking === 'function') {
            this.audio.setDucking(false);
        }
    }

    async playVoice(heroClass, cueName, options = {}) {
        const url = this.getClipUrl(heroClass, cueName);
        if (!url) return false;
        if (this.isMuted()) return false;

        const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const cooldownMs = options.force ? 0 : (options.cooldownMs ?? 350);
        const key = `${heroClass}_${cueName}`;
        const prev = this.lastCueAt.get(key);
        if (cooldownMs > 0 && prev !== undefined && nowMs - prev < cooldownMs) {
            return false;
        }
        this.lastCueAt.set(key, nowMs);

        this.unlock();
        this.stopVoice();
        const token = ++this.playToken;

        const finishIfCurrent = () => {
            if (token !== this.playToken) return;
            this.playing = false;
            this.activeSource = null;
            this.activeGain = null;
            this.activeElement = null;
            if (this.audio && typeof this.audio.setDucking === 'function') {
                this.audio.setDucking(false);
            }
            if (typeof options.onEnd === 'function') {
                try { options.onEnd(); } catch (_) { /* noop */ }
            }
        };

        const ctx = this.audio && typeof this.audio._ensureContext === 'function'
            ? this.audio._ensureContext()
            : null;
        const dest = this.audio?.voiceGain || ctx?.destination || null;

        if (ctx && dest && typeof ctx.createBufferSource === 'function') {
            const buffer = await this._getDecodedBuffer(ctx, url);
            if (token !== this.playToken || this.isMuted()) return false;
            if (buffer) {
                try {
                    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
                        await ctx.resume().catch(() => {});
                    }
                    const src = ctx.createBufferSource();
                    src.buffer = buffer;
                    const gain = ctx.createGain();
                    gain.gain.value = Math.max(0.1, Math.min(1.5, options.volume ?? 1.05));
                    src.connect(gain);
                    gain.connect(dest);

                    if (heroClass === 'ASSASSIN') {
                        const voidBus = this._ensureVoidBus(ctx, dest);
                        if (voidBus) gain.connect(voidBus);
                    }

                    this.activeSource = src;
                    this.activeGain = gain;
                    this.playing = true;
                    if (this.audio && typeof this.audio.setDucking === 'function') {
                        this.audio.setDucking(true);
                    }
                    if (typeof options.onStart === 'function') {
                        try { options.onStart(); } catch (_) { /* noop */ }
                    }
                    src.onended = finishIfCurrent;
                    src.start(0);
                    return true;
                } catch (_) {
                    // Fall through to HTMLAudioElement fallback
                }
            }
        }

        // Clean HTMLAudioElement fallback when Web Audio decoding is unavailable
        if (typeof Audio !== 'undefined') {
            try {
                const el = new Audio(url);
                const settings = this.audio ? this.audio.getSettings() : { master: 0.85, voice: 0.9 };
                el.volume = Math.max(0, Math.min(1, settings.master * settings.voice * (options.volume ?? 1.0)));
                this.activeElement = el;
                this.playing = true;
                if (this.audio && typeof this.audio.setDucking === 'function') {
                    this.audio.setDucking(true);
                }
                if (typeof options.onStart === 'function') {
                    try { options.onStart(); } catch (_) { /* noop */ }
                }
                el.onended = finishIfCurrent;
                el.onerror = finishIfCurrent;
                await el.play();
                return true;
            } catch (_) {
                finishIfCurrent();
                return false;
            }
        }

        return false;
    }
}
