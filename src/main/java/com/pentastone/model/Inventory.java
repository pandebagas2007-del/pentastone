package com.pentastone.model;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Menyimpan persediaan item consumable pemain.
 */
public class Inventory {
    private final Map<Item, Integer> items = new LinkedHashMap<>();

    public void addItem(Item item, int count) {
        if (item == null || count <= 0) {
            return;
        }
        items.put(item, items.getOrDefault(item, 0) + count);
    }

    public boolean useItem(Item item, Hero hero) {
        if (item == null || hero == null || !hero.isAlive() || !item.canApplyTo(hero)) {
            return false;
        }
        int count = items.getOrDefault(item, 0);
        if (count > 0) {
            item.applyTo(hero);
            if (count == 1) {
                items.remove(item);
            } else {
                items.put(item, count - 1);
            }
            return true;
        }
        return false;
    }

    public Map<Item, Integer> getItems() {
        return Collections.unmodifiableMap(new LinkedHashMap<>(items));
    }

    public boolean isEmpty() {
        return items.isEmpty();
    }

    public void clear() {
        items.clear();
    }
}
