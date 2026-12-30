package com.pentastone.engine;

import com.pentastone.model.CosmicStone;
import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Enemy;

import java.util.ArrayList;
import java.util.List;

/**
 * Menyediakan konfigurasi 5 alam semesta (Realms) tempat bersemayamnya Cosmic Stones.
 */
public class RealmService {

    public static class Realm {
        private final int id;
        private final String name;
        private final String description;
        private final Enemy guardianBoss;
        private final List<Enemy> minions;
        private final String backgroundImagePath;
        private final String planetImagePath;
        private final boolean requiresAllStones;
        private boolean cleared;

        public Realm(int id, String name, String description, Enemy guardianBoss) {
            this(id, name, description, guardianBoss, List.of(), "/images/bg_realm_" + id + ".jpeg",
                    "/images/planet_" + id + ".png", false);
        }

        public Realm(int id, String name, String description, Enemy guardianBoss, String backgroundImagePath) {
            this(id, name, description, guardianBoss, List.of(), backgroundImagePath,
                    "/images/planet_" + id + ".png", false);
        }

        public Realm(int id, String name, String description, Enemy guardianBoss, List<Enemy> minions,
                     String backgroundImagePath, String planetImagePath, boolean requiresAllStones) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.guardianBoss = guardianBoss;
            this.minions = List.copyOf(minions);
            this.backgroundImagePath = backgroundImagePath;
            this.planetImagePath = planetImagePath;
            this.requiresAllStones = requiresAllStones;
            this.cleared = false;
        }

        public int getId() { return id; }
        public String getName() { return name; }
        public String getDescription() { return description; }
        public Enemy getGuardianBoss() { return guardianBoss; }
        public List<Enemy> getMinions() { return minions; }
        public String getBackgroundImagePath() { return backgroundImagePath; }
        public String getPlanetImagePath() { return planetImagePath; }
        public boolean isRequiresAllStones() { return requiresAllStones; }

        public boolean isCleared() {
            if (cleared) {
                return true;
            }
            if (guardianBoss == null) {
                return false;
            }
            return !guardianBoss.isAlive()
                    || (guardianBoss.getGuardedStone() != null && guardianBoss.getGuardedStone().isAcquired());
        }

