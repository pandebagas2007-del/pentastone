import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from './fighter.js';
import {
    getHeroProfile,
    resolveAnimationAction,
    resolveStripOrAtlasFrame,
    computeProceduralPose
} from './animation.js';

/**
 * Renderer 2D/2.5D bergaya Tekken dengan kinematika pertarungan realistis
 * dan 6 animasi kemunculan musuh (state 'spawning') sesuai elemen masing-masing planet.
 */
const ENEMY_PALETTES = {
    1: { primary: '#ea580c', secondary: '#450a0a', glow: '#fb923c', particle: '#ff6b35' }, // Lava / Tanah
    2: { primary: '#38bdf8', secondary: '#1e1b4b', glow: '#7dd3fc', particle: '#7dd3fc' }, // Es / Kristal
    3: { primary: '#10b981', secondary: '#064e3b', glow: '#6ee7b7', particle: '#34d399' }, // Rerumputan & Sulur
    4: { primary: '#a855f7', secondary: '#2e1065', glow: '#d8b4fe', particle: '#c084fc' }, // Roda Gigi & Rerobotan
    5: { primary: '#eab308', secondary: '#422006', glow: '#fef08a', particle: '#fde047' }, // Cahaya Emas
    6: { primary: '#7c3aed', secondary: '#090014', glow: '#f43f5e', particle: '#a855f7' }  // Black Hole / Void
};

const HERO_ANIMATIONS = {
    WARRIOR: {
        idle: [0, 0], walk: [0, 1, 2, 3], walkRate: 7,
        jump: [3, 1], dash: [3, 2], block: [3, 0],
        light: { row: 1, frames: [0, 1, 2, 3], lunge: [-8, 24, 34, 8] },
        heavy: { row: 2, frames: [0, 1, 2, 3], lunge: [-16, 20, 42, 12] },
        special: { row: 2, frames: [0, 1, 2, 3], lunge: [-10, 28, 38, 6] },
        dashHue: 'hue-rotate(190deg) saturate(1.5)'
    },
    MAGE: {
        idle: [0, 0], walk: [0, 1, 2, 3], walkRate: 5.2,
        jump: [3, 1], dash: [3, 2], block: [3, 1],
        light: { row: 1, frames: [0, 1, 2, 3], lunge: [-2, 12, 14, 2] },
        heavy: { row: 1, frames: [0, 2, 3, 1], lunge: [-8, 16, 22, 4] },
        special: { row: 3, frames: [0, 1, 2, 3], lunge: [0, 0, 0, 0] },
        dashHue: 'hue-rotate(270deg) saturate(1.7)'
    },
    ASSASSIN: {
        idle: [0, 0], walk: [0, 1, 2, 3], walkRate: 10,
        jump: [3, 1], dash: [3, 2], block: [3, 0],
        light: { row: 1, frames: [0, 1, 2, 3], lunge: [-12, 34, 52, 14] },
        heavy: { row: 2, frames: [0, 1, 2, 3], lunge: [-20, 32, 58, 12] },
        special: { row: 2, frames: [0, 1, 2, 3], lunge: [0, 0, 0, 0] },
        dashHue: 'hue-rotate(125deg) saturate(1.8)'
    },
    PALADIN: {
        idle: [0, 0], walk: [0, 1, 2, 3], walkRate: 5,
        jump: [3, 1], dash: [3, 2], block: [3, 0],
        light: { row: 1, frames: [0, 2, 1, 3], lunge: [-6, 18, 24, 8] },
        heavy: { row: 1, frames: [0, 1, 2, 3], lunge: [-14, 18, 34, 10] },
        special: { row: 2, frames: [0, 1, 2, 3], lunge: [0, 0, 0, 0] },
        dashHue: 'hue-rotate(35deg) saturate(1.5)'
    }
};

const FIREBALL_FRAME_COLUMNS = 4;
const FIREBALL_FRAME_ROWS = 4;
const FIREBALL_FRAME_RATE = 18;

export class ArenaRenderer {
    constructor(assets) {
        this.assets = assets;
        this.lastTimerBottomPx = null;
        // Reusable offscreen scratch canvas for silhouette-clipped hit flashes (zero per-frame allocations)
        this.fxCanvas = document.createElement('canvas');
        this.fxCanvas.width = 512;
        this.fxCanvas.height = 512;
        this.fxCtx = this.fxCanvas.getContext('2d');
    }

    ensureFxScratchSize(w, h) {
        const needW = Math.max(64, Math.ceil(w));
        const needH = Math.max(64, Math.ceil(h));
        if (this.fxCanvas.width < needW) this.fxCanvas.width = Math.min(1024, needW + 64);
        if (this.fxCanvas.height < needH) this.fxCanvas.height = Math.min(1024, needH + 64);
    }

