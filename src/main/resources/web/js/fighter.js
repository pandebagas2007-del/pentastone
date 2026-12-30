import { getHeroProfile, resolveAnimationAction } from './animation.js';

/**
 * Representasi petarung 2D dengan fisika momentum, squash & stretch,
 * 14-state animasi fighting-game (anticipation -> active -> recovery),
 * serta state 'spawning' (~1.45s) untuk animasi kemunculan elemen tiap planet.
 */
export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 585;

const MOVE_STYLES = {
    WARRIOR: {
        speed: 0.94, acceleration: 11.5, jump: 710, gravity: 1900,
        dashSpeed: 700, dashCooldown: 0.46,
        lightDuration: 0.34, heavyDuration: 0.58, specialDuration: 0.72,
        lightLunge: 115, heavyLunge: 145, specialLunge: 170,
        runLean: 0.10, strideHeight: 5.5, strideCadence: 2.35, hoverAmp: 0
    },
    MAGE: {
        speed: 1.02, acceleration: 12.5, jump: 760, gravity: 1500,
        dashSpeed: 600, dashCooldown: 0.60,
        lightDuration: 0.33, heavyDuration: 0.48, specialDuration: 0.78,
        lightLunge: 70, heavyLunge: 95, specialLunge: 0,
        runLean: 0.08, strideHeight: 3.5, strideCadence: 2.05, hoverAmp: 5.5
    },
    ASSASSIN: {
        speed: 1.24, acceleration: 19, jump: 820, gravity: 1780,
        dashSpeed: 880, dashCooldown: 0.32,
        lightDuration: 0.25, heavyDuration: 0.40, specialDuration: 0.54,
        lightLunge: 165, heavyLunge: 205, specialLunge: 360,
        runLean: 0.15, strideHeight: 6.5, strideCadence: 2.95, hoverAmp: 0
    },
    PALADIN: {
        speed: 0.90, acceleration: 10.5, jump: 695, gravity: 1960,
        dashSpeed: 585, dashCooldown: 0.56,
        lightDuration: 0.36, heavyDuration: 0.54, specialDuration: 0.66,
        lightLunge: 90, heavyLunge: 125, specialLunge: 145,
        runLean: 0.085, strideHeight: 4.8, strideCadence: 2.15, hoverAmp: 0
    },
    DEFAULT: {
        speed: 1, acceleration: 14, jump: 740, gravity: 1780,
        dashSpeed: 650, dashCooldown: 0.45,
        lightDuration: 0.34, heavyDuration: 0.50, specialDuration: 0.65,
        lightLunge: 95, heavyLunge: 190, specialLunge: 240,
        runLean: 0.10, strideHeight: 5.0, strideCadence: 2.35, hoverAmp: 0
    }
};

