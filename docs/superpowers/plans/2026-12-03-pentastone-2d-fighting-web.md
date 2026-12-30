# Pentastone: 2D/2.5D Fighting-Action Web & Java Expansion Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengembangkan **Pentastone: The Five Cosmic Stones** menjadi game fighting-action 2D/2.5D bergaya Tekken berbasis HTML5 Canvas responsif (Desktop Keyboard & Mobile Multi-Touch) yang disajikan oleh `HttpServer` bawaan JDK 17, sambil menyinkronkan seluruh aturan baru (4 kesulitan, motivasi Hero, Minion + 6 Planet, *Oblivion Sovereign* 2 fase) di model/engine Java agar `mvn test` tetap hijau.

**Architecture:**
- **Backend / Domain Java 17 (`src/main/java/com/pentastone/`)**: Memperluas `HeroClass`, `Enemy`, `RealmService`, dan menambah `Difficulty` serta `WebServer` (`com.sun.net.httpserver.HttpServer`) yang menyajikan aset statis (`src/main/resources/web/`, `src/main/resources/images/`) dan endpoint JSON `/api/config`.
- **Frontend HTML5 Canvas 60 FPS (`src/main/resources/web/`)**: Engine pertarungan real-time modular (input dual-mode, physics/hitbox/hurtbox, AI 4-tier kesulitan, renderer bergaya Tekken + peta tata surya melingkar + dialog motivasi).
- **Asset Strategy**: Menggunakan aset `.jpeg` yang ada sebagai aset utama dan menyiapkan slot path standar (`bg_realm_6.jpeg`, `planet_1..6.png`, sprite individual) dengan *fallback* prosedural Canvas yang terinspirasi dari lembar referensi `e2IS2JC_2O3oK1FJ.jpg`.

**Tech Stack:** Java 17, Apache Maven, JUnit 5.10.2, `com.sun.net.httpserver.HttpServer`, HTML5 Canvas, Vanilla ES6+ JS, CSS3 (Responsive + Touch).

## Global Constraints
- `mvn test` harus selalu hijau di setiap akhir milestone.
- Tidak menambah dependensi eksternal Maven (murni JDK 17 + JUnit 5).
- Kontrol Desktop: `W` (Lompat), `A`/`D` (Maju/Mundur), `S` (Jongkok/Guard), double-tap `A`/`D` atau `Shift` (Dash), `J` (Light), `K` (Heavy), `L` (Special Skill - MP), `U` (Block/Parry), `1`/`2` (Quick Potion).
- Kontrol Mobile: Virtual D-Pad/Joystick kiri bawah + tombol aksi sirkular kanan bawah (`>= 48px`), multi-touch responsif.
- 4 Mode Kesulitan: `EASY`, `MEDIUM`, `HARD`, `EXTREME`.
- 6 Planet: Planet 1–5 (2 stage Minion → Stage 3 `WARNING: GUARDIAN BOSS APPROACHING!` → Boss) + Planet 6 *The Singularity Throne* (terbuka setelah 5 batu terkumpul; Void Guard → Final Boss *Oblivion Sovereign* 2 fase).

---

### Milestone 1: Java Domain & Rules Expansion (TDD)

**Files:**
- Create: `src/main/java/com/pentastone/model/Difficulty.java`
- Modify: `src/main/java/com/pentastone/model/HeroClass.java`
- Modify: `src/main/java/com/pentastone/model/Enemy.java`
- Modify: `src/main/java/com/pentastone/engine/RealmService.java`
- Test: `src/test/java/com/pentastone/RealmServiceTest.java`, `src/test/java/com/pentastone/HeroTest.java`

- [ ] **Step 1:** Tambah unit test di `HeroTest` untuk memverifikasi 3 motivasi unik pada `HeroClass` (`WARRIOR`, `MAGE`, `ASSASSIN`), dan di `RealmServiceTest` untuk memverifikasi 4 `Difficulty`, 6 `Realm` (termasuk *The Singularity Throne* + *Oblivion Sovereign* sebagai final boss dengan 2 fase), daftar `minions` per planet, serta syarat buka Planet ke-6 (harus punya 5 batu).
- [ ] **Step 2:** Jalankan `mvn test` untuk memastikan test baru gagal (RED).
- [ ] **Step 3:** Implementasikan `Difficulty.java` (multiplier HP/ATK musuh, agresivitas AI, dan drop rate), tambahkan field `motivation` ke `HeroClass`, tambahkan dukungan `isFinalBoss` / `maxPhases` di `Enemy`, serta perluas `RealmService` untuk 6 planet + minion tiap planet + `canEnterRealm(int realmId, int collectedStonesCount)`.
- [ ] **Step 4:** Jalankan `mvn test` dan pastikan seluruh test hijau (GREEN).

---

### Milestone 2: JDK 17 Web Server & Config API

**Files:**
- Create: `src/main/java/com/pentastone/engine/WebServer.java`
- Modify: `src/main/java/com/pentastone/Main.java`
- Test: `src/test/java/com/pentastone/WebServerTest.java`

