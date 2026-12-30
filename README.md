# PENTASTONE: THE FIVE COSMIC STONES

Game console RPG *turn-based* bertema kosmik yang dibangun menggunakan **Java 17** dengan prinsip **Pemrograman Berorientasi Objek (PBO / OOP)** dan manajemen *build* **Apache Maven**.

---

## 1. Latar Belakang

### Jalur A: Pengguna dan Masalah
1. **Target Pengguna**:
   - **Mahasiswa & Pembelajar Pemrograman Berorientasi Objek (PBO)**: Membutuhkan studi kasus aplikasi interaktif yang mengimplementasikan pilar OOP (*Inheritance*, *Polymorphism*, *Encapsulation*, dan *Abstraction*) serta *unit testing* (JUnit 5) secara nyata dan terstruktur.
   - **Penggemar Casual RPG & Retro Console Game**: Pemain yang menyukai permainan strategi berbasis giliran (*turn-based combat*) ringan yang dapat langsung dijalankan di terminal/konsol tanpa ketergantungan kartu grafis berat.
2. **Permasalahan yang Dihadapi**:
   - Banyak proyek latihan PBO hanya berupa operasi CRUD statis yang kurang menarik secara interaktif dan belum memperlihatkan interaksi antar-objek yang dinamis (seperti kalkulasi status, manajemen *state* pertarungan, dan sistem inventori).
   - Pemain kasual sering menginginkan simulasi RPG taktis yang cepat, jelas aturan mainnya, serta menantang pengambilan keputusan (kapan harus menyerang, menggunakan *Special Skill* berbasis MP, memulihkan diri dengan *Item*, atau mundur dari pertarungan).
3. **Solusi Melalui Pentastone**:
   - **Pentastone** menghadirkan simulasi RPG konsol interaktif dengan arsitektur modular (`model` dan `engine`) yang memisahkan entitas data dan logika bisnis permainan, dilengkapi pengujian otomatis menggunakan JUnit 5.

### Jalur B: Konsep dan Alur Permainan
1. **Konsep & Premis Cerita**:
   - Keseimbangan alam semesta berada di ambang kehancuran setelah **Lima Batu Kosmik Primordial (Pentastone)** direbut oleh lima *Guardian Boss* yang menguasai lima *Realm* berbeda.
   - Pemain berperan sebagai **Cosmic Guardian** yang harus memilih satu dari empat kelas pahlawan (*Aether Warrior*, *Chrono Mage*, *Void Assassin*, atau *Solar Paladin*), memperkuat karakter melalui pertarungan dan *level up*, serta menaklukkan kelima *Realm* untuk menyatukan kembali kelima **Pentastone** (*Power Stone*, *Space Stone*, *Reality Stone*, *Time Stone*, dan *Mind Stone*).
2. **Alur Permainan (Game Flow)**:
   - **Inisialisasi Karakter**: Pemain memasukkan nama karakter, memilih *Hero Class* (masing-masing memiliki distribusi atribut *HP*, *MP*, *Attack*, *Defense*, dan *Speed* yang unik), dan menerima bekal awal di *Inventory* (*3x Celestial Potion* dan *2x Ether Crystal*).
   - **Kokpit Kosmik (Main Hub)**: Pemain memantau status ringkas Hero dan memilih 4 menu utama: (1) Jelajahi *Realm Kosmik*, (2) Periksa Status Detail & Koleksi *Pentastone*, (3) Buka *Inventory* & Konsumsi Item, atau (4) Keluar dari Game.
   - **Eksplorasi & Pertempuran Turn-Based**: Pemain memilih salah satu dari 5 *Realm* yang belum ditaklukkan untuk menghadapi *Guardian Boss* penjaganya dalam pertarungan berbasis giliran hingga salah satu pihak kehabisan HP.
   - **Progresi & Kondisi Akhir**: Setiap kemenangan memberikan *EXP* (memicu *Level Up* otomatis saat ambang *EXP* terpenuhi), menyerahkan *Cosmic Stone* yang memberikan *passive buff* permanen, serta menjatuhkan *loot* (*1x Celestial Potion*). Permainan berakhir dengan **Victory** saat kelima *Pentastone* terkumpul (`5/5`), atau **Game Over** apabila HP Hero turun mencapai `0`.

---

## 2. Daftar Fitur Aplikasi dan Mekanik Game

