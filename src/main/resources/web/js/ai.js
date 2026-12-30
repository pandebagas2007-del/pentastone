/**
 * AI musuh dengan 4 tingkat kesulitan progresif (EASY, MEDIUM, HARD, EXTREME).
 */
export class EnemyAI {
    constructor(difficultyConfig, realmId) {
        this.diff = difficultyConfig;
        this.realmId = realmId;
        this.thinkTimer = 0;
        this.desiredAction = 'idle';
        this.onAttackStart = null;
        this.onDash = null;
    }

    update(dt, enemy, player) {
        if (enemy.state === 'ko' || player.state === 'ko') return;

        this.thinkTimer -= dt;
        const dist = Math.abs(enemy.x - player.x);
        const dirToPlayer = player.x >= enemy.x ? 1 : -1;

        // Extreme scaling per planet
        const extremeBoost = this.diff.id === 'EXTREME' ? (this.realmId - 1) * 0.06 : 0;
        const aggression = Math.min(1.0, this.diff.aiAggression + extremeBoost);

        if (this.thinkTimer <= 0) {
            const reactionBase = this.diff.id === 'EASY' ? 0.72 : (this.diff.id === 'MEDIUM' ? 0.46 : (this.diff.id === 'HARD' ? 0.28 : 0.17));
            this.thinkTimer = reactionBase * (enemy.phase >= 2 ? 0.65 : 1.0);

            // Defensive reaction when player attacks nearby
            if (dist < 140 && ['light', 'heavy', 'special'].includes(player.state)) {
                const blockChance = this.diff.id === 'EASY' ? 0.1 : (this.diff.id === 'MEDIUM' ? 0.28 : (this.diff.id === 'HARD' ? 0.55 : 0.72));
                if (Math.random() < blockChance) {
                    enemy.startBlock();
                    this.desiredAction = 'block';
                    return;
                }
            }

            if (dist > 130) {
                if (Math.random() < aggression * 0.35 && enemy.dashCooldown <= 0 && dist > 260) {
                    if (enemy.startDash(dirToPlayer) && this.onDash) {
                        this.onDash(enemy);
                    }
                }
                this.desiredAction = 'approach';
            } else {
                const roll = Math.random();
                if (roll < aggression * 0.45) {
                    this.desiredAction = 'light';
                } else if (roll < aggression * 0.78) {
                    this.desiredAction = 'heavy';
                } else if (roll < aggression && enemy.mp >= 25) {
                    this.desiredAction = 'special';
                } else {
                    this.desiredAction = Math.random() < 0.5 ? 'retreat' : 'idle';
                }
            }
        }

        if (!enemy.canAct() && enemy.state !== 'block') return;

        if (this.desiredAction === 'block' && !['light', 'heavy', 'special'].includes(player.state)) {
            enemy.state = 'idle';
            this.desiredAction = 'approach';
        }

        if (this.desiredAction === 'approach') {
            enemy.state = 'walk';
            enemy.vx = dirToPlayer * enemy.getMoveSpeed() * (0.55 + aggression * 0.4);
        } else if (this.desiredAction === 'retreat') {
            enemy.state = 'walk';
            enemy.vx = -dirToPlayer * enemy.getMoveSpeed() * 0.6;
        } else if (this.desiredAction === 'light') {
            if (enemy.startAttack('light', false) && this.onAttackStart) {
                this.onAttackStart(enemy, 'light', false);
            }
            this.desiredAction = enemy.phase >= 2 || this.diff.id === 'EXTREME' ? 'heavy' : 'idle';
        } else if (this.desiredAction === 'heavy') {
            const unblockable = enemy.isBoss && this.diff.unblockableBossMoves && Math.random() < 0.45;
            if (enemy.startAttack('heavy', unblockable) && this.onAttackStart) {
                this.onAttackStart(enemy, 'heavy', unblockable);
            }
            this.desiredAction = 'idle';
        } else if (this.desiredAction === 'special') {
            const unblockable = enemy.isBoss && this.diff.unblockableBossMoves;
            if (enemy.startAttack('special', unblockable) && this.onAttackStart) {
                this.onAttackStart(enemy, 'special', unblockable);
            }
            this.desiredAction = 'idle';
        } else if (enemy.state === 'walk') {
            enemy.state = 'idle';
            enemy.vx = 0;
        }
    }
}
