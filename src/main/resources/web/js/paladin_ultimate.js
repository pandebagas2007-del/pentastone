import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from './fighter.js';

const WORLD_SCALE = ARENA_WIDTH / 960;
const PUSH = 0.45;
const HIT = 1.25;
const LAUNCH = 1.4;
const LAND = 2.8;
const END = 4.2;
const FALL_DAMAGE = (320 - 80) * 1.5;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const segment = (time, start, end) => clamp01((time - start) / (end - start));
const easeOut = (value) => 1 - (1 - value) ** 3;
const lerp = (a, b, amount) => a + (b - a) * amount;

export function createPaladinUltimate(sprite) {
    if (!sprite || sprite.width !== 272 || sprite.height !== 288) {
        throw new Error('Paladin ultimate sprite must be 272x288 pixels');
    }

    let time = -1;
    let previousTime = 0;
    let attacker = null;
    let defender = null;
    let direction = 1;
    let attackerStartX = 0;
    let defenderStartX = 0;
    let onImpact = null;
    let onFreeze = null;
    let onAudio = null;
    let particles = [];
    let shakeTimer = 0;
    let shakeStrength = 0;
    let fallDamageText = 0;

    const spawnBurst = (x, y, count, color, speed, upward = 0, gravity = 400) => {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = speed * (0.3 + Math.random());
            particles.push({
                x, y,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity - upward,
                gravity,
                life: 1,
                radius: 2 + Math.random() * 5,
                color
            });
        }
    };

    const spawnRing = (x, y, color, radius, flat = 1) => {
        particles.push({ ring: true, x, y, color, radius, flat, life: 1 });
    };

    const heroPose = () => {
        let x = attackerStartX;
        let rotation = 0;
        let scaleX = 1;
        let scaleY = 1;
        if (time < PUSH) {
            const progress = easeOut(segment(time, 0, PUSH));
            x -= direction * 35 * WORLD_SCALE * progress;
            rotation = -0.1 * progress;
            scaleY = 1 - 0.08 * progress;
        } else if (time < HIT) {
            const progress = easeOut(segment(time, PUSH, 0.8));
            x = lerp(
                attackerStartX - direction * 35 * WORLD_SCALE,
                defenderStartX + direction * 50 * WORLD_SCALE,
                progress
            );
            rotation = 0.16;
            scaleX = 1.06;
        } else if (time < LAUNCH) {
            const progress = segment(time, HIT, LAUNCH);
            x = defenderStartX + direction * (50 + 30 * progress) * WORLD_SCALE;
            rotation = lerp(0.16, -0.18, progress);
            scaleY = 1 + 0.08 * progress;
        } else {
            const recovery = easeOut(segment(time, 2.9, END));
            x = lerp(defenderStartX + direction * 80 * WORLD_SCALE, attackerStartX, recovery);
            rotation = -0.18 * (1 - segment(time, LAUNCH, 2));
        }
        return { x, rotation, scaleX, scaleY };
    };

    const enemyPose = () => {
        const pushDistance = (650 - 420) * WORLD_SCALE;
        const launchDistance = (800 - 420) * WORLD_SCALE;
        let x = defenderStartX;
        let y = GROUND_Y;
        let rotation = 0;
        if (time >= 0.7 && time < HIT) {
            x = lerp(defenderStartX, defenderStartX + direction * pushDistance, easeOut(segment(time, 0.7, HIT)));
            rotation = 0.25;
        } else if (time >= HIT && time < LAUNCH) {
            x = defenderStartX + direction * pushDistance;
            rotation = 0.3;
        } else if (time >= LAUNCH && time < LAND) {
            const progress = segment(time, LAUNCH, LAND);
            x = lerp(
                defenderStartX + direction * pushDistance,
                defenderStartX + direction * launchDistance,
                progress
            );
            y = GROUND_Y - 320 * WORLD_SCALE * 4 * progress * (1 - progress);
            rotation = progress * 12.57;
        } else if (time >= LAND) {
            x = defenderStartX + direction * launchDistance;
            rotation = 1.57;
        }
        return {
            x: Math.max(54, Math.min(ARENA_WIDTH - 54, x)),
            y,
            rotation
        };
    };

    const drawPaladin = (ctx, x, y, alpha, rotation, scaleX = 1, scaleY = 1) => {
        const height = 215;
        const width = height * sprite.width / sprite.height;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.scale(direction * scaleX, scaleY);
        ctx.drawImage(sprite, -width / 2, -height, width, height);
        ctx.restore();
    };

    const triggerShake = (strength, duration) => {
        shakeStrength = strength;
        shakeTimer = duration;
    };

    const triggerFreeze = (duration) => {
        if (onFreeze) onFreeze(duration);
    };

    const emitEvent = (timePoint, callback) => {
        if (previousTime < timePoint && time >= timePoint) callback();
    };

    return {
        get active() {
            return time >= 0;
        },
        get shakeMagnitude() {
            return shakeTimer > 0 ? shakeStrength * (shakeTimer / 0.22) : 0;
        },
        start(player, enemy, impactCallback, freezeCallback, onAudioEvent = null) {
            if (time >= 0 || enemy.state === 'spawning' || enemy.state === 'ko') return false;
            time = 0;
            previousTime = 0;
            attacker = player;
            defender = enemy;
            direction = enemy.x >= player.x ? 1 : -1;
            attackerStartX = player.x;
            defenderStartX = enemy.x;
            onImpact = impactCallback;
            onFreeze = freezeCallback;
            onAudio = onAudioEvent;
            particles = [];
            shakeTimer = 0;
            shakeStrength = 0;
            fallDamageText = 0;
            if (onAudio) onAudio('start');

            attacker.paladinUltimateActive = true;
            attacker.paladinUltimateRotation = 0;
            attacker.paladinUltimateScaleX = 1;
            attacker.paladinUltimateScaleY = 1;
            attacker.vx = 0;
            attacker.vy = 0;
            attacker.stateDuration = END;
            attacker.stateTimer = END;

            defender.state = 'hitstun';
            defender.stateTimer = END;
            defender.vx = 0;
            defender.vy = 0;
            defender.paladinUltimateRotation = 0;
            return true;
        },
        interrupt() {
            time = -1;
            if (attacker) {
                attacker.paladinUltimateActive = false;
                attacker.paladinUltimateRotation = 0;
                attacker.paladinUltimateScaleX = 1;
                attacker.paladinUltimateScaleY = 1;
                if (attacker.state === 'special') {
                    attacker.state = 'idle';
                    attacker.stateTimer = 0;
                    attacker.vx = 0;
                    attacker.vy = 0;
                }
            }
            if (defender && defender.state !== 'ko') {
                defender.paladinUltimateRotation = 0;
                defender.state = 'hitstun';
                defender.stateTimer = 0.45;
                defender.vx = 0;
                defender.vy = 0;
            }
        },
        update(dt) {
            shakeTimer = Math.max(0, shakeTimer - dt);
            particles = particles.filter((particle) => (particle.life -= particle.ring ? dt * 2.2 : dt * 1.6) > 0);
            particles.forEach((particle) => {
                if (!particle.ring) {
                    particle.vy += particle.gravity * dt;
                    particle.x += particle.vx * dt;
                    particle.y += particle.vy * dt;
                }
            });
            if (time < 0) return;
            if (attacker.state === 'hitstun' || attacker.state === 'ko') {
                this.interrupt();
                return;
            }

            previousTime = time;
            time = Math.min(END, time + dt);
            const hero = heroPose();
            attacker.x = hero.x;
            attacker.y = GROUND_Y;
            attacker.facing = direction;
            attacker.paladinUltimateRotation = hero.rotation;
            attacker.paladinUltimateScaleX = hero.scaleX;
            attacker.paladinUltimateScaleY = hero.scaleY;
            attacker.state = 'special';
            attacker.stateDuration = END;
            attacker.stateTimer = END - time;
            attacker.vx = 0;
            attacker.vy = 0;

            const enemy = enemyPose();
            defender.x = enemy.x;
            defender.y = enemy.y;
            defender.paladinUltimateRotation = enemy.rotation;
            defender.wasGrounded = enemy.y >= GROUND_Y - 0.5;
            defender.vx = 0;
            defender.vy = 0;
            if (defender.state !== 'ko') {
                defender.state = 'hitstun';
                defender.stateTimer = END - time;
            }

            emitEvent(0.05, () => {
                spawnRing(attackerStartX, GROUND_Y, '#ffd66b', 150, 0.3);
            });
            emitEvent(0.7, () => {
                const x = defenderStartX + direction * 10 * WORLD_SCALE;
                spawnRing(x, GROUND_Y - 80 * WORLD_SCALE, '#fff2b0', 130 * WORLD_SCALE);
                spawnBurst(x, GROUND_Y - 80 * WORLD_SCALE, 40, '#ffd66b', 380 * WORLD_SCALE);
                if (onAudio) onAudio('charge');
                triggerShake(14, 0.22);
                triggerFreeze(0.09);
            });
            emitEvent(LAUNCH, () => {
                const x = defenderStartX + direction * (650 - 420) * WORLD_SCALE;
                spawnRing(x, GROUND_Y, '#8fd8ff', 220 * WORLD_SCALE, 0.3);
                spawnBurst(x, GROUND_Y - 20, 70, '#ffe28a', 300 * WORLD_SCALE, 350 * WORLD_SCALE);
                if (onAudio) onAudio('launch');
                triggerShake(18, 0.22);
                triggerFreeze(0.12);
            });
            emitEvent(LAND, () => {
                spawnRing(defender.x, GROUND_Y, '#fff', 240 * WORLD_SCALE, 0.28);
                spawnBurst(defender.x, GROUND_Y - 5, 60, '#a89070', 330 * WORLD_SCALE, 220 * WORLD_SCALE, 700);
                spawnBurst(defender.x, GROUND_Y - 20, 30, '#ffd66b', 420 * WORLD_SCALE, 150 * WORLD_SCALE);
                if (onAudio) onAudio('land');
                triggerShake(28, 0.22);
                fallDamageText = 0.8;
                if (onImpact) onImpact();
                triggerFreeze(0.15);
            });

            if (time > PUSH && time < 0.85) {
                spawnBurst(attacker.x - direction * 40, GROUND_Y - 5, 2, '#b9a27c', 70, 50);
            }
            if (time > LAUNCH && time < LAND) {
                spawnBurst(defender.x, defender.y - 45, 2, '#8fd8ff', 40, 0, 0);
            }
            if (time < PUSH) {
                spawnBurst(
                    attackerStartX + (Math.random() - 0.5) * 160 * WORLD_SCALE,
                    GROUND_Y - Math.random() * 40 * WORLD_SCALE,
                    1,
                    '#ffe28a',
                    20,
                    120,
                    -100
                );
            }

            if (fallDamageText > 0) fallDamageText = Math.max(0, fallDamageText - dt);
            if (time >= END) {
                time = -1;
                attacker.paladinUltimateActive = false;
                attacker.paladinUltimateRotation = 0;
                attacker.paladinUltimateScaleX = 1;
                attacker.paladinUltimateScaleY = 1;
                if (attacker.state === 'special') {
                    attacker.state = 'idle';
                    attacker.stateTimer = 0;
                }
                attacker.vx = 0;
                attacker.vy = 0;
                defender.paladinUltimateRotation = 0;
                if (defender.state !== 'ko') {
                    defender.state = 'hitstun';
                    defender.stateTimer = 0.55;
                    defender.vx = 0;
                    defender.vy = 0;
                    defender.y = GROUND_Y;
                }
            }
        },
        drawBehind(ctx) {
            if (time < 0) return;
            const darkness = 0.18 * Math.max(0, Math.min(1, time / 0.25, (END - time) / 0.4));
            ctx.save();
            ctx.fillStyle = `rgba(28,25,48,${darkness})`;
            ctx.fillRect(-50, -50, ARENA_WIDTH + 100, ARENA_HEIGHT + 100);

            if (time > PUSH && time < 0.85) {
                const hero = heroPose();
                drawPaladin(ctx, hero.x - direction * 110 * WORLD_SCALE, GROUND_Y, 0.15, hero.rotation, hero.scaleX, hero.scaleY);
                drawPaladin(ctx, hero.x - direction * 55 * WORLD_SCALE, GROUND_Y, 0.3, hero.rotation, hero.scaleX, hero.scaleY);
            }

            const pillarProgress = segment(time, LAUNCH, LAUNCH + 0.6);
            if (time >= LAUNCH && pillarProgress < 1) {
                const width = 110 * WORLD_SCALE * (1 - pillarProgress);
                const x = defenderStartX + direction * (650 - 420) * WORLD_SCALE;
                const gradient = ctx.createLinearGradient(x - width, 0, x + width, 0);
                gradient.addColorStop(0, 'rgba(255,214,107,0)');
                gradient.addColorStop(0.5, '#fff7d0');
                gradient.addColorStop(1, 'rgba(255,214,107,0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x - width, 0, width * 2, GROUND_Y);
            }

            ctx.restore();
        },
        drawInFront(ctx) {
            if (time < 0 && particles.length === 0) return;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            if (time > HIT && time < HIT + 0.4) {
                const hero = heroPose();
                const progress = easeOut(segment(time, HIT, HIT + 0.3));
                ctx.strokeStyle = '#bfe9ff';
                ctx.shadowColor = '#4aa8ff';
                ctx.shadowBlur = 35;
                ctx.lineWidth = 26 * (1 - segment(time, HIT, HIT + 0.4));
                ctx.beginPath();
                ctx.arc(hero.x + direction * 40, GROUND_Y - 110, 140, 1.4, 1.4 - 2.9 * progress, true);
                ctx.stroke();
            }

            for (const particle of particles) {
                ctx.globalAlpha = Math.max(0, particle.life);
                ctx.shadowColor = particle.color;
                ctx.shadowBlur = 12;
                if (particle.ring) {
                    ctx.strokeStyle = particle.color;
                    ctx.lineWidth = 12 * particle.life;
                    ctx.beginPath();
                    const radius = particle.radius * easeOut(1 - particle.life);
                    ctx.ellipse(particle.x, particle.y, radius, radius * particle.flat, 0, 0, Math.PI * 2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = particle.color;
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.radius * particle.life, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            if (fallDamageText > 0 && defender) {
                ctx.globalAlpha = Math.min(1, fallDamageText * 2);
                ctx.shadowColor = '#000';
                ctx.shadowBlur = 6;
                ctx.textAlign = 'center';
                ctx.font = 'bold 16px sans-serif';
                ctx.fillStyle = '#ff5a4d';
                ctx.fillText('FALL DAMAGE', defender.x, GROUND_Y - 100);
            }
            ctx.restore();
        }
    };
}
