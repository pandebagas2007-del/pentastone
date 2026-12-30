/**
 * Sistem resolusi pertarungan presisi: hitbox/hurtbox, block/parry, hit-stop, screen shake,
 * knockback, combo counter, dan transisi Fase 2 Oblivion Sovereign.
 */
export function rectsOverlap(a, b) {
    return a && b &&
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y;
}

export class CombatSystem {
    constructor() {
        this.hitStop = 0;
        this.hitStopClock = 0;
        this.hitStopTarget = null;
        this.shakeTimer = 0;
        this.shakeMagnitude = 0;
        this.impactZoom = 0;
        this.particles = [];
        this.shockwaves = [];
        this.hitFlashes = [];
        this.projectiles = [];
        this.floatingTexts = [];
        this.onPhaseTwoTriggered = null;
        this.onFireball = null;
        this.onParry = null;
        this.onBlock = null;
        this.onHit = null;
        this.onKo = null;
    }

    spawnFireball(attacker) {
        if (attacker.heroClass !== 'MAGE') return false;

        const direction = attacker.facing;
        const radius = 19;
        this.projectiles.push({
            attacker,
            x: attacker.x + direction * (attacker.width / 2 + radius),
            previousX: attacker.x + direction * (attacker.width / 2 + radius),
            y: attacker.y - attacker.height * 0.66,
            direction,
            speed: 760,
            radius,
            life: 1.6,
            animTime: 0
        });
        if (this.onFireball) this.onFireball(attacker);
        return true;
    }