    /**
     * Renders a crisp silhouette-only white-crimson impact flash onto `ctx` without square artifacts.
     */
    drawSilhouetteTinted(ctx, sourceCanvas, dx, dy, dw, dh, tintColor, alpha) {
        if (!sourceCanvas || alpha <= 0.01) return;
        const sw = sourceCanvas.width;
        const sh = sourceCanvas.height;
        if (sw <= 0 || sh <= 0) return;

        this.ensureFxScratchSize(sw, sh);
        const fctx = this.fxCtx;
        fctx.save();
        fctx.globalCompositeOperation = 'source-over';
        fctx.clearRect(0, 0, sw, sh);
        fctx.drawImage(sourceCanvas, 0, 0);
        fctx.globalCompositeOperation = 'source-atop';
        fctx.fillStyle = tintColor;
        fctx.fillRect(0, 0, sw, sh);
        fctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(this.fxCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
        ctx.restore();
    }

    render(ctx, canvas, battle, viewport = null) {
        const { player, enemy, combat, realm, timer, config, state, cinematic, warriorUltimate, mageMeteor, assassinUltimate, paladinUltimate } = battle;
        const dpr = viewport?.dpr || 1;
        const vw = viewport?.width || (canvas.width / dpr);
        const vh = viewport?.height || (canvas.height / dpr);

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#04060e';
        ctx.fillRect(0, 0, vw, vh);

        // Screen shake (softened automatically under prefers-reduced-motion)
        let shakeMag = combat.shakeTimer > 0 ? combat.shakeMagnitude : 0;
        if (warriorUltimate) {
            shakeMag = Math.max(shakeMag, warriorUltimate.shakeMagnitude);
        }
        if (mageMeteor) {
            shakeMag = Math.max(shakeMag, mageMeteor.shakeMagnitude);
        }
        if (assassinUltimate) {
            shakeMag = Math.max(shakeMag, assassinUltimate.shakeMagnitude);
        }
        if (paladinUltimate) {
            shakeMag = Math.max(shakeMag, paladinUltimate.shakeMagnitude);
        }
        if (enemy.state === 'spawning' && realm.id === 1) {
            shakeMag = Math.max(shakeMag, 6);
        }
        const shakeScale = cinematic ? cinematic.getShakeScale() : 1.0;
        const effectiveShake = Math.min(20, shakeMag * shakeScale);
        const shakeX = effectiveShake > 0 ? (Math.random() - 0.5) * effectiveShake * 2 : 0;
        const shakeY = effectiveShake > 0 ? (Math.random() - 0.5) * effectiveShake * 2 : 0;

        // Compute decoupled combat world transform (keeps 1280x720 physics 100% deterministic)
        const viewportAspect = vw / Math.max(1, vh);
        const arenaAspect = ARENA_WIDTH / ARENA_HEIGHT;
        let worldScale;
        let worldOffsetX;
        let floorScreenY;
        let worldOffsetY;

        if (viewportAspect >= arenaAspect) {
            // 16:9 Desktop & Ultrawide: fill full height, seamlessly extend backdrop & floor horizontally
            worldScale = vh / ARENA_HEIGHT;
            worldOffsetX = (vw - ARENA_WIDTH * worldScale) / 2;
            worldOffsetY = 0;
            floorScreenY = GROUND_Y * worldScale;
        } else {
            // Narrower Desktop & Portrait Mobile: fill full width edge-to-edge with clean floor horizon
            worldScale = vw / ARENA_WIDTH;
            worldOffsetX = 0;
            floorScreenY = Math.round(vh * (viewportAspect < 0.85 ? 0.64 : 0.81));
            worldOffsetY = floorScreenY - GROUND_Y * worldScale;
        }

        // Dynamic Clamped 2D World Camera (zoom & focus tracking with zero black edge leaks)
        const cam = cinematic
            ? cinematic.computeScreenCamera(vw, vh, worldOffsetX, worldOffsetY, worldScale, combat.impactZoom || 0, 20)
            : {
                zoom: 1 + Math.min(0.045, combat.impactZoom || 0),
                camX: worldOffsetX + Math.max(260, Math.min(ARENA_WIDTH - 260, (player.x + enemy.x) * 0.5)) * worldScale,
                camY: floorScreenY - 120 * worldScale
            };

        ctx.save();
        if (cam.zoom > 1.0005) {
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.scale(cam.zoom, cam.zoom);
            ctx.translate(-cam.camX, -cam.camY);
        }

        // LAYER 1: Full-Viewport aspect-cover Background + Full-Width Floor (zero black bars!)
        this.drawArenaBackground(ctx, realm.id, enemy.phase, vw, vh, shakeX, shakeY);
        this.drawPlatform(ctx, realm.id, vw, vh, floorScreenY + shakeY);

        // LAYER 2: Logical 1280x720 Combat Stage (fighters, ultimates, projectiles, sparks, text)
        ctx.save();
        ctx.translate(worldOffsetX + shakeX, worldOffsetY + shakeY);
        ctx.scale(worldScale, worldScale);

        warriorUltimate?.drawBehind(ctx);
        mageMeteor?.drawBehind(ctx);
        assassinUltimate?.drawBehind(ctx);
        paladinUltimate?.drawBehind(ctx);

        this.drawStoneAuras(ctx, player);
        this.drawFighter(ctx, player, realm.id, combat);

        if (enemy.state === 'spawning') {
            const progress = Math.max(0, Math.min(1, 1 - (enemy.stateTimer / enemy.spawnDuration)));
            this.drawElementalSpawn(ctx, enemy, realm.id, progress);
        } else {
            this.drawFighter(ctx, enemy, realm.id, combat);
        }

        warriorUltimate?.drawInFront(ctx);
        mageMeteor?.drawInFront(ctx);
        assassinUltimate?.drawInFront(ctx);
        paladinUltimate?.drawInFront(ctx);

        for (const projectile of combat.projectiles) {
            this.drawFireball(ctx, projectile);
        }

        // Shockwave rings
        for (const sw of (combat.shockwaves || [])) {
            const alpha = Math.max(0, sw.life / sw.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = sw.color;
            ctx.shadowColor = sw.color;
            ctx.shadowBlur = 14;
            ctx.lineWidth = Math.max(1.2, sw.lineWidth * alpha);
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Instantaneous starburst hit-flashes
        for (const hf of (combat.hitFlashes || [])) {
            const alpha = Math.max(0, hf.life / hf.maxLife);
            ctx.save();
            ctx.translate(hf.x, hf.y);
            ctx.rotate(hf.angle);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = hf.color;
            ctx.shadowBlur = 20;
            const r = hf.radius * (1.2 - alpha * 0.35);
            ctx.beginPath();
            for (let i = 0; i < hf.rays * 2; i++) {
                const rad = i % 2 === 0 ? r : r * 0.22;
                const ang = (i * Math.PI) / hf.rays;
                const px = Math.cos(ang) * rad;
                const py = Math.sin(ang) * rad;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // Directional sparks & soft dust puffs
        const elemColor = (ENEMY_PALETTES[realm.id] || ENEMY_PALETTES[1]).particle;
        for (const p of combat.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.save();
            if (p.kind === 'dust') {
                ctx.globalAlpha = alpha * 0.55;
                const dustGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
                dustGrad.addColorStop(0, p.color);
                dustGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
                ctx.fillStyle = dustGrad;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            } else if (p.kind === 'spark') {
                const col = p.color === '#ffd166' ? elemColor : p.color;
                const speed = Math.hypot(p.vx, p.vy) || 1;
                const dx = (p.vx / speed) * Math.min(p.length || 14, speed * 0.045 + 4);
                const dy = (p.vy / speed) * Math.min(p.length || 14, speed * 0.045 + 4);
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = col;
                ctx.shadowColor = col;
                ctx.shadowBlur = 8;
                ctx.lineCap = 'round';
                ctx.lineWidth = Math.max(1.5, p.size * 0.72 * alpha);
                ctx.beginPath();
                ctx.moveTo(p.x - dx, p.y - dy);
                ctx.lineTo(p.x + dx * 0.45, p.y + dy * 0.45);
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = Math.max(1, p.size * 0.3 * alpha);
                ctx.stroke();
            } else {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color === '#ffd166' ? elemColor : p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        ctx.globalAlpha = 1;

        for (const ft of combat.floatingTexts) {
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.font = '900 24px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 4;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;

        ctx.restore(); // end logical 1280x720 world transform
        ctx.restore(); // end dynamic world camera transform

        // LAYER 2.5: Screen-space cinematic framing (vignette, speed lines, flash, letterbox)
        // Drawn BEFORE Tekken HUD so HP/MP bars and Timer 99 stay 100% crisp and unobstructed!
        if (cinematic) {
            this.drawCinematicFraming(ctx, vw, vh, cinematic, realm.id);
        }

        // LAYER 3: Full-Viewport Responsive Screen-Space Tekken HUD (never zoomed or shifted)
        this.drawTekkenHud(ctx, vw, vh, player, enemy, timer, config, state, realm.id, battle.practiceMode);

        // LAYER 3.5: Stylized Screen-Space Ultimate / K.O.! / COSMIC FINISH! Callout Banner
        if (cinematic && cinematic.callout) {
            this.drawCinematicCallout(ctx, vw, vh, cinematic.callout);
        }
        ctx.restore();
    }

    drawCinematicFraming(ctx, vw, vh, cinematic, realmId) {
        const cam = cinematic.camera;
        const accent = cinematic.callout?.accent || (ENEMY_PALETTES[realmId] || ENEMY_PALETTES[1]).glow;

        // Subtle cosmic spotlight dimming vignette around edges
        if (cam.darkOverlay > 0.01) {
            ctx.save();
            const vig = ctx.createRadialGradient(
                vw * 0.5, vh * 0.52, Math.min(vw, vh) * 0.22,
                vw * 0.5, vh * 0.52, Math.max(vw, vh) * 0.72
            );
            vig.addColorStop(0, `rgba(4, 6, 18, ${(cam.darkOverlay * 0.28).toFixed(3)})`);
            vig.addColorStop(1, `rgba(2, 4, 14, ${(cam.darkOverlay * 1.15).toFixed(3)})`);
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, vw, vh);
            ctx.restore();
        }

        // Radial anime/fighting-game speed lines during Ultimate flash & KO impact
        if (cam.speedLines > 0.02) {
            ctx.save();
            ctx.translate(vw * 0.5, vh * 0.5);
            ctx.globalCompositeOperation = 'lighter';
            const lineCount = 26;
            const maxR = Math.hypot(vw, vh) * 0.58;
            const innerR = Math.min(vw, vh) * 0.34;
            for (let i = 0; i < lineCount; i++) {
                const ang = (i / lineCount) * Math.PI * 2 + Math.sin(cinematic.clock * 14 + i) * 0.03;
                const jitter = 0.82 + 0.28 * Math.sin(cinematic.clock * 24 + i * 2.1);
                ctx.strokeStyle = i % 3 === 0 ? accent : '#ffffff';
                ctx.globalAlpha = cam.speedLines * (i % 3 === 0 ? 0.30 : 0.16);
                ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.3;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * innerR * jitter, Math.sin(ang) * innerR * jitter);
                ctx.lineTo(Math.cos(ang) * maxR, Math.sin(ang) * maxR);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Crisp top & bottom cinematic letterbox bars
        if (cam.letterbox > 0.5) {
            const barH = Math.min(vh * 0.11, cam.letterbox);
            ctx.save();
            ctx.fillStyle = 'rgba(2, 4, 12, 0.90)';
            ctx.fillRect(0, 0, vw, barH);
            ctx.fillRect(0, vh - barH, vw, barH);
            ctx.strokeStyle = accent;
            ctx.globalAlpha = 0.42;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, barH);
            ctx.lineTo(vw, barH);
            ctx.moveTo(0, vh - barH);
            ctx.lineTo(vw, vh - barH);
            ctx.stroke();
            ctx.restore();
        }

        // Brief impact flash pulse
        if (cinematic.flashAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.45, cinematic.flashAlpha * 0.52);
            ctx.fillStyle = cinematic.flashColor || '#ffffff';
            ctx.fillRect(0, 0, vw, vh);
            ctx.restore();
        }
    }

    drawCinematicCallout(ctx, vw, vh, callout) {
        const progress = Math.max(0, Math.min(1, callout.elapsed / Math.max(0.01, callout.duration)));
        const fadeIn = Math.min(1, callout.elapsed / 0.10);
        const fadeOut = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;
        const alpha = fadeIn * fadeOut;
        if (alpha <= 0.01) return;

        const isKo = callout.kind === 'ko';
        const popScale = fadeIn < 1 ? (1.42 - 0.42 * fadeIn) : (1.0 + Math.sin(progress * Math.PI) * 0.04);
        const centerY = isKo ? Math.round(vh * 0.36) : Math.round(vh * 0.28);
        const mainSize = Math.round(Math.max(28, Math.min(isKo ? 64 : 44, vw * (isKo ? 0.048 : 0.032))));
        const subSize = Math.round(Math.max(11, Math.min(16, vw * 0.011)));

        ctx.save();
        ctx.translate(vw * 0.5, centerY);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = alpha;

        // Sleek chamfered energy ribbon backing behind banner text
        const bannerW = Math.min(vw * 0.82, Math.max(320, callout.text.length * mainSize * 0.72 + 90));
        const bannerH = mainSize * 1.48;
        const ribbonGrad = ctx.createLinearGradient(-bannerW / 2, 0, bannerW / 2, 0);
        ribbonGrad.addColorStop(0, 'rgba(6, 10, 26, 0)');
        ribbonGrad.addColorStop(0.22, 'rgba(6, 10, 26, 0.82)');
        ribbonGrad.addColorStop(0.78, 'rgba(6, 10, 26, 0.82)');
        ribbonGrad.addColorStop(1, 'rgba(6, 10, 26, 0)');
        ctx.fillStyle = ribbonGrad;
        ctx.fillRect(-bannerW / 2, -bannerH * 0.55, bannerW, bannerH);

        // Glowing top & bottom accent hairlines
        ctx.strokeStyle = callout.accent || '#38bdf8';
        ctx.shadowColor = callout.accent || '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.lineWidth = isKo ? 2.5 : 2;
        ctx.beginPath();
        ctx.moveTo(-bannerW * 0.42, -bannerH * 0.55);
        ctx.lineTo(bannerW * 0.42, -bannerH * 0.55);
        ctx.moveTo(-bannerW * 0.42, bannerH * 0.45);
        ctx.lineTo(bannerW * 0.42, bannerH * 0.45);
        ctx.stroke();

        // Subtext eyebrow
        if (callout.subtext) {
            ctx.shadowBlur = 8;
            ctx.font = `800 ${subSize}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = callout.secondary || '#f8fafc';
            ctx.fillText(callout.subtext, 0, -mainSize * 0.54);
        }

        // Main epic callout text
        ctx.font = `900 italic ${mainSize}px "Cinzel", "Segoe UI", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(4, mainSize * 0.11);
        ctx.strokeStyle = '#050814';
        ctx.shadowColor = callout.accent || '#38bdf8';
        ctx.shadowBlur = 24;
        ctx.strokeText(callout.text, 0, 6);

        const textGrad = ctx.createLinearGradient(0, -mainSize * 0.45, 0, mainSize * 0.55);
        textGrad.addColorStop(0, '#ffffff');
        textGrad.addColorStop(0.55, callout.secondary || '#fde047');
        textGrad.addColorStop(1, callout.accent || '#38bdf8');
        ctx.fillStyle = textGrad;
        ctx.fillText(callout.text, 0, 6);

        ctx.restore();
    }

    drawArenaBackground(ctx, realmId, bossPhase, vw, vh, shakeX = 0, shakeY = 0) {
        const bgVideo = this.assets.getVideo(`stage_bg_${realmId}`);
        const bgImg = this.assets.get(`realm_bg_${realmId}`);
        const hasVideo = bgVideo && bgVideo.readyState >= 2 && bgVideo.videoWidth > 0 && bgVideo.videoHeight > 0;
        const source = hasVideo ? bgVideo : bgImg;

        // Overscan prevents black edge leaks even during 1.32x camera zoom + heavy screen shake
        const overscan = 42;
        const targetW = vw + overscan * 2;
        const targetH = vh + overscan * 2;

        if (source) {
            const srcW = hasVideo ? source.videoWidth : source.width;
            const srcH = hasVideo ? source.videoHeight : source.height;
            const coverScale = Math.max(targetW / Math.max(1, srcW), targetH / Math.max(1, srcH));
            const drawW = srcW * coverScale;
            const drawH = srcH * coverScale;
            const drawX = -overscan + (targetW - drawW) / 2 + shakeX * 0.55;
            const drawY = -overscan + (targetH - drawH) / 2 + shakeY * 0.55;
            ctx.drawImage(source, drawX, drawY, drawW, drawH);

            ctx.fillStyle = bossPhase >= 2 ? 'rgba(40, 0, 60, 0.36)' : 'rgba(5, 8, 22, 0.26)';
            ctx.fillRect(0, 0, vw, vh);
        } else {
            const grad = ctx.createRadialGradient(vw / 2, vh * 0.36, 20, vw / 2, vh * 0.36, Math.max(vw, vh) * 0.72);
            grad.addColorStop(0, bossPhase >= 2 ? '#581c87' : '#2e1065');
            grad.addColorStop(1, '#030108');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, vw, vh);
        }

        // Top readability vignette behind the Tekken HUD
        const topScrim = ctx.createLinearGradient(0, 0, 0, Math.min(140, vh * 0.24));
        topScrim.addColorStop(0, 'rgba(4, 7, 18, 0.72)');
        topScrim.addColorStop(1, 'rgba(4, 7, 18, 0)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, vw, Math.min(140, vh * 0.24));
    }

    drawPlatform(ctx, realmId, vw, vh, floorY) {
        const pal = ENEMY_PALETTES[realmId] || ENEMY_PALETTES[1];
        const overscan = 48;
        const floorGrad = ctx.createLinearGradient(0, floorY, 0, vh + overscan);
        floorGrad.addColorStop(0, pal.secondary);
        floorGrad.addColorStop(0.55, '#070b18');
        floorGrad.addColorStop(1, '#02040a');
        ctx.fillStyle = floorGrad;
        ctx.globalAlpha = 0.88;
        ctx.fillRect(-overscan, floorY, vw + overscan * 2, vh - floorY + overscan * 2);
        ctx.globalAlpha = 1;

        // Luminous edge-to-edge ground horizon line
        ctx.save();
        ctx.strokeStyle = pal.glow;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-overscan, floorY);
        ctx.lineTo(vw + overscan, floorY);
        ctx.stroke();
        ctx.restore();
    }

    drawStoneAuras(ctx, player) {
        if (player.stones.length === 0) return;
        ctx.save();
        player.stones.forEach((stId, idx) => {
            const angle = player.animTime * 2.2 + (idx * Math.PI * 2) / player.stones.length;
            const ox = player.x + Math.cos(angle) * 64;
            const oy = player.y - player.height * 0.65 + Math.sin(angle * 1.4) * 20;
            const colors = { POWER: '#f97316', SPACE: '#38bdf8', REALITY: '#10b981', TIME: '#a855f7', MIND: '#facc15' };
            ctx.fillStyle = colors[stId] || '#fff';
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(ox, oy, 6, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    drawFighter(ctx, f, realmId, combat = null) {
        const sheetKey = f.isPlayer
            ? `hero_${f.heroClass}`
            : (f.isBoss ? `boss_${realmId}` : `minion_${realmId}`);
        const sheet = this.assets.getSheet(sheetKey);
        const strips = this.assets.getStrips(sheetKey);
        const sprite = this.assets.getSprite(sheetKey);
        const targetH = f.isBoss ? 250 : (f.isPlayer ? 215 : 195);

        ctx.save();
        ctx.globalAlpha = 1;
        // Altitude-responsive soft ground shadow
        const altitude = Math.max(0, GROUND_Y - f.y);
        const altFactor = Math.max(0.42, 1 - altitude / 340);
        const shadowRx = f.width * (f.state === 'ko' ? 1.25 : 0.96) * altFactor;
        const shadowRy = 16 * altFactor;
        const shadowGrad = ctx.createRadialGradient(f.x, GROUND_Y + 4, 5, f.x, GROUND_Y + 4, shadowRx);
        shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.68 * altFactor).toFixed(2)})`);
        shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 4, shadowRx, shadowRy, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!f.isPlayer && f.paladinUltimateRotation) {
            const pivotY = f.y - f.height / 2;
            ctx.translate(f.x, pivotY);
            ctx.rotate(f.paladinUltimateRotation);
            ctx.translate(-f.x, -pivotY);
        }

        if (f.isPlayer && f.heroClass === 'PALADIN' && f.paladinUltimateActive) {
            const paladinSprite = this.assets.get('paladin_ultimate_sprite');
            if (paladinSprite) {
                this.drawPaladinUltimateFighter(ctx, f, paladinSprite, targetH, combat);
            } else if (sheet || strips) {
                this.drawSheetAnimatedFighter(ctx, f, realmId, sheet, strips, targetH, combat);
            }
        } else if (sheet || strips) {
            this.drawSheetAnimatedFighter(ctx, f, realmId, sheet, strips, targetH, combat);
        } else if (sprite) {
            this.drawArticulatedPuppet(ctx, f, realmId, sprite, targetH, combat);
        }

        ctx.restore();

        // Post-ground Boss rising cosmic embers in unrotated world space (ONLY after Boss rests on floor)
        if (!f.isPlayer && f.isBoss && f.state === 'ko' && f.koGrounded && f.koRestTimer > 0.22) {
            this.drawBossKoEmbers(ctx, f, realmId, targetH);
        }
    }

    drawPaladinUltimateFighter(ctx, f, sprite, targetH, combat = null) {
        if (!sprite || !sprite.width || !sprite.height) {
            return;
        }
        const drawW = targetH * sprite.width / sprite.height;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.paladinUltimateRotation || 0);
        ctx.scale(
            f.facing * (f.paladinUltimateScaleX || 1),
            f.squashY * (f.paladinUltimateScaleY || 1)
        );
        ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
        this.drawCombatOverlayEffects(ctx, f, f.realmId, combat);
    }

    /**
     * Computes high-frequency impact micro-shake that vibrates the struck fighter
     * even while character frames are frozen during combat.hitStop > 0.
     */
    getHitStopJitter(f, combat) {
        if (combat && combat.hitStop > 0 && combat.hitStopTarget === f) {
            return Math.sin(combat.hitStopClock * 175) * 3.0;
        }
        if (f.hitShakeTimer > 0) {
            return Math.sin(f.animTime * 95) * f.hitShakeIntensity * Math.min(1, f.hitShakeTimer / 0.14);
        }
        return 0;
    }

    /**
     * Plays 14-state fighting animations via `animation.js`:
     *   - Uses registered high-frame horizontal strips first (60-75 frame pipeline)
     *   - Falls back cleanly to existing 4-frame JSON atlas / 4x3 sheet
     *   - Applies foot-locked procedural kinematics, hero-specific hover glow,
     *     motion afterimages, silhouette-clipped white-crimson hurt flashes,
     *     and hero-tailored procedural weapon smears.
     */
    drawSheetAnimatedFighter(ctx, f, realmId, sheet, strips, targetH, combat = null) {
        const action = f.animAction || resolveAnimationAction(f);
        const profile = getHeroProfile(f.heroClass);
        const resolved = resolveStripOrAtlasFrame(sheet, strips, action, f, HERO_ANIMATIONS);
        if (!resolved || !resolved.frame) return;

        const { frame, baseHeight, footOffsetY, hasRealKoPose } = resolved;
        const pose = computeProceduralPose(f, action, profile);
        const enemyPal = !f.isPlayer ? (ENEMY_PALETTES[realmId] || ENEMY_PALETTES[1]) : null;
        const activeGlow = enemyPal ? enemyPal.glow : profile.glow;
        const normScale = targetH / Math.max(1, baseHeight);
        const drawW = frame.contentW * normScale;
        const drawH = frame.contentH * normScale;
        const dx = -(frame.anchorX ?? frame.contentW / 2) * normScale;
        const dy = -(frame.footY ?? frame.contentH) * normScale + (footOffsetY || 0);

        // If the strip already depicts a genuine fallen KO pose, keep it upright on the ground instead of double-rotating!
        const effectiveTilt = (action === 'ko' && hasRealKoPose) ? 0 : pose.tilt;
        const effectiveOffsetY = (action === 'ko' && hasRealKoPose) ? 0 : pose.offsetY;

        const hitJitterX = this.getHitStopJitter(f, combat);
        const worldX = f.x + pose.offsetX * f.facing + hitJitterX;
        const worldY = f.y + effectiveOffsetY;

        // Subtle Chrono Mage levitation foot-glow halo anchored to the ground plane
        if (pose.hoverGlowAlpha > 0 && profile.hoverGlowColor && f.isGrounded()) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowGrad = ctx.createRadialGradient(f.x, GROUND_Y + 2, 4, f.x, GROUND_Y + 2, 58);
            glowGrad.addColorStop(0, profile.hoverAccentColor || '#fde047');
            glowGrad.addColorStop(0.45, profile.hoverGlowColor);
            glowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.globalAlpha = pose.hoverGlowAlpha * 0.65;
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.ellipse(f.x, GROUND_Y + 2, 58, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = profile.hoverGlowColor;
            ctx.lineWidth = 2;
            ctx.globalAlpha = pose.hoverGlowAlpha * 0.7;
            ctx.beginPath();
            ctx.ellipse(f.x, GROUND_Y + 2, 42 + Math.sin(f.animTime * 4) * 4, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Spawn motion afterimages on fast bursts (dash, heavy peak, combo finisher, special)
        const prog = f.stateProgress || 0;
        const frozen = Boolean(combat && combat.hitStop > 0);
        const shouldTrail = !frozen && (
            action === 'dash'
            || (action === 'heavy' && prog >= 0.30 && prog <= 0.70)
            || (action === 'light' && f.comboStep === 3 && prog >= 0.25 && prog <= 0.68)
            || (action === 'special' && prog >= 0.18 && prog <= 0.74)
        );
        if (shouldTrail && f.afterimageTimer <= 0) {
            f.afterimageTimer = action === 'dash' ? profile.afterimageInterval : profile.afterimageInterval * 1.35;
            f.afterimages.push({
                x: worldX,
                y: worldY,
                facing: f.facing,
                scaleX: pose.scaleX,
                scaleY: pose.scaleY,
                tilt: pose.tilt,
                shearX: pose.shearX,
                frame,
                dx,
                dy,
                drawW,
                drawH,
                life: 0.20,
                maxLife: 0.20,
                glow: profile.glow,
                tint: profile.trailTint
            });
            if (f.afterimages.length > (profile.afterimageCount || 5)) {
                f.afterimages.shift();
            }
        }

        // Draw elemental-tinted translucent afterimage silhouettes behind fighter
        for (const ghost of f.afterimages) {
            const a = Math.max(0, ghost.life / ghost.maxLife) * 0.36;
            ctx.save();
            ctx.translate(ghost.x, ghost.y);
            ctx.scale(ghost.facing * ghost.scaleX, ghost.scaleY);
            ctx.rotate(ghost.tilt);
            if (ghost.shearX) ctx.transform(1, 0, ghost.shearX, 1, 0, 0);
            ctx.globalAlpha = a;
            ctx.shadowColor = ghost.glow;
            ctx.shadowBlur = 12;
            ctx.drawImage(ghost.frame.canvas, ghost.dx, ghost.dy, ghost.drawW, ghost.drawH);
            ctx.restore();
        }

        // Foot-locked local fighter transform
        ctx.translate(worldX, worldY);
        ctx.scale(f.facing * pose.scaleX, pose.scaleY);
        ctx.rotate(effectiveTilt);
        if (pose.shearX) {
            ctx.transform(1, 0, pose.shearX, 1, 0, 0);
        }

        // Dash speed lines & airborne fall streaks
        if (action === 'dash') {
            ctx.save();
            ctx.globalAlpha = 0.65;
            ctx.strokeStyle = activeGlow;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            const streakDir = f.dashDir === f.facing ? -1 : 1;
            for (let i = 0; i < 4; i++) {
                const sy = -42 - i * 38;
                const sx = streakDir * (26 + i * 10);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + streakDir * (54 + i * 12), sy);
                ctx.stroke();
            }
            ctx.restore();
        } else if (action === 'jump' && f.vy > 220) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.45, (f.vy - 220) / 700);
            ctx.strokeStyle = activeGlow;
            ctx.lineWidth = 2;
            for (let i = -1; i <= 1; i++) {
                ctx.beginPath();
                ctx.moveTo(i * 28, -targetH * 0.88);
                ctx.lineTo(i * 28, -targetH * 0.88 - 32);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Boss Phase 2 enraged aura & Extreme unblockable wind-up telegraph glow
        const enemyUnblockableTelegraph = !f.isPlayer && f.attackUnblockable && f.animPhase === 'windup';
        if (!f.isPlayer && f.phase >= 2) {
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 26;
        } else if (enemyUnblockableTelegraph) {
            ctx.shadowColor = '#ff0055';
            ctx.shadowBlur = 24 + 12 * Math.sin(f.animTime * 36);
        } else if (action === 'special' || action === 'parry') {
            ctx.shadowColor = activeGlow;
            ctx.shadowBlur = action === 'parry' ? 28 : 22;
        }

        // Keep fallen fighters 100% visible resting on the arena floor throughout KO sequence
        ctx.globalAlpha = 1;
        ctx.drawImage(frame.canvas, dx, dy, drawW, drawH);
        ctx.shadowBlur = 0;

        // Silhouette-clipped white-crimson hurt flash (reuses offscreen fxCanvas — zero square boxes!)
        const hurtAlpha = Math.max(
            f.hurtFlashTimer > 0 ? f.hurtFlashTimer / 0.14 : 0,
            f.flashTimer > 0 ? f.flashTimer / 0.12 : 0
        );
        if (hurtAlpha > 0.01) {
            const flashTint = hurtAlpha > 0.55 ? '#ffffff' : '#fb7185';
            this.drawSilhouetteTinted(ctx, frame.canvas, dx, dy, drawW, drawH, flashTint, hurtAlpha * 0.78);
        }

        // Anticipation weapon charge glint (or crimson unblockable warning glint for Extreme bosses)
        if (enemyUnblockableTelegraph) {
            this.drawWeaponGlint(ctx, 24, -targetH * 0.68, '#ffffff', '#ff0055', 26);
        } else if (pose.showChargeGlint) {
            this.drawWeaponGlint(ctx, -26, -targetH * 0.56, profile.core || '#ffffff', activeGlow, 19);
        }

        this.drawCombatOverlayEffects(ctx, f, realmId, combat);
    }

    drawWeaponGlint(ctx, x, y, coreColor, glowColor, size = 18) {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = coreColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const rad = i % 2 === 0 ? size : size * 0.2;
            const ang = (i * Math.PI) / 4;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    /**
     * Hierarchical 2D Articulated Puppet Rigging untuk Musuh & Bos (Planet 1–6 + Oblivion Sovereign):
     * Overlapping phase-lag segments:
     *   Legs stride (phase 0) -> Pelvis/Torso (phase lag -0.45) -> Head/Shoulders (phase lag -0.90)
     *   -> Weapon Arm with deep anticipation wind-up, explosive strike, and follow-through inertia.
     */
    drawArticulatedPuppet(ctx, f, realmId, sprite, targetH, combat = null) {
        const aspect = sprite.width / sprite.height;
        const drawW = targetH * aspect;
        const sw = sprite.width;
        const sh = sprite.height;
        const pal = ENEMY_PALETTES[realmId] || ENEMY_PALETTES[1];
        const action = f.animAction || resolveAnimationAction(f);

        const isWalking = action === 'walk_forward' || action === 'walk_backward';
        const walkDirSign = action === 'walk_backward' ? -1 : 1;
        const speedNorm = isWalking ? Math.min(1.2, Math.abs(f.vx) / Math.max(1, f.getMoveSpeed())) : 0;

        // Hierarchical overlapping phase-lag oscillators
        const legPhase = f.walkAnimTime * (action === 'walk_backward' ? 8.2 : 9.6);
        const torsoPhase = legPhase - 0.45;
        const headPhase = legPhase - 0.90;

        const stride = isWalking ? Math.sin(legPhase) * speedNorm * walkDirSign : 0;
        const breath = Math.sin(f.animTime * 3.3);
        const bobY = isWalking
            ? -Math.abs(Math.cos(torsoPhase)) * 7.5 * speedNorm
            : breath * 2.6;
        const torsoLean = isWalking
            ? ((walkDirSign > 0 ? 0.075 : -0.055) * speedNorm + Math.cos(torsoPhase) * 0.05 * speedNorm)
            : Math.sin(f.animTime * 2.1) * 0.016;
        const headCounterLean = isWalking
            ? -torsoLean * 0.38 + Math.sin(headPhase) * 0.03 * speedNorm
            : -breath * 0.012;

        let armAngle = isWalking
            ? Math.sin(torsoPhase + Math.PI) * 0.25 * speedNorm
            : breath * 0.04;
        let lungeX = 0;
        let tilt = f.bodyTilt || 0;
        let warnFlash = false;
        let chargeGlint = false;
        let unblockablePulse = 0;

        if (action === 'light' || action === 'heavy' || action === 'special') {
            const prog = f.stateProgress || (1 - (f.stateTimer / Math.max(0.01, f.stateDuration)));
            const windupEnd = action === 'heavy' ? 0.32 : (action === 'special' ? 0.28 : 0.24);
            const activeEnd = 0.74;
            if (prog < windupEnd) {
                const coil = prog / windupEnd;
                const eased = coil * coil;
                armAngle = -(action === 'heavy' || f.attackUnblockable ? 0.76 : 0.56) * eased;
                lungeX = -(action === 'heavy' ? 20 : 14) * eased;
                tilt = -(action === 'heavy' || f.attackUnblockable ? 0.18 : 0.12) * eased;
                warnFlash = action === 'heavy' || action === 'special' || f.attackUnblockable;
                chargeGlint = warnFlash && coil > 0.28;
                if (f.attackUnblockable) {
                    unblockablePulse = 0.5 + 0.5 * Math.sin(f.animTime * 38);
                }
            } else if (prog < activeEnd) {
                const k = (prog - windupEnd) / (activeEnd - windupEnd);
                const snap = Math.sin(k * Math.PI);
                armAngle = -0.24 + 1.08 * snap;
                lungeX = (action === 'special' ? 40 : (action === 'heavy' ? 32 : 22)) * snap;
                tilt = (action === 'heavy' ? 0.19 : 0.14) * snap;
            } else {
                // Follow-through inertia overshoot & damped settle
                const rec = (prog - activeEnd) / (1 - activeEnd);
                const inertia = Math.pow(1 - rec, 1.8);
                armAngle = 0.34 * inertia;
                lungeX = 9 * inertia;
                tilt = 0.05 * inertia;
            }
        } else if (action === 'block' && f.recoilTimer > 0) {
            lungeX = -10 * (f.recoilTimer / 0.18);
            tilt = -0.11 * (f.recoilTimer / 0.18);
        } else if (action === 'hurt') {
            const relax = Math.max(0, 1 - f.stateElapsed / 0.34);
            lungeX = -12 * relax;
            armAngle = -0.35 * relax;
            tilt = -0.25 * (0.5 + 0.5 * relax);
        }

        const hitJitterX = this.getHitStopJitter(f, combat);
        const koSinkY = action === 'ko' && (f.koGrounded || f.isGrounded()) ? 22 : 0;
        const koAlpha = 1;

        ctx.translate(f.x + lungeX * f.facing + hitJitterX, f.y + koSinkY);
        ctx.scale(f.facing * f.squashX, f.squashY * (1 + breath * 0.012));
        ctx.rotate(tilt);
        ctx.globalAlpha = koAlpha;

        if (f.phase >= 2) {
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 26;
        }

        const hurtAlpha = Math.max(
            f.hurtFlashTimer > 0 ? f.hurtFlashTimer / 0.14 : 0,
            f.flashTimer > 0 ? f.flashTimer / 0.12 : 0
        );
        const hurtTint = hurtAlpha > 0.55 ? '#ffffff' : '#fb7185';

        // Helper to draw a slice + optional silhouette-clipped hurt tint
        const drawSlice = (sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight) => {
            ctx.drawImage(sprite, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
            if (hurtAlpha > 0.01) {
                this.ensureFxScratchSize(sWidth, sHeight);
                const fctx = this.fxCtx;
                fctx.save();
                fctx.globalCompositeOperation = 'source-over';
                fctx.clearRect(0, 0, sWidth, sHeight);
                fctx.drawImage(sprite, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
                fctx.globalCompositeOperation = 'source-atop';
                fctx.fillStyle = hurtTint;
                fctx.fillRect(0, 0, sWidth, sHeight);
                fctx.restore();

                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = hurtAlpha * 0.72 * koAlpha;
                ctx.drawImage(this.fxCanvas, 0, 0, sWidth, sHeight, dx, dy, dWidth, dHeight);
                ctx.restore();
            }
        };

        // 1. Segmen Kaki Belakang & Depan (opposing stride)
        ctx.save();
        ctx.translate(-stride * 5.5, Math.max(0, -stride * 3.5));
        ctx.transform(1, 0, -stride * 0.11, 1, 0, 0);
        drawSlice(0, sh * 0.65, sw * 0.5, sh * 0.35, -drawW / 2, -targetH * 0.35, drawW * 0.5, targetH * 0.35);
        ctx.restore();

        ctx.save();
        ctx.translate(stride * 9.5, Math.max(0, stride * 3.5));
        ctx.transform(1, 0, stride * 0.15, 1, 0, 0);
        drawSlice(sw * 0.48, sh * 0.65, sw * 0.52, sh * 0.35, -drawW * 0.02, -targetH * 0.35, drawW * 0.52, targetH * 0.35);
        ctx.restore();

        // 2. Segmen Pelvis & Torso (phase-lagged weight shift)
        ctx.save();
        ctx.translate(stride * 2, bobY);
        ctx.rotate(torsoLean);
        drawSlice(0, sh * 0.35, sw * 0.62, sh * 0.33, -drawW / 2, -targetH * 0.65, drawW * 0.62, targetH * 0.33);
        ctx.restore();

        // 3. Segmen Kepala & Bahu (counter-balanced phase lag)
        ctx.save();
        ctx.translate(stride * 2.5, bobY * 1.25);
        ctx.rotate(torsoLean * 0.55 + headCounterLean);
        drawSlice(0, 0, sw * 0.65, sh * 0.38, -drawW / 2, -targetH, drawW * 0.65, targetH * 0.38);
        ctx.restore();

        // 4. Segmen Lengan Depan & Senjata (berotasi di engsel bahu + telegraph glow)
        const pivotX = drawW * 0.06;
        const pivotY = -targetH * 0.62 + bobY;
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(armAngle);
        if (warnFlash) {
            ctx.shadowColor = f.attackUnblockable ? '#ff0055' : '#ef4444';
            ctx.shadowBlur = f.attackUnblockable ? (22 + unblockablePulse * 14) : 22;
        }
        drawSlice(
            sw * 0.52, sh * 0.14, sw * 0.48, sh * 0.58,
            drawW * 0.02 - pivotX, -targetH * 0.86 - pivotY, drawW * 0.48, targetH * 0.58
        );
        ctx.restore();

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;

        if (chargeGlint) {
            this.drawWeaponGlint(
                ctx,
                drawW * 0.24,
                -targetH * 0.72,
                '#ffffff',
                f.attackUnblockable ? '#ff0055' : pal.glow,
                f.attackUnblockable ? (24 + unblockablePulse * 8) : 18
            );
        }

        this.drawCombatOverlayEffects(ctx, f, realmId, combat);
    }

    drawBossKoEmbers(ctx, f, realmId, targetH) {
        const pal = ENEMY_PALETTES[realmId] || ENEMY_PALETTES[6];
        const t = f.koRestTimer - 0.22;
        const intensity = Math.min(1, t / 0.5);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 12; i++) {
            const seed = i * 1.73;
            const cycle = (t * 0.85 + seed) % 1;
            const ex = Math.sin(seed * 3.1) * (targetH * 0.36);
            const ey = -10 - cycle * 125;
            const r = (1 - cycle) * 4.2 + 1.2;
            ctx.globalAlpha = intensity * Math.sin(cycle * Math.PI) * 0.85;
            ctx.fillStyle = i % 2 === 0 ? pal.glow : '#ffffff';
            ctx.shadowColor = pal.glow;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(ex, ey, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    /**
     * Draws a dynamic tapered crescent weapon slash smear (sharp tip, glowing core, fading tail).
     */
    drawSlashRibbon(ctx, cx, cy, outerR, thickness, startAngle, endAngle, glowColor, coreColor, alpha, reverse = false) {
        const segments = 16;
        const outerPts = [];
        const innerPts = [];

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const ang = reverse
                ? endAngle + (startAngle - endAngle) * t
                : startAngle + (endAngle - startAngle) * t;
            const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
            const rOut = outerR + taper * (thickness * 0.22);
            const rIn = Math.max(12, outerR - thickness * taper);
            outerPts.push([cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut]);
            innerPts.push([cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn]);
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20;
        ctx.fillStyle = glowColor;

        ctx.beginPath();
        ctx.moveTo(outerPts[0][0], outerPts[0][1]);
        for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i][0], outerPts[i][1]);
        for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i][0], innerPts[i][1]);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = coreColor || '#ffffff';
        ctx.beginPath();
        const coreStart = Math.floor(segments * 0.25);
        ctx.moveTo(outerPts[coreStart][0], outerPts[coreStart][1]);
        for (let i = coreStart + 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i][0], outerPts[i][1]);
        for (let i = outerPts.length - 1; i >= coreStart; i--) {
            const mx = outerPts[i][0] * 0.62 + innerPts[i][0] * 0.38;
            const my = outerPts[i][1] * 0.62 + innerPts[i][1] * 0.38;
            ctx.lineTo(mx, my);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    drawCombatOverlayEffects(ctx, f, realmId, combat = null) {
        const profile = f.isPlayer ? getHeroProfile(f.heroClass) : null;
        const action = f.animAction || resolveAnimationAction(f);

        // Block shield & Solar Paladin radiant parry dome + ripple on recoil
        if (action === 'block' || action === 'parry') {
            const isParry = action === 'parry' || f.parryWindow > 0;
            const isPaladin = f.isPlayer && f.heroClass === 'PALADIN';
            const shieldColor = isParry
                ? (profile?.parryDomeColor || '#4deeea')
                : (isPaladin ? '#fbbf24' : '#94a3b8');
            const ripple = f.recoilTimer > 0 ? Math.sin((f.recoilTimer / 0.18) * Math.PI * 3) * 5 : 0;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = shieldColor;
            ctx.shadowColor = shieldColor;
            ctx.shadowBlur = isParry ? 24 : (isPaladin ? 16 : 8);
            ctx.lineWidth = isParry ? 6.5 : 4;
            ctx.beginPath();
            ctx.arc(36, -106, 78 + ripple, -Math.PI * 0.45, Math.PI * 0.45);
            ctx.stroke();

            // Inner glowing energy dome (extra radiant for Paladin / active Parry)
            ctx.globalAlpha = isParry ? 0.55 : (isPaladin ? 0.36 : 0.22);
            ctx.lineWidth = isPaladin ? 14 : 10;
            ctx.beginPath();
            ctx.arc(34, -106, 68 + ripple * 0.5, -Math.PI * 0.38, Math.PI * 0.38);
            ctx.stroke();

            if (isPaladin || action === 'parry') {
                const domeGrad = ctx.createRadialGradient(48, -106, 10, 48, -106, 86);
                domeGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
                domeGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                ctx.fillStyle = domeGrad;
                ctx.globalAlpha = isParry ? 0.75 : 0.42;
                ctx.beginPath();
                ctx.arc(42, -106, 84, -Math.PI * 0.48, Math.PI * 0.48);
                ctx.fill();
            }
            ctx.restore();
        }

        // Hero-tailored & Enemy procedural weapon smears synced to active hitbox window
        if (['light', 'heavy', 'special'].includes(f.state)
            && !(f.isPlayer && f.state === 'special' && ['MAGE', 'WARRIOR', 'ASSASSIN', 'PALADIN'].includes(f.heroClass))) {
            const prog = f.stateProgress || (1 - (f.stateTimer / Math.max(0.01, f.stateDuration)));
            const startAt = f.state === 'heavy' ? 0.30 : (f.state === 'light' && f.comboStep === 3 ? 0.25 : 0.18);
            const endAt = 0.78;
            if (prog >= startAt && prog <= endAt) {
                const pal = f.isPlayer
                    ? profile
                    : (ENEMY_PALETTES[realmId] || ENEMY_PALETTES[1]);
                if (f.state === 'special' && f.isPlayer && this.drawClassSpecial(ctx, f, prog, pal)) return;

                const t = (prog - startAt) / (endAt - startAt);
                const hitStopBoost = combat && combat.hitStop > 0 ? 1.18 : 1.0;
                const alpha = Math.min(1, Math.sin(t * Math.PI) * hitStopBoost);
                const smearStyle = profile?.smearStyle || 'broad_cleave';
                const slashColor = f.attackUnblockable
                    ? '#ff0055'
                    : (f.state === 'light' && f.comboStep === 3 ? (profile?.accent || '#fde047') : pal.glow);
                const coreColor = f.attackUnblockable ? '#ffe4e6' : (pal.core || '#ffffff');

                if (smearStyle === 'chronal_ring' && f.isPlayer) {
                    // Chrono Mage: expanding cyan-gold chronal rings + arcane wave smear
                    const ringR = (f.state === 'heavy' ? 92 : 68) * (0.45 + 0.65 * t);
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.globalAlpha = alpha * 0.9;
                    ctx.strokeStyle = slashColor;
                    ctx.shadowColor = slashColor;
                    ctx.shadowBlur = 18;
                    ctx.lineWidth = f.state === 'heavy' ? 6 : 4;
                    ctx.beginPath();
                    ctx.arc(76, -112, ringR, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.strokeStyle = profile.accent || '#fde047';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.ellipse(76, -112, ringR * 1.18, ringR * 0.42, -0.35 + t * 1.2, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();

                    const sweepEnd = -0.95 + 1.95 * Math.min(1, t * 1.25);
                    this.drawSlashRibbon(ctx, 54, -110, f.state === 'heavy' ? 108 : 86, 22, -0.95, sweepEnd, slashColor, coreColor, alpha * 0.78);
                } else if (smearStyle === 'twin_razor' && f.isPlayer) {
                    // Void Assassin: rapid dual twin-blade violet razor arcs
                    const isRev = f.comboStep === 2;
                    const sweepEnd = isRev
                        ? 0.95 - 2.05 * Math.min(1, t * 1.35)
                        : -1.05 + 2.10 * Math.min(1, t * 1.35);
                    const startA = isRev ? sweepEnd : -1.05;
                    const endA = isRev ? 0.95 : sweepEnd;
                    const r1 = f.state === 'heavy' ? 116 : (f.comboStep === 3 ? 108 : 88);
                    this.drawSlashRibbon(ctx, 48, -108, r1, f.state === 'heavy' ? 26 : 18, startA, endA, slashColor, coreColor, alpha * 0.95, isRev);
                    this.drawSlashRibbon(ctx, 54, -96, r1 * 0.84, 14, startA + 0.16, endA + 0.12, profile.accent || '#e879f9', '#ffffff', alpha * 0.82, isRev);
                } else if (f.state === 'heavy') {
                    const sweepEnd = -1.25 + 2.38 * Math.min(1, t * 1.25);
                    this.drawSlashRibbon(ctx, 44, -112, 120, 36, -1.25, sweepEnd, slashColor, coreColor, alpha * 0.96);
                    if (profile?.accent) {
                        this.drawSlashRibbon(ctx, 44, -112, 102, 16, -1.15, sweepEnd - 0.1, profile.accent, '#ffffff', alpha * 0.72);
                    }
                } else if (f.state === 'special') {
                    const sweepEnd = -1.45 + 2.75 * Math.min(1, t * 1.2);
                    this.drawSlashRibbon(ctx, 50, -112, 148, 44, -1.45, sweepEnd, slashColor, coreColor, alpha);
                } else if (f.comboStep === 2) {
                    const sweepEnd = 0.92 - 1.95 * Math.min(1, t * 1.3);
                    this.drawSlashRibbon(ctx, 46, -104, 92, 22, sweepEnd, 0.92, slashColor, coreColor, alpha * 0.9, true);
                } else if (f.comboStep === 3) {
                    const sweepEnd = -1.35 + 2.45 * Math.min(1, t * 1.25);
                    this.drawSlashRibbon(ctx, 48, -114, 116, 32, -1.35, sweepEnd, slashColor, '#fef9c3', alpha * 0.98);
                } else {
                    const sweepEnd = -0.88 + 1.78 * Math.min(1, t * 1.3);
                    this.drawSlashRibbon(ctx, 46, -108, 88, 20, -0.88, sweepEnd, slashColor, coreColor, alpha * 0.88);
                }

                if (f.state === 'special') {
                    ctx.save();
                    ctx.globalAlpha = 0.30 * alpha;
                    ctx.fillStyle = slashColor;
                    ctx.beginPath();
                    ctx.arc(64, -108, 72 + prog * 45, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }
        }
    }

    drawClassSpecial(ctx, f, progress, palette) {
        ctx.save();
        ctx.strokeStyle = palette.glow;
        ctx.fillStyle = palette.glow;
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 12;

        if (f.heroClass !== 'PALADIN') {
            ctx.restore();
            return false;
        }

        ctx.restore();
        return true;
    }

    drawFireball(ctx, projectile) {
        const { x, y, radius, direction, animTime } = projectile;
        const sheet = this.assets.get('mage_fireball');
        if (!sheet) {
            throw new Error('Mage fireball sprite is not loaded');
        }
        const frameWidth = sheet.width / FIREBALL_FRAME_COLUMNS;
        const frameHeight = sheet.height / FIREBALL_FRAME_ROWS;
        const frameIndex = Math.floor(animTime * FIREBALL_FRAME_RATE)
            % (FIREBALL_FRAME_COLUMNS * FIREBALL_FRAME_ROWS);
        const frameX = frameIndex % FIREBALL_FRAME_COLUMNS * frameWidth;
        const frameY = Math.floor(frameIndex / FIREBALL_FRAME_COLUMNS) * frameHeight;
        const drawWidth = radius * 5;
        const drawHeight = drawWidth * frameHeight / frameWidth;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 16;
        ctx.translate(x, y);
        ctx.scale(direction, 1);
        ctx.drawImage(
            sheet,
            frameX, frameY, frameWidth, frameHeight,
            -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight
        );
        ctx.restore();
    }

    /**
     * 6 Animasi Kemunculan Musuh (SPAWNING) sesuai elemen tiap planet!
     */
    drawElementalSpawn(ctx, enemy, realmId, p) {
        const sprite = this.assets.getSprite(enemy.isBoss ? `boss_${realmId}` : `minion_${realmId}`);
        const targetH = enemy.isBoss ? 250 : 195;
        const aspect = sprite ? (sprite.width / sprite.height) : 0.6;
        const drawW = targetH * aspect;
        const cx = enemy.x;
        const cy = GROUND_Y;

        ctx.save();

        if (realmId === 1) {
            // PLANET 1: Muncul dari Tanah & Lava (retakan magma + semburan batu/bara)
            ctx.strokeStyle = '#ff6b35';
            ctx.lineWidth = 4;
            ctx.shadowColor = '#ea580c';
            ctx.shadowBlur = 16;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(cx, cy + 4);
                ctx.lineTo(cx + i * 38 * Math.min(1, p * 2), cy + 12 + Math.abs(i) * 5);
                ctx.stroke();
            }
            const rise = Math.min(1, p / 0.85);
            const yOffset = (1 - rise) * targetH;
            if (sprite) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(cx - drawW, cy - targetH - 40, drawW * 2, targetH + 40);
                ctx.clip();
                ctx.translate(cx, cy + yOffset);
                ctx.scale(enemy.facing, 1);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
            // Bara api menyembur
            for (let i = 0; i < 10; i++) {
                const ey = cy - ((p * 280 + i * 35) % 240);
                const ex = cx + Math.sin(i * 2.1 + p * 8) * 65;
                ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
                ctx.beginPath();
                ctx.arc(ex, ey, 4.5 * (1 - p * 0.5), 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (realmId === 2) {
            // PLANET 2: Muncul dari Es / Kristal Beku + Shatter Burst
            if (sprite && p > 0.25) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, (p - 0.25) / 0.55);
                ctx.translate(cx, cy);
                ctx.scale(enemy.facing, 1);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
            if (p < 0.78) {
                const grow = Math.min(1, p / 0.45);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 2.5;
                for (let i = -2; i <= 2; i++) {
                    const ch = targetH * (0.65 + (1 - Math.abs(i) * 0.2) * 0.45) * grow;
                    ctx.beginPath();
                    ctx.moveTo(cx + i * 26 - 18, cy);
                    ctx.lineTo(cx + i * 22, cy - ch);
                    ctx.lineTo(cx + i * 26 + 18, cy);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
            } else {
                // Pecahan es berkeping-keping
                const burst = (p - 0.78) / 0.22;
                ctx.fillStyle = '#e0f2fe';
                for (let i = 0; i < 14; i++) {
                    const ang = (i / 14) * Math.PI * 2;
                    const dist = burst * 180;
                    ctx.save();
                    ctx.globalAlpha = 1 - burst;
                    ctx.translate(cx + Math.cos(ang) * dist, cy - targetH * 0.5 + Math.sin(ang) * dist);
                    ctx.rotate(ang + burst * 4);
                    ctx.fillRect(-7, -3, 14, 6);
                    ctx.restore();
                }
            }
        } else if (realmId === 3) {
            // PLANET 3: Muncul dari Rerumputan & Sulur Emerald
            if (sprite) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, p * 1.4);
                ctx.translate(cx, cy);
                ctx.scale(enemy.facing, 1);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
            const vineAlpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
            ctx.globalAlpha = Math.max(0, vineAlpha);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 5;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(cx + i * 24, cy);
                const topY = cy - targetH * Math.min(1, p * 1.5);
                ctx.quadraticCurveTo(cx + i * 35 + Math.sin(p * 12 + i) * 20, (cy + topY) / 2, cx + i * 10, topY);
                ctx.stroke();
            }
        } else if (realmId === 4) {
            // PLANET 4: Muncul dari Puing Rerobotan & Roda Gigi (magnetis menyatu)
            const assemble = Math.min(1, p / 0.85);
            if (sprite && p > 0.35) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, (p - 0.35) / 0.45);
                ctx.translate(cx, cy);
                ctx.scale(enemy.facing, 1);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
            ctx.strokeStyle = '#c084fc';
            ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
            for (let i = 0; i < 6; i++) {
                const ang = (i / 6) * Math.PI * 2 + p * 6;
                const dist = (1 - assemble) * 190;
                const gx = cx + Math.cos(ang) * dist;
                const gy = cy - targetH * 0.5 + Math.sin(ang) * dist;
                ctx.save();
                ctx.globalAlpha = 1 - assemble * 0.7;
                ctx.translate(gx, gy);
                ctx.rotate(p * 10 * (i % 2 === 0 ? 1 : -1));
                ctx.beginPath();
                ctx.arc(0, 0, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        } else if (realmId === 5) {
            // PLANET 5: Muncul dari Pilar Cahaya Emas Vertikal + Rune Astral
            if (sprite && p > 0.3) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, (p - 0.3) / 0.55);
                ctx.translate(cx, cy);
                ctx.scale(enemy.facing, 1);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
            const beamAlpha = p < 0.7 ? Math.min(1, p * 2.5) : 1 - (p - 0.7) / 0.3;
            ctx.save();
            ctx.globalAlpha = Math.max(0, beamAlpha * 0.78);
            const beamGrad = ctx.createLinearGradient(cx - 75, 0, cx + 75, 0);
            beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
            beamGrad.addColorStop(0.5, '#fef08a');
            beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = beamGrad;
            ctx.fillRect(cx - 80, 0, 160, cy);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 90 * (0.4 + p * 0.7), 20, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else {
            // PLANET 6: Muncul dari Black Hole (Singularity Rift)
            const riftScale = p < 0.75 ? Math.min(1, p * 2.2) : 1 - (p - 0.75) / 0.25;
            ctx.save();
            ctx.translate(cx, cy - targetH * 0.52);
            ctx.scale(Math.max(0.01, riftScale), Math.max(0.01, riftScale));
            const bhGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, 130);
            bhGrad.addColorStop(0, '#020005');
            bhGrad.addColorStop(0.55, 'rgba(124, 58, 237, 0.85)');
            bhGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = bhGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 130, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 4;
            ctx.rotate(p * 8);
            ctx.beginPath();
            ctx.ellipse(0, 0, 120, 36, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            if (sprite && p > 0.35) {
                const emerge = Math.min(1, (p - 0.35) / 0.5);
                ctx.save();
                ctx.globalAlpha = emerge;
                ctx.translate(cx, cy);
                ctx.scale(enemy.facing * (0.5 + 0.5 * emerge), 0.5 + 0.5 * emerge);
                ctx.drawImage(sprite, -drawW / 2, -targetH, drawW, targetH);
                ctx.restore();
            }
        }

        ctx.restore();
    }

    drawTekkenHud(ctx, vw, vh, player, enemy, timer, config, state, realmId, practiceMode = false) {
        const compact = vw < 760;
        const pad = compact ? 10 : Math.min(28, Math.round(vw * 0.02));
        const hudTop = compact ? 10 : 14;
        const portraitSize = compact ? 42 : (vw >= 1600 ? 64 : 58);
        const timerW = compact ? 68 : (vw >= 1600 ? 94 : 86);
        const timerH = compact ? 44 : (vw >= 1600 ? 58 : 54);
        const gapAfterPortrait = compact ? 8 : 12;
        const centerGap = compact ? 10 : 22;

        const maxBarW = Math.max(82, (vw / 2) - (timerW / 2) - centerGap - pad - portraitSize - gapAfterPortrait);
        const barW = Math.min(compact ? maxBarW : 460, maxBarW);
        const barH = compact ? 16 : 22;
        const subBarH = compact ? 7 : 9;
        const barY = hudTop + 2;
        const subBarY = barY + barH + (compact ? 5 : 6);
        const row3Y = subBarY + subBarH + (compact ? 15 : 19);

        // Sync exact HUD bottom coordinate to CSS custom property for zero-overlap utility bar
        const timerBottomPx = Math.ceil(barW < 165 ? Math.max(hudTop + timerH, row3Y + 26) : (hudTop + timerH));
        if (this.lastTimerBottomPx !== timerBottomPx) {
            this.lastTimerBottomPx = timerBottomPx;
            const battleScreen = document.getElementById('screen-battle');
            if (battleScreen) {
                battleScreen.style.setProperty('--timer-bottom', `${timerBottomPx}px`);
            }
        }

        // === LEFT HUD (PLAYER) ===
        const barXLeft = pad + portraitSize + gapAfterPortrait;
        const heroPortrait = this.assets.get(`hero_${player.heroClass}`);
        this.drawPortrait(ctx, pad, hudTop, portraitSize, heroPortrait, '#22d3ee');

        // Row 1: Player HP bar
        this.drawBar(ctx, barXLeft, barY, barW, barH, player.hp, player.delayedHp, player.maxHp, '#22d3ee', '#ef4444', false);

        // Row 2: Player MP or Ultimate Cooldown bar + right-aligned status pill on Row 3
        let statusText = '';
        let statusColor = '#fbbf24';
        let statusReady = false;
        if (player.heroClass === 'MAGE') {
            this.drawBar(ctx, barXLeft, subBarY, barW, subBarH, player.mp, player.mp, player.maxMp, '#a855f7', '#a855f7', false);
            statusText = `MP ${Math.ceil(player.mp)}/${player.maxMp}`;
            statusColor = '#c084fc';
            statusReady = player.mp >= 35;
        } else {
            const cooldown = Math.max(0, player.ultimateCooldown);
            const ability = { WARRIOR: 'TITAN', ASSASSIN: 'SHADOW', PALADIN: 'CELESTIAL' }[player.heroClass] || 'ULTIMATE';
            const cooldownColor = cooldown > 0 ? '#64748b' : '#fbbf24';
            this.drawBar(ctx, barXLeft, subBarY, barW, subBarH, 5 - cooldown, 5 - cooldown, 5, cooldownColor, cooldownColor, false);
            statusReady = cooldown <= 0;
            statusColor = statusReady ? '#fbbf24' : '#cbd5e1';
            statusText = statusReady
                ? (compact ? `${ability} ✓` : `${ability} READY`)
                : (compact ? `${cooldown.toFixed(1)}s` : `${ability} ${cooldown.toFixed(1)}s`);
        }

        // Row 3 Left: Player Name & Level (stack status pill cleanly to Row 4 on narrow portrait bars)
        const narrowStack = barW < 165;
        ctx.save();
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = `700 ${compact ? 11 : 14.5}px "Segoe UI", sans-serif`;
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 4;
        ctx.fillText(`${player.name} (Lv.${state.level})`, barXLeft, row3Y, narrowStack ? barW : Math.max(80, barW - 92));

        // Dedicated status pill badge (right-aligned on Row 3 for desktop/landscape, Row 4 left on narrow portrait)
        ctx.font = `800 ${compact ? 9.5 : 11.5}px "Segoe UI", sans-serif`;
        const pillTextW = ctx.measureText(statusText).width;
        const pillPadX = compact ? 6 : 9;
        const pillW = pillTextW + pillPadX * 2;
        const pillH = compact ? 16 : 20;
        const pillCenterY = narrowStack ? row3Y + 17 : row3Y;
        const pillX = narrowStack ? barXLeft : (barXLeft + barW - pillW);
        const pillY = pillCenterY - pillH / 2;

        ctx.shadowBlur = 0;
        ctx.fillStyle = statusReady ? 'rgba(251, 191, 36, 0.16)' : 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = statusReady ? statusColor : 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = statusColor;
        ctx.fillText(statusText, pillX + pillW / 2, pillCenterY + 0.5);
        ctx.restore();

        // === CENTER TIMER BOX ===
        ctx.save();
        ctx.fillStyle = 'rgba(10, 14, 32, 0.92)';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = compact ? 2.2 : 3;
        ctx.shadowColor = 'rgba(255, 209, 102, 0.35)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(vw / 2 - timerW / 2, hudTop, timerW, timerH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = practiceMode
            ? `900 ${compact ? 10.5 : 14}px "Segoe UI", sans-serif`
            : `900 ${compact ? 22 : 30}px "Segoe UI", sans-serif`;
        ctx.fillText(practiceMode ? 'PRACTICE' : Math.ceil(timer).toString(), vw / 2, hudTop + timerH / 2 + 1);
        ctx.restore();

        // === RIGHT HUD (ENEMY) ===
        const enemyPortraitX = vw - pad - portraitSize;
        const enemySprite = this.assets.getSprite(enemy.isBoss ? `boss_${realmId}` : `minion_${realmId}`);
        this.drawPortrait(ctx, enemyPortraitX, hudTop, portraitSize, enemySprite, enemy.phase >= 2 ? '#f43f5e' : '#fb923c');

        const barXRight = enemyPortraitX - gapAfterPortrait - barW;
        this.drawBar(ctx, barXRight, barY, barW, barH, enemy.hp, enemy.delayedHp, enemy.maxHp, enemy.phase >= 2 ? '#f43f5e' : '#fb923c', '#fde047', true);

        ctx.save();
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';
        ctx.font = `700 ${compact ? 11 : 14.5}px "Segoe UI", sans-serif`;
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 4;
        const phaseTag = enemy.phase >= 2 ? ' [COSMIC ENRAGED]' : '';
        ctx.fillText(`${enemy.name}${phaseTag}`, enemyPortraitX - gapAfterPortrait, subBarY + subBarH + (compact ? 11 : 11), barW);
        ctx.restore();

        // === ACTIVE COSMIC STONE BUFFS STRIP (left HUD, cleanly below player name/status row) ===
        let activeBuffsBottomY = Math.max(hudTop + portraitSize, narrowStack ? (row3Y + 26) : (row3Y + 12));
        if (Array.isArray(player.stones) && player.stones.length > 0) {
            const stoneHudMeta = {
                POWER: { label: 'ATK+20%', shortLabel: 'ATK+', color: '#ff6a2a' },
                SPACE: { label: 'SPD+18%', shortLabel: 'SPD+', color: '#38bdf8' },
                REALITY: { label: 'HP+1.8/s', shortLabel: 'REGEN', color: '#22c55e' },
                TIME: { label: 'CD-22%', shortLabel: 'CD-', color: '#a855f7' },
                MIND: { label: 'STUN-35%', shortLabel: 'MIND', color: '#facc15' }
            };
            ctx.save();
            const chipH = compact ? 16 : 19;
            const chipFont = `700 ${compact ? 9 : 10.5}px "Segoe UI", sans-serif`;
            ctx.font = chipFont;
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            const chipGap = compact ? 4 : 6;
            const maxRowRight = Math.min(vw / 2 - timerW / 2 - 8, barXLeft + barW);
            let cx = pad;
            let cy = activeBuffsBottomY + (compact ? 6 : 8);

            for (const stId of player.stones) {
                const meta = stoneHudMeta[stId];
                if (!meta) continue;
                const txt = compact ? meta.shortLabel : meta.label;
                const dotR = compact ? 3 : 3.5;
                const chipW = Math.ceil(ctx.measureText(txt).width + (compact ? 15 : 19));
                if (cx + chipW > maxRowRight && cx > pad) {
                    cx = pad;
                    cy += chipH + 4;
                }
                ctx.fillStyle = 'rgba(8, 13, 30, 0.84)';
                ctx.strokeStyle = meta.color;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.roundRect(cx, cy, chipW, chipH, 999);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = meta.color;
                ctx.beginPath();
                ctx.arc(cx + (compact ? 6.5 : 8), cy + chipH / 2, dotR, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#f8fafc';
                ctx.fillText(txt, cx + (compact ? 12 : 15), cy + chipH / 2 + 0.5);
                cx += chipW + chipGap;
            }
            activeBuffsBottomY = cy + chipH;
            ctx.restore();
        }

        // === COMBO COUNTER (cleanly below player HUD & stone buffs) ===
        if (player.comboHits >= 2) {
            ctx.save();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.font = `900 ${compact ? 20 : 30}px "Segoe UI", sans-serif`;
            ctx.fillStyle = player.comboHits >= 5 ? '#ff4d8d' : '#ffd166';
            ctx.strokeStyle = 'rgba(4, 6, 16, 0.9)';
            ctx.lineWidth = 4;
            const msg = player.comboHits >= 5 ? `${player.comboHits} HITS! COSMIC BREAK!` : `${player.comboHits} HITS!`;
            const comboY = activeBuffsBottomY + (compact ? 24 : 32);
            ctx.strokeText(msg, pad, comboY);
            ctx.fillText(msg, pad, comboY);
            ctx.restore();
        }
    }

    drawPortrait(ctx, x, y, size, img, borderColor) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 14, 30, 0.92)';
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, 10);
        ctx.fill();

        if (img) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 8);
            ctx.clip();
            const aspect = img.width / img.height;
            const drawW = size * Math.max(1, aspect);
            const drawH = drawW / aspect;
            ctx.drawImage(img, x + (size - drawW) / 2, y + 2, drawW, drawH);
            ctx.restore();
        }

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, 10);
        ctx.stroke();
        ctx.restore();
    }

    drawBar(ctx, x, y, w, h, val, delayedVal, maxVal, color, trailColor, rtl) {
        const ratio = Math.max(0, Math.min(1, val / maxVal));
        const trailRatio = Math.max(ratio, Math.min(1, delayedVal / maxVal));

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(x, y, w, h);

        ctx.fillStyle = trailColor;
        if (rtl) {
            ctx.fillRect(x + w * (1 - trailRatio), y, w * trailRatio, h);
        } else {
            ctx.fillRect(x, y, w * trailRatio, h);
        }

        ctx.fillStyle = color;
        if (rtl) {
            ctx.fillRect(x + w * (1 - ratio), y, w * ratio, h);
        } else {
            ctx.fillRect(x, y, w * ratio, h);
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
    }
}
