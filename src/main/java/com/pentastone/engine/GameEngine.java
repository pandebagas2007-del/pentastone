package com.pentastone.engine;

import com.pentastone.model.CosmicStone;
import com.pentastone.model.Enemy;
import com.pentastone.model.Hero;
import com.pentastone.model.HeroClass;
import com.pentastone.model.Inventory;
import com.pentastone.model.Item;

import java.io.PrintStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

/**
 * Controller utama loop permainan console interaktif.
 */
public class GameEngine {
    private final Scanner scanner;
    private final PrintStream out;
    private final RealmService realmService;
    private final BattleEngine battleEngine;
    private Hero hero;
    private final Inventory inventory;

    public GameEngine() {
        this(new Scanner(System.in), System.out, new RealmService(), new BattleEngine());
    }

    public GameEngine(Scanner scanner, PrintStream out) {
        this(scanner, out, new RealmService(), new BattleEngine());
    }

    public GameEngine(Scanner scanner, PrintStream out, RealmService realmService, BattleEngine battleEngine) {
        this.scanner = scanner != null ? scanner : new Scanner(System.in);
        this.out = out != null ? out : System.out;
        this.realmService = realmService != null ? realmService : new RealmService();
        this.battleEngine = battleEngine != null ? battleEngine : new BattleEngine();
        this.inventory = new Inventory();
    }

    public Hero getHero() {
        return hero;
    }

    public Inventory getInventory() {
        return inventory;
    }

    public void resetGame() {
        realmService.reset();
        inventory.clear();
        this.hero = null;
    }

    public void start() {
        printBanner();
        boolean playAgain = true;

        while (playAgain) {
            resetGame();
            if (!setupCharacter()) {
                return;
            }
            seedInventory();

            boolean running = true;
            while (running && hero.isAlive()) {
                if (hero.getCollectedStones().size() == 5) {
                    printVictoryCelebration();
                    break;
                }

                printMainMenu();
                String choice = readLineSafe();
                if (choice == null) {
                    return;
                }

                switch (choice) {
                    case "1" -> exploreRealms();
                    case "2" -> viewHeroStatus();
                    case "3" -> openInventory();
                    case "4" -> {
                        out.println("\nTerima kasih telah menjelajahi semesta Pentastone!");
                        running = false;
                    }
                    default -> out.println("Pilihan tidak valid. Silakan pilih 1-4.");
                }
            }

            if (!hero.isAlive()) {
                out.println("\n=== GAME OVER ===");
                out.println("Jiwa kosmik Anda lenyap dalam kehampaan abadi...");
                playAgain = promptReplay();
            } else if (hero.getCollectedStones().size() == 5) {
                playAgain = promptReplay();
            } else {
                playAgain = false;
            }
        }
    }

    private String readLineSafe() {
        if (!scanner.hasNextLine()) {
            return null;
        }
        return scanner.nextLine().trim();
    }

    private boolean promptReplay() {
        out.print("Apakah Anda ingin bermain lagi? (y/n): ");
        String answer = readLineSafe();
        return answer != null && (answer.equalsIgnoreCase("y") || answer.equalsIgnoreCase("yes"));
    }

    private void printBanner() {
        out.println("=============================================================");
        out.println("       PENTASTONE: THE FIVE COSMIC STONES");
        out.println("        Console RPG Berbasis Turn-Based (Java 17)");
        out.println("=============================================================");
    }

    private boolean setupCharacter() {
        out.print("Masukkan nama Cosmic Guardian Anda: ");
        String name = readLineSafe();
        if (name == null) {
            return false;
        }
        if (name.isEmpty()) {
            name = "Nova";
        }

        out.println("\nPilih Class Karakter:");
        out.println("1. Aether Warrior (Daya tahan tinggi, tebasan fisik kuat)");
        out.println("2. Chrono Mage    (Daya hancur sihir tinggi, MP besar)");
        out.println("3. Void Assassin  (Sangat lincah, potensi critical damage)");
        out.println("4. Solar Paladin  (Ksatria seimbang dengan pertahanan kuat)");

        HeroClass selectedClass = null;
        while (selectedClass == null) {
            out.print("Pilihan (1-4): ");
            String classChoice = readLineSafe();
            if (classChoice == null) {
                return false;
            }
            switch (classChoice) {
                case "1" -> selectedClass = HeroClass.WARRIOR;
                case "2" -> selectedClass = HeroClass.MAGE;
                case "3" -> selectedClass = HeroClass.ASSASSIN;
                case "4" -> selectedClass = HeroClass.PALADIN;
                default -> out.println("Pilihan kelas tidak valid. Silakan pilih 1-4.");
            }
        }

        this.hero = new Hero(name, selectedClass);
        out.printf("\nSelamat datang, %s [%s]! Takdir semesta ada di tanganmu.\n\n",
                hero.getName(), hero.getHeroClass().getTitle());
        return true;
    }

    private void seedInventory() {
        inventory.addItem(new Item("Celestial Potion", Item.ItemType.HEALTH_POTION, 60), 3);
        inventory.addItem(new Item("Ether Crystal", Item.ItemType.MANA_POTION, 40), 2);
    }

