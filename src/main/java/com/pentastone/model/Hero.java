package com.pentastone.model;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

/**
 * Karakter utama pemain yang mengumpulkan Cosmic Stones.
 */
public class Hero extends Character {
    private final HeroClass heroClass;
    private int level;
    private int exp;
    private int nextLevelExp;
    private final List<CosmicStone> collectedStones;

    public Hero(String name, HeroClass heroClass) {
        super(name, getInitialHp(Objects.requireNonNull(heroClass, "heroClass must not be null")),
              getInitialMp(heroClass), getInitialAtk(heroClass), getInitialDef(heroClass), getInitialSpd(heroClass));
        this.heroClass = heroClass;
        this.level = 1;
        this.exp = 0;
        this.nextLevelExp = 100;
        this.collectedStones = new ArrayList<>();
    }

    private static int getInitialHp(HeroClass heroClass) {
        return switch (heroClass) {
            case WARRIOR -> 180;
            case MAGE -> 120;
            case ASSASSIN -> 140;
            case PALADIN -> 170;
        };
    }

    private static int getInitialMp(HeroClass heroClass) {
        return switch (heroClass) {
            case WARRIOR -> 40;
            case MAGE -> 120;
            case ASSASSIN -> 60;
            case PALADIN -> 90;
        };
    }

    private static int getInitialAtk(HeroClass heroClass) {
        return switch (heroClass) {
            case WARRIOR -> 28;
            case MAGE -> 38;
            case ASSASSIN -> 34;
            case PALADIN -> 30;
        };
    }

    private static int getInitialDef(HeroClass heroClass) {
        return switch (heroClass) {
            case WARRIOR -> 18;
            case MAGE -> 8;
            case ASSASSIN -> 12;
            case PALADIN -> 22;
        };
    }

    private static int getInitialSpd(HeroClass heroClass) {
        return switch (heroClass) {
            case WARRIOR -> 12;
            case MAGE -> 14;
            case ASSASSIN -> 22;
            case PALADIN -> 14;
        };
    }

    @Override
    public int calculateAttackDamage() {
        int stoneBonus = collectedStones.size() * 6;
        return baseAttack + stoneBonus;
    }

    public int castSpecialSkill() {
        if (!alive) {
            return -1;
        }
        int cost = switch (heroClass) {
            case WARRIOR -> 20;
            case MAGE -> 35;
            case ASSASSIN -> 25;
            case PALADIN -> 30;
        };

        if (!consumeMp(cost)) {
            return -1; // Not enough MP
        }

        int multiplier = switch (heroClass) {
            case WARRIOR -> 2;
            case MAGE -> 3;
            case ASSASSIN -> (Math.random() < 0.5 ? 4 : 2);
            case PALADIN -> 3;
        };

        return (calculateAttackDamage() * multiplier);
    }

    public void gainExp(int amount) {
        if (!alive || amount <= 0) {
            return;
        }
        this.exp += amount;
        while (this.exp >= this.nextLevelExp) {
            levelUp();
        }
    }

    private void levelUp() {
        this.exp -= this.nextLevelExp;
        this.level++;
        this.nextLevelExp = Math.max(1, (int) (this.nextLevelExp * 1.5));

        this.maxHp += 25;
        this.maxMp += 15;
        this.baseAttack += 6;
        this.defense += 4;
        this.speed += 2;
        this.currentHp = this.maxHp;
        this.currentMp = this.maxMp;
    }

    public void addStone(CosmicStone stone) {
        if (stone == null) {
            return;
        }
        boolean alreadyHasType = collectedStones.stream()
                .anyMatch(s -> s.getType() == stone.getType());
        if (!alreadyHasType) {
            stone.setAcquired(true);
            collectedStones.add(stone);
            // Passive buff saat memperoleh batu
            this.maxHp += 20;
            this.currentHp = Math.min(this.maxHp, this.currentHp + 20);
            this.baseAttack += 5;
            this.defense += 3;
        }
    }

    public HeroClass getHeroClass() { return heroClass; }
    public int getLevel() { return level; }
    public int getExp() { return exp; }
    public int getNextLevelExp() { return nextLevelExp; }
    public List<CosmicStone> getCollectedStones() { return Collections.unmodifiableList(collectedStones); }
}