export class Fighter {
    constructor(opts) {
        this.name = opts.name;
        this.isPlayer = Boolean(opts.isPlayer);
        this.heroClass = opts.heroClass || null;
        this.moveStyle = MOVE_STYLES[this.heroClass] || MOVE_STYLES.DEFAULT;
        this.realmId = opts.realmId || 1;
        this.isBoss = Boolean(opts.isBoss);
        this.isFinalBoss = Boolean(opts.isFinalBoss);
        this.maxPhases = opts.maxPhases || 1;
        this.phase = 1;

        this.maxHp = opts.maxHp;
        this.hp = opts.hp !== undefined ? opts.hp : opts.maxHp;
        this.delayedHp = this.hp;
        this.maxMp = opts.maxMp ?? 100;
        this.mp = opts.mp !== undefined ? opts.mp : this.maxMp;

        this.attack = opts.attack;
        this.defense = opts.defense || 10;
        this.speed = opts.speed || 15;
        this.stones = opts.stones || [];

        if (this.isPlayer && this.heroClass === 'MAGE' && this.hasStone('MIND')) {
            this.maxMp = Math.round(this.maxMp * 1.3);
            this.mp = Math.min(this.maxMp, this.mp + Math.round(this.maxMp * 0.25));
        }

        this.x = opts.x;
        this.y = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.facing = opts.facing || 1;

        this.width = this.isBoss ? 86 : 68;
        this.height = this.isBoss ? 168 : 136;

        this.state = opts.spawnAnim ? 'spawning' : 'idle';
        this.animationState = this.state;
        this.stateElapsed = 0;
        this.spawnDuration = 1.45;
        this.stateTimer = opts.spawnAnim ? this.spawnDuration : 0;
        this.stateDuration = this.stateTimer;
        this.attackHasHit = false;
        this.attackUnblockable = false;
        this.parryWindow = 0;
        this.dashCooldown = 0;
        this.attackCooldown = 0;
        this.ultimateCooldown = 0;
        this.animTime = 0;
        this.walkAnimTime = 0;
        this.comboHits = 0;
        this.comboTimer = 0;
        this.flashTimer = 0;

        // Kinematika, bobot gerak, kombo 3-hit & squash-stretch realistis
        this.squashX = 1;
        this.squashY = 1;
        this.bodyTilt = 0;
        this.wasGrounded = true;
        this.justLanded = false;
        this.landingImpact = 0;
        this.peakFallSpeed = 0;
        this.dustTimer = 0;

        // Footstep & skid sync
        this.lastStepIndex = 0;
        this.justStepped = false;
        this.stepDir = 1;
        this.skidTimer = 0;
        this.justSkidded = false;
        this.lastMoveDir = 0;

        // 3-Hit Combo & anticipation-snap attack timing
        this.comboStep = 1;
        this.comboChainTimer = 0;
        this.attackLungePending = 0;
        this.attackLungeApplied = false;

        // Hit recoil, block recoil, KO bounce & ghost afterimages
        this.blockRecoilTimer = 0;
        this.recoilTimer = 0;
        this.groundImpactTimer = 0;
        this.turnTimer = 0;
        this.takeoffTimer = 0;
        this.parryTimer = 0;
        this.hurtFlashTimer = 0;
        this.victoryMode = false;
        this.prevFacing = this.facing;
        this.stateProgress = 0;
        this.animPhase = 'neutral';
        this.animAction = this.state;
        this.verticalVel = 0;

        this.hitShakeTimer = 0;
        this.hitShakeIntensity = 0;
        this.koBounced = false;
        this.koBounceCount = 0;
        this.koGrounded = false;
        this.koRestTimer = 0;
        this.justKoImpacted = false;
        this.koImpactStrength = 0;
        this.justKoSkidded = false;
        this.koFallAngle = 0;
        this.dashDir = this.facing;
        this.afterimages = [];
        this.afterimageTimer = 0;
    }

    hasStone(id) {
        return this.stones.includes(id);
    }

    getEffectiveAttack() {
        let atk = this.attack + (this.stones.length * 6);
        if (this.hasStone('POWER')) atk = Math.round(atk * 1.2);
        if (this.phase >= 2) atk = Math.round(atk * 1.25);
        return atk;
    }

    getMoveSpeed() {
        let spd = (250 + this.speed * 7) * this.moveStyle.speed;
        if (this.hasStone('SPACE')) spd *= 1.18;
        if (this.phase >= 2) spd *= 1.2;
        return spd;
    }

    isGrounded() {
        return this.y >= GROUND_Y - 0.5;
    }

    canAct() {
        return !['spawning', 'hitstun', 'ko', 'light', 'heavy', 'special', 'dash'].includes(this.state);
    }

    moveHorizontal(dir, dt) {
        const moveSpeed = this.getMoveSpeed();
        const targetVx = dir * moveSpeed;
        const reversing = dir !== 0 && Math.abs(this.vx) > moveSpeed * 0.45 && Math.sign(dir) !== Math.sign(this.vx);
        const hardBraking = dir === 0 && Math.abs(this.vx) > moveSpeed * 0.55 && this.lastMoveDir !== 0;

        if ((reversing || hardBraking) && this.isGrounded() && this.skidTimer <= 0) {
            this.skidTimer = 0.16;
            this.justSkidded = true;
            this.squashX = 1.07;
            this.squashY = 0.94;
        }

        const accel = reversing
            ? this.moveStyle.acceleration * 1.65
            : (dir !== 0 ? this.moveStyle.acceleration : this.moveStyle.acceleration + 5);
        this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
        if (Math.abs(this.vx) < 6 && dir === 0) this.vx = 0;
        this.lastMoveDir = dir;
    }

    jump() {
        if (!this.isGrounded() || !this.canAct()) return false;
        this.vy = -this.moveStyle.jump;
        this.verticalVel = this.vy;
        this.peakFallSpeed = 0;
        this.takeoffTimer = 0.065;
        this.state = 'jump';
        this.squashX = 1.12;
        this.squashY = 0.88;
        return true;
    }