    private void printMainMenu() {
        out.println("\n--- KOKPIT KOSMIK ---");
        out.printf("Hero: %s | HP: %d/%d | MP: %d/%d | Stones: %d/5\n",
                hero.getName(), hero.getCurrentHp(), hero.getMaxHp(),
                hero.getCurrentMp(), hero.getMaxMp(), hero.getCollectedStones().size());
        out.println("1. Jelajahi Realm Kosmik (Tantang Guardian)");
        out.println("2. Periksa Status Hero & Koleksi Cosmic Stones");
        out.println("3. Buka Inventory & Konsumsi Item");
        out.println("4. Keluar dari Game");
        out.print("Pilih aksi (1-4): ");
    }

    private void exploreRealms() {
        out.println("\n--- DAFTAR REALM KOSMIK ---");
        for (RealmService.Realm realm : realmService.getRealms()) {
            boolean done = realm.isCleared();
            boolean locked = realm.isRequiresAllStones() && hero.getCollectedStones().size() < 5;
            String statusLabel = done ? "[BATU TELAH DIDAPATKAN]"
                    : (locked ? "[TERKUNCI - BUTUH 5 BATU]" : "[BELUM DIAMBIL]");
            out.printf("[%d] %s %s\n    %s | Guardian: %s\n",
                    realm.getId(),
                    realm.getName(),
                    statusLabel,
                    realm.getDescription(),
                    realm.getGuardianBoss().getName());
        }
        out.print("Pilih Realm tujuan (1-6) atau 0 untuk kembali: ");
        String input = readLineSafe();
        if (input == null) {
            return;
        }
        try {
            int realmId = Integer.parseInt(input);
            if (realmId == 0) {
                return;
            }
            RealmService.Realm selectedRealm = realmService.getRealm(realmId);
            if (selectedRealm == null) {
                out.println("Realm tidak ditemukan.");
            } else if (selectedRealm.isCleared()) {
                out.println("Realm ini sudah ditaklukkan dan batunya telah Anda miliki!");
            } else if (!realmService.canEnterRealm(realmId, hero.getCollectedStones().size())) {
                out.println("Realm ini masih terkunci! Kumpulkan 5 Cosmic Stones terlebih dahulu.");
            } else {
                enterCombat(selectedRealm);
            }
        } catch (NumberFormatException e) {
            out.println("Input tidak valid!");
        }
    }

    private void enterCombat(RealmService.Realm realm) {
        Enemy enemy = realm.getGuardianBoss();
        out.println("\n=============================================================");
        out.printf("PERTARUNGAN DIMULAI: Menghadapi %s (HP: %d)!\n", enemy.getName(), enemy.getCurrentHp());
        out.println("=============================================================");

        while (hero.isAlive() && enemy.isAlive()) {
            out.printf("\n[%s: HP %d/%d, MP %d/%d]  VS  [%s: HP %d/%d]\n",
                    hero.getName(), hero.getCurrentHp(), hero.getMaxHp(), hero.getCurrentMp(), hero.getMaxMp(),
                    enemy.getName(), enemy.getCurrentHp(), enemy.getMaxHp());
            out.println("1. Serangan Dasar (Basic Attack)");
            out.println("2. Jurus Khusus (Special Skill)");
            out.println("3. Gunakan Potion dari Inventory");
            out.println("4. Mencoba Kabur");
            out.print("Tindakan Anda: ");

            String action = readLineSafe();
            if (action == null) {
                return;
            }
            boolean turnUsed = false;

            switch (action) {
                case "1" -> {
                    int dmg = battleEngine.executeHeroBasicAttack(hero, enemy);
                    out.printf(">> Anda menyerang %s dan menghasilkan %d kerusakan!\n", enemy.getName(), dmg);
                    turnUsed = true;
                }
                case "2" -> {
                    int skillDmg = battleEngine.executeHeroSpecialSkill(hero, enemy);
                    if (skillDmg < 0) {
                        out.println(">> MP tidak mencukupi untuk mengeluarkan Special Skill!");
                    } else {
                        out.printf(">> JURUS KOSMIK DILANCARKAN! Menghasilkan %d kerusakan dahsyat ke %s!\n", skillDmg, enemy.getName());
                        turnUsed = true;
                    }
                }
                case "3" -> {
                    if (inventory.isEmpty()) {
                        out.println(">> Inventory Anda kosong!");
                    } else {
                        Item chosen = selectItemFromInventory();
                        if (chosen != null) {
                            if (!chosen.canApplyTo(hero)) {
                                out.println(">> HP/MP Anda sudah penuh! Item tidak digunakan.");
                            } else if (inventory.useItem(chosen, hero)) {
                                out.printf(">> Anda meminum %s! Status dipulihkan.\n", chosen.getName());
                                turnUsed = true;
                            }
                        }
                    }
                }
                case "4" -> {
                    if (battleEngine.attemptFlee(hero, enemy)) {
                        out.println(">> Anda berhasil meloloskan diri kembali ke kokpit!");
                        return;
                    } else {
                        out.println(">> Gagal kabur! Guardian Boss mengunci ruang di sekitarmu!");
                        turnUsed = true;
                    }
                }
                default -> out.println("Pilihan tidak valid.");
            }

            // Giliran Musuh jika musuh masih hidup dan giliran pemain telah berjalan
            if (turnUsed && enemy.isAlive()) {
                int enemyDmg = battleEngine.executeEnemyAttack(enemy, hero);
                out.printf("<< %s membalas menyerang! Anda terkena %d kerusakan!\n", enemy.getName(), enemyDmg);
            }
        }

        if (!enemy.isAlive()) {
            realmService.markRealmCleared(realm.getId());
            out.printf("\nSELAMAT! Anda berhasil menaklukkan %s!\n", enemy.getName());
            hero.gainExp(enemy.getExpReward());
            out.printf("Memperoleh %d EXP! Level sekarang: %d\n", enemy.getExpReward(), hero.getLevel());

            if (enemy.getGuardedStone() != null) {
                hero.addStone(enemy.getGuardedStone());
                out.printf("*** KOSMIK STONE DIPEROLEH: %s! Kekuatan Anda melonjak! ***\n",
                        enemy.getGuardedStone().getType().getDisplayName());
            }

            // Drop consumable reward
            inventory.addItem(new Item("Celestial Potion", Item.ItemType.HEALTH_POTION, 60), 1);
            out.println("Mendapatkan rampasan: 1x Celestial Potion!");
        }
    }