### A. Fitur Utama Aplikasi
1. **Sistem Pembuatan Karakter & Multi-Class (`Hero` & `HeroClass`)**:
   - Mendukung kustomisasi nama *Hero* (default `"Nova"` jika dikosongkan) dan pemilihan 4 kelas dengan gaya bermain berbeda:
     - **Aether Warrior (`WARRIOR`)**: HP `180`, MP `40`, Attack `28`, Defense `18`, Speed `12` — *tank/bruiser* dengan pertahanan tinggi.
     - **Chrono Mage (`MAGE`)**: HP `120`, MP `120`, Attack `38`, Defense `8`, Speed `14` — *burst damage dealer* dengan kapasitas MP besar.
     - **Void Assassin (`ASSASSIN`)**: HP `140`, MP `60`, Attack `34`, Defense `12`, Speed `22` — *agile striker* dengan peluang *critical multiplier* tinggi.
     - **Solar Paladin (`PALADIN`)**: HP `170`, MP `90`, Attack `30`, Defense `22`, Speed `14` — *balanced defender* dengan serangan cahaya kuat.
2. **Eksplorasi 5 Realm Primordial (`RealmService`)**:
   - Menyediakan 5 dunia dengan tingkat kesulitan bertingkat dan penjaga unik:
     1. *Nebula of Destruction* — **Kragor the Obliterator** (Menjaga *Power Stone*)
     2. *Dimensional Rift* — **Vortex Void-Strider** (Menjaga *Space Stone*)
     3. *Mirage Citadel* — **Malakor the Mirage Lord** (Menjaga *Reality Stone*)
     4. *Chronos Sanctuary* — **Aeon Chrono-Sentinel** (Menjaga *Time Stone*)
     5. *Sanctum of the Astral Mind* — **Xylar the Thought Devourer** (Menjaga *Mind Stone*)
3. **Manajemen Kantong Dimensi / Inventory (`Inventory` & `Item`)**:
   - Penyimpanan berbasis `Map<Item, Integer>` yang mendukung *item stacking* (penumpukan jumlah item) dan konsumsi baik di luar maupun di dalam pertarungan (*Health Potion*, *Mana Potion*, dan *Elixir*).
4. **Pemantauan Status & Koleksi Real-Time**:
   - Menampilkan statistik lengkap (*Level*, *EXP/NextLevelExp*, *HP*, *MP*, *Total Attack*, *Defense*, *Speed*) beserta daftar batu kosmik yang sudah dikumpulkan dan deskripsi kekuatannya.

### B. Mekanik Game (Combat & Progression Mechanics)
1. **Kalkulasi Serangan & Mitigasi Pertahanan**:
   - Setiap serangan dikurangi oleh separuh nilai pertahanan target dengan batas minimal 1 kerusakan:
     `actualDamage = Math.max(1, damage - (defense / 2))`
2. **Mekanik Special Skill Berbasis Kelas**:
   - **Warrior**: Konsumsi `20 MP`, menghasilkan `2x` total *Attack Damage*.
   - **Mage**: Konsumsi `35 MP`, menghasilkan `3x` total *Attack Damage*.
   - **Assassin**: Konsumsi `25 MP`, memiliki peluang `50%` menghasilkan `4x` *Attack Damage* (*Critical Strike*) atau `2x` *Attack Damage*.
3. **Mekanik Sinergi & Buff Pentastone (`CosmicStone`)**:
   - Setiap *Pentastone* yang berhasil direbut langsung memberikan **Passive Stat Buff** permanen (`+20 Max HP`, `+20 Current HP`, `+5 Base Attack`, `+3 Defense`) serta **Stone Attack Bonus** tambahan sebesar `+6 Attack Damage` per batu yang dimiliki saat menyerang.
4. **Sistem Leveling Eksponensial**:
   - Ambang batas *EXP* awal adalah `100 EXP` dan meningkat `1.5x` setiap naik level. Saat *Level Up*, Hero mendapatkan peningkatan atribut (`+25 Max HP`, `+15 Max MP`, `+6 Base Attack`, `+4 Defense`, `+2 Speed`) serta pemulihan *Full HP* dan *Full MP*.

---

## 3. Business Process dan Aturan Main Game

### A. Alur Proses Bisnis (Business Process)
1. **Tahap Inisiasi (`Setup Phase`)**:
   - Sistem memuat daftar 5 *Realm* beserta *Guardian Boss* dan *Pentastone* masing-masing melalui `RealmService`.
   - Pengguna menginput nama dan memilih kelas Hero; sistem menginisialisasi objek `Hero` dan mengisi `Inventory` awal.
2. **Tahap Siklus Menu Utama (`Main Loop Phase`)**:
   - Sistem mengecek apakah `hero.isAlive()` bernilai `true` dan apakah jumlah `collectedStones` sudah mencapai `5`.
   - Selama belum tamat dan Hero masih hidup, sistem menampilkan menu **Kokpit Kosmik** dan mengeksekusi pilihan pemain.
