package com.pentastone;

import com.pentastone.engine.BattleEngine;
import com.pentastone.engine.GameEngine;
import com.pentastone.engine.RealmService;
import com.pentastone.model.CosmicStone;
import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Enemy;
import com.pentastone.model.HeroClass;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pengujian integrasi unit untuk {@link GameEngine} mencakup penanganan input tidak valid,
 * pencegahan farming Realm yang sudah selesai, kondisi menang/kalah, serta alur reset/replay.
 */
public class GameEngineTest {

    /**
     * Stub RealmService deterministik untuk menguji kondisi Victory dan Game Over tanpa RNG.
     */
    private static class StubRealmService extends RealmService {
        private final boolean lethalBossMode;
        private List<Realm> stubRealms;

        StubRealmService(boolean lethalBossMode) {
            super();
            this.lethalBossMode = lethalBossMode;
            initStubRealms();
        }

        private void initStubRealms() {
            stubRealms = new ArrayList<>();
            CosmicStoneType[] types = CosmicStoneType.values();
            for (int i = 0; i < types.length; i++) {
                int id = i + 1;
                CosmicStone stone = new CosmicStone(types[i], "Stub Realm " + id);
                int hp = lethalBossMode ? 500 : 10;
                int atk = lethalBossMode ? 999 : 1;
                Enemy boss = new Enemy("Stub Boss " + id, hp, 10, atk, 0, 5, 50, stone, true);
                stubRealms.add(new Realm(id, "Stub Realm " + id, "Test realm", boss, "/images/bg_realm_" + id + ".jpeg"));
            }
        }

        @Override
        public List<Realm> getRealms() {
            return List.copyOf(stubRealms);
        }

        @Override
        public Realm getRealm(int id) {
            return stubRealms.stream().filter(r -> r.getId() == id).findFirst().orElse(null);
        }

        @Override
        public void reset() {
            initStubRealms();
        }
    }

    @Test
    @DisplayName("Malformed inputs in setup, main menu, realm selection, and inventory never crash")
    public void testMalformedInputsHandledGracefully() {
        String scriptedInput = String.join("\n",
                "",          // default name -> Nova
                "9",         // invalid class
                "abc",       // invalid class
                "1",         // valid Warrior
                "invalid",   // invalid main menu choice
                "1",         // explore realms
                "not_a_num", // malformed realm ID
                "1",         // explore realms again
                "99",        // out-of-range realm ID
                "1",         // explore realms again
                "0",         // return from realm menu
                "3",         // open inventory
                "xyz",       // invalid item selection
                "3",         // open inventory
                "99",        // out-of-range item selection
                "4"          // exit
        ) + "\n";

        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(scriptedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8)
        );

        assertDoesNotThrow(engine::start);

