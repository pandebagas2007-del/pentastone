package com.pentastone;

import com.pentastone.engine.AssetLoader;
import com.pentastone.engine.RealmService;
import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Difficulty;
import com.pentastone.model.HeroClass;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pengujian unit untuk {@link RealmService} dan {@link AssetLoader}, termasuk pencegahan
 * re-entry Realm yang sudah ditaklukkan, reset state, serta validasi resource gambar.
 */
public class RealmServiceTest {

    private RealmService realmService;

    @BeforeEach
    public void setup() {
        realmService = new RealmService();
    }

    @Test
    @DisplayName("RealmService initializes 6 realms with 5 unique CosmicStone types and Planet 6 Final Boss")
    public void testRealmsInitialization() {
        List<RealmService.Realm> realms = realmService.getRealms();
        assertEquals(6, realms.size());

        Set<CosmicStoneType> stoneTypes = realms.stream()
                .filter(r -> r.getGuardianBoss().getGuardedStone() != null)
                .map(r -> r.getGuardianBoss().getGuardedStone().getType())
                .collect(Collectors.toSet());
        assertEquals(5, stoneTypes.size());

        RealmService.Realm planet6 = realmService.getRealm(6);
        assertNotNull(planet6);
        assertEquals("The Singularity Throne", planet6.getName());
        assertEquals("Oblivion Sovereign", planet6.getGuardianBoss().getName());
        assertTrue(planet6.getGuardianBoss().isFinalBoss());
        assertEquals(2, planet6.getGuardianBoss().getMaxPhases());
    }

    @Test
    @DisplayName("Each realm defines minions and Planet 6 requires all 5 stones to enter")
    public void testMinionsAndPlanet6UnlockRequirement() {
        for (RealmService.Realm realm : realmService.getRealms()) {
            assertFalse(realm.getMinions().isEmpty(), "Realm " + realm.getId() + " should have minions");
        }
        assertFalse(realmService.canEnterRealm(6, 0));
        assertFalse(realmService.canEnterRealm(6, 4));
        assertTrue(realmService.canEnterRealm(6, 5));
    }

    @Test
    @DisplayName("Difficulty enum defines 4 progressive tiers")
    public void testDifficultyTiers() {
        Difficulty[] tiers = Difficulty.values();
        assertEquals(4, tiers.length);
        assertTrue(Difficulty.EASY.getEnemyHpMultiplier() < Difficulty.MEDIUM.getEnemyHpMultiplier());
        assertTrue(Difficulty.MEDIUM.getEnemyHpMultiplier() < Difficulty.HARD.getEnemyHpMultiplier());
        assertTrue(Difficulty.HARD.getEnemyHpMultiplier() < Difficulty.EXTREME.getEnemyHpMultiplier());
        assertTrue(Difficulty.EXTREME.hasUnblockableBossMoves());
        assertFalse(Difficulty.EASY.hasUnblockableBossMoves());
    }

    @Test
    @DisplayName("getRealms returns unmodifiable defensive copy")
    public void testGetRealmsEncapsulation() {
        List<RealmService.Realm> realms = realmService.getRealms();
        assertThrows(UnsupportedOperationException.class, realms::clear);
    }

    @Test
    @DisplayName("Cleared realms cannot be re-entered until reset")
    public void testClearedRealmCannotBeReentered() {
        assertTrue(realmService.canEnterRealm(1));
        assertTrue(realmService.markRealmCleared(1));
        assertFalse(realmService.canEnterRealm(1));
        assertTrue(realmService.getRealm(1).isCleared());

        assertFalse(realmService.canEnterRealm(99));
        assertFalse(realmService.markRealmCleared(99));
    }

    @Test
    @DisplayName("Defeating boss or acquiring stone also marks realm cleared")
    public void testRealmClearedViaBossOrStoneState() {
        RealmService.Realm realm2 = realmService.getRealm(2);
        assertNotNull(realm2);
        assertFalse(realm2.isCleared());

        realm2.getGuardianBoss().takeDamage(9999);
        assertTrue(realm2.isCleared());
        assertFalse(realmService.canEnterRealm(2));

        RealmService.Realm realm3 = realmService.getRealm(3);
        assertNotNull(realm3);
        realm3.getGuardianBoss().getGuardedStone().setAcquired(true);
        assertTrue(realm3.isCleared());
        assertFalse(realmService.canEnterRealm(3));
    }

    @Test
    @DisplayName("Reset restores all 5 realms, bosses, and stone acquisition flags")
    public void testResetRestoresInitialState() {
        realmService.markRealmCleared(1);
        realmService.getRealm(2).getGuardianBoss().takeDamage(9999);
        realmService.getRealm(3).getGuardianBoss().getGuardedStone().setAcquired(true);

        realmService.reset();

        for (RealmService.Realm realm : realmService.getRealms()) {
            assertFalse(realm.isCleared());
            assertTrue(realm.getGuardianBoss().isAlive());
            assertEquals(realm.getGuardianBoss().getMaxHp(), realm.getGuardianBoss().getCurrentHp());
            if (realm.getGuardianBoss().getGuardedStone() != null) {
                assertFalse(realm.getGuardianBoss().getGuardedStone().isAcquired());
            }
            assertTrue(realmService.canEnterRealm(realm.getId()));
        }
    }

    @Test
    @DisplayName("AssetLoader safely locates reserved image resources and guards missing paths")
    public void testReservedImageResourcesExistAndNullSafe() {
        AssetLoader loader = new AssetLoader();

        assertTrue(loader.resourceExists(AssetLoader.TITLE_BACKGROUND_PATH));
        assertTrue(loader.resourceExists(AssetLoader.SOLAR_MAP_BACKGROUND_PATH));
        for (HeroClass heroClass : HeroClass.values()) {
            assertTrue(loader.resourceExists(heroClass.getImageResourcePath()),
                    "Missing asset for " + heroClass);
        }
        assertTrue(loader.resourceExists("/images/hero_warrior_sheet.png"));
        assertTrue(loader.resourceExists("/images/hero_mage_sheet.png"));
        assertTrue(loader.resourceExists("/images/hero_rogue_sheet.png"));
        assertTrue(loader.resourceExists("/images/hero_paladin_sheet.png"));
        for (CosmicStoneType stoneType : CosmicStoneType.values()) {
            assertTrue(loader.resourceExists(stoneType.getImageResourcePath()),
                    "Missing asset for " + stoneType);
        }
        for (RealmService.Realm realm : realmService.getRealms()) {
            assertTrue(loader.resourceExists(realm.getBackgroundImagePath()),
                    "Missing asset for realm " + realm.getId());
            assertTrue(loader.resourceExists("/images/enemies_planet_" + realm.getId() + ".jpeg"),
                    "Missing enemy sheet for realm " + realm.getId());
        }

        assertFalse(loader.resourceExists(null));
        assertFalse(loader.resourceExists(" "));
        assertFalse(loader.resourceExists("/images/does_not_exist.jpeg"));
        assertTrue(loader.loadResourceBytes("/images/does_not_exist.jpeg").isEmpty());
    }
}
