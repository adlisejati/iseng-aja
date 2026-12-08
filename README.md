# Daily Workspace

Aplikasi web pengelola kegiatan dan catatan harian bergaya **Notion Dark Mode** yang ringan, bersih, responsif untuk Android/mobile maupun Desktop, dapat di-install sebagai **PWA (Progressive Web App)**, dan dibangun murni tanpa framework maupun proses build.

**Live Demo:** https://daily-workspace-beige.vercel.app/ (Vercel) · https://adlisejati.github.io/iseng-aja/ (GitHub Pages)

## Fitur Utama

- **Notion App Shell**
  - Sidebar kiri (`240px`, dapat di-collapse/expand) berisi blok profil mini di kiri atas, pemicu pencarian cepat, navigasi halaman (`Daily Tasks`, `Catatan Kilat`, `Jadwal Kelas`, `Arsip Selesai`, `Profil`), bagian **Folders**, dan ringkasan progres mini.
  - Sticky topbar (`44px`) dengan breadcrumb halaman & folder aktif, indikator auto-save (`Menyimpan...` / `Tersimpan`), serta Theme Switcher, menu `Cover` (Cover Banner & Background Workspace), dan toggle `Full Width`.
  - Cover banner minimalis dengan **5 preset matte editorial** (`Graphite Grid`, `Slate Mist`, `Sage Dots`, `Terracotta Dune`, `Amber Linen`) atau gambar kustom unggahan lokal lengkap dengan posisi vertikal fokus (`Atas`, `Tengah`, `Bawah`), judul halaman *inline-editable*, dan blok **Page Properties** (`Tanggal`, `Progres`, `Prioritas`, `Status Hari Ini`).
- **Custom Workspace Folder (Multi-Folder / Space)**
  - Bagian `Folders` pada Sidebar kiri dengan tampilan default `Semua Folder`, folder bawaan `Umum` (menjaga kompatibilitas penuh data lama), dan tombol `+ Folder Baru` dengan form inline minimalis.
  - Setiap folder mendukung pilihan 6 ikon Lucide (`Folder`, `BookOpen`, `Briefcase`, `Code`, `Home`, `Layers`) dan 6 titik warna aksen matte atau **Custom Color Picker** (`<input type="color">` + kode Hex `#RRGGBB`).
  - Memilih folder menyaring `Daily Tasks`, `Catatan Kilat`, dan `Arsip Selesai` sesuai folder aktif, memperbarui header halaman & breadcrumb Topbar, serta otomatis memasukkan tugas/catatan baru ke folder aktif.
  - Menu opsi (`...`) pada item folder untuk **Ubah Nama / Ikon / Warna** secara inline atau **Hapus Folder** dengan konfirmasi inline (tugas di dalamnya otomatis dipindah ke `Umum` disertai Undo Toast 5 detik).
  - Pemilih folder terintegrasi di **Quick-Add Bar**, **Side Peek Drawer**, badge folder pada tampilan List/Board saat mode `Semua Folder`, serta daftar Folder di **Command Palette (`Ctrl + K`)**.
- **Custom Background & Cover Gambar**
  - Kontrol **Cover** di Topbar dan bagian `Tampilan` di halaman **Profil** menyediakan unggah gambar lokal (`<input type="file" accept="image/*">`) untuk **Cover Banner** (dengan kontrol posisi vertikal `Atas`, `Tengah`, `Bawah` dan `Reset Cover`) serta **Background Workspace** global.
  - Dilengkapi slider **Opasitas Overlay** (`55%–95%`, default `82%`) yang mengikuti warna dasar tema aktif (`Warm Dark`, `Midnight Slate`, `OLED Black`, `Warm Light`) serta tombol 1-klik `Hapus / Reset Background`.
  - Gambar yang diunggah dikompres otomatis menggunakan HTML5 `<canvas>` (lebar maksimal `1440px`, format WebP/JPEG kualitas `0.78`) sebelum disimpan ke `localStorage`, dilengkapi penanganan aman `QuotaExceededError`.