        void setCleared(boolean cleared) {
            this.cleared = cleared;
        }
    }

    private final List<Realm> realms;

    public RealmService() {
        this.realms = new ArrayList<>();
        initializeRealms();
    }

    private void initializeRealms() {
        // Realm 1: Power Stone (Lava)
        CosmicStone powerStone = new CosmicStone(CosmicStoneType.POWER, "Nebula of Destruction");
        Enemy titan = new Enemy("Kragor the Obliterator", 120, 20, 22, 12, 10, 100, powerStone, true);
        List<Enemy> r1Minions = List.of(
                new Enemy("Magma Golem", 55, 0, 12, 6, 8, 35, null, false),
                new Enemy("Magma Goblin", 65, 0, 14, 7, 10, 40, null, false)
        );
        realms.add(new Realm(1, "Nebula of Destruction", "Gugusan bintang hancur yang membara oleh kobaran energi murni.",
                titan, r1Minions, "/images/bg_realm_1.jpeg", "/images/planet_1.png", false));

        // Realm 2: Space Stone (Crystalline Rift)
        CosmicStone spaceStone = new CosmicStone(CosmicStoneType.SPACE, "Dimensional Rift");
        Enemy specter = new Enemy("Vortex Void-Strider", 140, 40, 26, 14, 25, 150, spaceStone, true);
        List<Enemy> r2Minions = List.of(
                new Enemy("Crystal Wraith", 70, 20, 15, 8, 16, 45, null, false),
                new Enemy("Rift Stalker", 80, 25, 17, 9, 18, 55, null, false)
        );
        realms.add(new Realm(2, "Dimensional Rift", "Ruang hampa di mana koordinat ruang dan gravitasi terdistorsi.",
                specter, r2Minions, "/images/bg_realm_2.jpeg", "/images/planet_2.png", false));

        // Realm 3: Reality Stone (Mirage Jade Forest)
        CosmicStone realityStone = new CosmicStone(CosmicStoneType.REALITY, "Mirage Citadel");
        Enemy illusionist = new Enemy("Malakor the Mirage Lord", 160, 60, 30, 16, 18, 200, realityStone, true);
        List<Enemy> r3Minions = List.of(
                new Enemy("Jade Crystal Beast", 85, 20, 18, 10, 13, 60, null, false),
                new Enemy("Mirage Ent", 95, 30, 20, 11, 14, 70, null, false)
        );
        realms.add(new Realm(3, "Mirage Citadel", "Piramida kristal yang mengaburkan batas antara nyata dan halusinasi.",
                illusionist, r3Minions, "/images/bg_realm_3.jpeg", "/images/planet_3.png", false));

        // Realm 4: Time Stone (Time/Void Rift)
        CosmicStone timeStone = new CosmicStone(CosmicStoneType.TIME, "Chronos Sanctuary");
        Enemy timeKeeper = new Enemy("Aeon Chrono-Sentinel", 190, 80, 35, 18, 20, 250, timeStone, true);
        List<Enemy> r4Minions = List.of(
                new Enemy("Clockwork Soldier", 95, 30, 21, 12, 16, 75, null, false),
                new Enemy("Chrono Automaton", 110, 40, 23, 13, 17, 85, null, false)
        );
        realms.add(new Realm(4, "Chronos Sanctuary", "Kuil kuno tempat detak detik semesta bergema tanpa henti.",
                timeKeeper, r4Minions, "/images/bg_realm_4.jpeg", "/images/planet_4.png", false));

        // Realm 5: Mind Stone (Astral Mind Palace)
        CosmicStone mindStone = new CosmicStone(CosmicStoneType.MIND, "Sanctum of the Astral Mind");
        Enemy psychicOverlord = new Enemy("Xylar the Thought Devourer", 230, 100, 40, 22, 22, 350, mindStone, true);
        List<Enemy> r5Minions = List.of(
                new Enemy("Astral Sentinel", 115, 50, 25, 14, 18, 95, null, false),
                new Enemy("Psychic Warden", 130, 60, 27, 15, 20, 110, null, false)
        );
        realms.add(new Realm(5, "Sanctum of the Astral Mind", "Puncak kosmis tertinggi, sumber kesadaran seluruh semesta raya.",
                psychicOverlord, r5Minions, "/images/bg_realm_5.jpeg", "/images/planet_5.png", false));

        // Realm 6: The Singularity Throne (Final Boss - Oblivion Sovereign, 2 Phases)
        Enemy finalBoss = new Enemy("Oblivion Sovereign", 340, 150, 48, 26, 24, 600, null, true, true, 2);
        List<Enemy> r6Minions = List.of(
                new Enemy("Void Guard", 150, 60, 30, 18, 20, 140, null, false),
                new Enemy("Dark Void Knight", 170, 70, 33, 20, 21, 160, null, false)
        );
        realms.add(new Realm(6, "The Singularity Throne", "Pusat orbit tata surya kosmik, tahta void lubang hitam supermasif.",
                finalBoss, r6Minions, "/images/bg_realm_6.jpeg", "/images/planet_6.png", true));
    }

    public List<Realm> getRealms() {
        return List.copyOf(realms);
    }

    public Realm getRealm(int id) {
        return realms.stream().filter(r -> r.getId() == id).findFirst().orElse(null);
    }

    public boolean canEnterRealm(int realmId) {
        Realm realm = getRealm(realmId);
        return realm != null && !realm.isCleared();
    }

    public boolean canEnterRealm(int realmId, int collectedStonesCount) {
        Realm realm = getRealm(realmId);
        if (realm == null || realm.isCleared()) {
            return false;
        }
        return !realm.isRequiresAllStones() || collectedStonesCount >= CosmicStoneType.values().length;
    }

    public boolean markRealmCleared(int realmId) {
        Realm realm = getRealm(realmId);
        if (realm == null) {
            return false;
        }
        realm.setCleared(true);
        return true;
    }

    public void reset() {
        realms.clear();
        initializeRealms();
    }
}
