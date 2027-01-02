# DOKUMENTASI UML — PENTASTONE: THE FIVE COSMIC STONES

> **Arsitektur Aktual:** Java 17 OOP Domain & Engine + JDK 17 HTTP Server (`/api/config`) + HTML5 Canvas 60 FPS Fighting Edition & 3D Solar System Map
> **Format Diagram:** Mermaid.js (kompatibel penuh dengan GitHub, VS Code Markdown Preview, dan HTML Print-to-PDF)

---

## Daftar Diagram
1. [Class Diagram Lengkap (Backend OOP Java 17)](#1-class-diagram-lengkap-backend-oop-java-17)
2. [Use Case Diagram](#2-use-case-diagram)
3. [Sequence Diagram — Alur Utama Web Fighting Mode](#3-sequence-diagram--alur-utama-web-fighting-mode)
4. [State / Activity Diagram — Alur Campaign 6 Planet](#4-state--activity-diagram--alur-campaign-6-planet)
5. [State Diagram — Combat & Cinematic State Machine](#5-state-diagram--combat--cinematic-state-machine)

---

## 1. Class Diagram Lengkap (Backend OOP Java 17)

Diagram berikut memetakan seluruh 15 file sumber utama di `src/main/java/com/pentastone/` (`Main.java`, 9 file di `model/`, dan 5 file di `engine/`, termasuk *nested class* `RealmService.Realm`, `BattleEngine.BattleResult`, serta enum `Item.ItemType` dan `BattleEngine.TurnAction`) dengan *visibility* (`-` private, `#` protected, `+` public, `~` package-private) dan relasi OOP yang 100% sesuai kode live.

```mermaid
classDiagram
    direction TB

    class Main {
        +main(String[] args) void
    }

    class Character {
        <<abstract>>
        #String name
        #int maxHp
        #int currentHp
        #int maxMp
        #int currentMp
        #int baseAttack
        #int defense
        #int speed
        #boolean alive
        +Character(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed)
        +calculateAttackDamage()* int
        +takeDamage(int damage) void
        +heal(int amount) void
        +restoreMp(int amount) void
        +consumeMp(int cost) boolean
        +getName() String
        +getMaxHp() int
        +getCurrentHp() int
        +getMaxMp() int
        +getCurrentMp() int
        +getBaseAttack() int
        +getDefense() int
        +getSpeed() int
        +isAlive() boolean
        +setBaseAttack(int baseAttack) void
        +setDefense(int defense) void
        +setMaxHp(int maxHp) void
    }

    class Hero {
        -HeroClass heroClass
        -int level
        -int exp
        -int nextLevelExp
        -List~CosmicStone~ collectedStones
        +Hero(String name, HeroClass heroClass)
        +calculateAttackDamage() int
        +castSpecialSkill() int
        +gainExp(int amount) void
        -levelUp() void
        +addStone(CosmicStone stone) void
        +getHeroClass() HeroClass
        +getLevel() int
        +getExp() int
        +getNextLevelExp() int
        +getCollectedStones() List~CosmicStone~
    }

    class Enemy {
        -int expReward
        -CosmicStone guardedStone
        -boolean isBoss
        -boolean finalBoss
        -int maxPhases
        +Enemy(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed, int expReward, CosmicStone guardedStone, boolean isBoss)
        +Enemy(String name, int maxHp, int maxMp, int baseAttack, int defense, int speed, int expReward, CosmicStone guardedStone, boolean isBoss, boolean finalBoss, int maxPhases)
        +calculateAttackDamage() int
        +getExpReward() int
        +getGuardedStone() CosmicStone
        +isBoss() boolean
        +isFinalBoss() boolean
        +getMaxPhases() int
    }

    class HeroClass {
        <<enumeration>>
        WARRIOR
        MAGE
        ASSASSIN
        PALADIN
        -String title
        -String description
        -String motivation
        -String imageResourcePath
        +getTitle() String
        +getDescription() String
        +getMotivation() String
        +getImageResourcePath() String
    }

    class CosmicStone {
        -CosmicStoneType type
        -String guardianRealm
        -boolean acquired
        +CosmicStone(CosmicStoneType type, String guardianRealm)
        +getType() CosmicStoneType
        +getGuardianRealm() String
        +isAcquired() boolean
        +setAcquired(boolean acquired) void
        +toString() String
    }

    class CosmicStoneType {
        <<enumeration>>
        POWER
        SPACE
        REALITY
        TIME
        MIND
        -String displayName
        -String description
        -String imageResourcePath
        +getDisplayName() String
        +getDescription() String
        +getImageResourcePath() String
    }

    class Difficulty {
        <<enumeration>>
        EASY
        MEDIUM
        HARD
        EXTREME
        -String label
        -String description
        -double enemyHpMultiplier
        -double enemyAtkMultiplier
        -double aiAggression
        -double dropRateMultiplier
        -boolean unblockableBossMoves
        +getLabel() String
        +getDescription() String
        +getEnemyHpMultiplier() double
        +getEnemyAtkMultiplier() double
        +getAiAggression() double
        +getDropRateMultiplier() double
        +hasUnblockableBossMoves() boolean
    }

    class Item {
        -String name
        -ItemType type
        -int recoveryValue
        +Item(String name, ItemType type, int recoveryValue)
        +canApplyTo(Hero hero) boolean
        +applyTo(Hero hero) void
        +getName() String
        +getType() ItemType
        +getRecoveryValue() int
        +equals(Object o) boolean
        +hashCode() int
        +toString() String
    }

    class ItemType {
        <<enumeration>>
        HEALTH_POTION
        MANA_POTION
        ELIXIR
    }

    class Inventory {
        -Map~Item, Integer~ items
        +addItem(Item item, int count) void
        +useItem(Item item, Hero hero) boolean
        +getItems() Map~Item, Integer~
        +isEmpty() boolean
        +clear() void
    }

    class RealmService {
        -List~Realm~ realms
        +RealmService()
        -initializeRealms() void
        +getRealms() List~Realm~
        +getRealm(int id) Realm
        +canEnterRealm(int realmId) boolean
        +canEnterRealm(int realmId, int collectedStonesCount) boolean
        +markRealmCleared(int realmId) boolean
        +reset() void
    }

    class Realm {
        -int id
        -String name
        -String description
        -Enemy guardianBoss
        -List~Enemy~ minions
        -String backgroundImagePath
        -String planetImagePath
        -boolean requiresAllStones
        -boolean cleared
        +getId() int
        +getName() String
        +getDescription() String
        +getGuardianBoss() Enemy
        +getMinions() List~Enemy~
        +getBackgroundImagePath() String
        +getPlanetImagePath() String
        +isRequiresAllStones() boolean
        +isCleared() boolean
        ~setCleared(boolean cleared) void
    }

    class BattleEngine {
        +executeHeroBasicAttack(Hero hero, Enemy enemy) int
        +executeHeroSpecialSkill(Hero hero, Enemy enemy) int
        +executeEnemyAttack(Enemy enemy, Hero hero) int
        +attemptFlee(Hero hero, Enemy enemy) boolean
    }

    class TurnAction {
        <<enumeration>>
        ATTACK
        SPECIAL_SKILL
        USE_ITEM
        FLEE
    }

    class BattleResult {
        -boolean victory
        -boolean fled
        -int expEarned
        +BattleResult(boolean victory, boolean fled, int expEarned)
        +isVictory() boolean
        +isFled() boolean
        +getExpEarned() int
    }

    class GameEngine {
        -Scanner scanner
        -PrintStream out
        -RealmService realmService
        -BattleEngine battleEngine
        -Hero hero
        -Inventory inventory
        +GameEngine()
        +GameEngine(Scanner scanner, PrintStream out)
        +GameEngine(Scanner scanner, PrintStream out, RealmService realmService, BattleEngine battleEngine)
        +getHero() Hero
        +getInventory() Inventory
        +resetGame() void
        +start() void
        -setupCharacter() boolean
        -exploreRealms() void
        -enterCombat(Realm realm) void
        -viewHeroStatus() void
        -openInventory() void
    }

    class AssetLoader {
        +String TITLE_BACKGROUND_PATH$
        +String SOLAR_MAP_BACKGROUND_PATH$
        +resourceExists(String resourcePath) boolean
        +loadResourceBytes(String resourcePath) Optional~byte[]~
        -normalizePath(String resourcePath) String
    }

    class WebServer {
        -int requestedPort
        -AssetLoader assetLoader
        -RealmService realmService
        -HttpServer server
        -Runnable shutdownAction
        +WebServer(int port)
        +WebServer(int port, Runnable shutdownAction)
        +start() void
        +stop() void
        +getPort() int
        -handleConfig(HttpExchange exchange) void
        -handleExit(HttpExchange exchange) void
        -handleStatic(HttpExchange exchange) void
        -isUnsafePath(String path) boolean
        -sendStaticWithRange(HttpExchange exchange, String contentType, byte[] body) void
        -buildConfigJson() String
    }

    %% Inheritance
    Character <|-- Hero
    Character <|-- Enemy

    %% Composition & Aggregation (Model)
    Hero --> HeroClass : memiliki kelas
    Hero o-- "0..5" CosmicStone : mengoleksi
    Enemy o-- "0..1" CosmicStone : menjaga
    CosmicStone --> CosmicStoneType : bertipe
    Item *-- ItemType : tipe item
    Inventory o-- "0..*" Item : menyimpan
    Item ..> Hero : memulihkan

    %% Composition & Association (Engine)
    RealmService *-- "6" Realm : mengelola
    Realm *-- "1" Enemy : guardianBoss
    Realm *-- "2" Enemy : minions
    BattleEngine *-- TurnAction
    BattleEngine *-- BattleResult
    BattleEngine ..> Hero : memproses aksi
    BattleEngine ..> Enemy : memproses aksi

    %% Controllers & Server
    GameEngine --> RealmService : injeksi dependensi
    GameEngine --> BattleEngine : injeksi dependensi
    GameEngine *-- Inventory : memiliki
    GameEngine o-- "0..1" Hero : mengelola
    WebServer *-- AssetLoader : memuat resource
    WebServer *-- RealmService : konfigurasi realm
    WebServer ..> HeroClass : serialisasi JSON
    WebServer ..> Hero : sample stat JSON
    WebServer ..> Difficulty : serialisasi JSON
    WebServer ..> CosmicStoneType : serialisasi JSON
    Main ..> WebServer : menjalankan default
    Main ..> GameEngine : menjalankan --console
```

### Penjelasan Class Diagram
- **Hierarki Abstraksi & Pewarisan:** `Character` adalah *abstract base class* yang mendefinisikan state tempur dan metode abstrak `calculateAttackDamage()`. `Hero` dan `Enemy` mewarisinya dengan implementasi damage polimorfik masing-masing.
- **Komposisi & Enkapsulasi:** `RealmService` memiliki 6 `Realm` (masing-masing terdiri atas 1 `guardianBoss` dan 2 `minions`), `Inventory` menyimpan pasangan `Item -> Integer` dalam `LinkedHashMap` dengan salinan *unmodifiable*, dan `CosmicStone` membawa status akuisisi serta tipe `CosmicStoneType`.
- **Arsitektur Dual-Mode:** `Main` memilih antara `WebServer` (mode default *Web Fighting Edition* pada port 8080) atau `GameEngine` (mode `--console` untuk RPG turn-based terminal). `WebServer` bertindak sebagai *Single Source of Truth* yang menserialisasi `HeroClass`, `Hero`, `Difficulty`, `CosmicStoneType`, dan `RealmService` ke JSON `/api/config`, serta menyajikan aset statis dengan perlindungan *path traversal* dan dukungan *HTTP 206 Byte Range* (untuk streaming video MP4).

---

## 2. Use Case Diagram

Diagram berikut menggambarkan seluruh interaksi fungsional yang tersedia bagi aktor **Pemain (Cosmic Guardian)** pada kedua mode permainan (Web Fighting Edition dan Classic Console Mode).

```mermaid
flowchart LR
    Pemain(["Pemain (Cosmic Guardian)"])

    subgraph Sistem ["Sistem Pentastone: The Five Cosmic Stones"]
        direction TB
        UC1(["Pilih Hero, Nama & Tingkat Kesulitan"])
        UC2(["Tonton Cutscene Backstory & Suara Karakter"])
        UC3(["Latihan Karakter (Practice Mode)"])
        UC4(["Jelajah Peta Tata Surya 3D & Cek Buff Batu"])
        UC5(["Bertarung Real-Time 2D/2.5D (Stage 1-3)"])
        UC6(["Gunakan Potion, Skill/Ultimate & Cosmic Parry"])
        UC7(["Buka Panduan, Kontrol & Audio Mixer"])
        UC8(["Main Mode Classic Console RPG (--console)"])
        UC9(["Keluar & Hentikan Server (/api/exit)"])
    end

    Pemain --> UC1
    Pemain --> UC3
    Pemain --> UC4
    Pemain --> UC7
    Pemain --> UC8
    Pemain --> UC9

    UC1 -. "«include»" .-> UC2
    UC2 -. "lanjut ke" .-> UC4
    UC4 -. "«include»" .-> UC5
    UC5 -. "«extend»" .-> UC6
    UC3 -. "«include»" .-> UC6
```

### Penjelasan Use Case Diagram
- **Setup & Backstory:** Saat memulai petualangan di Web Mode, pemain memilih 1 dari 4 Hero (*Aether Warrior*, *Chrono Mage*, *Void Assassin*, *Solar Paladin*) dan 1 dari 4 tingkat kesulitan (*Easy*, *Medium*, *Hard*, *Extreme*), lalu menyaksikan 3 adegan cutscene backstory unik karakter sebelum masuk ke Peta Tata Surya 3D.
- **Practice Mode:** Pemain dapat langsung masuk ke *Latihan Karakter* dari layar Setup melawan *Training Dummy* (2500 HP, tidak menyerang, HP/MP pulih otomatis, potion tak terbatas) untuk melatih kombo 3-hit, Ultimate, dan Cosmic Parry.
- **Campaign & Pertarungan:** Melalui Peta Tata Surya 3D (`planet-map.html`), pemain meninjau status 5 Batu Kosmik dan memasuki Planet 1–5 (masing-masing 2 Minion + 1 Guardian Boss) untuk membuka segel Planet 6 (*The Singularity Throne*).
- **Mode Console Alternatif:** Pemain atau penguji dapat menjalankan argumen `--console` untuk memainkan seluruh mekanik OOP dalam antarmuka terminal turn-based klasik.

---

## 3. Sequence Diagram — Alur Utama Web Fighting Mode

Diagram sekuens berikut merinci komunikasi aktual antara Pemain, Frontend SPA (`main.js`, `ui.js`, `planet-map.html`), Backend JDK 17 (`WebServer`, `RealmService`), hingga *Battle Loop* (`combat.js`, `cinematic.js`) saat menghadapi pertarungan Boss hingga memperoleh Cosmic Stone atau mengalahkan Oblivion Sovereign.

```mermaid
sequenceDiagram
    autonumber
    actor Pemain
    participant Frontend as Browser Frontend (main.js / ui.js)
    participant Map3D as Peta Tata Surya 3D (planet-map.html)
    participant Server as WebServer (JDK 17)
    participant Domain as RealmService & Model Java
    participant Battle as Battle Loop (combat.js / cinematic.js)

    Pemain->>Frontend: Buka http://localhost:8080
    Frontend->>Server: GET /api/config
    Server->>Domain: Baca HeroClass, Hero, Difficulty, CosmicStoneType, getRealms()
    Domain-->>Server: Data domain 4 Hero, 4 Difficulty, 5 Stones, 6 Realms
    Server-->>Frontend: 200 OK (JSON konfigurasi Single Source of Truth)
    Frontend->>Server: Preload gambar, atlas JSON, sprite strip, video MP4, audio MP3/WAV
    Server-->>Frontend: 200 OK / 206 Partial Content (Range)

    Pemain->>Frontend: Pilih Hero, Nama & Kesulitan -> Mulai Perjalanan
    Frontend->>Pemain: Putar 3 adegan Cutscene Backstory + Suara Karakter
    Frontend->>Map3D: Tampilkan Peta Tata Surya 3D & sinkronkan status batu
    Pemain->>Map3D: Pilih Planet (P1-P5 atau P6 jika 5 batu terkumpul) -> Masuk Arena
    Map3D-->>Frontend: postMessage({ type: "planet-warp-start" }) lalu postMessage({ type: "planet-selected", id })

    Frontend->>Battle: runStage(realm, stageIndex 0..2) -> Spawn Minion / Boss
    loop Game Loop 60 FPS (requestAnimationFrame)
        Pemain->>Battle: Input Keyboard / Multi-Touch (Light, Heavy, Skill/Ult, Parry, Potion)
        Battle->>Battle: Update Fighter, EnemyAI, Hitbox/Hurtbox, Hit-Stop
        opt Aktivasi Hero Ultimate / Mage Meteor
            Battle->>Battle: CinematicController.triggerUltimate() (3-Beat Slow-Mo & Dynamic Camera)
        end
        opt Final Boss Oblivion Sovereign HP <= 50% (Fase 1 ke 2)
            Battle-->>Frontend: onPhaseTwoTriggered() (BGM boss_phase2, ATK +25%, SPD +20%)
            Frontend-->>Pemain: Tampilkan Banner "FASE 2: COSMIC ENRAGED!"
        end
    end

    alt HP Musuh mencapai 0 (K.O.)
        Battle->>Battle: CinematicController.triggerKo() (Freeze -> Slow-Mo Fall & Bounce -> Settle)
        Battle-->>Frontend: onComplete() -> handleStageWin()
        Frontend->>Frontend: Tambah EXP/Level Up, Drop Potion, Tambah Cosmic Stone (+20 HP, +11 ATK, +3 DEF)
        Frontend-->>Pemain: Tampilkan Overlay Reward Cosmic Stone / Buka Planet 6 / Kemenangan Paripurna
    else HP Pemain mencapai 0 atau Timer Habis
        Battle->>Battle: triggerKo() -> handleBattleLose()
        Frontend-->>Pemain: Tampilkan Overlay GAME OVER (opsi Coba Lagi)
    end
```

### Penjelasan Sequence Diagram
- **Single Source of Truth:** Pada tahap awal, Frontend tidak menyimpan statistik hero/musuh secara *hardcode* terpisah; seluruh konfigurasi diambil sekali dari `GET /api/config` yang dibangun langsung oleh `WebServer` dari kelas domain Java.
- **Integrasi Peta 3D via `postMessage`:** `planet-map.html` berjalan di dalam `iframe` terisolasi menggunakan Three.js lokal (`planet_map_vendor.bundle.js`) dan berkomunikasi aman (verifikasi `event.origin`) dengan `main.js` melalui pesan `planet-warp-start` dan `planet-selected`.
- **Koordinasi Pertarungan & Sinematik:** `CombatSystem` memicu event callback (`onParry`, `onHit`, `onPhaseTwoTriggered`, `onKo`) yang langsung ditangani `PentastoneApp` (`main.js`) dan `CinematicController` (`cinematic.js`) tanpa mencampurkan logika UI ke kelas fisika.

---

## 4. State / Activity Diagram — Alur Campaign 6 Planet

Diagram berikut memperlihatkan alur progresi keseluruhan pemain dari layar judul hingga menyelesaikan seluruh 6 planet dan membuka tahta *Oblivion Sovereign*.

```mermaid
stateDiagram-v2
    [*] --> TitleScreen : Buka Aplikasi Web

    TitleScreen --> SetupScreen : Mulai Petualangan
    TitleScreen --> [*] : Keluar Game (POST /api/exit)

    SetupScreen --> PracticeArena : Latihan Karakter
    PracticeArena --> SetupScreen : Keluar Latihan

    SetupScreen --> BackstoryCutscene : Mulai Perjalanan
    BackstoryCutscene --> SolarSystemMap : Selesai / Skip Cutscene

    state SolarSystemMap {
        [*] --> PilihPlanet
        PilihPlanet --> CekSegelPlanet6 : Pilih Planet 6
        CekSegelPlanet6 --> PilihPlanet : Batu < 5 (Terkunci)
        CekSegelPlanet6 --> MasukiPlanet : Batu == 5 (Terbuka)
        PilihPlanet --> MasukiPlanet : Pilih Planet 1-5
    }

    SolarSystemMap --> Stage1Minion : Warp ke Arena Planet
    Stage1Minion --> Stage2Minion : Minion 1 K.O. (+EXP)
    Stage2Minion --> Stage3Boss : Minion 2 K.O. (+EXP)

    Stage1Minion --> GameOver : Hero K.O. / Timeout
    Stage2Minion --> GameOver : Hero K.O. / Timeout
    Stage3Boss --> GameOver : Hero K.O. / Timeout

    state Stage3Boss {
        [*] --> BossPhase1
        BossPhase1 --> BossPhase2Enraged : Oblivion Sovereign HP <= 50%
        BossPhase1 --> BossDefeated : Guardian Boss P1-P5 K.O.
        BossPhase2Enraged --> BossDefeated : Oblivion Sovereign K.O.
    }

    Stage3Boss --> StoneAcquired : Planet 1-5 Selesai (Dapat 1 Cosmic Stone)
    StoneAcquired --> SolarSystemMap : Kembali ke Peta (Buff Aktif)

    Stage3Boss --> CosmicVictory : Planet 6 Selesai (Oblivion Sovereign Kalah)
    CosmicVictory --> SetupScreen : Main Lagi
    GameOver --> SetupScreen : Coba Lagi
```

### Penjelasan Diagram Alur Campaign
- **Syarat Pembukaan Planet 6:** Pemain bebas menentukan urutan penaklukan Planet 1 hingga Planet 5 untuk menyesuaikan strategi *buff* batu kosmik (misalnya mengambil *Power Stone* untuk ATK +20% atau *Reality Stone* untuk regenerasi HP terlebih dahulu). Namun Planet 6 (*The Singularity Throne*) tetap terkunci hingga seluruh 5 batu dikoleksi (`collectedStones.length == 5`).
- **Tiga Gelombang Per Planet:** Setiap planet menjalankan 3 ronde beruntun (2 Minion + 1 Guardian Boss) dengan penyaluran HP/MP dan EXP lintas ronde.

---

## 5. State Diagram — Combat & Cinematic State Machine

Diagram state berikut mendokumentasikan mesin status *fighter* (`fighter.js`) dan kontroler sinematik (`cinematic.js`) yang berjalan di setiap frame 60 FPS pada Battle Arena.

```mermaid
stateDiagram-v2
    [*] --> Spawning : Masuk Stage (Animasi Elemen 1.45s)
    Spawning --> Idle : Selesai Spawn

    Idle --> Walk : Input A/D atau AI Approach/Retreat
    Walk --> Idle : Berhenti
    Idle --> Jump : Input W (Lompat)
    Walk --> Jump : Input W (Lompat)
    Jump --> Idle : Mendarat di GROUND_Y (Landing Dust)

    Idle --> Crouch : Tahan S
    Crouch --> Idle : Lepas S

    Idle --> Dash : Shift / 2x A-D (Cooldown 0.32-0.60s)
    Walk --> Dash : Shift / 2x A-D
    Dash --> Idle : Durasi Dash Selesai

    Idle --> Block : Tahan U (Parry Window 160ms)
    Walk --> Block : Tahan U (Parry Window 160ms)
    Block --> CosmicParry : Serangan Masuk dalam 160ms (Non-Unblockable)
    CosmicParry --> Idle : Penyerang Hitstun 0.55s + Hit-Stop 0.11s
    Block --> Idle : Lepas U

    Idle --> Attack : Input J (3-Hit Light) / K (Heavy)
    Walk --> Attack : Input J / K
    Attack --> Idle : Windup, Active, Recovery Selesai

    Idle --> UltimateSlowMo : Input L (Ultimate) / I (Mage Meteor)
    Walk --> UltimateSlowMo : Input L / I
    state UltimateSlowMo {
        [*] --> Beat1_ActivationFlash : 0.36s, timeScale 0.15x, Zoom 1.24x
        Beat1_ActivationFlash --> Beat2_ExecutionSlowMo : timeScale 0.36-0.40x, Camera Track
        Beat2_ExecutionSlowMo --> Beat3_Recovery : 0.35s Ease kembali ke 1.0x
    }
    UltimateSlowMo --> Idle : Kembali ke Tempo Normal

    Idle --> Hitstun : Terkena Serangan (Non-Block)
    Walk --> Hitstun : Terkena Serangan
    Attack --> Hitstun : Terkena Interupsi
    Hitstun --> Idle : Durasi Hitstun Selesai (Mind Stone -35%)

    Hitstun --> KO_Sequence : HP <= 0
    Block --> KO_Sequence : HP <= 0 (Chip / Unblockable)
    UltimateSlowMo --> KO_Sequence : Target HP <= 0 (Eskalasi Halus)

    state KO_Sequence {
        [*] --> KO_Freeze : 0.22-0.24s, timeScale 0.14x
        KO_Freeze --> KO_FallBounce : Slow-Mo Launch & Ground Bounce 2x
        KO_FallBounce --> KO_Settle : Winner Pose & Camera Pullback
    }

    KO_Sequence --> StageClear_or_Defeat : Handoff ke Overlay Hasil
    StageClear_or_Defeat --> [*]
```

### Penjelasan Combat & Cinematic State Machine
- **Prioritas Status:** State `spawning` (1.45 detik) melindungi musuh dari serangan prematur saat animasi kemunculan elemen berlangsung. Begitu HP mencapai `0`, `KO_Sequence` mengambil alih prioritas tertinggi—bahkan jika sedang berada di tengah *Ultimate Slow-Mo*, `CinematicController` melakukan eskalasi halus tanpa melompat kembali ke `1.0x` kecepatan normal.
- **Tiga Fase Serangan:** Setiap serangan `light`, `heavy`, dan `special` terbagi atas fase *windup* (antisipasi), *active* (hitbox aktif + *lunge* maju), dan *recovery* sehingga animasi terasa berbobot seperti game fighting 60 FPS sejati.