- **Sistem Tema, Aksen Bebas & Tint Sidebar**
  - **4 Tema:** `Warm Dark`, `Midnight Slate`, `OLED Black` (hitam pekat `#000000` dengan permukaan `#0A0A0A`/`#121212` dan border halus `#1F1F1F` yang nyaman di layar AMOLED), serta `Warm Light`, tersimpan di `localStorage` dan JSON backup.
  - **5 Preset Aksen + Custom Hex Color Picker:** Pilih dari 5 preset matte (`Ocean Blue`, `Sage Green`, `Warm Amber`, `Terracotta`, `Muted Violet`) ATAU bebas memilih warna lewat **Custom Color Picker** (`<input type="color">`) yang tersinkron dua arah dengan input kode Hex (`#RRGGBB`) dan tombol 1-klik `Reset Warna`. Warna kustom otomatis menghitung RGB dan luminansi relatif (`--accent-contrast` `#FFFFFF` atau `#191919`) agar teks tombol dan badge selalu terbaca tajam di semua tema.
  - **Tint Aksen Halus (Default Aktif):** `sidebarAccentTint` aktif secara bawaan (`true`) sejak awal masuk agar tampilan langsung memiliki nuansa warna aksen halus di seluruh 4 tema (~4–5% di sidebar, ~8–10% pada item navigasi aktif, serta ~3% pada kartu ringkasan header). Tetap dapat dimatikan/dinyalakan kapan saja via toggle `Tint Aksen Sidebar` di menu `Tampilan` Topbar atau `Profil` (serta menghormati preferensi tersimpan sebelumnya). Progress bar tetap otomatis berubah hijau lembut (`#2D9D78`) saat progres mencapai `100%`.
- **Jadwal Kelas (Class Schedule)**
  - Halaman khusus **`Jadwal Kelas`** (di bawah `Catatan Kilat` dan di Command Palette `Ctrl + K`) untuk mencatat mata kuliah/sesi belajar rutin lengkap dengan hari (`Sen`–`Min`), jam mulai & selesai (`HH:MM` + custom time popover & durasi cepat), ruang / tautan kelas online, pengajar, bobot SKS, label warna (6 preset matte + custom Hex), tautan folder, dan catatan.
  - **Desktop & Mobile Responsif:** Grid mingguan `Senin – Sabtu` (plus toggle `Tampilkan Minggu`) di desktop lengkap dengan ringkasan jumlah kelas & **Total SKS**, dan otomatis berubah menjadi **Tab Hari** (`Sen`–`Sab`, opsional `Min`) di mobile (`<= 768px`) yang default membuka hari ini.
  - **Deteksi Bentrok & Status Real-Time:** Mengurutkan jadwal otomatis berdasarkan jam mulai, menampilkan banner peringatan inline saat terjadi tumpang tindih jam di hari yang sama, menandai kelas yang sedang berlangsung (`Berlangsung`) maupun kelas terdekat berikutnya (`Mulai X mnt lagi`), serta menampilkan strip widget ringkas **"Jadwal Hari Ini"** di bagian atas `Daily Tasks` hanya saat hari ini memiliki kelas.
  - **Class Side Peek Drawer & Aksi Cepat:** Klik kartu kelas membuka Side Peek Drawer untuk mengedit, menghapus (dengan Undo Toast 5 detik), membuka/menyalin link ruang `https://`, atau langsung menekan **`+ Buat Tugas`** maupun **`+ Buat Catatan`** untuk mata kuliah tersebut.
- **Prioritas Hari Ini (Callout Block)**
  - Maksimal `3/3` prioritas utama dengan baris ghost `+ Tambah prioritas` atau sematkan (*pin*) langsung dari daftar kegiatan.
  - Status `isPriority` otomatis dilepas saat tugas dicentang selesai atau diubah ke `Done`, disertai toast peringatan jika mencoba menyematkan melebihi kuota `3/3` dari Side Peek Drawer.
