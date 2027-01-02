# Pentastone: The Five Cosmic Stones

> **Proyek Pemrograman Berorientasi Objek (OOP / PBO) — Java 17 + HTML5 Canvas 60 FPS Fighting Edition & 3D Solar System Map**

*Pentastone: The Five Cosmic Stones* adalah game aksi-pertarungan & RPG kosmik berarsitektur **Hybrid Dual-Mode** yang dibangun di atas **Java 17** dan **Apache Maven** tanpa dependensi runtime eksternal. Satu domain OOP Java bertindak sebagai *Single Source of Truth* yang menggerakkan **Web Fighting Edition 2D/2.5D (60 FPS)** sekaligus **Classic Console Turn-Based RPG (`--console`)**.

---

## Dokumentasi Lengkap
- **[Game Design Document (GDD_PENTASTONE.md)](GDD_PENTASTONE.md)** — Konsep cerita, backstory 4 Hero, tabel stat, 4 kesulitan, 5 Cosmic Stones, 6 Planet/Realm, mekanik tempur & sinematik, serta analisis penerapan 5 pilar OOP.
- **[Dokumentasi UML (UML_DIAGRAM.md)](UML_DIAGRAM.md)** — Class Diagram lengkap (Java 17), Use Case Diagram, Sequence Diagram Web Fighting Mode, Campaign State Diagram, dan Combat State Machine (Mermaid.js).
- **[Panduan Instalasi & Troubleshooting (CARA_INSTALASI.md)](CARA_INSTALASI.md)** — Panduan langkah demi langkah setup awal, build, akses via HP dalam 1 Wi-Fi, kontrol bermain, dan solusi kendala umum.

---

## Fitur Unggulan Terbaru
- **4 Cosmic Guardians Playable:**
  1. **Aether Warrior** (`WARRIOR`) — Bruiser ber-HP tinggi (180 HP) dengan Ultimate *Aether Titan Cleave*.
  2. **Chrono Mage** (`MAGE`) — Penguasa sihir jarak jauh (38 ATK, 120 MP) dengan proyektil *Chrono Flare* (`L`) dan *Cosmic Meteor* (`I`, 60 MP).
  3. **Void Assassin** (`ASSASSIN`) — Petarung tercepat (22 SPD) dengan Ultimate *Void Ambush* (4 tebasan teleportasi beruntun).
  4. **Solar Paladin** (`PALADIN`) — Ksatria pertahanan tertinggi (22 DEF, 170 HP) dengan Ultimate *Solar Judgment* (bantingan *Fall Damage* 360).
- **6 Planet / Realm & Final Boss 2 Fase:**
  - Planet 1–5 (*Nebula of Destruction*, *Dimensional Rift*, *Mirage Citadel*, *Chronos Sanctuary*, *Sanctum of the Astral Mind*), masing-masing memiliki 2 gelombang Minion + 1 Guardian Boss + 1 Cosmic Stone dengan buff pasif unik.
  - Planet 6 (**The Singularity Throne**) terbuka setelah seluruh **5 Cosmic Stones** terkumpul untuk menghadapi Final Boss 2 fase **Oblivion Sovereign** (*Cosmic Enraged Phase* saat HP ≤ 50%).
- **Peta Tata Surya 3D Interaktif:** Dibangun dengan **Three.js (`0.188.0`) + model GLB (`pentastone_cosmic_orbits.glb`)** yang sudah *pre-bundled* lokal (bebas ketergantungan CDN internet).
- **Sistem Tempur & Sinematik 60 FPS:** Kombo 3-hit, *Cosmic Parry* (160ms), *Hit-Stop*, *Slow-Motion Ultimate 3-Beat*, *Dynamic Clamped 2D Camera*, *Dramatic Slow-Motion KO Sequence* dengan pantulan fisik, 6 animasi spawn elemen planet, serta 60 sprite strip musuh 60 FPS.
- **Cutscene Backstory & Mode Latihan (*Practice Mode*):** 3 adegan intro unik per Hero dilengkapi rekaman suara karakter (*Aether Warrior* & *Void Assassin*), Web Speech API (id-ID), dan Web Audio Mixer 4 saluran; plus Mode Latihan melawan *Training Dummy* (HP/MP auto-regen, potion tak terbatas).
- **Dual-Mode Input:** Keyboard Desktop (`WASD`, `Shift`, `J/K/L/I/U`, `1/2`) & Mobile Multi-Touch (*Virtual Joystick* + tombol aksi sirkular).
- **Teruji Otomatis:** **6 kelas JUnit 5 dengan 35 unit/integration tests** yang memverifikasi domain OOP, simulasi engine console, aset, dan endpoint HTTP server.

---

