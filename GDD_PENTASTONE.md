# GAME DESIGN DOCUMENT (GDD)
## PENTASTONE: THE FIVE COSMIC STONES

> **Dokumen Resmi Proyek Mata Kuliah Pemrograman Berorientasi Objek (OOP / PBO)**
> **Versi Aplikasi:** 1.0.0 (`com.pentastone:pentastone`)
> **Arsitektur:** Hybrid Dual-Mode — 2D/2.5D Action-Fighting Web Edition (60 FPS) & Classic Console Turn-Based RPG

---

## Daftar Isi
1. [Identitas & Ringkasan Game](#1-identitas--ringkasan-game)
2. [Konsep Cerita, Dunia & Backstory Karakter](#2-konsep-cerita-dunia--backstory-karakter)
3. [Daftar Karakter Playable (Cosmic Guardians)](#3-daftar-karakter-playable-cosmic-guardians)
4. [Sistem Progresi, Kesulitan, Cosmic Stones & Item](#4-sistem-progresi-kesulitan-cosmic-stones--item)
5. [Desain Level & Musuh (6 Planet / Realm)](#5-desain-level--musuh-6-planet--realm)
6. [Mekanik Gameplay, Kontrol & Sistem Sinematik](#6-mekanik-gameplay-kontrol--sistem-sinematik)
7. [Penerapan Konsep Pemrograman Berorientasi Objek (OOP)](#7-penerapan-konsep-pemrograman-berorientasi-objek-oop)
8. [Arsitektur Teknis, Inventaris Aset & Ringkasan Pengujian](#8-arsitektur-teknis-inventaris-aset--ringkasan-pengujian)

---

## 1. Identitas & Ringkasan Game

| Atribut | Spesifikasi |
| :--- | :--- |
| **Judul Game** | *Pentastone: The Five Cosmic Stones* |
| **Genre** | *Hybrid Dual-Mode*: 2D/2.5D Action-Fighting RPG (Web Edition) & Classic Turn-Based RPG (Console Mode) |
| **Target Platform** | Browser Desktop & Mobile (Chrome/Edge/Firefox/Safari via JDK 17 HTTP Server) serta Terminal/Console CLI (`--console`) |
| **Backend & Domain Engine** | Java 17 (LTS), Apache Maven 3.8+, JDK Built-in `com.sun.net.httpserver.HttpServer` (tanpa dependensi runtime eksternal) |
| **Frontend Web Engine** | HTML5 Canvas 2D (60 FPS), Vanilla JavaScript ES6 Modules (19 modul), CSS3 Responsif, Three.js (`0.188.0` pre-bundled lokal) + GLTF 3D Solar System Map, Web Audio API + Web Speech API |
| **Framework Pengujian** | JUnit 5 Jupiter (`5.10.2`) — 6 kelas pengujian, 35 unit/integration tests aktif |
| **Bahasa Antarmuka** | Bahasa Indonesia (narasi, UI, panduan) dengan terminologi taktis game modern |

### Ringkasan Konsep (High Concept)
*Pentastone: The Five Cosmic Stones* adalah game petualangan-pertarungan kosmik berbasis arsitektur OOP Java 17. Pemain berperan sebagai salah satu dari empat **Cosmic Guardian** (*Aether Warrior*, *Chrono Mage*, *Void Assassin*, atau *Solar Paladin*) yang menjelajahi peta tata surya 3D untuk merebut lima **Cosmic Stones** primordial (*Power*, *Space*, *Reality*, *Time*, *Mind*) dari lima planet yang masing-masing terdiri atas 2 gelombang Minion dan 1 Guardian Boss. Setelah kelima batu terkumpul, segel planet keenam di pusat orbit—**The Singularity Throne**—terbuka untuk pertarungan klimaks 2 fase melawan **Oblivion Sovereign**.

Keunikan arsitektur *Pentastone* terletak pada pemisahan bersih (*separation of concerns*): seluruh aturan domain OOP Java (`Hero`, `Enemy`, `HeroClass`, `CosmicStoneType`, `Difficulty`, `RealmService`) berfungsi sebagai *Single Source of Truth* yang sekaligus menjalankan **Classic Console Turn-Based RPG** maupun menyuplai konfigurasi JSON real-time (`/api/config`) ke **Web Fighting Edition 60 FPS**.

---

## 2. Konsep Cerita, Dunia & Backstory Karakter

### Premis Dunia: *The Five Cosmic Stones*
Keseimbangan galaksi sejak dahulu dijaga oleh resonansi lima batu kosmik primordial: **Power**, **Space**, **Reality**, **Time**, dan **Mind**. Namun entitas kegelapan purba bernama **Oblivion Sovereign** bangkit di pusat orbit tata surya—**The Singularity Throne**—sebuah tahta void lubang hitam supermasif yang perlahan menyedot cahaya bintang dan mengacaukan realitas. Kelima batu kosmik tercerai-berai ke lima planet penjaga yang kini dikuasai para Guardian Boss dan pasukan minion elemen masing-masing.

Untuk menembus segel ruang-waktu menuju *The Singularity Throne*, seorang Guardian harus menaklukkan kelima planet penjaga, menyerap kekuatan pasif setiap Cosmic Stone, dan mengakhiri tirani *Oblivion Sovereign* sebelum seluruh semesta runtuh ke dalam kehampaan abadi.

### Motivasi & Cutscene Backstory Per Karakter
Setiap Hero memiliki motivasi domain pada `HeroClass.java` serta **3 adegan cutscene intro sinematik** pada `ui.js` (`INTRO_STORIES`) lengkap dengan efek *letterbox*, *typewriter*, visual siluet boss, dan sulih suara karakter:

| Hero | Motivasi Resmi (`HeroClass.java`) | Ringkasan 3 Adegan Cutscene Backstory (`ui.js`) |
| :--- | :--- | :--- |
| **Aether Warrior** (`WARRIOR`) | *"Balas dendam atas kehancuran ordonya oleh Oblivion Sovereign."* | **Scene 1:** Ordo Bintang menjaga keseimbangan galaksi hingga bayangan *The Singularity Throne* membelah langit.<br>**Scene 2:** *Oblivion Sovereign* menghancurkan benteng Ordo dalam satu malam; Aether Warrior bangkit sebagai ksatria terakhir yang selamat.<br>**Scene 3:** Bersumpah demi saudara-saudaranya yang gugur untuk mengumpulkan 5 Cosmic Stones dan menebas takhta kegelapan. |
| **Chrono Mage** (`MAGE`) | *"Mencegah singularitas waktu yang akan menelan semesta di masa depan."* | **Scene 1:** Di puncak Menara Waktu, Chrono Mage menyaksikan retakan kronologi yang menyedot galaksi ke singularitas.<br>**Scene 2:** Dalam visi masa depan, *Oblivion Sovereign* membekukan aliran waktu selamanya dari *The Singularity Throne*.<br>**Scene 3:** Bertekad menyatukan 5 Cosmic Stones demi menembus pusat orbit dan mematahkan paradoks sebelum semesta musnah. |
| **Void Assassin** (`ASSASSIN`) | *"Penebusan dosa dari mantan algojo yang dikhianati oleh Oblivion Sovereign."* | **Scene 1:** Dahulu ia adalah bayangan terkuat—algojo tanpa nama yang ditempa langsung oleh kegelapan *The Singularity Throne*.<br>**Scene 2:** Dikhianati dan dibuang ke kehampaan oleh *Oblivion Sovereign*, ia memutus rantai kesetiaannya dengan luka abadi.<br>**Scene 3:** Memburu 5 Cosmic Stones bukan demi menjadi pahlawan, melainkan membunuh sang pencipta rantai dan membuktikan tak ada penguasa abadi. |
| **Solar Paladin** (`PALADIN`) | *"Melindungi peradaban kosmik dari kehancuran dengan cahaya dan kehormatannya."* | **Scene 1:** Dari menara matahari tertinggi, Solar Paladin menjaga gerbang cahaya sebagai benteng terakhir peradaban kosmik.<br>**Scene 2:** *Oblivion Sovereign* memadamkan cahaya planet demi planet, namun tameng dan pedang suci sang Paladin tetap tegak.<br>**Scene 3:** Berikrar dengan kehormatan sebagai perisai dan matahari sebagai pedang untuk menyatukan 5 Cosmic Stones. |

---

## 3. Daftar Karakter Playable (Cosmic Guardians)

Seluruh statistik awal Hero di bawah ini diambil langsung dari `Hero.java`, `HeroClass.java`, `WebServer.java`, dan `fighter.js`:

| Hero (`HeroClass`) | Deskripsi & Gaya Bertarung | HP | MP | ATK | DEF | SPD | Special / Ultimate Skill | Biaya & Mekanik Skill (Console vs Web) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **Aether Warrior** (`WARRIOR`) | Ahli pedang kosmik dengan pertahanan dan tebasan dahsyat. *Bruiser* tangguh ber-HP tertinggi (`moveStyle`: berat, stabil). | 180 | 40 *(Web: CD 5d)* | 28 | 18 | 12 | **Aether Slash** *(Web: Aether Titan Cleave)* | **Console:** 20 MP, damage `2x ATK`.<br>**Web (`L`):** Cooldown 5 detik (0 MP). Memanggil *Aether Titan* raksasa (atlas 4-frame `3520x920`, durasi 2.2s, hantaman area 320px di `t=1.25s`, multiplier `2.3x ATK`). |
| **Chrono Mage** (`MAGE`) | Penguasa sihir ruang-waktu dan peledak partikel. *Glass cannon* dengan ATK & MP terbesar, melayang halus (*hover*), fokus jarak jauh. | 120 | 120 | 38 | 8 | 14 | **Chrono Nova** *(Web: Chrono Flare + Cosmic Meteor)* | **Console:** 35 MP, damage `3x ATK`.<br>**Web (`L`):** 35 MP, menembakkan proyektil Bola Api 4x4 animasi (`speed 760 px/s`, multiplier `1.5x ATK`).<br>**Web (`I` — Eksklusif Mage):** **Cosmic Meteor**, 60 MP, menjatuhkan meteor kosmik 8-frame (`3072x384`, durasi 2.8s, area 360px, multiplier `2.8x ATK`). |
| **Void Assassin** (`ASSASSIN`) | Pembunuh bayangan dengan kecepatan dan serangan kritikal mematikan. Tercepat di kelasnya (`speed 1.24x`, dash 880 px/s, CD dash 0.32s). | 140 | 60 *(Web: CD 5d)* | 34 | 12 | 22 | **Void Ambush** | **Console:** 25 MP, damage `2x–4x ATK` (50% peluang *critical* 4x, 50% peluang 2x).<br>**Web (`L`):** Cooldown 5 detik (0 MP). 4 kali teleportasi & tebasan beruntun kiri-kanan musuh dalam 1.2 detik (`0.7x ATK` per tebasan = total `2.8x ATK`). |
| **Solar Paladin** (`PALADIN`) | Ksatria penyangga cahaya dengan pertahanan kokoh dan serangan kudeta. DEF tertinggi (22) & HP tinggi (170), cocok untuk *block/parry* dan serangan klimaks. | 170 | 90 *(Web: CD 5d)* | 30 | 22 | 14 | **Solar Judgment** | **Console:** 30 MP, damage `3x ATK`.<br>**Web (`L`):** Cooldown 5 detik (0 MP). Animasi sinematik 4.2 detik: menerjang, mendorong musuh, meluncurkannya ke udara lalu membanting keras (*Fall Damage* tetap `360` post-defense). |

> **Catatan Sistem Resource Web Mode:** Pada *Web Fighting Edition*, **Chrono Mage** menggunakan sistem **MP** (regen pasif 2.2 MP/detik, meningkat menjadi 4.5 MP/detik dengan *Time Stone*, plus *MP Potion*), sedangkan **Warrior**, **Assassin**, dan **Paladin** menggunakan sistem **Cooldown Ultimate 5 detik** agar ritme tarung jarak dekat tetap agresif tanpa harus mengelola mana.

---

## 4. Sistem Progresi, Kesulitan, Cosmic Stones & Item

### 4.1 Empat Tingkat Kesulitan (`Difficulty.java`, `ai.js`, `main.js`)

| Tingkat (`Difficulty`) | Mult. HP Musuh | Mult. ATK Musuh | AI Aggression | Reaksi AI / Peluang Block | Drop Rate Potion | Unblockable Boss Moves | Deskripsi Resmi |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Easy** (`EASY`) | `0.75x` | `0.75x` | `0.35` | `0.72s` / `10%` | `1.5x` | Tidak | Musuh HP/ATK rendah, AI santai, drop item melimpah. |
| **Medium** (`MEDIUM`) | `1.00x` | `1.00x` | `0.60` | `0.46s` / `28%` | `1.0x` | Tidak | Standar game, AI menyerang bertahap. |
| **Hard** (`HARD`) | `1.30x` | `1.25x` | `0.85` | `0.28s` / `55%` | `0.8x` | Tidak | AI agresif, pandai block/parry, cooldown cepat, damage tinggi. |
| **Extreme** (`EXTREME`) | `1.65x` | `1.50x` | `1.00` | `0.17s` / `72%` | `0.6x` | **Ya** (45% Heavy, 100% Special) | Kombo tanpa ampun, bos memiliki unblockable moves, fase 2 sangat cepat. |

**Mekanik Khusus Scaling Extreme per Planet:**
- Pada mode `EXTREME`, HP dan ATK seluruh musuh dikalikan faktor progresif per planet: `extremeScale = 1 + (realmId - 1) * 0.14` (Planet 1: `1.00x`, Planet 2: `1.14x`, Planet 3: `1.28x`, Planet 4: `1.42x`, Planet 5: `1.56x`, Planet 6: `1.70x`).
- Agresivitas AI juga meningkat `+0.06` per planet (dibatasi maksimal `1.0`), dan serangan *Unblockable* bos bertanda merah muda tidak dapat ditangkis dengan Block/Parry sehingga harus dihindari dengan lompat atau dash.

### 4.2 Lima Cosmic Stones (`CosmicStoneType.java`, `Hero.java`, `WebServer.java`)

Setiap Cosmic Stone yang berhasil direbut memberikan **Bonus Stat Permanen** (`Hero.addStone()` & `Hero.calculateAttackDamage()`):
- **+20 Max HP** (sekaligus memulihkan +20 HP saat diperoleh)
- **+11 Total ATK** (+5 Base Attack permanen + 6 bonus per batu di perhitungan serangan)
- **+3 Defense**

Selain itu, masing-masing batu mengaktifkan **Buff Pasif Spesifik** pada Web Fighting Mode dan menjadi syarat utama membuka Planet 6 (`collectedStones.size() == 5`):

| Batu Kosmik | Asal Planet | Tag Buff | Efek Pasif Pertarungan (Web Mode) | Deskripsi Lore (`CosmicStoneType.java`) |
| :--- | :--- | :--- | :--- | :--- |
| **Power Stone** (`POWER`) | Planet 1 — *Nebula of Destruction* | `ATK +20%` | `+20%` Total ATK di semua serangan (Light, Heavy, & Skill/Ultimate). | Meningkatkan daya serang fisik dan magic secara masif. |
| **Space Stone** (`SPACE`) | Planet 2 — *Dimensional Rift* | `SPD +18% & DASH` | `+18%` Kecepatan Gerak & Kecepatan Dash, `-28%` Cooldown Dash. | Meningkatkan kelincahan, akurasi, dan manipulasi ruang. |
| **Reality Stone** (`REALITY`) | Planet 3 — *Mirage Citadel* | `REGEN +1.8 HP/s` | Regenerasi `+1.8 HP/detik` secara kontinu selama bertarung. | Mengubah realitas, memberikan regenerasi dan manipulasi HP. |
| **Time Stone** (`TIME`) | Planet 4 — *Chronos Sanctuary* | `CD -22% & MP` | `-22%` Durasi & Cooldown Serangan; Regen MP `4.5/detik` (2x lebih cepat untuk Chrono Mage). | Memanipulasi aliran waktu, memungkinkan aksi ganda dan pengurangan cooldown. |
| **Mind Stone** (`MIND`) | Planet 5 — *Sanctum of the Astral Mind* | `STUN -35% & MP` | `-35%` Durasi Hitstun saat terkena serangan; `+30%` Max MP & bonus `+25%` MP awal per stage (Chrono Mage). | Memperluas kapasitas energi mental/MP dan daya tahan status. |

### 4.3 Sistem Leveling, Inventory & Consumable Items
- **Sistem Leveling (`Hero.gainExp` / `main.js`):**
  - Hero memulai di **Level 1** dengan kebutuhan EXP awal `nextLevelExp = 100`.
  - Setiap naik level, ambang EXP berikutnya dikalikan `1.5` (`(int)(nextLevelExp * 1.5)`), dan Hero memperoleh **+25 Max HP**, **+15 Max MP** *(semua kelas di Console; khusus Mage di Web)*, **+6 Base ATK**, **+4 DEF**, **+2 SPD**, serta pemulihan penuh HP & MP.
- **Sistem Inventory (`Inventory.java`):**
  - Menggunakan struktur data `LinkedHashMap<Item, Integer>` agar urutan item konsisten saat ditampilkan dan item identik otomatis tertumpuk (*stacking*) berdasarkan `Item.equals()` dan `Item.hashCode()`.
  - Mengekspos isi tas secara aman melalui `Collections.unmodifiableMap(new LinkedHashMap<>(items))`.
- **Daftar Item (`Item.ItemType`):**

| Tipe Enum | Nama In-Game | Nilai Pemulihan | Stok Awal | Mekanik & Validasi (`canApplyTo`) |
| :--- | :--- | :---: | :---: | :--- |
| `HEALTH_POTION` | **Celestial Potion** | `+60 HP` | 3 *(Drop tiap menang: 100% di Console, `min(1, 0.55 * dropRateMultiplier)` di Web)* | Ditolak otomatis bila `currentHp >= maxHp` agar tidak terbuang sia-sia. |
| `MANA_POTION` | **Ether Crystal** | `+40 MP` | 2 *(Console: semua Hero; Web: khusus Chrono Mage)* | Ditolak otomatis bila `currentMp >= maxMp`. |
| `ELIXIR` | **Elixir** | `+HP & +MP` | Model domain siap pakai | Memulihkan HP dan MP sekaligus; valid jika salah satu belum penuh. |

---

## 5. Desain Level & Musuh (6 Planet / Realm)

Struktur 6 Planet didefinisikan secara terpusat di `RealmService.java`. Pada **Web Fighting Edition**, setiap planet terdiri dari **3 Stage beruntun** (Stage 1: Minion 1 → Stage 2: Minion 2 → Stage 3: Guardian Boss), sedangkan pada **Console Mode**, pemain langsung menantang Guardian Boss tiap realm.

| ID | Nama Planet / Realm | Batu Penjaga | Stage 1 & 2 (Minions — HP / ATK / DEF / SPD / EXP) | Stage 3 (Guardian Boss — HP / MP / ATK / DEF / SPD / EXP) | Animasi Kemunculan Elemen (`drawElementalSpawn`) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Nebula of Destruction** | Power Stone | 1. **Magma Golem** (55 / 12 / 6 / 8 / 35)<br>2. **Magma Goblin** (65 / 14 / 7 / 10 / 40) | **Kragor the Obliterator**<br>120 HP, 20 MP, 22 ATK, 12 DEF, 10 SPD, 100 EXP | Retakan magma tanah + semburan batu/bara lava + *screen shake*. |
| **2** | **Dimensional Rift** | Space Stone | 1. **Crystal Wraith** (70 / 15 / 8 / 16 / 45)<br>2. **Rift Stalker** (80 / 17 / 9 / 18 / 55) | **Vortex Void-Strider**<br>140 HP, 40 MP, 26 ATK, 14 DEF, 25 SPD, 150 EXP | Pembentukan kristal es beku + ledakan pecahan (*Shatter Burst*). |
| **3** | **Mirage Citadel** | Reality Stone | 1. **Jade Crystal Beast** (85 / 18 / 10 / 13 / 60)<br>2. **Mirage Ent** (95 / 20 / 11 / 14 / 70) | **Malakor the Mirage Lord**<br>160 HP, 60 MP, 30 ATK, 16 DEF, 18 SPD, 200 EXP | Kemunculan dari rerumputan & lilitan sulur emerald bercahaya. |
| **4** | **Chronos Sanctuary** | Time Stone | 1. **Clockwork Soldier** (95 / 21 / 12 / 16 / 75)<br>2. **Chrono Automaton** (110 / 23 / 13 / 17 / 85) | **Aeon Chrono-Sentinel**<br>190 HP, 80 MP, 35 ATK, 18 DEF, 20 SPD, 250 EXP | Perakitan magnetis dari puing rerobotan & roda gigi waktu. |
| **5** | **Sanctum of the Astral Mind** | Mind Stone | 1. **Astral Sentinel** (115 / 25 / 14 / 18 / 95)<br>2. **Psychic Warden** (130 / 27 / 15 / 20 / 110) | **Xylar the Thought Devourer**<br>230 HP, 100 MP, 40 ATK, 22 DEF, 22 SPD, 350 EXP | Turun dari pilar cahaya emas vertikal + lingkaran rune astral. |
| **6** | **The Singularity Throne** *(Terkunci — Butuh 5 Batu)* | *(Final Boss — 2 Fase)* | 1. **Void Guard** (150 / 30 / 18 / 20 / 140)<br>2. **Dark Void Knight** (170 / 33 / 20 / 21 / 160) | **Oblivion Sovereign** *(Final Boss)*<br>340 HP, 150 MP, 48 ATK, 26 DEF, 24 SPD, 600 EXP | Terbelahnya pusaran *Black Hole* (*Singularity Rift*) di tengah arena. |

### Mekanik Khusus Final Boss 2 Fase: Oblivion Sovereign
Ketika HP **Oblivion Sovereign** turun hingga `≤ 50%` (dan masih > 0), `CombatSystem` otomatis memicu transisi **Fase 2: Cosmic Enraged Phase**:
1. **Visual & Audio:** Ledakan partikel ungu (35 partikel), *screen shake* kuat (`0.45s`, magnitude `14`), banner peringatan dialog ancaman *"Kekuatan lima batu takkan cukup menghentikan kehampaan!"*, serta transisi musik ke tema `boss_phase2` (156 BPM).
2. **Peningkatan Statistik Fase 2:** MP terisi penuh kembali, **ATK +25%**, **Kecepatan Gerak +20%**, durasi & cooldown serangan **-20%** (`0.8x`), dan jeda berpikir AI berkurang **35%** (`0.65x`) sehingga kombo serangan berlangsung jauh lebih agresif.

---

## 6. Mekanik Gameplay, Kontrol & Sistem Sinematik

### 6.1 Alur Layar Lengkap (*Screen Flow*)
1. **Title Screen (`#screen-title`):** Komposisi kosmik tanpa bingkai dengan 5 Cosmic Stones melayang, siluet 4 Hero di atas pijakan batu, partikel bintang jatuh (`title-particles`), tombol **Mulai Petualangan**, **Panduan & Kontrol**, **Audio Mixer**, dan **Keluar Game** (`POST /api/exit`).
2. **Character Setup (`#screen-setup`):** Layout 2 kolom full-viewport — *Hero Showcase* kiri (pedestal, lingkaran rune berputar, stat bar animasi, tombol *Tes Suara / Suara Ult*) dan panel kanan (Input Nama Guardian, 4 kartu Kesulitan, grid 2x2 Hero, tombol **Latihan Karakter** dan **Mulai Perjalanan**).
3. **Mode Latihan (*Practice Mode*):** Masuk langsung ke arena dengan *Training Dummy* (2500 HP, ATK 0, tidak menyerang), MP/HP pulih otomatis, potion tak terbatas (`∞`), dan dummy bangkit kembali setelah animasi jatuh KO selesai.
4. **Intro Cutscene Backstory (`#screen-cutscene`):** 3 adegan cerita unik tiap Hero dengan bar *letterbox*, teks *typewriter*, indikator gelombang suara, tombol *Ulangi Suara*, dan tombol *Lewati (Skip)*.
5. **Peta Tata Surya 3D (`#screen-map` & `planet-map.html`):** Visualisasi 3D interaktif berbasis **Three.js + model GLB (`pentastone_cosmic_orbits.glb`) + tekstur prosedural fBM (`planets_3d.js`)** menampilkan Planet 1–5 mengorbit Planet 6 (*The Singularity Throne*). Lengkap dengan HUD status Hero, 5 ikon Batu Kosmik yang bisa diklik untuk melihat popover detail buff, tombol quick-heal potion, kartu preview planet, dan animasi *warp* saat memasuki arena.
6. **Battle Arena (`#screen-battle`):** Arena pertarungan 2D/2.5D full-viewport dengan latar video MP4 dinamis (`stage_1_hidup.mp4` s/d `stage_5_hidup.mp4`) atau gambar resolusi tinggi (`bg_realm_6.jpeg`), timer 99 detik, *combo counter*, kontrol keyboard/multi-touch, serta overlay hasil (*Stage Clear*, *Cosmic Stone Reward Card*, *Victory*, *Game Over*).

### 6.2 Mekanik Tempur & Sistem Sinematik (60 FPS)
- **3-Hit Light Combo Chain (`J`):** Menekan Light Attack beruntun dalam jendela `0.62s` merangkai 3 pukulan (*Quick Slash* → *Reverse Cut* → *Heavy Finisher* `1.28x` dengan knockback dan percikan emas).
- **Heavy Attack (`K`) & Knockback:** Serangan berat `1.65x` dengan fase *anticipation* (tarikan badan), *active snap-frame*, dan *knockback* vertikal (`vy = -215`).
- **Dash (`Shift` / `2x A/D`):** Gerakan cepat melesat dengan efek debu lantai, *squash & stretch*, dan *cooldown* yang berkurang 28% dengan *Space Stone*.
- **Block & Cosmic Parry (`U` / `BLOCK`):**
  - Menahan Block mengurangi damage serangan masuk menjadi hanya **22%** (dengan *blockstun pushback* dan percikan perisai).
  - **Cosmic Parry (160ms window):** Menekan Block tepat dalam jendela `0.16 detik` sebelum serangan musuh mendarat (selama bukan *Unblockable*) membatalkan 100% damage, memicu *hit-stop* `0.11s`, *impact zoom*, gelombang kejut ganda, serta membuat penyerang terkena *hitstun* `0.55s` dan terpental.
- **Hit-Stop & Juice (`combat.js`):** Pembekuan frame sesaat (`0.035s` Light, `0.075s` Heavy, `0.105s` Special, `0.11s` Parry, `0.20s` KO), *screen shake* adaptif, *starburst hit-flash*, *silhouette tint flash*, dan *floating damage text*.
- **Animasi Multi-Strip 60 FPS (`animation.js`):** Mesin animasi hibrida 14-state (`idle`, `walk_forward`, `walk_backward`, `dash`, `jump`, `crouch`, `light`, `heavy`, `special`, `block`, `parry`, `hurt`, `ko`, `victory`) dengan durasi per-frame variabel (ms), kinematika prosedural untuk 4 Hero atlas, serta 60 file sprite strip khusus musuh (10 strip per planet × 6 planet).
- **Slow-Motion Ultimate & Dynamic 2D Camera (`cinematic.js`):**
  - Setiap aktivasi Ultimate/Meteor menjalankan koreografi 3-beat: **Beat 1 Activation Flash** (`0.36s`, `timeScale 0.15x`, zoom `1.24x`, letterbox `42px`, *speed lines*) → **Beat 2 Execution Slow-Mo** (`timeScale 0.36–0.40x`, zoom `1.16–1.20x`, kamera mengikuti titik kontak) → **Beat 3 Smooth Recovery** (`0.35s` kembali ke `1.0x`).
  - Kamera dijepit (*clamped*) ke batas viewport agar tidak pernah memunculkan pinggiran hitam saat petarung berada di sudut arena.
- **Dramatic Slow-Motion KO Sequence (`cinematic.js` & `fighter.js`):**
  - Saat HP mencapai 0, sistem mengunci input dan menjalankan 4 fase KO: **Freeze** (`0.22–0.24s`, `0.14x`) → **Slow-Mo Launch & Fall** (`0.22–0.38x` dengan pantulan lantai fisik ganda `koBounceCount`, rotasi jatuh `koFallAngle`, debu benturan, dan gelombang kejut) → **Dramatic Settle & Winner Pose** → **Handoff** ke layar kemenangan/kekalahan (total `2.55s` normal, `2.68s` boss, `3.10s` final boss, `1.55s` practice).
- **Sistem Audio & Suara Karakter (`audio.js` & `voice.js`):**
  - **AudioManager (Pure Web Audio API):** Mixer 4 saluran (*Master*, *BGM*, *SFX*, *Voice*) tersimpan di `localStorage`, *BGM Sequencer* adaptif (7 tema + faktor transpos per planet), musik MP3 latar (`sound_galaxy.mp3`, `sound_ingame.mp3`, `masuk_planet.mp3`), SFX tempur prosedural, dan *auto-ducking* saat karakter berbicara.
  - **VoiceAudioEngine & CharacterVoiceDirector:** Memutar klip rekaman suara asli (*Aether Warrior*: 7 MP3; *Void Assassin*: 10 MP3/WAV dengan efek *void reflection delay*), serta *fallback* otomatis ke **Web Speech API (id-ID)** dan **Formant Vocal Synthesizer 0ms** untuk Hero/Boss lainnya.

### 6.3 Tabel Kontrol Desktop & Mobile (`input.js`, `index.html`)

| Aksi | Kontrol Desktop (Keyboard) | Kontrol Mobile (Multi-Touch) |
| :--- | :--- | :--- |
| **Gerak Kiri / Kanan** | `A` / `D` atau `←` / `→` | Virtual Joystick (Kiri Bawah) — Geser Kiri / Kanan |
| **Lompat** | `W` atau `↑` | Virtual Joystick — Geser Atas |
| **Jongkok / Guard Bawah** | `S` atau `↓` | Virtual Joystick — Geser Bawah |
| **Dash Cepat** | `Shift` atau ketuk ganda `A`/`D` (< 260ms) | Tombol `DASH` |
| **Light Attack (Kombo 3-Hit)** | `J` | Tombol `LIGHT` |
| **Heavy Attack (Knockback)** | `K` | Tombol `HEAVY` |
| **Special Skill / Ultimate** | `L` | Tombol `SKILL` |
| **Cosmic Meteor (Khusus Mage)** | `I` (60 MP) | Tombol `METEOR` (muncul khusus Chrono Mage) |
| **Block & Cosmic Parry (160ms)** | `U` (tahan untuk Block; tekan tepat waktu untuk Parry) | Tombol `BLOCK` (tahan) |
| **HP Potion / MP Potion** | `1` (HP +60) / `2` (MP +40, khusus Mage) | Tombol `HP` / Tombol `MP` (khusus Mage) |
| **Utilitas** | `M` (Mute/Unmute Audio), `H` (Sembunyikan/tampilkan bar kontrol di Arena), `Space`/`Enter` (Lanjut Cutscene) | Tombol HUD *Audio*, *Info*, dan *Touch Pad / Mode Touch* |

---

## 7. Penerapan Konsep Pemrograman Berorientasi Objek (OOP)

Proyek *Pentastone* dirancang secara eksplisit untuk mendemonstrasikan lima pilar dan praktik terbaik OOP pada bahasa Java 17:

### 7.1 Abstraction (*Abstraksi*)
- Kelas `com.pentastone.model.Character` dideklarasikan sebagai `public abstract class Character`.
- Kelas ini memodelkan kontrak dan perilaku dasar seluruh entitas tempur (`name`, `maxHp`, `currentHp`, `maxMp`, `currentMp`, `baseAttack`, `defense`, `speed`, `alive`, serta method `takeDamage`, `heal`, `restoreMp`, `consumeMp`) tanpa mengizinkan instansiasi langsung.
- Method abstrak `public abstract int calculateAttackDamage();` memaksa setiap kelas turunan menentukan rumus serangannya sendiri.

### 7.2 Inheritance (*Pewarisan*)
- `Hero extends Character` mewarisi seluruh atribut tempur dan menambahkan state progresi pemain (`heroClass`, `level`, `exp`, `nextLevelExp`, `collectedStones`) serta kemampuan `castSpecialSkill()`, `gainExp()`, `levelUp()`, dan `addStone()`.
- `Enemy extends Character` mewarisi struktur dasar `Character` dan menambahkan identitas musuh/bos (`expReward`, `guardedStone`, `isBoss`, `finalBoss`, `maxPhases`).

### 7.3 Polymorphism (*Polimorfisme*)
- **Method Overriding:**
  - `Hero.calculateAttackDamage()` mengembalikan `baseAttack + (collectedStones.size() * 6)` — kekuatan serangan tumbuh deterministik seiring koleksi Cosmic Stones.
  - `Enemy.calculateAttackDamage()` mengembalikan `baseAttack + (int)(Math.random() * 5)` — menghasilkan variasi serangan acak agar pertarungan tidak monoton.
- **Behavioral Polymorphism via Enum (`HeroClass` & `Item.ItemType`):**
  - `Hero.castSpecialSkill()` menghasilkan biaya MP dan pengali damage berbeda berdasarkan `HeroClass` (`WARRIOR`: 20 MP / 2x, `MAGE`: 35 MP / 3x, `ASSASSIN`: 25 MP / 2x atau 4x crit, `PALADIN`: 30 MP / 3x).
  - `Item.canApplyTo(Hero)` dan `Item.applyTo(Hero)` mengeksekusi logika pemulihan yang berbeda untuk `HEALTH_POTION`, `MANA_POTION`, dan `ELIXIR`.
- **Method Overloading:**
  - `RealmService.canEnterRealm(int realmId)` dan `RealmService.canEnterRealm(int realmId, int collectedStonesCount)` (serta overloaded constructors pada `Enemy`, `Realm`, `GameEngine`, dan `WebServer`).

### 7.4 Encapsulation (*Enkapsulasi*)
- Seluruh field pada `Character` menggunakan `protected`, sementara field pada `Hero`, `Enemy`, `CosmicStone`, `Inventory`, `Item`, `RealmService`, dan `WebServer` menggunakan `private` (banyak di antaranya `final` untuk *immutability*).
- **Validasi Invarian:** Konstruktor `Character` menjaga `maxHp >= 1`, `maxMp/baseAttack/defense/speed >= 0`, dan nama tidak kosong (`"Unknown"`). `Hero` memvalidasi `Objects.requireNonNull(heroClass)`. `takeDamage()` memastikan damage minimal `1` setelah dikurangi `defense / 2` dan `currentHp` tidak pernah negatif.
- **Defensive Copy & Unmodifiable Collections:**
  - `Inventory.getItems()` mengembalikan `Collections.unmodifiableMap(new LinkedHashMap<>(items))`.
  - `Hero.getCollectedStones()` mengembalikan `Collections.unmodifiableList(collectedStones)`.
  - `RealmService.getRealms()` dan `Realm.getMinions()` mengembalikan `List.copyOf(...)`.
- **Enkapsulasi State Realm:** Method `Realm.setCleared(boolean)` memiliki akses *package-private* sehingga hanya `RealmService` yang dapat menandai realm selesai secara terkontrol.

### 7.5 Composition & Dependency Injection
- **Composition (*Has-A*):**
  - `Hero` memiliki `HeroClass` dan daftar `CosmicStone`; `Enemy` opsional menjaga `CosmicStone`; `Realm` memiliki 1 `Enemy` (*guardianBoss*) dan daftar `Enemy` (*minions*); `Inventory` mengelola koleksi `Item`.
- **Dependency Injection (Constructor Injection):**
  - `GameEngine` menyediakan konstruktor `GameEngine(Scanner, PrintStream, RealmService, BattleEngine)` sehingga dalam `GameEngineTest` kita dapat menyuntikkan input skrip (`StringReader`), output buffer (`ByteArrayOutputStream`), dan `StubRealmService` deterministik untuk menguji kondisi *Victory*, *Game Over*, *Replay*, dan *Malformed Input* tanpa interaksi manual.
  - `WebServer` menyediakan konstruktor `WebServer(int port, Runnable shutdownAction)` dan memisahkan pemuatan resource ke `AssetLoader` serta data dunia ke `RealmService` untuk menyuplai `/api/config` sebagai *Single Source of Truth*.

---

## 8. Arsitektur Teknis, Inventaris Aset & Ringkasan Pengujian

### 8.1 Struktur Direktori Aktual
```text
pentastone/
├── pom.xml                             # Konfigurasi Maven, Java 17, JUnit 5.10.2
├── package.json                        # Opsional: skrip esbuild bundle Three.js (sudah pre-bundled)
├── README.md                           # Halaman utama repository & panduan ringkas
├── GDD_PENTASTONE.md                   # Dokumen Game Design Document ini
├── UML_DIAGRAM.md                      # Diagram Class, Use Case, Sequence, Activity/State (Mermaid)
├── CARA_INSTALASI.md                   # Panduan instalasi & troubleshooting untuk penguji
└── src/
    ├── main/
    │   ├── java/com/pentastone/
    │   │   ├── Main.java               # Entry point Dual-Mode (--port=, --console)
    │   │   ├── model/                  # 9 file domain OOP (Character, Hero, Enemy, HeroClass,
    │   │   │                           #   CosmicStone, CosmicStoneType, Difficulty, Inventory, Item)
    │   │   └── engine/                 # 5 file engine (GameEngine, BattleEngine, RealmService,
    │   │                               #   AssetLoader, WebServer)
    │   └── resources/
    │       ├── images/                 # 38 gambar utama (bg_title, bg_realm_1..6, planet_1..6,
    │       │   │                       #   stone1..5, hero_*, enemies_planet_1..6, ultimate sprites)
    │       │   ├── animations/         # Atlas PNG + metadata JSON untuk 4 hero (knight, mage, paladin, rogue)
    │       │   └── strips/enemies/     # 60 sprite strip 60 FPS (planet_1..planet_6, 10 strip/planet)
    │       └── web/
    │           ├── index.html          # SPA utama 5 layar (Title, Setup, Cutscene, Map, Battle)
    │           ├── planet-map.html     # Peta Tata Surya 3D interaktif (Three.js + GLB)
    │           ├── css/styles.css      # Styling AAA responsif desktop & mobile
    │           ├── js/                 # 19 modul JavaScript (lihat tabel di bawah)
    │           ├── models/             # pentastone_cosmic_orbits.glb (model orbit 3D)
    │           ├── videos/             # stage_1_hidup.mp4 .. stage_5_hidup.mp4 (background video)
    │           └── audio/              # 20 file audio (game/: 3 MP3, aether_warrior/: 7 MP3, void_assassin/: 10 MP3/WAV)
    └── test/java/com/pentastone/       # 6 kelas pengujian JUnit 5 (35 @Test)
```

### 8.2 Ringkasan 19 Modul Frontend (`src/main/resources/web/js/`)

| Modul | Tanggung Jawab Utama |
| :--- | :--- |
| `main.js` | Orkes aplikasi (`PentastoneApp`), fetch `/api/config`, state campaign/practice, game loop 60 FPS, koordinator battle & event `postMessage` peta 3D. |
| `ui.js` | Pengelola layar (`UIManager`): Title ambient, Setup 2-kolom & Hero Showcase, Intro Cutscene 3 adegan (`INTRO_STORIES`), HUD Peta & popover buff batu kosmik. |
| `fighter.js` | Entitas fisika petarung (`Fighter`): momentum, gravitasi, 3-hit combo, parry window 160ms, buff pasif 5 batu, KO bounce physics, hitbox/hurtbox. |
| `combat.js` | Resolusi tempur (`CombatSystem`): deteksi tabrakan AABB, Block/Cosmic Parry, Hit-Stop, Screen Shake, proyektil fireball, partikel/shockwave, Fase 2 Boss. |
| `ai.js` | Kecerdasan buatan musuh (`EnemyAI`): 4 tingkat kesulitan, extreme scaling per planet, reaksi block adaptif, dash, dan serangan unblockable bos. |
| `animation.js` | Mesin animasi 14-state 60 FPS: profil gerak per Hero, jadwal durasi per-frame (ms), dan registry 60 sprite strip musuh Planet 1–6. |
| `renderer.js` | Renderer Canvas 2D/2.5D (`ArenaRenderer`): full-viewport aspect-cover, video background, animasi spawn elemen 6 planet, HUD arena, kamera dinamis. |
| `cinematic.js` | Kontroler sinematik (`CinematicController`): Slow-motion Ultimate 3-beat, Dynamic Clamped 2D Camera, dan Dramatic Slow-Motion KO Sequence. |
| `input.js` | Input dual-mode (`DualInput`): Keyboard desktop (termasuk double-tap dash) & Mobile Multi-Touch (Virtual Joystick + tombol aksi sirkular). |
| `assets.js` | Pemuat aset (`WebAssetLoader`): preload gambar/video/atlas JSON/strip, ekstraksi transparansi chroma/cutout, dan manajemen pemutaran video stage. |
| `audio.js` | Mesin audio (`AudioManager` & `VoiceAudioEngine`): Web Audio mixer 4-channel, BGM sequencer 7 tema, SFX prosedural, formant synth, & pemutar rekaman MP3/WAV. |
| `voice.js` | Pengarah suara (`CharacterVoiceDirector`): orkestrasi rekaman suara asli, Web Speech API (id-ID), dan fallback formant untuk cutscene & seruan tempur. |
| `warrior_ultimate.js` | Ultimate *Aether Warrior*: animasi *Aether Titan Cleave* 4-frame (`3520x920`), hantaman area 320px & partikel. |
| `mage_meteor.js` | Skill *Cosmic Meteor* khusus *Chrono Mage* (`60 MP`): animasi meteor 8-frame jatuh diagonal, ledakan area 360px. |
| `assassin_ultimate.js` | Ultimate *Void Assassin*: *Void Ambush* 4x teleportasi tebasan beruntun kiri-kanan target dalam 1.2 detik. |
| `paladin_ultimate.js` | Ultimate *Solar Paladin*: *Solar Judgment* (4.2s) dorong, lempar ke udara, dan *Fall Damage* 360. |
| `planets_3d.js` | Generator tekstur planet 3D prosedural (fBM & ridged fBM seamless 360°) untuk Peta Tata Surya. |
| `planet_map_vendor.js` | Sumber bundler impor Three.js + `GLTFLoader` ke `globalThis.THREE`. |
| `planet_map_vendor.bundle.js` | Bundle produksi minified Three.js + `GLTFLoader` lokal (menghilangkan ketergantungan CDN internet). |

### 8.3 Cakupan Pengujian Otomatis (JUnit 5 — 6 Kelas, 35 Unit Test)

| Kelas Test | Jumlah `@Test` | Fokus Verifikasi |
| :--- | :---: | :--- |
| `HeroTest` | 7 | Inisialisasi stat 4 Hero (termasuk `PALADIN`), kalkulasi `takeDamage` & `defense`, kematian hero, `gainExp` & `levelUp`, penambahan `CosmicStone` beserta buff stat, dan keunikan 4 motivasi `HeroClass`. |
| `BattleEngineTest` | 4 | Basic attack & pengurangan HP pasca-defense, Special skill & konsumsi MP, penolakan skill saat MP kurang (`-1`), dan larangan kabur (`attemptFlee`) dari Guardian Boss. |
| `InventoryTest` | 3 | Stacking & konsumsi item pada `Inventory`, pengecekan `Item.canApplyTo` & terjaganya urutan insersi `LinkedHashMap`, serta pencegahan konsumsi potion saat HP/MP penuh. |
| `RealmServiceTest` | 8 | Inisialisasi 6 Realm + 5 Cosmic Stones + Planet 6 Final Boss 2 fase, keberadaan minion & syarat 5 batu untuk Planet 6, 4 tier `Difficulty`, enkapsulasi `getRealms()`, larangan re-entry realm selesai, status cleared via boss/stone, `reset()`, serta validasi `AssetLoader` terhadap seluruh aset gambar. |
| `GameEngineTest` | 6 | Ketahanan terhadap input rusak (*malformed input*), keluar bersih saat EOF, pencegahan farming realm selesai, alur *Victory* 5 batu + *Replay* reset penuh, alur *Game Over*, dan proteksi potion saat stat penuh. |
| `WebServerTest` | 7 | Endpoint `/api/config` & aset gambar (termasuk `404`), penyajian model 3D `pentastone_cosmic_orbits.glb` (`model/gltf-binary`), penyajian `planet-map.html` & bundle lokal Three.js, penyajian 5 video MP4 stage, modul `audio.js`/`voice.js`, seluruh klip audio MP3/WAV, serta keamanan *path traversal* (`400`), *HTTP 206 Byte Ranges*, dan *Method Not Allowed* (`405`). |
| **Total** | **35** | **100% Lulus (*Zero Failure / Zero Error*)** |