- **Ringkasan Dashboard (Asymmetric Bento Grid)**
  - Tata letak **Asymmetric Bento Grid** dengan hairline border `1px`, sudut membulat konsisten, serta surface tint halus yang menyatu dengan warna aksen aktif di seluruh 4 tema (`Warm Dark`, `Midnight Slate`, `OLED Black`, `Warm Light`).
  - **Hero Progres & Sapaan Kontekstual:** SVG Circular Progress Ring animasi halus (`stroke-dashoffset`) persentase penyelesaian folder aktif, sapaan waktu perangkat (`Selamat pagi/siang/sore/malam` + nama profil), dan ringkasan 1 baris kontekstual (termasuk empty-state yang rapi).
  - **3 Kartu Metrik Interaktif (Click-to-Filter):** `Aktif` (klik untuk filter tugas aktif & scroll), `Terlambat` (klik untuk filter tugas terlambat dengan indikator visual saat > 0), dan `Waktu Fokus Hari Ini` (klik untuk langsung membuka Mode Fokus), dengan ikon Lucide `16px` di dalam badge matte semantik dan angka `tabular-nums`.
  - **Mini Bar Ritme 7 Hari Terakhir (`Sen`–`Min`):** 7 batang vertikal proporsional murni CSS dari riwayat `completedAt` tugas selesai/arsip dan `dailyFocusLog` menit fokus harian (tersimpan di `localStorage` & Export/Import JSON), lengkap dengan keterangan angka saat hover/fokus.
  - **Proporsi Status & Progres Kategori Interaktif:** Segmented pill bar dengan legend interaktif click-to-filter status (`Selesai`, `Sedang Dikerjakan`, `Belum Mulai`) dan grid kategori dengan progress bar tipis memakai `--cat-color` serta rasio `selesai / total` yang dapat diklik untuk langsung memfilter kategori.
  - **Mode Ringkas (`Ringkas` / `Perluas`):** Toggle di header dashboard (tersimpan di `localStorage`) yang menyusutkan dashboard menjadi 1 strip horizontal ramping berisi progres %, aktif, terlambat, dan menit fokus hari ini.
- **Mode Fokus & Pomodoro**
  - Tombol `Fokus` di Topbar dan aksi cepat `Mulai Fokus` pada baris List, kartu Board, serta Side Peek Drawer.
  - Tampilan fullscreen bebas distraksi yang mengikuti tema aktif, menampilkan tugas aktif lengkap dengan checklist sub-tasks dan tombol `Tandai Tugas Selesai`, atau pilihan cepat tugas lewat custom popover (`Mode Fokus Bebas` / tugas belum selesai).
  - Timer `JetBrains Mono` dengan preset `Fokus 25m`, `Deep Work 50m`, `Istirahat 5m`, serta input durasi custom (`1–120` menit), kontrol `Mulai`/`Jeda`/`Reset`, suara chime lembut murni Web Audio API, toggle opsional **Notifikasi Browser** (meminta izin hanya saat diaktifkan dan fallback ramah bila ditolak/tidak didukung), live `document.title`, mini-pill di Topbar saat diminimalkan, dan pencatatan waktu fokus harian (`focusStats` & `dailyFocusLog`) ke `localStorage` & JSON backup.
- **Tugas Berulang (Recurring Tasks):**
  - Mendukung pengulangan `Sekali`, `Harian`, `Mingguan`, dan `Bulanan` yang dapat diatur lewat **Quick-Add Bar** maupun **Side Peek Drawer** dengan badge `repeat` di tampilan List & Board.
  - Saat dicentang selesai, salinan selesai otomatis dicatat ke `Arsip Selesai` (agar progres harian tetap terhitung), sementara tugas aktif langsung dijadwalkan ulang ke tanggal berikutnya (`+1 hari` / `+7 hari` / `+1 bulan`) dengan status `To Do` & sub-tasks ter-reset, disertai Undo Toast 5 detik.
- **Kategori Kustom (Custom Categories):**
  - Tambah kategori baru (nama + 6 pilihan warna matte: `Biru`, `Hijau`, `Amber`, `Terakota`, `Ungu`, `Slate` atau **Custom Color Picker** `<input type="color">` + kode Hex `#RRGGBB`), ubah nama/warna, dan hapus kategori secara inline lewat bagian `Kategori Tugas` di halaman `Profil` maupun langsung dari popover `Filter` / `Kategori`.
  - Pengguna baru memulai dengan kategori dasar `Umum`, `Kerja`, dan `Pribadi` (sementara data/backup lama dengan `Kuliah`, `Coding`, `Harian` tetap kompatibel penuh). Menghapus kategori memindahkan tugas terkait secara aman ke kategori default yang tersedia disertai Undo Toast 5 detik.