    startAttack(type, unblockable = false) {
        if (!this.canAct() || this.attackCooldown > 0
            || (type === 'special' && this.isPlayer && this.heroClass !== 'MAGE' && this.ultimateCooldown > 0)) return false;
        if (type === 'special') {
            const cost = this.isPlayer
                ? (this.heroClass === 'MAGE' ? 35 : 0)
                : (this.heroClass === 'MAGE' ? 35 : (this.heroClass === 'ASSASSIN' ? 25 : (this.heroClass === 'PALADIN' ? 30 : 20)));
            if (this.mp < cost) return false;
            this.mp -= cost;
            if (this.isPlayer && this.heroClass !== 'MAGE') {
                this.ultimateCooldown = 5;
            }
        }
        this.state = type;
        this.attackHasHit = false;
        this.attackUnblockable = unblockable;
        this.attackLungeApplied = false;

        // 3-Hit Light Combo Chain (1: Quick Slash -> 2: Reverse Cut -> 3: Heavy Finisher)
        if (type === 'light') {
            if (this.comboChainTimer > 0) {
                this.comboStep = (this.comboStep % 3) + 1;
            } else {
                this.comboStep = 1;
            }
            this.comboChainTimer = 0.62;
        } else {
            this.comboStep = 1;
            this.comboChainTimer = 0;
        }

        const timeScale = (this.hasStone('TIME') ? 0.78 : 1.0) * (this.phase >= 2 ? 0.8 : 1.0);
        if (type === 'light') {
            const stepDurScale = this.comboStep === 3 ? 1.24 : (this.comboStep === 2 ? 0.95 : 1.0);
            this.stateDuration = this.moveStyle.lightDuration * stepDurScale * timeScale;
            this.attackCooldown = (this.comboStep === 3 ? 0.22 : 0.08) * timeScale;
        } else if (type === 'heavy') {
            this.stateDuration = this.moveStyle.heavyDuration * timeScale;
            this.attackCooldown = 0.24 * timeScale;
        } else if (type === 'special') {
            this.stateDuration = this.moveStyle.specialDuration * timeScale;
            this.attackCooldown = 0.34 * timeScale;
        }
        this.stateTimer = this.stateDuration;

        // Anticipation recoil: sedikit tarik berat badan sebelum meledak maju saat ayunan aktif
        const baseLunge = this.moveStyle[`${type}Lunge`];
        const comboLungeScale = type === 'light'
            ? (this.comboStep === 3 ? 1.55 : (this.comboStep === 2 ? 1.15 : 0.95))
            : 1.0;
        this.attackLungePending = baseLunge * comboLungeScale;

        if (type === 'heavy') {
            this.vx = -this.facing * 52;
            this.squashX = 0.90;
            this.squashY = 1.08;
        } else if (type === 'light' && this.comboStep === 3) {
            this.vx = -this.facing * 36;
            this.squashX = 0.92;
            this.squashY = 1.07;
        } else {
            this.vx = this.facing * (this.attackLungePending * 0.35);
        }
        return true;
    }

    startDash(dir) {
        if (!this.canAct() || this.dashCooldown > 0) return false;
        this.state = 'dash';
        this.dashDir = dir || this.facing;
        this.stateDuration = this.heroClass === 'ASSASSIN' ? 0.24 : 0.20;
        this.stateTimer = this.stateDuration;
        this.dashCooldown = this.hasStone('SPACE') ? this.moveStyle.dashCooldown * 0.72 : this.moveStyle.dashCooldown;
        this.vx = this.dashDir * (this.hasStone('SPACE') ? this.moveStyle.dashSpeed * 1.18 : this.moveStyle.dashSpeed);
        this.squashX = 1.22;
        this.squashY = 0.84;
        this.afterimageTimer = 0;
        return true;
    }

    startBlock() {
        if (!this.canAct() && this.state !== 'block') return;
        if (this.state !== 'block') {
            this.parryWindow = 0.16;
            this.squashX = 1.06;
            this.squashY = 0.94;
        }
        this.state = 'block';
        this.vx *= 0.65;
    }

    triggerBlockRecoil() {
        this.blockRecoilTimer = 0.18;
        this.recoilTimer = 0.18;
        this.squashX = 0.88;
        this.squashY = 1.08;
    }

    triggerParryDeflect() {
        this.parryTimer = 0.24;
        this.recoilTimer = 0;
        this.squashX = 1.10;
        this.squashY = 0.92;
    }

    triggerVictory() {
        this.victoryMode = true;
    }

