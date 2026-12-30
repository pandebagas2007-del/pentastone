import { ARENA_HEIGHT, ARENA_WIDTH } from './fighter.js';

const FRAME_SIZE = 384;
const FRAME_COUNT = 8;

export function createMageMeteor(image, size = 1) {
    if (!image || image.width < FRAME_SIZE * FRAME_COUNT || image.height < FRAME_SIZE) {
        throw new Error('Mage meteor sprite must be an 8-frame 3072x384 atlas');
    }

    let time = -1;
    let targetX = 0;
    let floorY = 0;
    let direction = 1;
    let onHit = null;
    let onAudio = null;
    let hasHit = false;
    let hasFallCue = false;
    let particles = [];

    const castDuration = 0.7;
    const fallDuration = 0.8;
    const impactTime = castDuration + fallDuration;
    const duration = 2.8;

    const randomBetween = (min, max) => min + Math.random() * (max - min);
    const spawnParticle = (x, y, vx, vy, radius, life, color, gravity = 0) => {
        particles.push({ x, y, vx, vy, radius, life, color, gravity });
    };
    const getMeteorPosition = () => {
        const progress = Math.max(0, (time - castDuration) / fallDuration);
        const eased = progress * progress;
        return {
            x: targetX - direction * 520 * (1 - eased),
            y: floorY - 60 - 560 * (1 - eased),
            angle: Math.atan2(560, 520 * direction)
        };
    };
    const drawGlow = (ctx, x, y, radius, color) => {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };

    return {
        get active() {
            return time >= 0;
        },
        get shakeMagnitude() {
            return time >= impactTime && time < impactTime + 0.6
                ? (impactTime + 0.6 - time) * 45
                : 0;
        },
        start(enemyX, floor, facing, onImpact, onAudioEvent = null) {
            if (time >= 0) return false;
            time = 0;
            targetX = enemyX;
            floorY = floor;
            direction = facing;
            onHit = onImpact;
            onAudio = onAudioEvent;
            hasHit = false;
            hasFallCue = false;
            particles = [];
            if (onAudio) onAudio('start');
            return true;
        },
        update(dt) {
            particles = particles.filter((particle) => (particle.life -= dt) > 0);
            particles.forEach((particle) => {
                particle.vy += particle.gravity * dt;
                particle.x += particle.vx * dt;
                particle.y += particle.vy * dt;
            });
            if (time < 0) return;

            time += dt;
            if (!hasFallCue && time > castDuration) {
                hasFallCue = true;
                if (onAudio) onAudio('fall');
            }
            if (time > castDuration && time < impactTime) {
                const meteor = getMeteorPosition();
                for (let i = 0; i < 6; i++) {
                    spawnParticle(
                        meteor.x + randomBetween(-45, 45) * size,
                        meteor.y + randomBetween(-45, 45) * size,
                        randomBetween(-60, 60),
                        randomBetween(-60, 60),
                        randomBetween(4, 16) * size,
                        randomBetween(0.2, 0.55),
                        ['#8a3dff', '#c58bff', '#6fd8ff'][i % 3]
                    );
                }
            }
            if (!hasHit && time >= impactTime) {
                hasHit = true;
                if (onAudio) onAudio('impact');
                if (onHit) onHit();
                for (let i = 0; i < 90; i++) {
                    spawnParticle(
                        targetX,
                        floorY - 20,
                        randomBetween(-550, 550),
                        randomBetween(-650, -30),
                        randomBetween(3, 10),
                        randomBetween(0.4, 1.2),
                        i % 4 ? '#c58bff' : '#dff6ff',
                        1100
                    );
                }
            }
            if (time >= duration) time = -1;
        },
        drawBehind(ctx) {
            if (time < 0) return;
            ctx.save();
            ctx.fillStyle = `rgba(10,2,30,${0.6 * Math.max(0, Math.min(1, time / 0.25, (duration - time) / 0.4))})`;
            ctx.fillRect(-900, -450, ARENA_WIDTH + 1800, ARENA_HEIGHT + 900);
            if (time < impactTime) {
                const progress = Math.min(1, time / castDuration);
                ctx.translate(targetX, floorY);
                ctx.scale(1, 0.25);
                ctx.rotate(time * 3);
                ctx.strokeStyle = '#b98cff';
                ctx.lineWidth = 6;
                for (const radius of [130, 95]) {
                    ctx.beginPath();
                    ctx.arc(0, 0, radius * progress, 0, 7);
                    ctx.stroke();
                }
                ctx.beginPath();
                for (let i = 0; i <= 5; i++) {
                    const angle = i * Math.PI * 4 / 5;
                    ctx.lineTo(Math.cos(angle) * 95 * progress, Math.sin(angle) * 95 * progress);
                }
                ctx.stroke();
            }
            ctx.restore();
        },
        drawInFront(ctx) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            particles.forEach((particle) => {
                ctx.globalAlpha = Math.min(1, particle.life * 2);
                ctx.fillStyle = particle.color;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.radius, 0, 7);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
            if (time > castDuration && time < impactTime) {
                const meteor = getMeteorPosition();
                const progress = (time - castDuration) / fallDuration;
                const meteorSize = size * (0.7 + 0.5 * progress);
                drawGlow(ctx, meteor.x, meteor.y, 210 * meteorSize, 'rgba(140,70,255,.6)');
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(meteor.x, meteor.y);
                ctx.rotate(meteor.angle);
                ctx.scale(meteorSize, meteorSize);
                ctx.drawImage(
                    image,
                    Math.floor(time * 16) % FRAME_COUNT * FRAME_SIZE, 0, FRAME_SIZE, FRAME_SIZE,
                    -262, -192, FRAME_SIZE, FRAME_SIZE
                );
            } else if (time >= impactTime) {
                const progress = (time - impactTime) / (duration - impactTime);
                drawGlow(
                    ctx,
                    targetX,
                    floorY - 40,
                    120 + 280 * Math.min(1, progress * 3),
                    `rgba(190,140,255,${Math.max(0, 1 - progress * 2)})`
                );
                ctx.strokeStyle = '#d9c2ff';
                for (const delay of [0, 0.12]) {
                    const wave = (progress - delay) * 2.2;
                    if (wave > 0 && wave < 1) {
                        ctx.globalAlpha = 1 - wave;
                        ctx.lineWidth = 14 * (1 - wave) + 1;
                        ctx.beginPath();
                        ctx.ellipse(targetX, floorY, 40 + wave * 340, 12 + wave * 70, 0, 0, 7);
                        ctx.stroke();
                    }
                }
                ctx.globalAlpha = Math.max(0, 1 - progress);
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#8fe3ff';
                for (let i = -3; i <= 3; i++) {
                    ctx.beginPath();
                    ctx.moveTo(targetX, floorY);
                    ctx.lineTo(targetX + i * 30, floorY + 8 + Math.abs(i) * 3);
                    ctx.lineTo(targetX + i * 62, floorY + 2 + (i & 1) * 16);
                    ctx.stroke();
                }
                if (time < impactTime + 0.15) {
                    ctx.globalAlpha = (impactTime + 0.15 - time) * 5;
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(-900, -450, ARENA_WIDTH + 1800, ARENA_HEIGHT + 900);
                }
            }
            ctx.restore();
        }
    };
}