- **Default Workspace Bersih, Quick-Add Bar Pintar & Aksi Cepat:**
  - Aplikasi terbuka bersih untuk pengguna baru (`tasks: []`, `quickNotes: []`, tanpa tugas/catatan contoh) dengan *empty-state* minimal dan ramah di `Daily Tasks` serta `Catatan Kilat` yang mengarahkan langsung ke Quick-Add Bar atau shortcut `N`.
  - Input tambah tugas cepat dengan chip 1-klik (`Hari Ini`, `Besok`, `Minggu Ini`, toggle `Prioritas`, pilihan kategori kustom dinamis, pemilih `Folder`, dan pemilih `Pengulangan`).
  - Tombol `Arsipkan Semua Selesai` pada toolbar List/Board serta tombol `Duplikat` di dalam Side Peek Drawer.
- **Database Daftar Kegiatan (3 Tampilan)**
  - **List View:** Baris rapat dengan drag handle 6 titik untuk mengubah urutan, checkbox, edit teks inline, due date, badge status & kategori berbasis custom popover menu, serta aksi saat hover.
  - **Board View (Kanban):** 3 kolom status (`To Do`, `In Progress`, `Done`) dengan drag-and-drop antar kolom yang otomatis memperbarui status dan progres. Di layar mobile (`<= 768px`), kolom mendukung *horizontal swipe* (`scroll-snap-type: x mandatory`, lebar `82vw`).
  - **Calendar View:** Grid bulanan 7 kolom (`Sen`–`Min`), navigasi bulan (`<`, `Hari Ini`, `>`), kartu tugas mini sesuai `dueDate` (mendukung drag-and-drop pindah tanggal), dan tombol `+` saat hover di tiap kotak tanggal. Di layar sempit mobile (`<= 640px`), grid 7 kolom tetap proporsional tanpa overflow dan ketuk kartu langsung membuka Side Peek Drawer.
  - **Empty State & Reset Filter:** Menampilkan keterangan filter aktif beserta tombol `Reset Filter` di tampilan List, Board, dan Calendar saat hasil filter atau pencarian kosong.
- **Side Peek Drawer (Detail Tugas & Sub-tasks)**
  - Tombol `Buka` saat hover pada baris List, kartu Board, dan item Calendar untuk membuka panel detail dari sisi kanan (`440px` di desktop, *full width* di mobile; tutup lewat klik backdrop atau tombol `Esc`).
  - Memuat judul tugas *inline-editable*, properti 2 kolom (`Status`, `Kategori`, `Tenggat`, toggle `Prioritas`), **Sub-tasks Checklist** (`+ Tambah sub-tugas`, centang selesai, hapus sub-tugas, progress bar mini, dan badge ringkas `x/y` di List & Board), serta **Catatan Tugas** *auto-resize* yang tersimpan otomatis per tugas.
- **Smart Sorting & Filter Tenggat**
  - Popover `Urutkan` di toolbar database (`Manual (Default)`, `Tenggat Terdekat`, `Prioritas Dulu`, `Terbaru`).
  - Chip filter cepat tenggat (`Semua`, `Hari Ini`, `Terlambat`) beserta indikator jumlah tugas terlambat berwarna merah redup yang dapat diklik untuk langsung memfilter tugas terlambat.
- **Custom Date Picker & Due Date**
  - Popover kalender kustom bergaya Notion tanpa `<input type="date">` bawaan browser, navigasi bulan berbahasa Indonesia, pintasan cepat (`Hari Ini`, `Besok`, `Hapus Tanggal`), dan penanda overdue merah redup (`#E06C75`).
- **Catatan Kilat (Multi-Kartu, Pin, Checklist Ringan & Ubah Jadi Tugas)**
  - Mendukung beberapa kartu catatan per folder dengan judul opsional, *auto-resize*, penghitung kata, dan *auto-save* ke `localStorage`.
  - Dilengkapi tombol **Pin Catatan** (catatan penting selalu menempel di urutan paling atas), **Checklist Ringan** inline di dalam kartu catatan, serta aksi **Jadi Tugas** untuk menyalin isi & checklist catatan langsung menjadi tugas baru di folder aktif.
  - Halaman `Arsip Selesai` untuk meninjau, mengembalikan, atau membersihkan tugas yang sudah selesai.
