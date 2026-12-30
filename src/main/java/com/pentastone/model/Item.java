package com.pentastone.model;

import java.util.Objects;

public class Item {
    public enum ItemType { HEALTH_POTION, MANA_POTION, ELIXIR }

    private final String name;
    private final ItemType type;
    private final int recoveryValue;

    public Item(String name, ItemType type, int recoveryValue) {
        this.name = name;
        this.type = type;
        this.recoveryValue = recoveryValue;
    }

    public boolean canApplyTo(Hero hero) {
        if (hero == null || !hero.isAlive()) {
            return false;
        }
        return switch (type) {
            case HEALTH_POTION -> hero.getCurrentHp() < hero.getMaxHp();
            case MANA_POTION -> hero.getCurrentMp() < hero.getMaxMp();
            case ELIXIR -> hero.getCurrentHp() < hero.getMaxHp() || hero.getCurrentMp() < hero.getMaxMp();
        };
    }

    public void applyTo(Hero hero) {
        if (hero == null || !hero.isAlive()) {
            return;
        }
        switch (type) {
            case HEALTH_POTION -> hero.heal(recoveryValue);
            case MANA_POTION -> hero.restoreMp(recoveryValue);
            case ELIXIR -> {
                hero.heal(recoveryValue);
                hero.restoreMp(recoveryValue);
            }
        }
    }

    public String getName() { return name; }
    public ItemType getType() { return type; }
    public int getRecoveryValue() { return recoveryValue; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Item item)) return false;
        return recoveryValue == item.recoveryValue
                && Objects.equals(name, item.name)
                && type == item.type;
    }

    @Override
    public int hashCode() {
        return Objects.hash(name, type, recoveryValue);
    }

    @Override
    public String toString() {
        return name + " (" + type + " +" + recoveryValue + ")";
    }
}