        String output = outputBuffer.toString(StandardCharsets.UTF_8);
        assertEquals("Nova", engine.getHero().getName());
        assertEquals(HeroClass.WARRIOR, engine.getHero().getHeroClass());
        assertTrue(output.contains("Pilihan kelas tidak valid"));
        assertTrue(output.contains("Pilihan tidak valid"));
        assertTrue(output.contains("Input tidak valid"));
        assertTrue(output.contains("Realm tidak ditemukan"));
    }

    @Test
    @DisplayName("EOF on input stream exits cleanly without NoSuchElementException")
    public void testEarlyEofExitsCleanly() {
        String truncatedInput = "Astra\n2\n";
        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(truncatedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8)
        );

        assertDoesNotThrow(engine::start);
        assertEquals("Astra", engine.getHero().getName());
        assertEquals(HeroClass.MAGE, engine.getHero().getHeroClass());
    }

    @Test
    @DisplayName("Players cannot re-enter an already cleared realm to farm duplicate stones")
    public void testCannotReenterClearedRealm() {
        RealmService stubRealms = new StubRealmService(false);
        String scriptedInput = String.join("\n",
                "Orion",
                "1",    // Warrior
                "1",    // Explore realms
                "1",    // Enter Realm 1
                "1",    // Basic attack -> defeats 10 HP stub boss
                "1",    // Explore realms again
                "1",    // Attempt to re-enter cleared Realm 1
                "4"     // Exit
        ) + "\n";

        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(scriptedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8),
                stubRealms,
                new BattleEngine()
        );

        engine.start();

        String output = outputBuffer.toString(StandardCharsets.UTF_8);
        assertTrue(output.contains("Realm ini sudah ditaklukkan"));
        assertEquals(1, engine.getHero().getCollectedStones().size());
        // Initial 3 potions + 1 drop = 4 stacked under one key (alongside Ether Crystal = 2 unique items)
        assertEquals(2, engine.getInventory().getItems().size());
        int totalPotions = engine.getInventory().getItems().entrySet().stream()
                .filter(e -> e.getKey().getName().equals("Celestial Potion"))
                .mapToInt(java.util.Map.Entry::getValue)
                .sum();
        assertEquals(4, totalPotions);
    }

    @Test
    @DisplayName("Collecting all 5 stones triggers Victory and replay resets all previous state")
    public void testVictoryAndReplayResetsAllState() {
        RealmService stubRealms = new StubRealmService(false);
        String scriptedInput = String.join("\n",
                "Lyra", "1",
                "1", "1", "1",
                "1", "2", "1",
                "1", "3", "1",
                "1", "4", "1",
                "1", "5", "1",
                "y",           // Replay after victory
                "Kael", "3",   // New Assassin hero
                "4"            // Exit
        ) + "\n";

        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(scriptedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8),
                stubRealms,
                new BattleEngine()
        );

        engine.start();

        String output = outputBuffer.toString(StandardCharsets.UTF_8);
        assertTrue(output.contains("KEMENANGAN KOSMIK PARIPURNA"));
        assertEquals("Kael", engine.getHero().getName());
        assertEquals(HeroClass.ASSASSIN, engine.getHero().getHeroClass());
        assertEquals(0, engine.getHero().getCollectedStones().size());
        for (RealmService.Realm realm : stubRealms.getRealms()) {
            assertFalse(realm.isCleared());
        }
        int totalPotions = engine.getInventory().getItems().entrySet().stream()
                .filter(e -> e.getKey().getName().equals("Celestial Potion"))
                .mapToInt(java.util.Map.Entry::getValue)
                .sum();
        assertEquals(3, totalPotions);
    }

    @Test
    @DisplayName("Hero defeat triggers Game Over cleanly")
    public void testGameOverOnHeroDefeat() {
        RealmService lethalRealms = new StubRealmService(true);
        String scriptedInput = String.join("\n",
                "Zane", "2", // Mage
                "1", "1", "1", // Explore Realm 1 -> attack -> counter-attack kills Mage
                "n"            // Decline replay
        ) + "\n";

        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(scriptedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8),
                lethalRealms,
                new BattleEngine()
        );

        engine.start();

        String output = outputBuffer.toString(StandardCharsets.UTF_8);
        assertFalse(engine.getHero().isAlive());
        assertEquals(0, engine.getHero().getCurrentHp());
        assertTrue(output.contains("GAME OVER"));
    }

    @Test
    @DisplayName("Using potion at full HP/MP does not waste item")
    public void testUsingPotionAtFullStatsDoesNotWasteItem() {
        String scriptedInput = String.join("\n",
                "Nova", "1", // Warrior at full HP/MP
                "3",         // Open inventory
                "1",         // Select first item (Celestial Potion)
                "4"          // Exit
        ) + "\n";

        ByteArrayOutputStream outputBuffer = new ByteArrayOutputStream();
        GameEngine engine = new GameEngine(
                new Scanner(new StringReader(scriptedInput)),
                new PrintStream(outputBuffer, true, StandardCharsets.UTF_8)
        );

        engine.start();

        String output = outputBuffer.toString(StandardCharsets.UTF_8);
        assertTrue(output.contains("sudah penuh"));
        int totalPotions = engine.getInventory().getItems().entrySet().stream()
                .filter(e -> e.getKey().getName().equals("Celestial Potion"))
                .mapToInt(java.util.Map.Entry::getValue)
                .sum();
        assertEquals(3, totalPotions);
    }
}
