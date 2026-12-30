package com.pentastone.model;

/**
 * Base abstract class untuk seluruh entitas tempur di game.
 */
public abstract class Character {
    protected String name;
    protected int maxHp;
    protected int currentHp;
    protected int maxMp;
    protected int currentMp;
    protected int baseAttack;
    protected int defense;
    protected int speed;
    protected boolean alive;

    public Character(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed) {
        this.name = (name == null || name.isBlank()) ? "Unknown" : name;
        this.maxHp = Math.max(1, maxHp);
        this.currentHp = this.maxHp;
        this.maxMp = Math.max(0, maxMp);
        this.currentMp = this.maxMp;
        this.baseAttack = Math.max(0, baseAttack);
        this.defense = Math.max(0, defense);
        this.speed = Math.max(0, speed);
        this.alive = true;
    }

    public abstract int calculateAttackDamage();

    public void takeDamage(int damage) {
        if (!alive || damage <= 0) {
            return;
        }
        int actualDamage = Math.max(1, damage - (defense / 2));
        this.currentHp = Math.max(0, this.currentHp - actualDamage);
        if (this.currentHp == 0) {
            this.alive = false;
        }
    }

    public void heal(int amount) {
        if (!alive || amount <= 0) {
            return;
        }
        this.currentHp = Math.min(this.maxHp, this.currentHp + amount);
    }

    public void restoreMp(int amount) {
        if (!alive || amount <= 0) {
            return;
        }
        this.currentMp = Math.min(this.maxMp, this.currentMp + amount);
    }

    public boolean consumeMp(int cost) {
        if (!alive || cost < 0) {
            return false;
        }
        if (this.currentMp >= cost) {
            this.currentMp -= cost;
            return true;
        }
        return false;
    }

    // Getters and Setters
    public String getName() { return name; }
    public int getMaxHp() { return maxHp; }
    public int getCurrentHp() { return currentHp; }
    public int getMaxMp() { return maxMp; }
    public int getCurrentMp() { return currentMp; }
    public int getBaseAttack() { return baseAttack; }
    public int getDefense() { return defense; }
    public int getSpeed() { return speed; }
    public boolean isAlive() { return alive; }

    public void setBaseAttack(int baseAttack) { this.baseAttack = Math.max(0, baseAttack); }
    public void setDefense(int defense) { this.defense = Math.max(0, defense); }
    public void setMaxHp(int maxHp) {
        this.maxHp = Math.max(1, maxHp);
        this.currentHp = Math.min(this.currentHp, this.maxHp);
    }
}
