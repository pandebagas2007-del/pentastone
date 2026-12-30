package com.pentastone.model;

/**
 * Objek batu kosmik yang dapat dikoleksi oleh Hero.
 */
public class CosmicStone {
    private final CosmicStoneType type;
    private final String guardianRealm;
    private boolean acquired;

    public CosmicStone(CosmicStoneType type, String guardianRealm) {
        this.type = type;
        this.guardianRealm = guardianRealm;
        this.acquired = false;
    }

    public CosmicStoneType getType() {
        return type;
    }

    public String getGuardianRealm() {
        return guardianRealm;
    }

    public boolean isAcquired() {
        return acquired;
    }

    public void setAcquired(boolean acquired) {
        this.acquired = acquired;
    }

    @Override
    public String toString() {
        return String.format("[%s] Stone - Realm: %s (Status: %s)", 
            type.getDisplayName(), guardianRealm, acquired ? "TERKUMPUL" : "BELUM DIAMBIL");
    }
}