    triggerHitReaction(intensity = 1) {
        this.hitShakeTimer = 0.14 + intensity * 0.05;
        this.hitShakeIntensity = 2.6 + intensity * 2.2;
        this.hurtFlashTimer = 0.14;
        this.recoilTimer = 0.22;
        this.squashX = 0.84;
        this.squashY = 1.15;
    }

    update(dt, opponent) {
        if (!Number.isFinite(dt) || dt < 0) dt = 0;
        if (!Number.isFinite(this.hp)) this.hp = 0;
        if (!Number.isFinite(this.mp)) this.mp = 0;
        if (!Number.isFinite(this.vx)) this.vx = 0;
        if (!Number.isFinite(this.vy)) this.vy = 0;
        if (!Number.isFinite(this.x)) this.x = this.isPlayer ? 280 : (ARENA_WIDTH - 280);
        if (!Number.isFinite(this.y)) this.y = GROUND_Y;
        this.animTime += dt;
        if (this.isPlayer && this.heroClass !== 'MAGE' && this.ultimateCooldown > 0) {
            this.ultimateCooldown = Math.max(0, this.ultimateCooldown - dt);
        }
        if (this.animationState !== this.state) {
            this.animationState = this.state;
            this.stateElapsed = 0;
            if (this.state === 'ko') {
                this.koBounced = false;
                this.koBounceCount = 0;
                this.koGrounded = false;
                this.koRestTimer = 0;
                this.koFallAngle = -0.32;
            }
        } else {
            this.stateElapsed += dt;
        }

        this.justLanded = false;
        this.landingImpact = 0;
        this.justStepped = false;
        this.justSkidded = false;
        this.justKoImpacted = false;
        this.koImpactStrength = 0;
        this.justKoSkidded = false;

        if (this.skidTimer > 0) this.skidTimer = Math.max(0, this.skidTimer - dt);
        if (this.comboChainTimer > 0) {
            this.comboChainTimer = Math.max(0, this.comboChainTimer - dt);
            if (this.comboChainTimer === 0 && this.state !== 'light') {
                this.comboStep = 1;
            }
        }
        if (this.blockRecoilTimer > 0) this.blockRecoilTimer = Math.max(0, this.blockRecoilTimer - dt);
        if (this.recoilTimer > 0) this.recoilTimer = Math.max(0, this.recoilTimer - dt);
        if (this.groundImpactTimer > 0) this.groundImpactTimer = Math.max(0, this.groundImpactTimer - dt);
        if (this.turnTimer > 0) this.turnTimer = Math.max(0, this.turnTimer - dt);
        if (this.takeoffTimer > 0) this.takeoffTimer = Math.max(0, this.takeoffTimer - dt);
        if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - dt);
        if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
        if (this.hitShakeTimer > 0) this.hitShakeTimer = Math.max(0, this.hitShakeTimer - dt);

        if (this.state === 'walk') {
            const speedNorm = Math.abs(this.vx) / 220;
            this.walkAnimTime += dt * Math.max(0.35, speedNorm);
            const currentStepIndex = Math.floor(this.walkAnimTime * this.moveStyle.strideCadence);
            if (currentStepIndex !== this.lastStepIndex && Math.abs(this.vx) > 70 && this.isGrounded()) {
                this.lastStepIndex = currentStepIndex;
                this.justStepped = true;
                this.stepDir = Math.sign(this.vx) || this.facing;
            }
        } else {
            this.lastStepIndex = Math.floor(this.walkAnimTime * this.moveStyle.strideCadence);
        }

        if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
        if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        if (this.parryWindow > 0) this.parryWindow = Math.max(0, this.parryWindow - dt);
        if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

        // Trigger delayed attack lunge right at snap-frame (end of anticipation)
        if (['light', 'heavy', 'special'].includes(this.state) && !this.attackLungeApplied) {
            const progress = 1 - (this.stateTimer / Math.max(0.01, this.stateDuration));
            const snapAt = this.state === 'heavy' ? 0.30 : (this.state === 'light' && this.comboStep === 3 ? 0.26 : 0.16);
            if (progress >= snapAt) {
                this.attackLungeApplied = true;
                if (this.attackLungePending > 0) {
                    this.vx = this.facing * this.attackLungePending;
                }
                this.squashX = this.state === 'heavy' ? 1.16 : 1.10;
                this.squashY = this.state === 'heavy' ? 0.88 : 0.93;
            }
        }

