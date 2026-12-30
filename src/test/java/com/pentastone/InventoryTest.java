package com.pentastone;

import com.pentastone.model.Hero;
import com.pentastone.model.HeroClass;
import com.pentastone.model.Inventory;
import com.pentastone.model.Item;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class InventoryTest {

    @Test
    @DisplayName("Inventory handles item stacking and consumption properly")
    public void testInventoryOperations() {
        Inventory inventory = new Inventory();
        Hero hero = new Hero("Shade", HeroClass.ASSASSIN);
        hero.takeDamage(50);

        Item potion = new Item("Health Potion", Item.ItemType.HEALTH_POTION, 30);
        inventory.addItem(potion, 2);

        assertEquals(2, inventory.getItems().get(potion));

        int hpBefore = hero.getCurrentHp();
        boolean used = inventory.useItem(potion, hero);

        assertTrue(used);
        assertEquals(hpBefore + 30, hero.getCurrentHp());
        assertEquals(1, inventory.getItems().get(potion));
    }

    @Test
    @DisplayName("Item.canApplyTo returns false when target stat is already full and inventory preserves order")
    public void testCanApplyToAndInsertionOrder() {
        Hero hero = new Hero("Nova", HeroClass.WARRIOR);
        Item hpPotion = new Item("Celestial Potion", Item.ItemType.HEALTH_POTION, 60);
        Item mpPotion = new Item("Ether Crystal", Item.ItemType.MANA_POTION, 40);

        assertFalse(hpPotion.canApplyTo(hero));
        assertFalse(mpPotion.canApplyTo(hero));

        Inventory inventory = new Inventory();
        inventory.addItem(hpPotion, 1);
        inventory.addItem(mpPotion, 1);
        assertEquals(java.util.List.of(hpPotion, mpPotion),
                new java.util.ArrayList<>(inventory.getItems().keySet()));
    }

    @Test
    @DisplayName("Inventory.useItem refuses to consume potions when hero stats are already full")
    public void testUseItemAtFullStatsDoesNotConsume() {
        Hero hero = new Hero("Nova", HeroClass.PALADIN);
        Item hpPotion = new Item("Celestial Potion", Item.ItemType.HEALTH_POTION, 60);
        Inventory inventory = new Inventory();
        inventory.addItem(hpPotion, 2);

        assertFalse(inventory.useItem(hpPotion, hero));
        assertEquals(2, inventory.getItems().get(hpPotion));
    }
}
