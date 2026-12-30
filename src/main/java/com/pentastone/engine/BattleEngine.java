package com.pentastone.engine;

import com.pentastone.model.Enemy;
import com.pentastone.model.Hero;

/**
 * Logika turn-based combat antarsubjek tempur.
 */
public class BattleEngine {

    public enum TurnAction {
        ATTACK,
        SPECIAL_SKILL,
        USE_ITEM,
        FLEE
    }

    public static class BattleResult {
        private final boolean victory;
        private final boolean fled;
        private final int expEarned;

        public BattleResult(boolean victory, boolean fled, int expEarned) {
            this.victory = victory;
            this.fled = fled;
            this.expEarned = expEarned;
        }

        public boolean isVictory() { return victory; }
        public boolean isFled() { return fled; }
        public int getExpEarned() { return expEarned; }
    }

    public int executeHeroBasicAttack(Hero hero, Enemy enemy) {
        if (hero == null || enemy == null || !hero.isAlive() || !enemy.isAlive()) {
            return 0;
        }
        int rawDamage = Math.max(1, hero.calculateAttackDamage());
        int actualDamage = Math.max(1, rawDamage - (enemy.getDefense() / 2));
        enemy.takeDamage(rawDamage);
        return actualDamage;
    }

    public int executeHeroSpecialSkill(Hero hero, Enemy enemy) {
        if (hero == null || enemy == null || !hero.isAlive() || !enemy.isAlive()) {
            return 0;
        }
        int rawDamage = hero.castSpecialSkill();
        if (rawDamage <= 0) {
            return rawDamage;
        }
        int actualDamage = Math.max(1, rawDamage - (enemy.getDefense() / 2));
        enemy.takeDamage(rawDamage);
        return actualDamage;
    }

    public int executeEnemyAttack(Enemy enemy, Hero hero) {
        if (enemy == null || hero == null || !enemy.isAlive() || !hero.isAlive()) {
            return 0;
        }
        int rawDamage = Math.max(1, enemy.calculateAttackDamage());
        int actualDamage = Math.max(1, rawDamage - (hero.getDefense() / 2));
        hero.takeDamage(rawDamage);
        return actualDamage;
    }

    public boolean attemptFlee(Hero hero, Enemy enemy) {
        if (hero == null || enemy == null || !hero.isAlive()) {
            return false;
        }
        if (enemy.isBoss()) {
            return false; // Tidak bisa kabur dari pertempuran Guardian Boss
        }
        return hero.getSpeed() >= enemy.getSpeed();
    }
}
