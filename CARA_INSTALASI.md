# PANDUAN INSTALASI & SETUP AWAL
## PENTASTONE: THE FIVE COSMIC STONES

Panduan ini disusun agar dosen, penguji, maupun pengguna dapat mengunduh, mem-build, menguji, dan langsung memainkan **Pentastone: The Five Cosmic Stones** pada komputer Windows, macOS, maupun Linux tanpa kendala.

---

## Langkah 1: Instalasi & Verifikasi Prasyarat

Proyek ini berjalan sepenuhnya menggunakan **Java 17** dan **Apache Maven** tanpa membutuhkan database eksternal maupun server pihak ketiga.

| Komponen | Versi Minimum | Status | Tautan Unduh |
| :--- | :--- | :---: | :--- |
| **Java Development Kit (JDK)** | Java 17 (LTS) atau lebih baru | **Wajib** | [Adoptium Temurin JDK 17](https://adoptium.net/) |
| **Apache Maven** | 3.8+ | **Wajib** | [Apache Maven Download](https://maven.apache.org/download.cgi) |
| **Browser Modern** | Chrome / Edge / Firefox / Safari | **Wajib** *(Web Mode)* | Browser bawaan OS |
| **Node.js** | 18+ | **Opsional** *(TIDAK wajib)* | Bundle Three.js (`planet_map_vendor.bundle.js`) sudah tersedia siap pakai di dalam proyek. |

### Verifikasi di Terminal / PowerShell
Buka Command Prompt / PowerShell / Terminal, lalu jalankan:
```powershell
java -version
mvn -version
```
Pastikan:
- `java -version` menampilkan versi **17** atau lebih tinggi (misalnya `openjdk version "17.x.x"` atau `java version "21.x.x"`).
- `mvn -version` menampilkan Apache Maven **3.8+** dan menggunakan **Java version 17+**.

---

## Langkah 2: Mendapatkan Source Code

Pilih salah satu dari dua cara berikut:

### Opsi A — Melalui Git Clone (Dari Repository GitHub)
```powershell
git clone https://github.com/pandebagas2007-del/pentastone.git
cd pentastone
```

### Opsi B — Melalui File ZIP Proyek (`2_pentastone_source_clean.zip`)
1. Ekstrak file `2_pentastone_source_clean.zip` ke folder lokal (disarankan di luar folder sinkronisasi OneDrive, misalnya `C:\Projects\pentastone`).
2. Buka PowerShell / Terminal dan masuk ke folder root proyek (folder yang memuat file `pom.xml`):
   ```powershell
   cd C:\Projects\pentastone
   ```
3. Pastikan file `pom.xml` dan folder `src/` terlihat saat menjalankan `dir` (Windows) atau `ls` (macOS/Linux).

---

## Langkah 3: Build Proyek & Menjalankan Unit Test (JUnit 5)

Jalankan perintah Maven berikut dari folder root proyek (`pentastone`):
```powershell
mvn test package
```

**Hasil yang diharapkan:**
- Kompilasi 15 file sumber Java 17 (`src/main/java/com/pentastone/...`) selesai tanpa error.
- Seluruh **6 kelas pengujian JUnit 5 (35 `@Test`)** berjalan dan lulus 100%:
  - `BattleEngineTest` (4 tests)
  - `GameEngineTest` (6 tests)
  - `HeroTest` (7 tests)
  - `InventoryTest` (3 tests)
  - `RealmServiceTest` (8 tests)
  - `WebServerTest` (7 tests)
- File executable JAR berhasil dibuat di `target/pentastone-1.0.0.jar`.

> **Catatan Praktis Windows / OneDrive:** Disarankan menggunakan `mvn test package` (tanpa `clean`). Di Windows atau folder yang disinkronkan OneDrive/antivirus, perintah `mvn clean` terkadang gagal menghapus folder `target/` yang sedang dikunci sementara oleh sistem.

---

## Langkah 4: Menjalankan Aplikasi

*Pentastone* mendukung **dua mode permainan** dari satu file JAR yang sama:

### 4.1 Mode Default — Web Fighting Edition (60 FPS + Peta Tata Surya 3D)
```powershell
java -jar target/pentastone-1.0.0.jar
```
- Server HTTP bawaan JDK 17 akan berjalan di **`http://localhost:8080`** dan secara otomatis membuka browser default Anda.
- Jika browser tidak terbuka otomatis, buka browser lalu kunjungi alamat: **`http://localhost:8080`**.
- Untuk menutup server dengan aman, klik tombol **KELUAR GAME** pada layar judul, atau tekan `Ctrl + C` pada terminal.

### 4.2 Menjalankan pada Port Kustom (`--port`)
Jika port `8080` sedang digunakan aplikasi lain, jalankan dengan argumen `--port=`:
```powershell
java -jar target/pentastone-1.0.0.jar --port=9090
```
Kemudian buka **`http://localhost:9090`** di browser.

### 4.3 Mengakses Game dari Smartphone (Satu Jaringan Wi-Fi)
1. Pastikan laptop/PC dan smartphone terhubung pada jaringan **Wi-Fi yang sama**.
2. Jalankan game di laptop/PC (`java -jar target/pentastone-1.0.0.jar`).
3. Cek alamat IP lokal laptop/PC:
   - **Windows:** Jalankan `ipconfig` di PowerShell/CMD → catat **IPv4 Address** pada adapter Wi-Fi (contoh: `192.168.1.20`).
   - **macOS/Linux:** Jalankan `ifconfig` atau `ip addr` → catat alamat IP lokal (contoh: `192.168.1.20`).
4. Di browser HP (Chrome/Safari), buka: **`http://192.168.1.20:8080`** (sesuaikan IP dan port).
5. Kontrol sentuh (*Virtual Joystick* & tombol aksi multi-touch) akan aktif otomatis di perangkat layar sentuh.

### 4.4 Mode Klasik — Console Turn-Based RPG (`--console`)
Untuk menguji mode terminal klasik berbasis teks (OOP turn-based RPG):
```powershell
java -jar target/pentastone-1.0.0.jar --console
```

---

## Langkah 5: Panduan Kontrol Bermain & Hard Refresh

### Kontrol Desktop (Keyboard)
| Tombol | Aksi |
| :--- | :--- |
| `A` / `D` atau `←` / `→` | Bergerak kiri / kanan |
| `W` atau `↑` | Lompat |
| `S` atau `↓` | Jongkok / Guard bawah |
| `Shift` atau ketuk ganda `A`/`D` | Dash cepat |
| `J` | Light Attack (tekan beruntun untuk **3-Hit Combo**) |
| `K` | Heavy Attack (serangan berat dengan knockback) |
| `L` | Special Skill / Ultimate (*Mage*: Bola Api 35 MP; *Warrior/Assassin/Paladin*: Cooldown 5 detik) |
| `I` | **Cosmic Meteor** (*khusus Chrono Mage*, 60 MP) |
| `U` | Tahan untuk **Block**; tekan tepat 160ms sebelum serangan musuh mendarat untuk **Cosmic Parry** |
| `1` / `2` | Gunakan **HP Potion** (+60 HP) / **MP Potion** (+40 MP, *khusus Mage*) |
| `M` | Mute / Unmute seluruh audio |
| `H` | Sembunyikan / tampilkan panduan kontrol di layar Battle Arena |
| `Space` / `Enter` | Lanjutkan dialog pada Cutscene Backstory |

### Kontrol Mobile (Multi-Touch)
- **Kiri Bawah (Virtual Joystick):** Geser kiri/kanan untuk berjalan, atas untuk lompat, bawah untuk jongkok.
- **Kanan Bawah (Tombol Aksi Sirkular):** `LIGHT`, `HEAVY`, `SKILL`, `BLOCK` (tahan), `DASH`, `HP` Potion (serta `MP` Potion dan `METEOR` khusus saat memainkan *Chrono Mage*).
- **Toggle Touch:** Tombol **Mode Touch / Touch Pad** di pojok atas memungkinkan pengguna desktop maupun tablet menyalakan atau mematikan kontrol sentuh kapan saja.

### Melakukan *Hard Refresh* Browser
Jika Anda baru saja mem-build ulang proyek dan tampilan browser masih menampilkan versi lama:
- **Windows / Linux:** Tekan **`Ctrl + Shift + R`** (atau `Ctrl + F5`).
- **macOS:** Tekan **`Cmd + Shift + R`**.

---

## Langkah 6: Troubleshooting (Solusi Masalah Umum)

### 1. Error `Gagal menjalankan WebServer di port 8080: Address already in use`
- **Penyebab:** Port `8080` sedang dipakai oleh server lokal lain (atau instance Pentastone sebelumnya masih aktif).
- **Solusi:** Jalankan dengan port lain:
  ```powershell
  java -jar target/pentastone-1.0.0.jar --port=9090
  ```
  *(Catatan: Jika port gagal di-bind, aplikasi juga otomatis menawarkan fallback ke mode konsol klasik.)*

### 2. Error `UnsupportedClassVersionError` atau Maven gagal kompilasi
- **Penyebab:** Versi Java di `PATH` atau `JAVA_HOME` masih di bawah Java 17 (misalnya Java 8 atau Java 11).
- **Solusi:**
  1. Instal JDK 17+ dan atur environment variable `JAVA_HOME` mengarah ke folder JDK 17.
  2. Verifikasi ulang bahwa `java -version` dan `mvn -version` keduanya melaporkan Java 17+.

### 3. Tampilan Web / Aset Tidak Terbaru di Browser
- **Penyebab:** Cache browser lama masih tersimpan.
- **Solusi:** Lakukan *Hard Refresh* (`Ctrl + Shift + R` di Windows/Linux atau `Cmd + Shift + R` di macOS), atau buka di jendela *Incognito / Private*.

### 4. HP Tidak Bisa Mengakses `http://<IP-LAPTOP>:8080` pada Wi-Fi yang Sama
- **Penyebab:** Windows Defender Firewall memblokir koneksi masuk (*inbound*) ke proses Java pada port `8080`, atau Wi-Fi publik mengaktifkan *AP/Client Isolation*.
- **Solusi:**
  1. Saat pop-up **Windows Security Alert** muncul pertama kali untuk Java, centang **Private networks** lalu klik **Allow access**.
  2. Atau izinkan port 8080 sementara melalui Windows Defender Firewall (*Inbound Rules* → *New Rule* → *Port TCP 8080* → *Allow*).
  3. Pastikan jaringan Wi-Fi bukan hotspot publik yang memblokir komunikasi antarperangkat (coba tethering hotspot HP).

### 5. Suara / Musik Tidak Langsung Berbunyi di Layar Judul
- **Penyebab:** Kebijakan *autoplay* browser modern memblokir audio sebelum ada interaksi pengguna pertama.
- **Solusi:** Klik area mana saja pada layar judul atau klik tombol **Audio** (pojok kanan atas) — sistem audio otomatis terbuka (*auto-unlock*). Pastikan status tidak sedang *Mute* (tekan `M`).

### 6. Error `mvn clean` gagal menghapus file di `target/` (Windows / OneDrive)
- **Penyebab:** File JAR/class sedang dikunci oleh Windows Explorer, IDE, atau sinkronisasi OneDrive.
- **Solusi:** Hentikan server Pentastone yang masih berjalan, lalu gunakan perintah **`mvn test package`** tanpa `clean`.