- **Halaman Profil, Backup Pintar (Merge/Replace), dan Undo Toast**
  - Blok profil di sidebar (avatar mini `24px` + nama) dan halaman `Profil` dengan avatar besar (`84px`), nama dan bio *inline-editable*, role/status (`Fokus`, `Santai`, `Sibuk`, `Offline`), lokasi/institusi, serta tautan GitHub, LinkedIn, dan Website (validasi `http://` / `https://`).
  - Foto profil otomatis di-*center crop* dan di-*resize* ke `256x256` JPEG lewat `<canvas>` sebelum disimpan, sehingga ringan di `localStorage`.
  - Ringkasan aktivitas (total tugas selesai, tugas aktif, rasio selesai, dan breakdown per kategori dinamis) dihitung otomatis dari data tugas.
  - **Backup/Restore JSON Pintar:** `Export Backup (.json)` menyimpan timestamp `lastBackupAt` beserta seluruh state (profil, folder & kategori beserta warna hex kustom, catatan terstruktur `quickNotes`, jadwal kelas `classSchedule`, tugas dengan `folderId`, `recurrence`, dan `completedAt`, filter status `statusFilter`, log fokus `focusStats` & `dailyFocusLog`, cover/background kustom, tema termasuk `oled-black`, toggle tint sidebar, dan aksen warna/custom hex), serta menampilkan pengingat halus jika belum pernah backup atau sudah lebih dari 7 hari. `Import Backup (.json)` tetap kompatibel mundur dengan backup v1–v7 dan menyediakan dua pilihan di panel konfirmasi inline: **Gabungkan Data (Merge)** berdasarkan `id`/tanggal atau **Timpa Semua Data**.
  - **Undo Toast:** Notifikasi toast minimalis di pojok kanan bawah (`#252525`, durasi 5 detik) untuk konfirmasi ekspor/impor, validasi tautan, serta tombol `Batalkan` (Undo) saat menghapus tugas atau membersihkan semua tugas selesai di `Arsip Selesai`.
- **Quick Find / Command Palette (`Ctrl + K`)**
  - Mencari tugas (termasuk catatan & sub-tugas), berpindah halaman/tampilan (`List`, `Board`, `Calendar`), mengganti tema (`Warm Dark`, `Midnight Slate`, `OLED Black`, `Warm Light`), mengubah preferensi tampilan termasuk `Tint Aksen Sidebar`, atau membuat tugas baru secara cepat melalui keyboard.
- **Responsif Mobile/Android & Dukungan PWA (Offline / Installable)**
  - **Installable PWA:** Dilengkapi `manifest.json` (`display: standalone`, tema `#191919`, ikon SVG/PNG adaptif `192px` & `512px`) dan Service Worker `sw.js` (`daily-workspace-v8`, strategi **Network-First dengan fallback cache**, `self.skipWaiting()`, `self.clients.claim()`, pembersihan cache versi lama, registrasi seluruh 8 modul `js/*.js?v=8`, serta parameter cache-busting `?v=8` untuk `style.css` dan `js/main.js`) agar dapat di-install ke Home Screen Android maupun Desktop, otomatis mendapat pembaruan terbaru, dan tetap berjalan saat offline.
  - **Android & Mobile UX:** Sidebar mobile (`<= 768px`) otomatis tertutup setelah memilih halaman navigasi, toolbar database rapi tanpa horizontal overflow, Kanban *horizontal swipe* dengan `scroll-snap`, Side Peek Drawer tampil full-screen (`100vw`, `100dvh`), popover/Date Picker otomatis bergeser agar tetap dalam batas viewport (`visualViewport`), custom scrollbar tipis mengikuti tema aktif, serta `font-size: 16px` pada input/textarea di layar `<= 640px` untuk mencegah *auto-zoom* browser mobile.

## Keyboard Shortcuts

| Shortcut | Fungsi |
| --- | --- |
| `N` | Fokus ke Quick-Add Bar untuk menambah tugas baru (otomatis diabaikan saat mengetik di input, textarea, atau teks yang sedang diedit) |
| `F` | Membuka atau meminimalkan Mode Fokus & Pomodoro |
| `1` / `2` / `3` | Berpindah cepat ke tampilan `List` / `Board` / `Calendar` |
| `?` | Membuka atau menutup modal daftar pintasan keyboard (juga tersedia di footer sidebar) |
| `Ctrl + K` / `Cmd + K` | Membuka atau menutup Quick Find / Command Palette |
| `Esc` | Menutup layer paling atas secara berurutan (Modal Pintasan / Command Palette -> Popover / Date Picker -> Mode Fokus / Side Peek Drawer -> Sidebar mobile -> Konfirmasi Import -> blur input aktif) |

