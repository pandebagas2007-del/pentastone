package com.pentastone.model;

/**
 * Empat tingkat kesulitan progresif untuk mode pertarungan Pentastone.
 */
public enum Difficulty {
    EASY("Easy", "Musuh HP/ATK rendah, AI santai, drop item melimpah.", 0.75, 0.75, 0.35, 1.5, false),
    MEDIUM("Medium", "Standar game, AI menyerang bertahap.", 1.0, 1.0, 0.60, 1.0, false),
    HARD("Hard", "AI agresif, pandai block/parry, cooldown cepat, damage tinggi.", 1.3, 1.25, 0.85, 0.8, false),
    EXTREME("Extreme", "Kombo tanpa ampun, bos memiliki unblockable moves, fase 2 sangat cepat.", 1.65, 1.5, 1.0, 0.6, true);

    private final String label;
    private final String description;
    private final double enemyHpMultiplier;
    private final double enemyAtkMultiplier;
    private final double aiAggression;
    private final double dropRateMultiplier;
    private final boolean unblockableBossMoves;

    Difficulty(String label, String description, double enemyHpMultiplier, double enemyAtkMultiplier,
               double aiAggression, double dropRateMultiplier, boolean unblockableBossMoves) {
        this.label = label;
        this.description = description;
        this.enemyHpMultiplier = enemyHpMultiplier;
        this.enemyAtkMultiplier = enemyAtkMultiplier;
        this.aiAggression = aiAggression;
        this.dropRateMultiplier = dropRateMultiplier;
        this.unblockableBossMoves = unblockableBossMoves;
    }

    public String getLabel() { return label; }
    public String getDescription() { return description; }
    public double getEnemyHpMultiplier() { return enemyHpMultiplier; }
    public double getEnemyAtkMultiplier() { return enemyAtkMultiplier; }
    public double getAiAggression() { return aiAggression; }
    public double getDropRateMultiplier() { return dropRateMultiplier; }
    public boolean hasUnblockableBossMoves() { return unblockableBossMoves; }
}
