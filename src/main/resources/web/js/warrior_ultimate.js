import { ARENA_HEIGHT, ARENA_WIDTH } from './fighter.js';

const FRAME_WIDTH = 880;
const FRAME_HEIGHT = 920;
const FRAME_COUNT = 4;

export function createWarriorUltimate(titanImage, scale = 0.72) {
    if (!titanImage || titanImage.width < FRAME_WIDTH * FRAME_COUNT || titanImage.height < FRAME_HEIGHT) {
        throw new Error('Warrior Titan ultimate sprite must be a 4-frame 3520x920 atlas');
    }

    let time = -1;
    let x = 0;
    let y = 0;
    let direction = 1;
    let targetX = 0;
    let onHit = null;
    let onAudio = null;
    let hasHit = false;
    let particles = [];

    const duration = 2.2;
    const impactTime = 1.25;
    const smooth = (value) => {
        value = Math.max(0, Math.min(1, value));
        return value * value * (3 - 2 * value);
    };

    return {
        get active() {
            return time >= 0;
        },
        get shakeMagnitude() {
            return time >= impactTime && time < impactTime + 0.35
                ? (impactTime + 0.35 - time) * 40
                : 0;
        },
        start(playerX, floorY, facing, enemyX, onImpact, onAudioEvent = null) {
            if (time >= 0) return false;
            time = 0;
            x = playerX;
            y = floorY;
            direction = facing;
            targetX = enemyX;
            onHit = onImpact;
            onAudio = onAudioEvent;
            hasHit = false;
            if (onAudio) onAudio('start');
            return true;
        },
        update(dt) {
            particles = particles.filter((particle) => (particle.life -= dt) > 0);
            particles.forEach((particle) => {
                particle.x += particle.vx * dt;
                particle.y += particle.vy * dt;
            });
            if (time < 0) return;

            time += dt;
            if (!hasHit && time >= impactTime) {
                hasHit = true;
                if (onAudio) onAudio('impact');
                if (onHit) onHit();
                for (let i = 0; i < 50; i++) {
                    particles.push({
                        x: targetX,
                        y: y - 80,
                        vx: Math.random() * 600 - 300,
                        vy: Math.random() * -400 + 100,
                        life: 0.3 + Math.random() * 0.6
                    });
                }
            }
            if (time >= duration) time = -1;
        },
        drawBehind(ctx) {
            if (time < 0) return;
            ctx.save();
            ctx.fillStyle = `rgba(8,4,30,${0.6 * Math.min(1, time / 0.2, (duration - time) / 0.3)})`;
            ctx.fillRect(-900, -450, ARENA_WIDTH + 1800, ARENA_HEIGHT + 900);

            const appear = smooth(time / 0.6);
            const charge = smooth((time - 1) / 0.25);
            const distance = targetX - direction * 260 * scale - x;
            const frame = time < 1 ? 0 : (time < 1.15 ? 1 : (time < 1.6 ? 2 : 3));
            ctx.globalAlpha = Math.max(0, Math.min(appear, (duration - time) / 0.4));
            ctx.translate(x - 60 * direction * scale + distance * charge, y + (1 - appear) * 200);
            ctx.scale(scale * direction, scale);
            ctx.drawImage(
                titanImage,
                frame * FRAME_WIDTH, 0, FRAME_WIDTH, FRAME_HEIGHT,
                -FRAME_WIDTH / 2, -860, FRAME_WIDTH, FRAME_HEIGHT
            );
            ctx.restore();
        },
        drawInFront(ctx) {
            ctx.save();
            ctx.shadowColor = '#b46bff';
            ctx.shadowBlur = 16;
            ctx.fillStyle = '#f0ddff';
            particles.forEach((particle) => {
                ctx.globalAlpha = Math.min(1, particle.life * 2);
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, 5, 0, 7);
                ctx.fill();
            });
            if (time >= impactTime && time < impactTime + 0.4) {
                const progress = (time - impactTime) / 0.4;
                ctx.globalAlpha = 1 - progress;
                ctx.strokeStyle = '#d9b3ff';
                ctx.lineWidth = 10 * (1 - progress) + 1;
                ctx.beginPath();
                ctx.ellipse(targetX, y, 40 + progress * 260, 10 + progress * 45, 0, 0, 7);
                ctx.stroke();
            }
            ctx.restore();
        }
    };
}