- [ ] **Step 1:** Tulis `WebServerTest` yang menyalakan `WebServer` di port acak (`0`) dan memverifikasi respons HTTP `200` untuk `/`, `/api/config` (berisi JSON heroes, difficulties, realms), dan `/images/bg_title.jpeg`, serta `404` untuk path tidak ada.
- [ ] **Step 2:** Jalankan `mvn test` untuk memverifikasi test gagal (RED).
- [ ] **Step 3:** Implementasikan `WebServer` menggunakan `com.sun.net.httpserver.HttpServer` (melayani `src/main/resources/web/` dan `/images/*` dari classpath, serta `/api/config` JSON dari model Java). Perbarui `Main.java` agar mendukung argumen `--web` (default menyalakan server web di port `8080`, dan `--console` untuk mode konsol klasik).
- [ ] **Step 4:** Jalankan `mvn test` dan pastikan seluruh test hijau (GREEN).

---

### Milestone 3: Responsive Web Shell, Solar System Map & Selection UI

**Files:**
- Create: `src/main/resources/web/index.html`
- Create: `src/main/resources/web/css/styles.css`
- Create: `src/main/resources/web/js/assets.js`
- Create: `src/main/resources/web/js/ui.js`

- [ ] **Step 1:** Buat `index.html` dan `styles.css` dengan layout responsif penuh untuk Desktop dan Mobile (viewport lock, `touch-action: none` pada area game, orientasi landscape/portrait adaptif).
- [ ] **Step 2:** Buat `assets.js` untuk memuat seluruh gambar utama (`bg_title.jpeg`, `bg_realm_1..5.jpeg`, `hero_*.jpeg`, `stone1..5.jpeg`) dan slot opsional (`bg_realm_6.jpeg`, `planet_1..6.png`, sprite individual) dengan *graceful fallback* tanpa error jika file opsional belum tersedia.
- [ ] **Step 3:** Buat `ui.js` untuk:
  - **Title Screen** (`bg_title.jpeg`).
  - **Difficulty & Hero Selection** (4 tingkat kesulitan + 3 Hero lengkap dengan **Motivasi** masing-masing).
  - **Solar System Map** melingkar interaktif: 5 planet berorbit melingkar + Planet ke-6 (*The Singularity Throne*) di pusat yang terkunci sampai 5 batu terkumpul (render planet beranimasi di Canvas + dukungan `planet_1..6.png`).
  - **Pre-Boss & Post-Boss Motivation Dialogue** dan banner `"WARNING: GUARDIAN BOSS APPROACHING!"`.

---

### Milestone 4: Tekken-Style 2D/2.5D Fighting Engine & Procedural Sprites

**Files:**
- Create: `src/main/resources/web/js/fighter.js`
- Create: `src/main/resources/web/js/combat.js`
- Create: `src/main/resources/web/js/ai.js`
- Create: `src/main/resources/web/js/renderer.js`

- [ ] **Step 1:** Implementasikan `fighter.js` (state machine: `idle`, `walk`, `jump`, `crouch`, `dash`, `light`, `heavy`, `special`, `block`, `parry`, `hitstun`, `knockdown`, `ko`; physics gravitasi, ground platform, serta pasif 5 Cosmic Stones).
- [ ] **Step 2:** Implementasikan `combat.js` (hitbox/hurtbox presisi, hit-stop frame freeze, screen shake, knockback, combo counter `X HITS!` & `COSMIC BREAK!`, yellow/red delayed damage bar, block/parry window, dan sistem fase 2 *Oblivion Sovereign* + *unblockable moves* di mode *Extreme*).
- [ ] **Step 3:** Implementasikan `ai.js` dengan 4 perilaku kesulitan (`EASY`, `MEDIUM`, `HARD`, `EXTREME`) untuk Minion dan Boss.
- [ ] **Step 4:** Implementasikan `renderer.js` untuk arena side-view 2D/2.5D, HUD atas ala Tekken, partikel serangan/batu kosmik, serta *procedural character & enemy renderer* yang mengacu pada palet dan siluet `e2IS2JC_2O3oK1FJ.jpg` (dengan dukungan otomatis jika sprite individual ditambahkan).

---

### Milestone 5: Dual-Mode Controls (Keyboard + Mobile Multi-Touch) & Verification

**Files:**
- Create: `src/main/resources/web/js/input.js`
- Create: `src/main/resources/web/js/main.js`

- [ ] **Step 1:** Implementasikan `input.js` untuk Desktop (`W/A/S/D`, double-tap `A/D` & `Shift` dash, `J/K/L/U`, `1/2`) dan Mobile Multi-Touch (Virtual D-Pad/Joystick kiri bawah, tombol sirkular `>= 48px` di kanan bawah untuk Light, Heavy, Special, Block, Dash, Potion).
- [ ] **Step 2:** Hubungkan seluruh siklus permainan di `main.js` (Title → Difficulty & Hero → Solar System Map → Stage 1 & 2 Minion → Stage 3 Boss → Planet 6 Void Guard → Oblivion Sovereign Fase 1 & 2 → Ending / Victory / Game Over).
- [ ] **Step 3:** Jalankan `mvn test` dan `mvn package` untuk memastikan seluruh unit test Java hijau dan JAR terbangun.
- [ ] **Step 4:** Jalankan `WebServer` dan verifikasi langsung di browser (Desktop & Mobile viewport) bahwa seluruh layar, peta tata surya, pertarungan, dan kontrol berfungsi tanpa error console.
