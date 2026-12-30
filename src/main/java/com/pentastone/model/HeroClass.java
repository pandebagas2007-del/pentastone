package com.pentastone.model;

public enum HeroClass {
    WARRIOR("Aether Warrior",
            "Ahli pedang kosmik dengan pertahanan dan tebasan dahsyat",
            "Balas dendam atas kehancuran ordonya oleh Oblivion Sovereign.",
            "/images/hero_warrior.jpeg"),
    MAGE("Chrono Mage",
            "Penguasa sihir ruang-waktu dan peledak partikel",
            "Mencegah singularitas waktu yang akan menelan semesta di masa depan.",
            "/images/hero_mage.jpeg"),
    ASSASSIN("Void Assassin",
            "Pembunuh bayangan dengan kecepatan dan serangan kritikal mematikan",
            "Penebusan dosa dari mantan algojo yang dikhianati oleh Oblivion Sovereign.",
            "/images/hero_rogue.jpeg"),
    PALADIN("Solar Paladin",
            "Ksatria penyangga cahaya dengan pertahanan kokoh dan serangan kudeta",
            "Melindungi peradaban kosmik dari kehancuran dengan cahaya dan kehormatannya.",
            "/images/hero_paladin.jpeg");

    private final String title;
    private final String description;
    private final String motivation;
    private final String imageResourcePath;

    HeroClass(String title, String description, String motivation, String imageResourcePath) {
        this.title = title;
        this.description = description;
        this.motivation = motivation;
        this.imageResourcePath = imageResourcePath;
    }

    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getMotivation() { return motivation; }
    public String getImageResourcePath() { return imageResourcePath; }
}
