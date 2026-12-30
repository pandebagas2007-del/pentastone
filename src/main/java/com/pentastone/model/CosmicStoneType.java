package com.pentastone.model;

/**
 * Representasi dari lima batu kosmik primordial.
 */
public enum CosmicStoneType {
    POWER("Power Stone", "Meningkatkan daya serang fisik dan magic secara masif", "/images/stone1.jpeg"),
    SPACE("Space Stone", "Meningkatkan kelincahan, akurasi, dan manipulasi ruang", "/images/stone2.jpeg"),
    REALITY("Reality Stone", "Mengubah realitas, memberikan regenerasi dan manipulasi HP", "/images/stone3.jpeg"),
    TIME("Time Stone", "Memanipulasi aliran waktu, memungkinkan aksi ganda dan pengurangan cooldown", "/images/stone4.jpeg"),
    MIND("Mind Stone", "Memperluas kapasitas energi mental/MP dan daya tahan status", "/images/stone5.jpeg");

    private final String displayName;
    private final String description;
    private final String imageResourcePath;

    CosmicStoneType(String displayName, String description, String imageResourcePath) {
        this.displayName = displayName;
        this.description = description;
        this.imageResourcePath = imageResourcePath;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public String getImageResourcePath() {
        return imageResourcePath;
    }
}