    private Item selectItemFromInventory() {
        List<Item> items = new ArrayList<>(inventory.getItems().keySet());
        out.println("Pilih item:");
        for (int i = 0; i < items.size(); i++) {
            Item it = items.get(i);
            out.printf("%d. %s (Sisa: %d)\n", (i + 1), it.getName(), inventory.getItems().get(it));
        }
        out.print("Pilih nomor (atau 0 untuk batal): ");
        String input = readLineSafe();
        if (input == null) {
            return null;
        }
        try {
            int sel = Integer.parseInt(input);
            if (sel > 0 && sel <= items.size()) {
                return items.get(sel - 1);
            }
            if (sel != 0) {
                out.println("Pilihan tidak valid.");
            }
        } catch (NumberFormatException ignored) {
            out.println("Input tidak valid!");
        }
        return null;
    }

    private void viewHeroStatus() {
        out.println("\n=== STATUS DETAIL KOSMIK HERO ===");
        out.printf("Nama    : %s (%s)\n", hero.getName(), hero.getHeroClass().getTitle());
        out.printf("Level   : %d (EXP: %d/%d)\n", hero.getLevel(), hero.getExp(), hero.getNextLevelExp());
        out.printf("HP      : %d/%d\n", hero.getCurrentHp(), hero.getMaxHp());
        out.printf("MP      : %d/%d\n", hero.getCurrentMp(), hero.getMaxMp());
        out.printf("Attack  : %d\n", hero.calculateAttackDamage());
        out.printf("Defense : %d\n", hero.getDefense());
        out.printf("Speed   : %d\n", hero.getSpeed());

        out.println("\nKoleksi Cosmic Stones (" + hero.getCollectedStones().size() + "/5):");
        if (hero.getCollectedStones().isEmpty()) {
            out.println("  (Belum ada batu kosmik yang terkumpul)");
        } else {
            for (CosmicStone stone : hero.getCollectedStones()) {
                out.printf("  * %s - %s\n", stone.getType().getDisplayName(), stone.getType().getDescription());
            }
        }
    }

    private void openInventory() {
        out.println("\n=== KANTONG DIMENSI (INVENTORY) ===");
        if (inventory.isEmpty()) {
            out.println("Inventory Anda sedang kosong.");
            return;
        }

        Item selected = selectItemFromInventory();
        if (selected != null) {
            if (!selected.canApplyTo(hero)) {
                out.println("HP/MP Anda sudah penuh! Item tidak digunakan.");
            } else if (inventory.useItem(selected, hero)) {
                out.printf("Menggunakan %s! HP: %d/%d, MP: %d/%d\n",
                        selected.getName(), hero.getCurrentHp(), hero.getMaxHp(), hero.getCurrentMp(), hero.getMaxMp());
            }
        }
    }

    private void printVictoryCelebration() {
        out.println("\n=============================================================");
        out.println("              KEMENANGAN KOSMIK PARIPURNA!");
        out.println("=============================================================");
        out.printf("Selamat %s! Anda telah mengumpulkan kelima Cosmic Stones:\n", hero.getName());
        for (CosmicStone s : hero.getCollectedStones()) {
            out.println("  - " + s.getType().getDisplayName());
        }
        out.println("\nKeseimbangan seluruh alam semesta telah dipulihkan dari kehancuran abadi!");
        out.println("Nama Anda terukir selamanya dalam sejarah bintang-bintang.");
        out.println("=============================================================\n");
    }
}
