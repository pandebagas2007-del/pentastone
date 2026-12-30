/**
 * CharacterVoiceDirector — Pengarah suara per karakter untuk:
 * 1. Narasi & dialog Backstory sinematik (#screen-cutscene) dengan persona vokal unik tiap Hero
 * 2. Preview suara singkat saat memilih Hero di #screen-setup
 * 3. Seruan bertarung (Ultimate, Meteor, Parry, Victory, Boss Phase 2) dengan anti-spam cooldown
 *
 * Menggunakan Web Speech API (prioritas suara Bahasa Indonesia id-ID) + otomatis fallback
 * ke sintesis formant Web Audio di AudioManager jika TTS nonaktif / tidak tersedia.
 */

const HERO_VOICE_PROFILES = {
    WARRIOR: {
        gender: 'male',
        pitch: 0.78,
        rate: 0.93,
        oathPitch: 0.84,
        oathRate: 0.96,
        label: 'Aether Warrior',
        lines: {
            select: 'Pedang Aether siap membelah kegelapan!',
            special: 'Bangkitlah, Aether Titan!',
            parry: 'Terbaca!',
            victory: 'Kehormatan Ordo Bintang terjaga!',
            ko: 'Tidak... perjuangan belum berakhir...'
        }
    },
    MAGE: {
        gender: 'female',
        pitch: 1.18,
        rate: 0.95,
        oathPitch: 1.24,
        oathRate: 0.97,
        label: 'Chrono Mage',
        lines: {
            select: 'Aliran waktu berada dalam genggamanku.',
            special: 'Chrono Nova!',
            meteor: 'Runtuhlah! Chrono Meteor!',
            parry: 'Waktu terhenti!',
            victory: 'Paradoks telah dipatahkan.',
            ko: 'Garis waktu... retak...'
        }
    },
    ASSASSIN: {
        gender: 'male',
        pitch: 0.66,
        rate: 1.05,
        oathPitch: 0.71,
        oathRate: 1.08,
        label: 'Void Assassin',
        lines: {
            select: 'Bayangan tak pernah meleset.',
            special: 'Void Ambush!',
            parry: 'Terlalu lambat!',
            victory: 'Tak ada yang lolos dari kegelapan.',
            ko: 'Cih... tidak mungkin...'
        }
    },
    PALADIN: {
        gender: 'male',
        pitch: 0.91,
        rate: 0.91,
        oathPitch: 0.97,
        oathRate: 0.94,
        label: 'Solar Paladin',
        lines: {
            select: 'Cahaya matahari adalah perisaiku!',
            special: 'Solar Judgment!',
            parry: 'Perisai suci!',
            victory: 'Kegelapan takkan pernah menang!',
            ko: 'Cahaya... mulai meredup...'
        }
    }
};

const BOSS_VOICE_PROFILES = {
    1: { gender: 'male', pitch: 0.56, rate: 0.86 },
    2: { gender: 'female', pitch: 1.08, rate: 0.96 },
    3: { gender: 'male', pitch: 0.76, rate: 0.90 },
    4: { gender: 'male', pitch: 0.88, rate: 0.98 },
    5: { gender: 'female', pitch: 1.12, rate: 0.88 },
    6: { gender: 'male', pitch: 0.50, rate: 0.82 }
};

const MALE_VOICE_HINTS = ['ardi', 'andika', 'male', 'pria', 'david', 'mark', 'daniel', 'george', 'guy'];
const FEMALE_VOICE_HINTS = ['gadis', 'damayanti', 'female', 'wanita', 'zira', 'aria', 'jenny', 'samantha', 'google bahasa indonesia'];

