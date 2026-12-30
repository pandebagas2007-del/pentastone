import { ARENA_WIDTH } from './fighter.js';

const DURATION = 1.2;
const STRIKE_TIMES = [0.2, 0.46, 0.72, 0.98];
const STRIKE_OFFSETS = [-128, 128, -92, 92];
const SLASH_LIFETIME = 0.24;

export function createAssassinUltimate() {
    let time = -1;
    let fighter = null;
    let target = null;
    let onStrike = null;
    let onAudio = null;
    let nextStrike = 0;
    let shakeTimer = 0;
    let slashes = [];

    return {
        get active() {
            return time >= 0;
        },
        get shakeMagnitude() {
            return shakeTimer > 0 ? Math.min(8, shakeTimer * 70) : 0;
        },
        start(attacker, defender, strikeCallback, onAudioEvent = null) {
            if (time >= 0) return false;
            time = 0;
            fighter = attacker;
            target = defender;
            onStrike = strikeCallback;
            onAudio = onAudioEvent;
            nextStrike = 0;
            shakeTimer = 0;
            slashes = [];
            fighter.vx = 0;
            fighter.vy = 0;
            fighter.stateDuration = DURATION;
            fighter.stateTimer = DURATION;
            if (onAudio) onAudio('start');
            return true;
        },
        interrupt() {
            time = -1;
            nextStrike = STRIKE_TIMES.length;
        },
        update(dt) {
            shakeTimer = Math.max(0, shakeTimer - dt);
            slashes = slashes.filter((slash) => (slash.life -= dt) > 0);
            if (time < 0) return;
            if (fighter.state === 'hitstun' || fighter.state === 'ko') {
                this.interrupt();
                return;
            }

            time += dt;
            while (nextStrike < STRIKE_TIMES.length && time >= STRIKE_TIMES[nextStrike]) {
                const index = nextStrike++;
                const offset = STRIKE_OFFSETS[index];
                fighter.x = Math.max(54, Math.min(ARENA_WIDTH - 54, target.x + offset));
                fighter.y = target.y;
                fighter.facing = target.x >= fighter.x ? 1 : -1;
                fighter.vx = 0;
                fighter.vy = 0;
                fighter.state = 'special';
                fighter.stateDuration = DURATION;
                fighter.stateTimer = Math.max(0, DURATION - time);
                slashes.push({
                    x: target.x,
                    y: target.y - target.height * 0.62,
                    facing: fighter.facing,
                    index,
                    life: SLASH_LIFETIME,
                    maxLife: SLASH_LIFETIME
                });
                shakeTimer = 0.12;
                if (onAudio) onAudio('strike');
                if (onStrike) onStrike(fighter.facing, index);
                if (fighter.state === 'hitstun' || fighter.state === 'ko') {
                    this.interrupt();
                    return;
                }
            }

            if (time >= DURATION) {
                time = -1;
                if (fighter.state === 'special') {
                    fighter.state = 'idle';
                    fighter.stateTimer = 0;
                }
                fighter.vx = 0;
                fighter.vy = 0;
                return;
            }

            fighter.state = 'special';
            fighter.stateDuration = DURATION;
            fighter.stateTimer = DURATION - time;
            fighter.vx = 0;
            fighter.vy = 0;
        },
        drawBehind(ctx) {
            if (time < 0 || !target) return;
            const fade = Math.sin(Math.PI * Math.min(1, time / DURATION));
            ctx.save();
            ctx.globalAlpha = 0.32 * fade;
            ctx.fillStyle = '#17112c';
            ctx.beginPath();
            ctx.ellipse(target.x, target.y - 5, 135, 32, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        },
        drawInFront(ctx) {
            if (slashes.length === 0) return;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const slash of slashes) {
                const progress = 1 - slash.life / slash.maxLife;
                ctx.save();
                ctx.globalAlpha = slash.life / slash.maxLife;
                ctx.strokeStyle = slash.index % 2 === 0 ? '#a78bfa' : '#5eead4';
                ctx.shadowColor = ctx.strokeStyle;
                ctx.shadowBlur = 18;
                ctx.lineWidth = 8 * (1 - progress) + 2;
                ctx.translate(slash.x, slash.y);
                ctx.scale(slash.facing, 1);
                ctx.beginPath();
                ctx.arc(0, 0, 54 + progress * 56, -1.15, 0.62);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-34, -72);
                ctx.quadraticCurveTo(22, -112, 76, -20);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        }
    };
}