## Prasyarat Sistem
- **Java Development Kit (JDK) 17 atau lebih baru** (`java -version`)
- **Apache Maven 3.8+** (`mvn -version`)
- **Browser Web Modern** (Google Chrome, Microsoft Edge, Mozilla Firefox, atau Safari — Desktop maupun Mobile)
- **Node.js:** **TIDAK diperlukan** untuk menjalankan atau mem-build game. `package.json` hanya bersifat *opsional* bagi pengembang yang ingin mem-bundle ulang `planet_map_vendor.bundle.js` (sudah tersedia siap pakai di dalam repo).

---

## Quick Start (Instalasi & Menjalankan)

### 1. Ambil Source Code
```bash
git clone https://github.com/pandebagas2007-del/pentastone.git
cd pentastone
```
*(Atau ekstrak file ZIP proyek lalu buka terminal di dalam folder `pentastone` yang berisi `pom.xml`.)*

### 2. Build & Jalankan Unit Test (35 JUnit Tests)
```bash
mvn test package
```
> **Tips Windows / OneDrive:** Gunakan `mvn test package` (bukan `mvn clean`) agar tidak terkendala *file lock* pada folder `target/`.

### 3. Jalankan Game
- **Mode Default — Web Fighting Edition (`http://localhost:8080`):**
  ```bash
  java -jar target/pentastone-1.0.0.jar
  ```
  Browser akan terbuka otomatis ke `http://localhost:8080`. Jika tidak terbuka otomatis, buka URL tersebut secara manual di browser.

- **Menjalankan di Port Kustom (misalnya jika 8080 sudah dipakai):**
  ```bash
  java -jar target/pentastone-1.0.0.jar --port=9090
  ```
  Lalu buka `http://localhost:9090`.

- **Bermain dari HP (Satu Jaringan Wi-Fi):**
  1. Cek IP lokal laptop/PC (Windows: `ipconfig` → lihat *IPv4 Address*, contoh `192.168.1.15`).
  2. Buka `http://192.168.1.15:8080` di browser HP.
  3. Kontrol *Virtual Joystick* & tombol sentuh aktif otomatis (dapat juga di-toggle lewat tombol **Mode Touch**).

- **Mode Klasik — Console Turn-Based RPG:**
  ```bash
  java -jar target/pentastone-1.0.0.jar --console
  ```

---

## Struktur Proyek
```text
pentastone/
├── pom.xml                             # Konfigurasi Maven (Java 17, JUnit 5.10.2)
├── package.json                        # Opsional: bundler Three.js untuk peta 3D
├── README.md                           # Halaman utama proyek
├── GDD_PENTASTONE.md                   # Game Design Document lengkap
├── UML_DIAGRAM.md                      # 5 Diagram UML Mermaid.js
├── CARA_INSTALASI.md                   # Panduan setup awal & troubleshooting
└── src/
    ├── main/
    │   ├── java/com/pentastone/
    │   │   ├── Main.java               # Entry point (--port=, --console)
    │   │   ├── model/                  # Character, Hero, Enemy, HeroClass, CosmicStone,
    │   │   │                           # CosmicStoneType, Difficulty, Inventory, Item
    │   │   └── engine/                 # GameEngine, BattleEngine, RealmService,
    │   │                               # AssetLoader, WebServer
    │   └── resources/
    │       ├── images/                 # Background, planet, batu, hero atlas, 60 enemy strips
    │       └── web/                    # index.html, planet-map.html, css/, 19 modul js/,
    │                                   # models/ (.glb), videos/ (.mp4), audio/ (.mp3/.wav)
    └── test/java/com/pentastone/       # 6 kelas JUnit 5 (35 @Test)
```

---

## Ringkasan Kontrol Cepat (Web Mode)
| Tombol Desktop | Fungsi |
| :--- | :--- |
| `A` / `D` (`←` / `→`) | Bergerak kiri / kanan |
| `W` (`↑`) / `S` (`↓`) | Lompat / Jongkok |
| `Shift` atau `2x A/D` | Dash cepat |
| `J` / `K` / `L` | Light Attack (3-Hit Combo) / Heavy Attack / Special Ultimate |
| `I` | Cosmic Meteor (*khusus Chrono Mage*, 60 MP) |
| `U` | Block (tahan) / Cosmic Parry (tekan tepat 160ms sebelum terkena serangan) |
| `1` / `2` | HP Potion (+60 HP) / MP Potion (+40 MP, *khusus Mage*) |
| `M` / `H` | Mute/Unmute Audio / Sembunyikan bar kontrol di layar arena |

Untuk panduan instalasi lebih rinci serta solusi kendala umum, silakan baca **[CARA_INSTALASI.md](CARA_INSTALASI.md)**.
