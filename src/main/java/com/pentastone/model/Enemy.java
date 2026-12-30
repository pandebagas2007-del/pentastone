package com.pentastone.model;

/**
 * Musuh atau Boss yang menjaga Cosmic Stone.
 */
public class Enemy extends Character {
    private final int expReward;
    private final CosmicStone guardedStone;
    private final boolean isBoss;
    private final boolean finalBoss;
    private final int maxPhases;

    public Enemy(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed,
                 int expReward, CosmicStone guardedStone, boolean isBoss) {
        this(name, maxHp, maxMp, baseAttack, defense, speed, expReward, guardedStone, isBoss, false, 1);
    }

    public Enemy(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed,
                 int expReward, CosmicStone guardedStone, boolean isBoss, boolean finalBoss, int maxPhases) {
        super(name, maxHp, maxMp, baseAttack, defense, speed);
        this.expReward = expReward;
        this.guardedStone = guardedStone;
        this.isBoss = isBoss;
        this.finalBoss = finalBoss;
        this.maxPhases = Math.max(1, maxPhases);
    }

    @Override
    public int calculateAttackDamage() {
        return baseAttack + (int)(Math.random() * 5);
    }

    public int getExpReward() { return expReward; }
    public CosmicStone getGuardedStone() { return guardedStone; }
    public boolean isBoss() { return isBoss; }
    public boolean isFinalBoss() { return finalBoss; }
    public int getMaxPhases() { return maxPhases; }
}
