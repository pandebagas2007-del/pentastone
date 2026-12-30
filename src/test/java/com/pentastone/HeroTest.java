package com.pentastone;

import com.pentastone.model.CosmicStone;
import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Hero;
import com.pentastone.model.HeroClass;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class HeroTest {

    private Hero warrior;

    @BeforeEach
    public void setup() {
        warrior = new Hero("Valen", HeroClass.WARRIOR);
    }

    @Test
    @DisplayName("Hero creation should correctly set initial stats based on class")
    public void testHeroInitialization() {
        assertEquals("Valen", warrior.getName());
        assertEquals(HeroClass.WARRIOR, warrior.getHeroClass());
        assertEquals(180, warrior.getMaxHp());
        assertEquals(180, warrior.getCurrentHp());
        assertTrue(warrior.isAlive());
        assertEquals(0, warrior.getCollectedStones().size());
    }

    @Test
    @DisplayName("Paladin should initialize with its defensive balanced stats")
    public void testPaladinInitialization() {
        Hero paladin = new Hero("Sol", HeroClass.PALADIN);
        assertEquals(170, paladin.getMaxHp());
        assertEquals(90, paladin.getMaxMp());
        assertEquals(30, paladin.getBaseAttack());
        assertEquals(22, paladin.getDefense());
        assertEquals(14, paladin.getSpeed());
    }

    @Test
    @DisplayName("Taking damage should reduce HP and handle defense calculation")
    public void testTakeDamage() {
        int initialHp = warrior.getCurrentHp();
        warrior.takeDamage(40);
        // Defense warrior = 18, damage taken = max(1, 40 - 9) = 31
        assertEquals(initialHp - 31, warrior.getCurrentHp());
        assertTrue(warrior.isAlive());
    }

    @Test
    @DisplayName("Damage exceeding max HP should mark hero as not alive")
    public void testHeroLethalDamage() {
        warrior.takeDamage(500);
        assertEquals(0, warrior.getCurrentHp());
        assertFalse(warrior.isAlive());
    }

    @Test
    @DisplayName("Gaining sufficient EXP should trigger levelUp and stat increases")
    public void testLevelUp() {
        int prevMaxHp = warrior.getMaxHp();
        int prevAttack = warrior.getBaseAttack();

        warrior.gainExp(120);

        assertEquals(2, warrior.getLevel());
        assertEquals(20, warrior.getExp()); // 120 - 100
        assertTrue(warrior.getMaxHp() > prevMaxHp);
        assertTrue(warrior.getBaseAttack() > prevAttack);
    }

    @Test
    @DisplayName("Acquiring Cosmic Stones should provide buffs and store stone")
    public void testAddCosmicStone() {
        CosmicStone powerStone = new CosmicStone(CosmicStoneType.POWER, "Nebula");
        int baseAtk = warrior.getBaseAttack();

        warrior.addStone(powerStone);

        assertEquals(1, warrior.getCollectedStones().size());
        assertTrue(powerStone.isAcquired());
        assertTrue(warrior.getBaseAttack() > baseAtk);
    }

    @Test
    @DisplayName("Each HeroClass has a unique non-blank motivation")
    public void testHeroClassMotivations() {
        java.util.Set<String> motivations = new java.util.HashSet<>();
        for (HeroClass heroClass : HeroClass.values()) {
            assertNotNull(heroClass.getMotivation());
            assertFalse(heroClass.getMotivation().isBlank());
            motivations.add(heroClass.getMotivation());
        }
        assertEquals(4, motivations.size());
    }
}