        // Update ghost afterimages fade
        for (let i = this.afterimages.length - 1; i >= 0; i--) {
            const ghost = this.afterimages[i];
            ghost.life -= dt;
            if (ghost.life <= 0) {
                this.afterimages.splice(i, 1);
            }
        }
        if (this.afterimageTimer > 0) {
            this.afterimageTimer = Math.max(0, this.afterimageTimer - dt);
        }

        // Relax squash & stretch smoothly back to (1, 1)
        this.squashX += (1 - this.squashX) * Math.min(1, 14 * dt);
        this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);

        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) this.comboHits = 0;
        }

        if (this.delayedHp > this.hp) {
            this.delayedHp = Math.max(this.hp, this.delayedHp - 75 * dt);
        } else {
            this.delayedHp = this.hp;
        }

        if (this.hp > 0 && this.state !== 'spawning') {
            if (this.isPlayer && this.hasStone('REALITY')) {
                this.hp = Math.min(this.maxHp, this.hp + 1.8 * dt);
            }
            if (!this.isPlayer || this.heroClass === 'MAGE') {
                const mpRegen = (this.isPlayer && this.hasStone('TIME')) ? 4.5 : 2.2;
                this.mp = Math.min(this.maxMp, this.mp + mpRegen * dt);
            }
        }

        if (opponent && ['idle', 'walk', 'crouch', 'block'].includes(this.state)) {
            const nextFacing = opponent.x >= this.x ? 1 : -1;
            if (nextFacing !== this.facing) {
                this.turnTimer = 0.12;
            }
            this.facing = nextFacing;
        }
        this.prevFacing = this.facing;

        if (this.state !== 'spawning') {
            if (!this.isGrounded() || this.vy < 0) {
                this.vy += this.moveStyle.gravity * dt;
                if (this.vy > this.peakFallSpeed) {
                    this.peakFallSpeed = this.vy;
                }
            }
            this.x += this.vx * dt;
            this.y += this.vy * dt;

            if (this.y >= GROUND_Y) {
                this.y = GROUND_Y;
                if (this.state === 'ko') {
                    if (this.koBounceCount === 0 && Math.abs(this.vy) > 95) {
                        // First heavy ground slam -> secondary bounce
                        this.vy = -Math.max(155, Math.abs(this.vy) * 0.34);
                        this.vx *= 0.55;
                        this.koBounced = true;
                        this.koBounceCount = 1;
                        this.justLanded = true;
                        this.justKoImpacted = true;
                        this.koImpactStrength = 1.0;
                        this.landingImpact = 1.25;
                        this.squashX = 1.20;
                        this.squashY = 0.78;
                    } else {
                        if (!this.koGrounded) {
                            this.koGrounded = true;
                            this.koBounceCount = Math.max(2, this.koBounceCount + 1);
                            this.justLanded = true;
                            this.justKoImpacted = true;
                            this.koImpactStrength = 0.55;
                            this.landingImpact = 0.72;
                            this.squashX = 1.12;
                            this.squashY = 0.86;
                        }
                        this.vy = 0;
                        this.peakFallSpeed = 0;
                    }
                } else {
                    const fallIntensity = Math.min(1.4, Math.max(0.45, this.peakFallSpeed / 680));
                    this.vy = 0;
                    if (!this.wasGrounded) {
                        this.justLanded = true;
                        this.landingImpact = fallIntensity;
                        this.groundImpactTimer = 0.14;
                        this.squashX = 1 + 0.16 * fallIntensity;
                        this.squashY = Math.max(0.76, 1 - 0.16 * fallIntensity);
                    }
                    this.peakFallSpeed = 0;
                    if (this.state === 'jump') this.state = 'idle';
                }
            }
            this.wasGrounded = this.isGrounded();

            if (this.state === 'hitstun') {
                this.vx *= Math.pow(0.04, dt);
            } else if (this.state === 'ko') {
                if (this.koGrounded) {
                    this.koRestTimer += dt;
                    if (Math.abs(this.vx) > 28) {
                        this.justKoSkidded = true;
                    }
                    this.vx *= Math.pow(0.025, dt);
                    if (Math.abs(this.vx) < 8) this.vx = 0;
                } else {
                    this.vx *= Math.pow(0.58, dt);
                }
                const targetKoAngle = this.koGrounded
                    ? -1.535
                    : (this.koBounceCount >= 1 ? -1.28 : -0.82);
                this.koFallAngle += (targetKoAngle - this.koFallAngle) * Math.min(1, 10 * dt);
            } else if (this.state === 'light' || this.state === 'heavy' || this.state === 'special') {
                this.vx *= Math.pow(0.07, dt);
            }

            this.x = Math.max(54, Math.min(ARENA_WIDTH - 54, this.x));
        }

        // Smooth spring-damped body lean (distinct forward vs guarded backward walk, skid, jump, block)
        const profile = getHeroProfile(this.heroClass);
        const moveSpeed = Math.max(1, this.getMoveSpeed());
        const speedRatio = Math.max(-1.25, Math.min(1.25, (this.vx * this.facing) / moveSpeed));
        let targetTilt = 0;
        if (this.state === 'walk') {
            if (this.skidTimer > 0) {
                targetTilt = -Math.sign(speedRatio || 1) * 0.11;
            } else if (speedRatio >= 0) {
                targetTilt = speedRatio * profile.forwardLean;
            } else {
                targetTilt = Math.abs(speedRatio) * profile.backwardLean;
            }
        } else if (this.state === 'dash') {
            targetTilt = (this.dashDir === this.facing ? 1 : -1) * profile.dashLean;
        } else if (this.state === 'jump') {
            targetTilt = Math.max(-0.14, Math.min(0.16, speedRatio * 0.12 - (this.vy / 3600)));
        } else if (this.state === 'block') {
            targetTilt = this.recoilTimer > 0 ? -0.14 : -0.05;
        } else if (this.state === 'hitstun') {
            targetTilt = -0.24;
        } else if (this.state === 'ko') {
            targetTilt = this.koFallAngle;
        }
        this.bodyTilt += (targetTilt - this.bodyTilt) * Math.min(1, 16 * dt);

        if (this.stateTimer > 0) {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0 && this.state !== 'ko') {
                this.state = this.isGrounded() ? 'idle' : 'jump';
                this.attackUnblockable = false;
            }
        }

        // Expose normalized animation telemetry for animation.js & renderer.js
        this.verticalVel = this.vy;
        this.stateProgress = this.stateDuration > 0.001
            ? Math.max(0, Math.min(1, 1 - (this.stateTimer / this.stateDuration)))
            : 0;
        if (['light', 'heavy', 'special'].includes(this.state)) {
            const windupEnd = this.state === 'heavy' ? 0.30 : (this.state === 'special' ? 0.24 : (this.comboStep === 3 ? 0.25 : 0.18));
            const activeEnd = this.state === 'heavy' ? 0.76 : (this.state === 'special' ? 0.78 : 0.72);
            this.animPhase = this.stateProgress < windupEnd
                ? 'windup'
                : (this.stateProgress < activeEnd ? 'active' : 'recovery');
        } else {
            this.animPhase = 'neutral';
        }
        this.animAction = resolveAnimationAction(this);
    }

    getHurtbox() {
        if (this.state === 'spawning' || this.state === 'ko') return null;
        const crouching = this.state === 'crouch' || this.state === 'block';
        const h = crouching ? this.height * 0.68 : this.height;
        return {
            x: this.x - this.width / 2,
            y: this.y - h,
            w: this.width,
            h: h
        };
    }

    getActiveHitbox() {
        if (!['light', 'heavy', 'special'].includes(this.state) || this.attackHasHit) {
            return null;
        }
        if (this.state === 'special'
            && (this.heroClass === 'MAGE'
                || (this.isPlayer && ['WARRIOR', 'ASSASSIN', 'PALADIN'].includes(this.heroClass)))) {
            return null;
        }
        // Hitbox aktif sinkron tepat dengan puncak ayunan senjata (snap frame)
        const progress = 1 - (this.stateTimer / Math.max(0.01, this.stateDuration));
        if (this.state === 'light') {
            const start = this.comboStep === 3 ? 0.30 : 0.20;
            const end = this.comboStep === 3 ? 0.74 : 0.68;
            if (progress < start || progress > end) return null;
        }
        if (this.state === 'heavy' && (progress < 0.32 || progress > 0.76)) return null;
        if (this.state === 'special' && (progress < 0.20 || progress > 0.80)) return null;

        const reach = this.state === 'special'
            ? 148
            : (this.state === 'heavy' ? 114 : (this.comboStep === 3 ? 102 : 86));
        const h = this.state === 'special' ? 96 : (this.state === 'heavy' ? 74 : 64);
        const hx = this.facing === 1 ? this.x + 12 : this.x - 12 - reach;
        return {
            x: hx,
            y: this.y - this.height * 0.78,
            w: reach,
            h: h
        };
    }
}
