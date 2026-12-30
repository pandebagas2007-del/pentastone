import { ARENA_WIDTH, GROUND_Y } from './fighter.js';

/**
 * Tunable parameters for Ultimate slow-motion, Dynamic 2D Camera, and Dramatic KO sequences.
 * All durations are in real-time seconds (`rawDt`).
 */
export const CINEMATIC_TUNING = Object.freeze({
    camera: {
        defaultFocusX: ARENA_WIDTH * 0.5,
        defaultFocusY: GROUND_Y - 165,
        zoomEaseSpeed: 7.5,
        focusEaseSpeed: 7.0,
        letterboxEaseSpeed: 9.0,
        overlayEaseSpeed: 8.5,
        maxZoom: 1.35
    },
    ultimate: {
        activationDuration: 0.36,
        activationTimeScale: 0.15,
        activationZoom: 1.24,
        activationLetterbox: 42,
        executionTimeScale: 0.38,
        executionZoom: 1.18,
        executionLetterbox: 32,
        recoveryDuration: 0.35,
        calloutDuration: 0.86,
        heroProfiles: {
            WARRIOR: {
                label: 'AETHER TITAN CLEAVE',
                accent: '#38bdf8',
                secondary: '#fde047',
                execDuration: 1.25,
                execTimeScale: 0.38,
                execZoom: 1.18
            },
            MAGE: {
                label: 'CHRONO FLARE',
                accent: '#38bdf8',
                secondary: '#c084fc',
                execDuration: 0.88,
                execTimeScale: 0.40,
                execZoom: 1.16
            },
            MAGE_METEOR: {
                label: 'COSMIC METEOR',
                accent: '#c084fc',
                secondary: '#38bdf8',
                execDuration: 1.35,
                execTimeScale: 0.36,
                execZoom: 1.20
            },
            ASSASSIN: {
                label: 'VOID AMBUSH',
                accent: '#a855f7',
                secondary: '#f0abfc',
                execDuration: 1.05,
                execTimeScale: 0.38,
                execZoom: 1.20
            },
            PALADIN: {
                label: 'SOLAR JUDGMENT',
                accent: '#facc15',
                secondary: '#fef08a',
                execDuration: 1.35,
                execTimeScale: 0.38,
                execZoom: 1.18
            }
        }
    },
    ko: {
        normal: { freezeEnd: 0.22, fallEnd: 1.75, totalDuration: 2.55, zoom: 1.26 },
        boss: { freezeEnd: 0.22, fallEnd: 1.82, totalDuration: 2.68, zoom: 1.29 },
        finalBoss: { freezeEnd: 0.24, fallEnd: 1.98, totalDuration: 3.10, zoom: 1.31 },
        practice: { freezeEnd: 0.16, fallEnd: 1.08, totalDuration: 1.55, zoom: 1.22 },
        hitStopDuration: 0.20,
        launchTimeScale: 0.22,
        fallTimeScale: 0.38,
        letterboxHeight: 46
    }
});

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
}

export class CinematicController {
    constructor() {
        this.reset();
    }

    reset() {
        this.mode = 'normal'; // 'normal' | 'ultimate' | 'ko' | 'ko_done'
        this.timeScale = 1.0;
        this.targetTimeScale = 1.0;
        this.elapsed = 0;

        this.camera = {
            zoom: 1.0,
            targetZoom: 1.0,
            focusX: CINEMATIC_TUNING.camera.defaultFocusX,
            focusY: CINEMATIC_TUNING.camera.defaultFocusY,
            targetFocusX: CINEMATIC_TUNING.camera.defaultFocusX,
            targetFocusY: CINEMATIC_TUNING.camera.defaultFocusY,
            letterbox: 0,
            targetLetterbox: 0,
            darkOverlay: 0,
            targetDarkOverlay: 0,
            speedLines: 0,
            targetSpeedLines: 0
        };

        this.ultimate = null;
        this.ko = null;
        this.callout = null;
        this.flashAlpha = 0;
        this.flashColor = '#ffffff';
        this.clock = 0;
    }