export class CharacterVoiceDirector {
    constructor(audioManager, voiceEngine = null) {
        this.audio = audioManager;
        this.voiceEngine = voiceEngine;
        this.voices = [];
        this.speaking = false;
        this.currentSpeaker = null;
        this.speechToken = 0;
        this.watchdogTimer = null;
        this.lastCalloutAt = new Map();
        this.onSpeakingChange = null;

        this._initVoices();
        if (this.audio && typeof this.audio.subscribe === 'function') {
            this.audio.subscribe((settings) => {
                if (settings.muted || settings.voice <= 0.01) {
                    this.stop();
                } else if (!settings.ttsEnabled) {
                    this._cancelSpeechSynthesisOnly();
                }
            });
        }
    }

    _getSynth() {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
            return window.speechSynthesis;
        }
        return null;
    }

    _initVoices() {
        const synth = this._getSynth();
        if (!synth) return;

        const refresh = () => {
            try {
                const list = synth.getVoices();
                if (Array.isArray(list) && list.length > 0) {
                    this.voices = list;
                }
            } catch (_) {
                this.voices = [];
            }
        };
        refresh();
        if (typeof synth.addEventListener === 'function') {
            synth.addEventListener('voiceschanged', refresh);
        } else {
            synth.onvoiceschanged = refresh;
        }
    }

    hasNativeTts() {
        const synth = this._getSynth();
        if (!synth) return false;
        if (this.voices.length === 0) {
            try {
                const list = synth.getVoices();
                if (Array.isArray(list)) this.voices = list;
            } catch (_) {
                // ignore
            }
        }
        return typeof SpeechSynthesisUtterance !== 'undefined';
    }

    isTtsActive() {
        const settings = this.audio ? this.audio.getSettings() : { muted: false, ttsEnabled: true, voice: 0.9, master: 0.85 };
        return !settings.muted && settings.ttsEnabled && settings.master > 0.01 && settings.voice > 0.01 && this.hasNativeTts();
    }

    isSpeaking() {
        return this.speaking;
    }

    _pickVoice(preferredGender = 'male') {
        if (this.voices.length === 0) {
            const synth = this._getSynth();
            if (synth) {
                try {
                    const list = synth.getVoices();
                    if (Array.isArray(list)) this.voices = list;
                } catch (_) {
                    // ignore
                }
            }
        }
        if (this.voices.length === 0) return null;

        const idVoices = this.voices.filter((v) => /^id([-_]|$)/i.test(v.lang || '') || /indones/i.test(v.name || ''));
        const pool = idVoices.length > 0 ? idVoices : this.voices;
        const hints = preferredGender === 'female' ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;

        for (const hint of hints) {
            const found = pool.find((v) => (v.name || '').toLowerCase().includes(hint));
            if (found) return found;
        }
        // Jika hanya ada 1+ suara Indonesia, variasikan indeks untuk male vs female
        if (pool.length > 1 && preferredGender === 'female') {
            return pool[1];
        }
        return pool[0];
    }

    _setSpeakingState(isSpeaking, speakerId = null) {
        this.speaking = Boolean(isSpeaking);
        this.currentSpeaker = this.speaking ? speakerId : null;
        if (this.audio && typeof this.audio.setDucking === 'function') {
            this.audio.setDucking(this.speaking);
        }
        if (typeof this.onSpeakingChange === 'function') {
            try {
                this.onSpeakingChange(this.speaking, this.currentSpeaker);
            } catch (_) {
                // ignore UI callback errors
            }
        }
    }

    _clearWatchdog() {
        if (this.watchdogTimer) {
            clearTimeout(this.watchdogTimer);
            this.watchdogTimer = null;
        }
    }

    _cancelSpeechSynthesisOnly() {
        this._clearWatchdog();
        const synth = this._getSynth();
        if (synth) {
            try {
                synth.cancel();
            } catch (_) {
                // ignore
            }
        }
    }

    stop() {
        this.speechToken += 1;
        this._cancelSpeechSynthesisOnly();
        if (this.voiceEngine && typeof this.voiceEngine.stopVoice === 'function') {
            this.voiceEngine.stopVoice();
        }
        if (this.speaking) {
            this._setSpeakingState(false, null);
        } else if (this.audio && typeof this.audio.setDucking === 'function') {
            this.audio.setDucking(false);
        }
    }

    _playRecordedClip(heroClass, cueName, opts = {}) {
        if (!this.voiceEngine || !this.voiceEngine.hasClip(heroClass, cueName)) {
            return false;
        }
        if (this.voiceEngine.isMuted()) {
            return false;
        }
        this._cancelSpeechSynthesisOnly();
        const token = ++this.speechToken;
        this.voiceEngine.playVoice(heroClass, cueName, {
            force: Boolean(opts.force),
            cooldownMs: opts.cooldownMs,
            volume: opts.volume ?? 1.05,
            onStart: () => {
                if (token !== this.speechToken) return;
                this._setSpeakingState(true, heroClass);
            },
            onEnd: () => {
                if (token !== this.speechToken) return;
                this._setSpeakingState(false, null);
            }
        });
        return true;
    }

    hasRecordedClip(heroClass, cueName) {
        return Boolean(this.voiceEngine && this.voiceEngine.hasClip(heroClass, cueName));
    }

    _speakText(text, opts = {}) {
        const cleanText = String(text || '').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
        if (!cleanText) return false;

        if (!this.isTtsActive()) {
            return false;
        }

        const synth = this._getSynth();
        if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;

        this.stop();
        const token = ++this.speechToken;
        const settings = this.audio ? this.audio.getSettings() : { master: 0.85, voice: 0.9 };
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const picked = this._pickVoice(opts.gender || 'male');
        if (picked) {
            utterance.voice = picked;
            utterance.lang = picked.lang || 'id-ID';
        } else {
            utterance.lang = 'id-ID';
        }
        utterance.pitch = Math.max(0.45, Math.min(1.6, opts.pitch ?? 1.0));
        utterance.rate = Math.max(0.7, Math.min(1.35, opts.rate ?? 0.96));
        utterance.volume = Math.max(0.05, Math.min(1, settings.master * settings.voice * (opts.volumeScale ?? 1.0)));

        const finishIfCurrent = () => {
            if (token !== this.speechToken) return;
            this._clearWatchdog();
            this._setSpeakingState(false, null);
        };

        utterance.onstart = () => {
            if (token !== this.speechToken) return;
            this._setSpeakingState(true, opts.speakerId || null);
        };
        utterance.onend = finishIfCurrent;
        utterance.onerror = finishIfCurrent;

        // Safety watchdog jika browser tidak memicu onend
        const estMs = Math.max(3800, Math.min(22000, cleanText.length * 135));
        this._clearWatchdog();
        this.watchdogTimer = setTimeout(finishIfCurrent, estMs);

        // Set speaking state optimistically agar visualisasi langsung aktif
        this._setSpeakingState(true, opts.speakerId || null);
        try {
            synth.speak(utterance);
            return true;
        } catch (_) {
            finishIfCurrent();
            return false;
        }
    }

    /**
     * Memainkan suara karakter untuk adegan Backstory di #screen-cutscene.
     * Prioritas 1: klip rekaman/mastered khusus karakter (mis. Void Assassin cutscene_1..3.mp3).
     * Prioritas 2: Web Speech API + sintesis formant.
     */
    speakBackstoryScene(heroClass, sceneIndex, text, opts = {}) {
        const clipCue = `cutscene_${(sceneIndex || 0) + 1}`;
        if (this._playRecordedClip(heroClass, clipCue, { force: true, volume: 1.05 })) {
            return true;
        }

        const profile = HERO_VOICE_PROFILES[heroClass] || HERO_VOICE_PROFILES.WARRIOR;
        const isQuote = Boolean(opts.isQuote || String(text || '').trim().startsWith('"'));

        // Beri sedikit resonansi vokal karakter di awal adegan agar nuansa epik langsung terasa
        if (this.audio) {
            this.audio.playTypewriterVoiceBlip(heroClass, isQuote);
        }

        const spoken = this._speakText(text, {
            speakerId: heroClass,
            gender: profile.gender,
            pitch: isQuote ? profile.oathPitch : profile.pitch,
            rate: isQuote ? profile.oathRate : profile.rate,
            volumeScale: 1.0
        });
        return spoken;
    }

    /**
     * Preview suara khas karakter saat dipilih di #screen-setup.
     */
    speakHeroSelect(heroClass) {
        const profile = HERO_VOICE_PROFILES[heroClass] || HERO_VOICE_PROFILES.WARRIOR;
        if (this.audio) {
            this.audio.playHeroSelectSignature(heroClass);
        }
        if (this._playRecordedClip(heroClass, 'select', { force: true, volume: 1.02 })) {
            return true;
        }
        return this._speakText(profile.lines.select, {
            speakerId: heroClass,
            gender: profile.gender,
            pitch: profile.oathPitch,
            rate: profile.oathRate,
            volumeScale: 0.92
        });
    }

    /**
     * Memutar garis suara ultimate / signature karakter (mis. Void Assassin's
     * "Void Ambush! Kegelapan akan menelanmu!") saat klik tombol Preview Suara
     * di Setup Showcase atau konfrontasi Final Boss.
     */
    speakSignaturePreview(heroClass) {
        if (this._playRecordedClip(heroClass, 'ultimate_line', { force: true, volume: 1.1 })) {
            return true;
        }
        return this.speakHeroSelect(heroClass);
    }

    /**
     * Seruan suara karakter saat momen penting bertarung (Ultimate, Meteor, Parry, Victory, KO).
     * Dilengkapi cooldown agar tidak bertumpuk di pertarungan cepat.
     */
    speakBattleCallout(heroClass, cue) {
        const recordedMap = {
            special: 'ultimate_line',
            victory: 'victory',
            ko: 'ko'
        };
        const recordedCue = recordedMap[cue];
        if (recordedCue && this.hasRecordedClip(heroClass, recordedCue)) {
            const cooldownMs = (cue === 'victory' || cue === 'ko') ? 800 : 2800;
            return this._playRecordedClip(heroClass, recordedCue, {
                force: false,
                cooldownMs,
                volume: cue === 'special' ? 1.15 : 1.05
            });
        }

        const profile = HERO_VOICE_PROFILES[heroClass] || HERO_VOICE_PROFILES.WARRIOR;
        const line = profile.lines[cue];
        if (!line) return false;

        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const cooldownMs = (cue === 'victory' || cue === 'ko') ? 800 : 2400;
        const key = `${heroClass}_${cue}`;
        const prev = this.lastCalloutAt.get(key);
        if (prev !== undefined && now - prev < cooldownMs) return false;
        this.lastCalloutAt.set(key, now);

        return this._speakText(line, {
            speakerId: heroClass,
            gender: profile.gender,
            pitch: Math.min(1.5, profile.oathPitch * (cue === 'ko' ? 0.85 : 1.04)),
            rate: cue === 'ko' ? profile.rate * 0.88 : Math.min(1.22, profile.oathRate * 1.06),
            volumeScale: 0.95
        });
    }

    /**
     * Suara dialog Boss (mis. Oblivion Sovereign saat Boss Intro atau Fase 2 Enraged).
     */
    speakBossLine(realmId, text, isFinalBoss = false) {
        const key = isFinalBoss ? 6 : (realmId || 1);
        const profile = BOSS_VOICE_PROFILES[key] || BOSS_VOICE_PROFILES[6];
        if (this.audio) {
            this.audio.playBattleVoice({ isPlayer: false, realmId: key, isBoss: true, isFinalBoss }, 'enrage');
        }
        return this._speakText(text, {
            speakerId: `BOSS_${key}`,
            gender: profile.gender,
            pitch: profile.pitch,
            rate: profile.rate,
            volumeScale: 1.0
        });
    }
}