3. **Tahap Resolusi Pertarungan (`Combat Resolution Phase`)**:
   - Saat memasuki *Realm* yang belum ditaklukkan, sistem memulai siklus giliran (*turn loop*):
     - **Giliran Pemain**: Pemain memilih salah satu dari 4 aksi (*Basic Attack*, *Special Skill*, *Use Potion*, atau *Flee*). Jika MP tidak cukup atau pengguna membatalkan pemilihan item, giliran tidak hangus (`turnUsed = false`).
     - **Giliran Musuh**: Jika aksi pemain valid (`turnUsed = true`) dan musuh masih hidup, *Guardian Boss* membalas dengan serangan (`baseAttack + random(0..4)`).
   - Jika musuh kalah (`!enemy.isAlive()`), sistem memberikan *EXP*, memproses *Level Up* bila memenuhi syarat, menyerahkan *Pentastone* ke koleksi Hero, dan menambahkan hadiah *1x Celestial Potion*.

### B. Aturan Main Game (Game Rules)
1. **Aturan Tantangan Realm**:
   - Setiap *Realm* hanya dapat ditaklukkan **satu kali**. *Realm* yang batunya sudah direbut ditandai `[BATU TELAH DIDAPATKAN]` dan tidak dapat dimasuki ulang.
   - Pemain bebas menentukan urutan eksplorasi *Realm*, namun disarankan menaklukkan *Realm* secara berurutan (Realm 1 hingga Realm 5) karena statistik *Guardian Boss* meningkat secara progresif.
2. **Aturan Pertarungan & Larangan Kabur dari Boss**:
   - Aksi **Kabur (`Flee`)** akan selalu **gagal** saat menghadapi *Guardian Boss* (`enemy.isBoss() == true`), dan percobaan kabur yang gagal tetap menghabiskan giliran pemain sehingga Boss langsung menyerang balik. (Pada musuh non-boss, keberhasilan kabur ditentukan oleh syarat `hero.getSpeed() >= enemy.getSpeed()`).
3. **Aturan Konsumsi Sumber Daya (MP & Item)**:
   - Pemakaian *Special Skill* wajib memenuhi syarat `currentMp >= cost`.
   - Pemakaian *Item* memulihkan HP/MP hingga batas maksimum (`maxHp` / `maxMp`) dan mengurangi stok item di `Inventory` sebanyak 1 unit.
4. **Kondisi Menang (Victory) & Kalah (Game Over)**:
   - **Kondisi Menang**: Terpenuhi secara otomatis di awal siklus menu utama ketika Hero berhasil mengumpulkan kelima batu kosmik (`collectedStones.size() == 5`).
   - **Kondisi Kalah**: Terjadi seketika saat `currentHp` Hero menyentuh angka `0` (`alive = false`), yang langsung menghentikan permainan dengan layar *Game Over*.

---

## 4. Panduan Membuka & Menjalankan di IntelliJ IDEA

1. **Ekstrak File ZIP**:
   Ekstrak file `pentastone.zip` ke folder kerja di laptop Anda.
2. **Buka di IntelliJ IDEA**:
   - Buka IntelliJ IDEA -> Klik menu **File** > **Open...**
   - Arahkan ke folder hasil ekstrak (`pentastone`), pilih file `pom.xml`, lalu klik **Open as Project**.
3. **Menjalankan Unit Test (JUnit 5)**:
   - Klik kanan folder `src/test/java` -> Pilih **Run 'All Tests'**.
4. **Menjalankan Game (Main)**:
   - Buka `src/main/java/com/pentastone/Main.java` lalu klik tombol **Run** (ikon panah hijau) di samping `public static void main(String[] args)`.

---

## 5. Menjalankan via Terminal / Command Prompt (CLI)

```bash
# Masuk ke folder project
cd pentastone

# Kompilasi dan jalankan Unit Test
mvn clean test

# Build executable JAR
mvn package

# Jalankan game
java -jar target/pentastone-1.0.0.jar
```

---

## 6. Struktur Modul Project Maven

```
pentastone/
├── pom.xml
├── README.md
├── UML_DIAGRAM.md
└── src/
    ├── main/
    │   └── java/
    │       └── com/
    │           └── pentastone/
    │               ├── Main.java
    │               ├── engine/
    │               │   ├── BattleEngine.java
    │               │   ├── GameEngine.java
    │               │   └── RealmService.java
    │               └── model/
    │                   ├── Character.java
    │                   ├── CosmicStone.java
    │                   ├── CosmicStoneType.java
    │                   ├── Enemy.java
    │                   ├── Hero.java
    │                   ├── HeroClass.java
    │                   ├── Inventory.java
    │                   └── Item.java
    └── test/
        └── java/
            └── com/
                └── pentastone/
                    ├── BattleEngineTest.java
                    ├── HeroTest.java
                    └── InventoryTest.java
```
