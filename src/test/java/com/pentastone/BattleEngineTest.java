package com.pentastone;

import com.pentastone.engine.BattleEngine;
import com.pentastone.model.CosmicStone;
import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Enemy;
import com.pentastone.model.Hero;
import com.pentastone.model.HeroClass;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class BattleEngineTest {

    private BattleEngine engine;
    private Hero hero;
    private Enemy enemy;

    @BeforeEach
    public void setup() {
        engine = new BattleEngine();
        hero = new Hero("Kaelen", HeroClass.MAGE);
        CosmicStone stone = new CosmicStone(CosmicStoneType.POWER, "Test Realm");
        enemy = new Enemy("Test Golem", 100, 20, 20, 10, 5, 50, stone, false);
    }

    @Test
    @DisplayName("Hero basic attack reduces enemy HP by actual post-defense damage")
    public void testBasicAttack() {
        int hpBefore = enemy.getCurrentHp();
        int dmg = engine.executeHeroBasicAttack(hero, enemy);

        assertTrue(dmg > 0);
        assertEquals(hpBefore - dmg, enemy.getCurrentHp());
    }

    @Test
    @DisplayName("Special skill consumes MP and deals actual post-defense damage")
    public void testSpecialSkill() {
        int hpBefore = enemy.getCurrentHp();
        int mpBefore = hero.getCurrentMp();
        int dmg = engine.executeHeroSpecialSkill(hero, enemy);

        assertTrue(dmg > 0);
        assertTrue(hero.getCurrentMp() < mpBefore);
        assertEquals(Math.max(0, hpBefore - dmg), enemy.getCurrentHp());
    }

    @Test
    @DisplayName("Special skill returns -1 when MP is insufficient")
    public void testSpecialSkillInsufficientMp() {
        hero.consumeMp(hero.getCurrentMp());
        int hpBefore = enemy.getCurrentHp();
        int dmg = engine.executeHeroSpecialSkill(hero, enemy);

        assertEquals(-1, dmg);
        assertEquals(hpBefore, enemy.getCurrentHp());
    }

    @Test
    @DisplayName("Hero cannot flee from Boss enemies")
    public void testCannotFleeFromBoss() {
        Enemy boss = new Enemy("Boss Titan", 200, 50, 30, 20, 5, 200, null, true);
        boolean fled = engine.attemptFlee(hero, boss);
        assertFalse(fled, "Hero should not be able to flee from a boss");
    }
}