## Struktur File

- `index.html` — Struktur semantic HTML5, metadata PWA (`manifest`, `theme-color`), aset berversi (`?v=8`), entry point `<script type="module" src="js/main.js?v=8">`, dan ikon SVG inline bergaya Lucide.
- `style.css` — Design system berbasis CSS Custom Properties (`:root`), tema `Warm Dark`, `Midnight Slate`, `OLED Black`, dan `Warm Light`, subtle accent tint adaptif, custom scrollbar bertema, layer custom background/cover, dan layout responsif desktop/mobile.
- `js/` — Arsitektur Vanilla ES Modules (8 modul) tanpa build tool/bundler:
  - `js/constants.js` — Konstanta default (4 tema termasuk `OLED Black`, aksen, cover, hari jadwal kelas, kategori dasar & 6 warna matte, opsi pengulangan, ikon folder, shortcut keyboard, schema version).
  - `js/utils.js` — Helper tanggal/waktu, parser & formatter jam `HH:MM`, pengulangan bulanan, konversi Hex/RGB & kalkulasi kontras luminansi relatif otomatis, pembuat elemen DOM aman (`createEl` via `textContent`), SVG Lucide helper, dan viewport clamping popover.
  - `js/state.js` — Manajemen state, migrasi & load/save `localStorage`, normalisasi data (termasuk `classSchedule`, `dailyFocusLog`, `completedAt`, custom hex, & kompatibilitas mundur v1–v7), kategori kustom, logika tugas berulang, undo stack, helper kompresi `<canvas>`, dan export/import backup JSON (Merge & Replace).
  - `js/folders.js` — Logika CRUD Custom Workspace Folder, penyaringan data per folder, dan pengelolaan Catatan Kilat (pin, checklist ringan, ubah jadi tugas).
  - `js/focus.js` — Logika Mode Fokus, Pomodoro timer, Web Audio API chime, notifikasi browser opt-in, dan pencatatan menit fokus harian.
  - `js/schedule.js` — Logika modular Jadwal Kelas (CRUD, auto-sort, deteksi bentrok jadwal, total SKS, status real-time 1-menit, widget `Jadwal Hari Ini`, Side Peek Drawer detail/form, custom time popover, dan aksi `+ Buat Tugas` / `+ Buat Catatan`).
  - `js/render.js` — Fungsi render seluruh UI (Sidebar, Dashboard Statistik, List, Board, Calendar, Catatan Kilat, Arsip, Profil, Custom Color Pickers, Side Peek Drawer, Command Palette, Modal Shortcut).
  - `js/main.js` — Entry point inisialisasi, event delegation global, keyboard shortcuts, dan registrasi Service Worker.
- `manifest.json` — Konfigurasi Web App Manifest untuk instalasi PWA di Android & Desktop.
- `sw.js` — Service Worker ringan (`daily-workspace-v8`, Network-First + cache fallback untuk seluruh aset & 8 modul ES) untuk dukungan offline.
- `icons/` — Ikon aplikasi PWA (`icon.svg`, `icon-192.png`, `icon-512.png`).
- `.nojekyll` — Penanda agar GitHub Pages menyajikan seluruh file statis langsung tanpa pemrosesan Jekyll.
- `PRD.md` — Dokumen spesifikasi produk dan batasan ruang lingkup.

## Data & Privasi

Seluruh data (profil, foto, tugas, sub-tasks, catatan, tema, dan aksen warna) hanya disimpan di `localStorage` browser Anda pada key `daily_workspace_notion_v2`. Tidak ada server maupun akun; gunakan fitur Export Backup di halaman `Profil` untuk memindahkan atau mengamankan data.

## Cara Menjalankan

1. **Langsung di Browser:** Buka `index.html` menggunakan browser modern (Chrome, Edge, Firefox, atau Safari).
2. **Melalui Server Lokal (Opsional):**
   ```bash
   python -m http.server 8765
   ```
   Lalu buka `http://localhost:8765` di browser.
3. **Vercel / GitHub Pages:** Dapat diakses langsung di https://daily-workspace-beige.vercel.app/ atau https://adlisejati.github.io/iseng-aja/ tanpa konfigurasi build tambahan.