    updateProjectiles(dt) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            projectile.previousX = projectile.x;
            projectile.x += projectile.direction * projectile.speed * dt;
            projectile.life -= dt;
            projectile.animTime += dt;
            if (projectile.life <= 0) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    resolveProjectileHits(defender) {
        const hurtbox = defender.getHurtbox();
        if (!hurtbox) return;

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            const hitbox = {
                x: Math.min(projectile.x, projectile.previousX) - projectile.radius,
                y: projectile.y - projectile.radius,
                w: Math.abs(projectile.x - projectile.previousX) + projectile.radius * 2,
                h: projectile.radius * 2
            };
            if (!rectsOverlap(hitbox, hurtbox)) continue;

            this.resolveHit(projectile.attacker, defender, {
                hitbox,
                attackState: 'special',
                attackFacing: projectile.direction,
                attackUnblockable: false,
                markAttackHit: false,
                hitColor: '#fb923c',
                damageMultiplier: 1.5
            });
            this.projectiles.splice(i, 1);
        }
    }

    spawnParticles(x, y, color, count = 12, dir = 0) {
        for (let i = 0; i < count; i++) {
            const spread = dir !== 0
                ? (Math.random() - 0.5) * 1.45 + (dir > 0 ? 0 : Math.PI)
                : Math.random() * Math.PI * 2;
            const speed = 150 + Math.random() * 360;
            const maxLife = 0.22 + Math.random() * 0.26;
            this.particles.push({
                kind: 'spark',
                x, y,
                vx: Math.cos(spread) * speed,
                vy: Math.sin(spread) * speed - 70,
                life: maxLife,
                maxLife,
                size: 2.5 + Math.random() * 4.5,
                length: 10 + Math.random() * 18,
                gravity: 620,
                drag: 0.94,
                color
            });
        }
    }

    spawnFloorDust(x, y, count = 6, pushDir = 0, scale = 1) {
        for (let i = 0; i < count; i++) {
            const maxLife = (0.28 + Math.random() * 0.22) * Math.min(1.35, 0.8 + scale * 0.3);
            const driftX = pushDir !== 0
                ? (-pushDir * (55 + Math.random() * 135))
                : ((Math.random() - 0.5) * 170 * scale);
            this.particles.push({
                kind: 'dust',
                x: x + (Math.random() - 0.5) * 32 * scale,
                y: y - 3 - Math.random() * 6,
                vx: driftX,
                vy: -(22 + Math.random() * 58) * Math.min(1.4, scale),
                life: maxLife,
                maxLife,
                size: (4.5 + Math.random() * 6.5) * Math.min(1.45, scale),
                gravity: -20,
                drag: 0.90,
                color: 'rgba(214, 224, 238, 0.62)'
            });
        }
    }

    spawnShockwave(x, y, color = '#4deeea', maxRadius = 96, lineWidth = 5, duration = 0.28) {
        this.shockwaves.push({
            x, y, color,
            radius: 10,
            maxRadius,
            lineWidth,
            life: duration,
            maxLife: duration
        });
    }

    spawnHitFlash(x, y, color = '#fff7ed', radius = 42, rays = 6) {
        this.hitFlashes.push({
            x, y, color, radius, rays,
            angle: Math.random() * Math.PI,
            life: 0.12,
            maxLife: 0.12
        });
    }

    spawnText(x, y, text, color = '#ffd166') {
        this.floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }

    updateEffects(rawDt, simDt = rawDt) {
        if (this.hitStop > 0) {
            this.hitStop = Math.max(0, this.hitStop - rawDt);
            this.hitStopClock += rawDt;
            if (this.hitStop === 0) {
                this.hitStopTarget = null;
            }
        } else {
            this.hitStopClock = 0;
            this.hitStopTarget = null;
        }
        if (this.shakeTimer > 0) {
            this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
        }
        if (this.impactZoom > 0) {
            this.impactZoom = Math.max(0, this.impactZoom - rawDt * 0.22);
        }
        if (simDt <= 0) return;
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * simDt;
            p.y += p.vy * simDt;
            p.vy += (p.gravity ?? 500) * simDt;
            if (p.drag) {
                const factor = Math.pow(p.drag, simDt * 60);
                p.vx *= factor;
                p.vy *= factor;
            }
            if (p.kind === 'dust') {
                p.size += 18 * simDt;
            }
            p.life -= simDt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.life -= simDt;
            const prog = 1 - Math.max(0, sw.life / sw.maxLife);
            const eased = 1 - Math.pow(1 - prog, 3);
            sw.radius = 10 + (sw.maxRadius - 10) * eased;
            if (sw.life <= 0) this.shockwaves.splice(i, 1);
        }
        for (let i = this.hitFlashes.length - 1; i >= 0; i--) {
            const hf = this.hitFlashes[i];
            hf.life -= simDt;
            if (hf.life <= 0) this.hitFlashes.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 42 * simDt;
            ft.life -= simDt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    resolveHit(attacker, defender, options = {}) {
        if (!attacker || !defender
            || attacker.state === 'spawning' || defender.state === 'spawning'
            || attacker.state === 'ko' || defender.state === 'ko') {
            return;
        }
        const hitbox = options.hitbox || attacker.getActiveHitbox();
        const attackState = options.attackState || attacker.state;
        const attackFacing = options.attackFacing ?? attacker.facing;
        const attackUnblockable = options.attackUnblockable ?? attacker.attackUnblockable;
        const hurtbox = defender.getHurtbox();
        if (!rectsOverlap(hitbox, hurtbox)) {
            return;
        }

        if (options.markAttackHit !== false) attacker.attackHasHit = true;
        const impactX = (hitbox.x + hitbox.w / 2 + defender.x) / 2;
        const impactY = defender.y - defender.height * 0.6;

        // Parry check
        if ((defender.state === 'block' || defender.state === 'crouch') && defender.parryWindow > 0 && !attackUnblockable) {
            attacker.state = 'hitstun';
            attacker.stateTimer = 0.55;
            attacker.vx = -attackFacing * 260;
            attacker.triggerHitReaction(1.3);
            defender.triggerParryDeflect();
            this.hitStop = 0.11;
            this.hitStopTarget = attacker;
            this.shakeTimer = 0.20;
            this.shakeMagnitude = 8;
            this.impactZoom = 0.032;
            this.spawnParticles(impactX, impactY, '#4deeea', 22, -attackFacing);
            this.spawnShockwave(impactX, impactY, '#fde047', 148, 7, 0.36);
            this.spawnShockwave(impactX, impactY, '#4deeea', 110, 5, 0.28);
            this.spawnHitFlash(impactX, impactY, '#e0f2fe', 64, 8);
            this.spawnText(defender.x, defender.y - defender.height - 20, 'COSMIC PARRY!', '#4deeea');
            if (this.onParry) this.onParry(defender, attacker);
            return;
        }

        const isBlocking = (defender.state === 'block' || defender.state === 'crouch') && !attackUnblockable;
        const isComboFinisher = attackState === 'light' && attacker.comboStep === 3;
        let mult = isComboFinisher ? 1.28 : 1.0;
        if (attackState === 'heavy') mult = 1.65;
        if (attackState === 'special') {
            mult = attacker.heroClass === 'MAGE' ? 2.8 : (attacker.heroClass === 'ASSASSIN' ? (Math.random() < 0.5 ? 3.5 : 2.1) : (attacker.heroClass === 'PALADIN' ? 3.0 : 2.3));
        }
        if (options.damageMultiplier !== undefined) {
            mult = options.damageMultiplier;
        }

        const rawDmg = attacker.getEffectiveAttack() * mult;
        let actualDmg = Math.max(2, Math.round(rawDmg - defender.defense * 0.45));
        if (isBlocking) {
            actualDmg = Math.max(1, Math.round(actualDmg * 0.22));
            defender.vx = attackFacing * 175; // blockstun pushback
            defender.triggerBlockRecoil();
            this.hitStop = 0.04;
            this.hitStopTarget = defender;
            this.shakeTimer = 0.08;
            this.shakeMagnitude = 3;
            this.spawnParticles(impactX, impactY, '#cbd5e1', 10, -attackFacing);
            this.spawnShockwave(impactX, impactY, '#94a3b8', 72, 4, 0.22);
            this.spawnHitFlash(impactX, impactY, '#f1f5f9', 36, 5);
            this.spawnText(defender.x, defender.y - defender.height - 12, `BLOCKED -${actualDmg}`, '#cbd5e1');
            if (this.onBlock) this.onBlock(defender, attacker, actualDmg);
        } else {
            attacker.comboHits += 1;
            attacker.comboTimer = 1.8;
            defender.state = 'hitstun';
            const stunScale = defender.hasStone('MIND') ? 0.65 : 1.0;
            const heavyFeel = attackState === 'heavy' || isComboFinisher;
            defender.stateTimer = (attackState === 'special' ? 0.46 : (heavyFeel ? 0.34 : 0.22)) * stunScale;
            defender.vx = attackFacing * (attackState === 'special' ? 440 : (attackState === 'heavy' ? 320 : (isComboFinisher ? 275 : 185)));
            if (attackState === 'heavy' || attackState === 'special' || isComboFinisher) {
                defender.vy = attackState === 'special' ? -245 : (attackState === 'heavy' ? -215 : -150);
            }
            defender.triggerHitReaction(attackState === 'special' ? 1.5 : (heavyFeel ? 1.15 : 0.7));

            this.hitStop = attackState === 'special' ? 0.105 : (attackState === 'heavy' ? 0.075 : (isComboFinisher ? 0.06 : 0.035));
            this.hitStopTarget = defender;
            this.shakeTimer = attackState === 'special' ? 0.26 : (heavyFeel ? 0.16 : 0.08);
            this.shakeMagnitude = attackState === 'special' ? 12 : (attackState === 'heavy' ? 7.5 : (isComboFinisher ? 5.5 : 3));
            if (attackState === 'special' || attackState === 'heavy') {
                this.impactZoom = attackState === 'special' ? 0.036 : 0.02;
            }
            const sparkColor = options.hitColor || (attackUnblockable ? '#f43f5e' : (isComboFinisher ? '#fde047' : '#ffd166'));
            this.spawnParticles(impactX, impactY, sparkColor, attackState === 'special' ? 24 : (heavyFeel ? 16 : 11), attackFacing);
            this.spawnHitFlash(impactX, impactY, sparkColor, attackState === 'special' ? 68 : (heavyFeel ? 50 : 34), attackState === 'special' ? 8 : 6);
            if (attackState === 'special' || heavyFeel) {
                this.spawnShockwave(impactX, impactY, sparkColor, attackState === 'special' ? 130 : 88, attackState === 'special' ? 6 : 4, 0.26);
            }

            const label = attackUnblockable ? `UNBLOCKABLE -${actualDmg}!` : (isComboFinisher ? `FINISHER -${actualDmg}!` : `-${actualDmg}`);
            this.spawnText(defender.x, defender.y - defender.height - 16, label, attackUnblockable ? '#ff4d8d' : (isComboFinisher ? '#fef08a' : '#ffd166'));
            if (this.onHit) {
                this.onHit({
                    attacker,
                    defender,
                    attackState,
                    isComboFinisher,
                    unblockable: attackUnblockable,
                    damage: actualDmg
                });
            }
        }

        defender.hp = Math.max(0, defender.hp - actualDmg);
        defender.flashTimer = 0.12;

        // Oblivion Sovereign Phase 2 check
        if (defender.isFinalBoss && defender.maxPhases >= 2 && defender.phase === 1 && defender.hp > 0 && defender.hp <= defender.maxHp * 0.5) {
            defender.phase = 2;
            defender.mp = defender.maxMp;
            this.shakeTimer = 0.45;
            this.shakeMagnitude = 14;
            this.spawnParticles(defender.x, defender.y - defender.height / 2, '#a855f7', 35);
            if (this.onPhaseTwoTriggered) this.onPhaseTwoTriggered(defender);
        }

        if (defender.hp <= 0) {
            defender.state = 'ko';
            defender.stateTimer = 99;
            defender.paladinUltimateRotation = 0;
            defender.koBounced = false;
            defender.koBounceCount = 0;
            defender.koGrounded = false;
            defender.koRestTimer = 0;
            defender.vx = attackFacing * (defender.isBoss ? 360 : 410);
            defender.vy = defender.isBoss ? -385 : -430;
            this.hitStop = 0.20;
            this.hitStopTarget = defender;
            this.shakeTimer = 0.42;
            this.shakeMagnitude = 16;
            this.impactZoom = 0.035;
            this.spawnShockwave(impactX, impactY, '#ffffff', 165, 8, 0.38);
            this.spawnShockwave(impactX, impactY, '#fde047', 120, 5, 0.30);
            this.spawnHitFlash(impactX, impactY, '#fff7ed', 78, 8);
            if (this.onKo) {
                this.onKo(defender, attacker, {
                    attackState,
                    impactX,
                    impactY
                });
            }
        }
    }
}