    prefersReducedMotion() {
        try {
            return Boolean(typeof window !== 'undefined'
                && window.matchMedia
                && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (_) {
            return false;
        }
    }

    getShakeScale() {
        return this.prefersReducedMotion() ? 0.35 : 1.0;
    }

    isTimerFrozen() {
        return this.mode === 'ultimate' || this.mode === 'ko' || this.mode === 'ko_done';
    }

    isInputLocked() {
        return this.mode === 'ko' || this.mode === 'ko_done';
    }

    isKoActive() {
        return this.mode === 'ko' || this.mode === 'ko_done';
    }

    /**
     * Triggers 3-beat choreographed Hero Ultimate slow-motion & camera tracking.
     * Ignored if a KO sequence is already active (KO always takes highest priority).
     */
    triggerUltimate({
        hero,
        enemy,
        profileKey = null,
        label = null,
        accent = null,
        secondary = null,
        execDuration = null,
        targetFocusGetter = null
    }) {
        if (this.mode === 'ko' || this.mode === 'ko_done') return false;

        const key = profileKey || hero?.heroClass || 'WARRIOR';
        const spec = CINEMATIC_TUNING.ultimate.heroProfiles[key] || CINEMATIC_TUNING.ultimate.heroProfiles.WARRIOR;

        this.mode = 'ultimate';
        this.elapsed = 0;
        this.ultimate = {
            hero,
            enemy,
            label: label || spec.label,
            accent: accent || spec.accent,
            secondary: secondary || spec.secondary,
            beat1Duration: CINEMATIC_TUNING.ultimate.activationDuration,
            execDuration: execDuration ?? spec.execDuration,
            recoveryDuration: CINEMATIC_TUNING.ultimate.recoveryDuration,
            execTimeScale: spec.execTimeScale ?? CINEMATIC_TUNING.ultimate.executionTimeScale,
            execZoom: spec.execZoom ?? CINEMATIC_TUNING.ultimate.executionZoom,
            targetFocusGetter
        };

        this.callout = {
            kind: 'ultimate',
            text: this.ultimate.label,
            subtext: hero?.name ? `${hero.name.toUpperCase()} — ULTIMATE` : 'COSMIC ULTIMATE',
            accent: this.ultimate.accent,
            secondary: this.ultimate.secondary,
            elapsed: 0,
            duration: CINEMATIC_TUNING.ultimate.calloutDuration
        };

        this.flashAlpha = 0.55;
        this.flashColor = this.ultimate.accent;
        return true;
    }

    /**
     * Triggers highest-priority Dramatic Slow-Motion KO Sequence.
     * Seamlessly escalates from Ultimate slow-mo without snapping back to 1.0x.
     */
    triggerKo({
        defender,
        attacker,
        isBoss = false,
        isFinalBoss = false,
        isUltimateFinish = false,
        practiceMode = false,
        onComplete = null
    }) {
        if (this.mode === 'ko' || this.mode === 'ko_done') return false;

        const escalatedFromUltimate = this.mode === 'ultimate';
        const preset = practiceMode
            ? CINEMATIC_TUNING.ko.practice
            : (isFinalBoss
                ? CINEMATIC_TUNING.ko.finalBoss
                : (isBoss ? CINEMATIC_TUNING.ko.boss : CINEMATIC_TUNING.ko.normal));

        this.mode = 'ko';
        this.elapsed = 0;
        this.ultimate = null;
        this.ko = {
            defender,
            attacker,
            isBoss: Boolean(isBoss),
            isFinalBoss: Boolean(isFinalBoss),
            isUltimateFinish: Boolean(isUltimateFinish || escalatedFromUltimate),
            practiceMode: Boolean(practiceMode),
            freezeEnd: preset.freezeEnd,
            fallEnd: preset.fallEnd,
            totalDuration: preset.totalDuration,
            peakZoom: preset.zoom,
            phase: 'freeze', // 'freeze' | 'fall' | 'settle' | 'done'
            onComplete,
            completed: false
        };

        const isCosmicFinish = !practiceMode && (this.ko.isBoss || this.ko.isUltimateFinish);
        const calloutText = practiceMode
            ? 'DUMMY K.O.!'
            : (isCosmicFinish ? 'COSMIC FINISH!' : 'K.O.!');
        const calloutAccent = practiceMode
            ? '#38bdf8'
            : (defender?.isPlayer ? '#fb7185' : (isCosmicFinish ? '#facc15' : '#ff4d8d'));

        this.callout = {
            kind: 'ko',
            text: calloutText,
            subtext: defender?.isPlayer
                ? 'GUARDIAN FALLEN'
                : (isFinalBoss ? 'OBLIVION SHATTERED' : (isBoss ? 'GUARDIAN DEFEATED' : 'TARGET ELIMINATED')),
            accent: calloutAccent,
            secondary: '#ffffff',
            elapsed: 0,
            duration: Math.min(1.65, preset.fallEnd)
        };

        // Never snap back to 1.0x if transitioning directly out of an Ultimate
        this.timeScale = Math.min(this.timeScale, CINEMATIC_TUNING.ko.launchTimeScale);
        this.targetTimeScale = 0.14;
        this.flashAlpha = isCosmicFinish ? 0.85 : 0.68;
        this.flashColor = isCosmicFinish ? '#fff7ed' : '#ffffff';
        return true;
    }

    /**
     * Advances real-time cinematic state & returns `{ rawDt, simDt }`.
     */
    update(rawDtInput, hitStop = 0) {
        const rawDt = clamp(Number.isFinite(rawDtInput) ? rawDtInput : 0, 0, 0.05);
        this.clock += rawDt;

        if (this.flashAlpha > 0) {
            this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 2.8);
        }

        if (this.callout) {
            this.callout.elapsed += rawDt;
            if (this.callout.elapsed >= this.callout.duration) {
                this.callout = null;
            }
        }

        if (this.mode === 'ultimate' && this.ultimate) {
            this._updateUltimate(rawDt);
        } else if (this.mode === 'ko' && this.ko) {
            this._updateKo(rawDt);
        } else {
            this.targetTimeScale = 1.0;
            this.camera.targetZoom = 1.0;
            this.camera.targetFocusX = CINEMATIC_TUNING.camera.defaultFocusX;
            this.camera.targetFocusY = CINEMATIC_TUNING.camera.defaultFocusY;
            this.camera.targetLetterbox = 0;
            this.camera.targetDarkOverlay = 0;
            this.camera.targetSpeedLines = 0;
        }

        // Framerate-independent exponential smoothing for timeScale and camera
        const tsSpeed = this.targetTimeScale < this.timeScale ? 18.0 : 9.5;
        this.timeScale = lerp(this.timeScale, this.targetTimeScale, 1 - Math.exp(-tsSpeed * rawDt));

        const camCfg = CINEMATIC_TUNING.camera;
        const zoomAlpha = 1 - Math.exp(-camCfg.zoomEaseSpeed * rawDt);
        const focusAlpha = 1 - Math.exp(-camCfg.focusEaseSpeed * rawDt);
        const boxAlpha = 1 - Math.exp(-camCfg.letterboxEaseSpeed * rawDt);
        const ovAlpha = 1 - Math.exp(-camCfg.overlayEaseSpeed * rawDt);

        this.camera.zoom = lerp(this.camera.zoom, clamp(this.camera.targetZoom, 1.0, camCfg.maxZoom), zoomAlpha);
        this.camera.focusX = lerp(this.camera.focusX, this.camera.targetFocusX, focusAlpha);
        this.camera.focusY = lerp(this.camera.focusY, this.camera.targetFocusY, focusAlpha);
        this.camera.letterbox = lerp(this.camera.letterbox, this.camera.targetLetterbox, boxAlpha);
        this.camera.darkOverlay = lerp(this.camera.darkOverlay, this.camera.targetDarkOverlay, ovAlpha);
        this.camera.speedLines = lerp(this.camera.speedLines, this.camera.targetSpeedLines, ovAlpha);

        const simDt = hitStop > 0 ? 0 : rawDt * this.timeScale;
        return { rawDt, simDt };
    }

    _updateUltimate(rawDt) {
        const u = this.ultimate;
        this.elapsed += rawDt;

        const beat1End = u.beat1Duration;
        const beat2End = beat1End + u.execDuration;
        const beat3End = beat2End + u.recoveryDuration;

        const heroX = u.hero ? u.hero.x : CINEMATIC_TUNING.camera.defaultFocusX;
        const heroY = u.hero ? (u.hero.y - 110) : CINEMATIC_TUNING.camera.defaultFocusY;
        const enemyX = u.enemy ? u.enemy.x : heroX;
        const enemyY = u.enemy ? (u.enemy.y - 105) : heroY;

        if (this.elapsed < beat1End) {
            // Beat 1: Activation flash — crisp near-freeze & hero focus zoom
            this.targetTimeScale = CINEMATIC_TUNING.ultimate.activationTimeScale;
            this.camera.targetZoom = CINEMATIC_TUNING.ultimate.activationZoom;
            this.camera.targetFocusX = heroX;
            this.camera.targetFocusY = heroY;
            this.camera.targetLetterbox = CINEMATIC_TUNING.ultimate.activationLetterbox;
            this.camera.targetDarkOverlay = 0.36;
            this.camera.targetSpeedLines = 0.85;
        } else if (this.elapsed < beat2End) {
            // Beat 2: Execution slow-mo — glide toward midpoint / impact target
            const p = smoothstep((this.elapsed - beat1End) / Math.max(0.01, u.execDuration));
            this.targetTimeScale = lerp(
                CINEMATIC_TUNING.ultimate.activationTimeScale + 0.14,
                u.execTimeScale,
                Math.min(1, p * 2.2)
            );
            this.camera.targetZoom = u.execZoom;

            const customFocus = u.targetFocusGetter ? u.targetFocusGetter(p) : null;
            if (customFocus) {
                this.camera.targetFocusX = customFocus.x;
                this.camera.targetFocusY = customFocus.y;
            } else {
                this.camera.targetFocusX = lerp(heroX, (heroX + enemyX) * 0.5, 0.72);
                this.camera.targetFocusY = lerp(heroY, (heroY + enemyY) * 0.5, 0.65);
            }
            this.camera.targetLetterbox = CINEMATIC_TUNING.ultimate.executionLetterbox;
            this.camera.targetDarkOverlay = 0.20;
            this.camera.targetSpeedLines = 0.32 * (1 - p * 0.5);
        } else if (this.elapsed < beat3End) {
            // Beat 3: Smooth recovery back to normal 1.0x speed & framing
            const p = smoothstep((this.elapsed - beat2End) / Math.max(0.01, u.recoveryDuration));
            this.targetTimeScale = lerp(u.execTimeScale, 1.0, p);
            this.camera.targetZoom = lerp(u.execZoom, 1.0, p);
            this.camera.targetFocusX = lerp(this.camera.targetFocusX, CINEMATIC_TUNING.camera.defaultFocusX, p);
            this.camera.targetFocusY = lerp(this.camera.targetFocusY, CINEMATIC_TUNING.camera.defaultFocusY, p);
            this.camera.targetLetterbox = lerp(CINEMATIC_TUNING.ultimate.executionLetterbox, 0, p);
            this.camera.targetDarkOverlay = lerp(0.20, 0, p);
            this.camera.targetSpeedLines = 0;
        } else {
            this.mode = 'normal';
            this.ultimate = null;
            this.targetTimeScale = 1.0;
            this.camera.targetZoom = 1.0;
            this.camera.targetFocusX = CINEMATIC_TUNING.camera.defaultFocusX;
            this.camera.targetFocusY = CINEMATIC_TUNING.camera.defaultFocusY;
            this.camera.targetLetterbox = 0;
            this.camera.targetDarkOverlay = 0;
            this.camera.targetSpeedLines = 0;
        }
    }

    _updateKo(rawDt) {
        const k = this.ko;
        this.elapsed += rawDt;

        const defX = k.defender ? k.defender.x : CINEMATIC_TUNING.camera.defaultFocusX;
        const defY = k.defender ? (k.defender.y - 78) : CINEMATIC_TUNING.camera.defaultFocusY;
        const winX = k.attacker ? k.attacker.x : CINEMATIC_TUNING.camera.defaultFocusX;
        const winY = k.attacker ? (k.attacker.y - 105) : CINEMATIC_TUNING.camera.defaultFocusY;

        if (this.elapsed < k.freezeEnd) {
            // Phase A: Fatal impact freeze
            k.phase = 'freeze';
            this.targetTimeScale = 0.14;
            this.camera.targetZoom = k.peakZoom;
            this.camera.targetFocusX = defX;
            this.camera.targetFocusY = defY;
            this.camera.targetLetterbox = CINEMATIC_TUNING.ko.letterboxHeight;
            this.camera.targetDarkOverlay = 0.30;
            this.camera.targetSpeedLines = 0.92;
        } else if (this.elapsed < k.fallEnd) {
            // Phase B: Slow-motion launch, fall, and ground bounce tracking the fallen fighter
            k.phase = 'fall';
            const p = smoothstep((this.elapsed - k.freezeEnd) / Math.max(0.01, k.fallEnd - k.freezeEnd));
            this.targetTimeScale = lerp(CINEMATIC_TUNING.ko.launchTimeScale, CINEMATIC_TUNING.ko.fallTimeScale, p);
            this.camera.targetZoom = lerp(k.peakZoom, k.peakZoom - 0.04, p);
            this.camera.targetFocusX = defX;
            this.camera.targetFocusY = Math.min(GROUND_Y - 55, defY);
            this.camera.targetLetterbox = 40;
            this.camera.targetDarkOverlay = 0.18 * (1 - p * 0.4);
            this.camera.targetSpeedLines = 0.35 * (1 - p);
        } else if (this.elapsed < k.totalDuration) {
            // Phase C: Dramatic settle & winner beat
            k.phase = 'settle';
            const p = smoothstep((this.elapsed - k.fallEnd) / Math.max(0.01, k.totalDuration - k.fallEnd));
            this.targetTimeScale = p < 0.5
                ? lerp(CINEMATIC_TUNING.ko.fallTimeScale, 0.85, p * 2)
                : lerp(0.85, 1.0, (p - 0.5) * 2);
            this.camera.targetZoom = lerp(k.peakZoom - 0.04, 1.06, p);
            this.camera.targetFocusX = lerp(defX, (defX * 0.55 + winX * 0.45), p * 0.7);
            this.camera.targetFocusY = lerp(Math.min(GROUND_Y - 55, defY), (defY * 0.5 + winY * 0.5), p * 0.5);
            this.camera.targetLetterbox = lerp(40, k.practiceMode ? 0 : 18, p);
            this.camera.targetDarkOverlay = lerp(0.10, 0, p);
            this.camera.targetSpeedLines = 0;

            if (k.attacker && !k.attacker.victoryMode && k.attacker.hp > 0 && p > 0.25) {
                k.attacker.triggerVictory();
            }
        } else {
            // Phase D: Hand off cleanly to stage clear / victory / defeat / practice revive
            k.phase = 'done';
            this.targetTimeScale = 1.0;
            this.camera.targetZoom = 1.0;
            this.camera.targetLetterbox = 0;
            this.camera.targetDarkOverlay = 0;
            this.camera.targetSpeedLines = 0;

            if (!k.completed) {
                k.completed = true;
                const cb = k.onComplete;
                if (k.practiceMode) {
                    this.mode = 'normal';
                    this.ko = null;
                } else {
                    this.mode = 'ko_done';
                }
                if (cb) cb();
            }
        }
    }

    /**
     * Computes clamped screen-space camera center & zoom so zooming/panning on any fighter
     * (even pinned at arena walls) NEVER exposes black margins outside the overscanned background.
     */
    computeScreenCamera(vw, vh, worldOffsetX, worldOffsetY, worldScale, impactZoom = 0, safeMargin = 20) {
        const zoom = clamp(this.camera.zoom + Math.min(0.04, impactZoom || 0), 1.0, CINEMATIC_TUNING.camera.maxZoom);
        if (zoom <= 1.0005) {
            return { zoom: 1.0, camX: vw * 0.5, camY: vh * 0.5 };
        }

        const rawCamX = worldOffsetX + this.camera.focusX * worldScale;
        const rawCamY = worldOffsetY + this.camera.focusY * worldScale;

        // Visible world-screen half-extents at zoom `zoom`
        const halfW = vw / (2 * zoom);
        const halfH = vh / (2 * zoom);

        const minCamX = halfW - safeMargin;
        const maxCamX = vw - halfW + safeMargin;
        const minCamY = halfH - safeMargin;
        const maxCamY = vh - halfH + safeMargin;

        const camX = minCamX <= maxCamX ? clamp(rawCamX, minCamX, maxCamX) : vw * 0.5;
        const camY = minCamY <= maxCamY ? clamp(rawCamY, minCamY, maxCamY) : vh * 0.5;

        return { zoom, camX, camY };
    }
}
