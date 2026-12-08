# PRD — Daily Workspace (Notion Dark Mode)

## 1. Ringkasan Produk
- **Nama Project:** Daily Workspace (`iseng-aja`)
- **Tujuan:** Aplikasi web pengelola tugas dan catatan harian yang meniru estetika, kepadatan informasi, dan alur interaksi **Notion Dark Mode** secara ringan tanpa *bloat*.
- **Target Pengguna:** Pengguna tunggal (personal productivity) di browser desktop maupun mobile.
- **Tech Stack (Wajib):** Murni file statis (`index.html`, `style.css`, `sw.js`, serta modul Vanilla ES di `js/`: `constants.js`, `utils.js`, `state.js`, `folders.js`, `focus.js`, `render.js`, `main.js`) menggunakan Vanilla HTML5, CSS3, dan ES6+ JavaScript tanpa *build tool* atau *bundler*, ditambah aset PWA statis (`manifest.json`, `icons/`). Berjalan langsung via file statis atau GitHub Pages.

---

## 2. Ruang Lingkup Fitur (In-Scope)

### A. Notion App Shell
- **Sidebar Kiri (240px, collapsible):** Blok profil di kiri atas (avatar mini `24px` dengan fallback inisial + nama pengguna, dapat diklik membuka halaman `Profil`), pemicu pencarian (`Ctrl+K`), navigasi halaman (`Daily Tasks`, `Catatan Kilat`, `Arsip Selesai`), bagian **Folders** di bawah navigasi utama (`Semua Folder`, folder bawaan `Umum`, daftar folder kustom, dan tombol `+ Folder Baru` inline), item navigasi `Profil` di bagian bawah (di atas ringkasan progres), dan ringkasan progres mini.
- **Topbar Sticky (44px):** Toggle sidebar, breadcrumb halaman aktif (menampilkan titik warna & nama folder aktif bila folder spesifik dipilih), indikator status simpan (`Menyimpan...` / `Tersimpan`), serta toggle tampilan (`Fokus`, `Tema`, `Cover`, dan `Full Width`). Kontrol `Cover` membuka popover pengaturan Cover Banner dan Custom Background Workspace.
- **Page Header:** Cover banner minimalis (5 preset matte editorial non-neon atau gambar kustom unggahan pengguna dengan posisi vertikal `Atas`/`Tengah`/`Bawah`), ikon halaman SVG (menyesuaikan ikon folder aktif saat folder spesifik dipilih), judul halaman *inline-editable*, indikator folder aktif, dan blok **Page Properties** (Tanggal fokus yang dapat diklik lewat Custom Date Picker, Progres bar tipis + angka, Kuota Prioritas `x/3`, Status Hari Ini).

### B. Prioritas Hari Ini (Callout Block)
- Maksimal **3 item** prioritas aktif dalam satu waktu.
- Dapat diisi langsung melalui baris ghost `+ Tambah prioritas` atau disematkan (*pin*) dari Daftar Kegiatan.
- Jika kuota mencapai `3/3`, input tambah baru dan tombol pin otomatis nonaktif dengan keterangan singkat.

### C. Database Daftar Kegiatan (Triple View)
- **List View:** Baris rapat (`~36px`), drag handle 6 titik (`⋮⋮`) saat hover, checkbox kotak, teks tugas *inline-editable*, due date (`dueDate`, opsional) yang dapat diklik, badge pengulangan (`repeat`) untuk tugas berulang, badge status & pill kategori kustom dengan *custom popover menu*, serta tombol aksi saat hover.
- **Board View (Kanban):** 3 kolom tetap (`To Do`, `In Progress`, `Done`) dengan *drag-and-drop* antar kolom yang otomatis menyinkronkan status dan checkbox, lengkap dengan indikator due date dan badge pengulangan (`repeat`).
- **Calendar View (Bulanan):** Grid bulanan 7 kolom (`Sen`–`Min`) dengan border tipis `1px solid #2F2F2F`, navigasi bulan (`<`, `>`), tombol `Hari Ini`, kartu tugas mini pada kotak tanggal sesuai `dueDate` (dapat dicentang & diedit inline), serta tombol `+` saat hover di pojok setiap kotak tanggal untuk langsung menambah tugas pada tanggal tersebut.
- **Tugas Berulang (Recurring Tasks):** Properti opsional `recurrence` pada tugas (`none` Sekali, `daily` Harian, `weekly` Mingguan, `monthly` Bulanan). Saat tugas berulang dicentang selesai atau diubah ke `Done`, salinan selesainya dicatat sebagai arsip di `Arsip Selesai` (agar progres hari ini tetap terhitung), sedangkan tugas aktif otomatis dijadwalkan ulang ke tenggat berikutnya (`+1 hari` / `+7 hari` / `+1 bulan`) dengan status kembali `todo` dan sub-tasks ter-reset, disertai **Undo Toast 5 detik**.
- **Custom Date Picker Popover:** Menggantikan `<input type="date">` bawaan browser; bergaya popover gelap Notion (`#202020`, border `#2F2F2F`) dengan navigasi bulan/tahun berbahasa Indonesia, indikator hari ini, highlight tanggal terpilih (`#2383E2`), dan pintasan cepat (`Hari Ini`, `Besok`, `Hapus Tanggal`). Tugas yang melewati hari ini dan belum selesai menampilkan teks tanggal berwarna merah redup Notion (`#E06C75`).
- **Toolbar Database:** Switcher view (`List` / `Board` / `Calendar`), filter kategori dinamis (mendukung kategori kustom + form inline `+ Kategori Baru` cepat), popover `Urutkan`, chip filter tenggat (`Semua`, `Hari Ini`, `Terlambat`), indikator tugas terlambat, pencarian inline, dan tombol biru ramping `New` (tinggi `28px`) ditambah baris ghost `+ New task`.

### D. Catatan Kilat & Utilitas
- **Catatan Kilat (Upgraded Multi-Note Cards):** Mendukung beberapa kartu catatan (`quickNotes`) per folder dengan judul opsional, editor dokumen *auto-resize* & *auto-save*, tombol **Pin Catatan** (catatan tersemat selalu tampil paling atas), **Checklist Ringan** inline di dalam setiap kartu catatan (tambah, centang, hapus item), dan aksi **"Ubah Jadi Tugas"** untuk menyalin judul/isi/checklist catatan menjadi tugas baru pada folder aktif lengkap dengan toast konfirmasi. Pada halaman `Daily Tasks`, tersedia editor catatan cepat yang terhubung dengan catatan utama folder terpilih beserta kontrol Pin, Checklist Ringan, dan Ubah Jadi Tugas.
- **Command Palette (`Ctrl+K`):** Modal pencarian cepat untuk mencari tugas, berpindah folder, berpindah halaman/view (`List`, `Board`, `Calendar`), mengganti tema, atau membuat tugas baru.
- **Starter Data & Onboarding Bersih:** Pada kunjungan pertama (`localStorage` kosong), isi otomatis 3 tugas contoh lintas status dan 1 catatan ringkas agar workspace langsung tampak hidup. Tampilkan banner tipis 1-klik **"Mulai Bersih (Hapus Data Contoh)"** di atas halaman `Daily Tasks` selama data contoh masih ada (dapat membersihkan semua data contoh disertai Undo Toast 5 detik atau ditutup permanen).

### E. Halaman Profil Pengguna, Backup Data (JSON), dan Undo Toast
- **Navigasi Profil:** Blok kiri atas sidebar menampilkan avatar mini (`24px`, radius `6px`; fallback inisial nama) dan nama pengguna; klik membuka halaman `Profil`. Item `Profil` juga tersedia di bawah sidebar.
- **Header Profil:** Avatar besar (`84px`) dengan overlay hover `Ganti Foto` (unggah gambar lokal) dan `Hapus Foto`. Nama dan bio singkat *inline-editable* tanpa border kasar.
- **Pemrosesan Foto (Wajib):** Gambar lokal otomatis di-*center crop* persegi dan di-*resize* ke `256x256px` (JPEG quality `0.8`) lewat `<canvas>` sebelum disimpan sebagai DataURL di `localStorage`, agar ringan dan tidak memicu `QuotaExceededError`. Gagal simpan ditangani dengan toast error tanpa merusak data lama.
- **Properti Profil (2 kolom khas Notion):** `Role/Status` (custom popover pill: `Fokus`, `Santai`, `Sibuk`, `Offline`), `Lokasi/Institusi` (opsional), dan Tautan Sosial (`GitHub`, `LinkedIn`, `Website`) yang dapat diedit dan dibuka di tab baru (`rel="noopener noreferrer"`). Validasi hanya mengizinkan protokol `https://` atau `http://`.
- **Ringkasan Aktivitas (Read-only):** 3 blok stat datar (`#202020`, border `1px solid #2F2F2F`, `JetBrains Mono` tabular-nums): Total Tugas Selesai, Tugas Aktif, Rasio Selesai (%), ditambah breakdown jumlah tugas per kategori dinamis berupa bar tipis minimalis.
- **Kategori Kustom (Custom Categories):** Bagian `Kategori Tugas` di halaman `Profil` (serta pemicu cepat di popover Kategori & Filter) untuk menambah kategori baru (nama + pilihan 6 warna matte: `Biru`, `Hijau`, `Amber`, `Terakota`, `Ungu`, `Slate`), mengubah nama/warna, dan menghapus kategori secara inline (tugas yang memakai kategori terhapus otomatis dipindah ke kategori default `Umum` atau kategori pertama yang tersedia, disertai Undo Toast 5 detik). Kategori bawaan (`Kuliah`, `Coding`, `Harian`) tersedia secara default agar kompatibel penuh dengan data lama.
- **Pengaturan Data & Backup Pintar:** Tombol `Export Backup (.json)` mengunduh seluruh state (profil, folder, kategori, catatan terstruktur `quickNotes`, tugas dengan `folderId` & `recurrence`, preferensi tema/aksen, serta custom cover/background) dan menyimpan timestamp `lastBackupAt`. Halaman `Profil` menampilkan pengingat halus bergaya Notion jika pengguna belum pernah backup atau `lastBackupAt` sudah lebih dari 7 hari. Tombol `Import Backup (.json)` memvalidasi struktur file (tetap kompatibel mundur dengan v1/v2/v3) dan menyediakan dua aksi di panel konfirmasi inline: **"Gabungkan Data (Merge)"** (menggabungkan tugas, catatan, folder, dan kategori berdasarkan `id` tanpa menghapus data lokal yang belum ada di file) dan **"Timpa Semua Data"** (replace penuh).
- **Tampilan (Profil):** Bagian `Tampilan` di halaman Profil untuk memilih tema, aksen warna, **Cover Banner** (5 preset matte + unggah gambar lokal + posisi vertikal `Atas`/`Tengah`/`Bawah` + reset), serta **Background Workspace** (unggah gambar lokal + slider opasitas overlay `55%–95%`, default `82%` + tombol 1-klik `Hapus / Reset Background`), tersinkron penuh dengan kontrol Topbar.
- **Undo Toast & Notifikasi:** Toast notifikasi minimalis di pojok kanan bawah (`#252525`, border `1px solid #2F2F2F`, durasi `5 detik`) untuk konfirmasi ekspor/impor backup, pembaruan profil/validasi tautan, serta tombol `Batalkan` (Undo) setiap kali pengguna menghapus tugas/kategori/folder/catatan, menjadwalkan ulang tugas berulang, menghapus data contoh, atau membersihkan tugas selesai di `Arsip Selesai`.

### F. Side Peek Drawer (Detail Tugas & Sub-tasks)
- **Pemicu:** Tombol `Buka` (ikon panel kanan Lucide) yang muncul saat hover pada baris List, kartu Board, dan item Calendar.
- **Panel:** Drawer mengambang dari sisi kanan (lebar `440px` di desktop, *full width* di mobile) dengan backdrop tipis; tertutup lewat klik backdrop, tombol tutup, atau `Esc`.
- **Isi Drawer:** Judul tugas *inline-editable*; properti 2 kolom khas Notion (`Status`, `Kategori`, `Folder` via custom popover pemilih folder, `Tenggat` via Custom Date Picker, `Pengulangan` via custom popover `Sekali`/`Harian`/`Mingguan`/`Bulanan`, toggle `Prioritas Hari Ini` yang tetap menghormati kuota `3/3`).
- **Sub-tasks Checklist:** Baris ghost `+ Tambah sub-tugas`, centang selesai, hapus sub-tugas, dan progress bar mini. Tugas yang memiliki sub-tasks menampilkan badge ringkas (misal `2/4`) di baris List dan kartu Board.
- **Catatan Detail Tugas:** Textarea *auto-resize* yang tersimpan otomatis per tugas (`notes` \& `subtasks` di dalam objek task; data lama tanpa field ini tetap kompatibel).

### G. Sistem Tema & Aksen Warna
- **Theme Switcher:** Akses cepat di Topbar dan halaman Profil, tersimpan di `localStorage`:
  - `Warm Dark` (canvas `#191919`, surface `#202020`, elevated `#272727`, border `#303030`).
  - `Midnight Slate` (canvas `#12151C`, surface `#181C25`, elevated `#202633`, border `#2A3242`).
  - `Warm Light` (canvas `#FFFFFF`, surface `#F7F6F3`, elevated `#EFECE6`, border `#E5E2DC`, teks `#37352F`).
- **Accent Color (5 pilihan):** Ocean Blue `#2383E2`, Sage Green `#2D9D78`, Warm Amber `#D97706`, Terracotta `#D95D5D`, Muted Violet `#8B6CE8`; diterapkan lewat CSS custom property `--accent` dan `--accent-soft`.
- **Visual Depth:** Hierarki elevasi jelas (canvas < sidebar/surface < callout < popover/drawer) dengan border halus, *subtle surface tint*, dan kontras teks yang lebih tajam; pill Kategori \& Status memakai dot indikator `6px` dengan tint lembut yang terbaca di mode gelap maupun terang; progress bar berubah hijau lembut `#2D9D78` saat mencapai `100%`.
- **Cover Banner:** 5 preset matte editorial berbasis pola lembut non-neon (Graphite Grid, Slate Mist, Sage Dots, Terracotta Dune, Amber Linen) yang menyesuaikan tema aktif.

### H. Smart Sorting & Filter Tenggat
- **Popover `Urutkan`** di toolbar database (di sebelah Filter Kategori): `Manual (Default)`, `Tenggat Terdekat`, `Prioritas Dulu`, `Terbaru`. Drag-reorder List hanya aktif pada mode `Manual`.
- **Chip filter tenggat cepat:** `Semua`, `Hari Ini`, `Terlambat` (dengan jumlah tugas).
- **Indikator terlambat:** Jumlah tugas yang melewati hari ini dan belum selesai ditampilkan dengan warna merah redup; klik untuk langsung memfilter tugas terlambat.
- **Theme, Aksen, Mode Fokus & Statistik:** Tema, aksen, mode urut, filter tenggat, catatan, sub-tasks, statistik fokus harian (`focusStats`), status lipat panel statistik (`statsCollapsed`), status bunyi fokus (`focusSoundEnabled`), dan flag arsip tugas (`archived`) ikut ter-backup lewat Export/Import JSON.

### I. Mode Fokus (Focus Mode & Pomodoro)
- **Pemicu:** Tombol `Fokus` di Topbar dan tombol aksi cepat `Mulai Fokus` (ikon play/target) pada baris List, kartu Board, Priority row, serta Side Peek Drawer.
- **Tampilan Bebas Distraksi:** Overlay fullscreen bersih sesuai tema aktif (`Warm Dark`, `Midnight Slate`, `Warm Light`).
- **Panel Tugas Aktif:** Menampilkan tugas yang dipilih beserta checklist sub-tasks-nya (dapat dicentang langsung di Mode Fokus) dan tombol `Tandai Tugas Selesai`, serta custom Notion popover pemilih tugas untuk mengganti tugas aktif ke tugas belum selesai atau beralih ke `Mode Fokus Bebas` (tanpa `<select>` bawaan browser).
- **Timer Pomodoro:** Angka besar `JetBrains Mono` dengan preset `Fokus 25m`, `Deep Work 50m`, `Istirahat 5m`, serta input durasi custom (`1–120` menit).
- **Kontrol, Audio & Notifikasi Browser:** Tombol `Mulai`/`Jeda`, `Reset`, toggle bunyi notifikasi (chime lembut murni Web Audio API saat sesi selesai), serta toggle opsional **Notifikasi Browser** (`Notification.requestPermission()` hanya diminta saat pengguna mengaktifkan toggle secara eksplisit; menampilkan notifikasi sistem saat sesi selesai bersamaan dengan chime, atau fallback ramah jika izin ditolak / browser tidak mendukung).
- **Live Title & Mini-Pill:** Memperbarui `document.title` secara langsung saat timer berjalan (mis. `24:59 • Fokus — Daily Workspace`), dan menampilkan mini-pill timer di Topbar saat Mode Fokus diminimalkan.
- **Persistensi Statistik Fokus:** Total menit dan jumlah sesi fokus per tanggal (`YYYY-MM-DD`) tersimpan di `localStorage` (`focusStats`) dan ikut dalam Export/Import Backup JSON.

### J. Ringkasan Statistik di Dashboard
- **Panel Lipat Minimalis:** Panel bergaya Notion Callout/Grid di halaman `Daily Tasks` tepat di atas area database `Daftar Kegiatan`, dapat dilipat/dibuka lewat toggle dan state lipatnya (`statsCollapsed`) tersimpan di `localStorage`.
- **4 Kartu Metrik (`JetBrains Mono`):**
  1. `Selesai` (jumlah tugas selesai & persentase penyelesaian).
  2. `Belum Selesai` (jumlah tugas aktif dengan rincian `To Do` + `In Progress`).
  3. `Terlambat` (berwarna `--danger-text` saat > 0, dapat diklik untuk langsung memfilter tugas terlambat).
  4. `Waktu Fokus Hari Ini` (total menit fokus & jumlah sesi hari ini).
- **Visualisasi Murni CSS:** Bar progres tersegmentasi (*stacked bar*) untuk proporsi status (`Selesai`, `Sedang Dikerjakan`, `Belum Mulai`) dan ringkasan jumlah tugas selesai vs belum selesai per kategori (`Kuliah`, `Coding`, `Harian`), responsif di Mobile (`390px`) maupun Desktop (`1280px`).

### K. Fitur Kemudahan Pakai (Quality of Life)
- **Quick-Add Bar Pintar:** Input tambah tugas cepat di atas database yang saat difokuskan memunculkan baris chip 1-klik (`Hari Ini`, `Besok`, `Minggu Ini`, toggle `Prioritas`, pilihan kategori kustom dinamis, pemilih `Folder`, dan pemilih `Pengulangan` berbasis custom popover) sehingga tugas lengkap dapat dibuat langsung tanpa membuka drawer atau date picker.
- **Keyboard Shortcuts:** `N` (fokus input Quick-Add tugas baru), `F` (buka/minimalkan Mode Fokus), `1`/`2`/`3` (pindah view `List`/`Board`/`Calendar`), `?` (buka/tutup modal daftar pintasan keyboard minimalis, lengkap dengan pemicu `?` di footer sidebar). Seluruh shortcut otomatis nonaktif saat kursor berada di dalam `<input>`, `<textarea>`, atau elemen `contenteditable`.
- **Aksi Cepat Tambahan:** Tombol `Arsipkan Semua Selesai` di toolbar List/Board (muncul jika ada tugas selesai yang belum diarsipkan, lengkap dengan Undo Toast 5 detik) dan tombol `Duplikat Tugas` di dalam Side Peek Drawer.
- **Konsistensi Tombol `Esc`:** Menutup layer dari atas ke bawah secara berurutan (`Modal Shortcut / Command Palette -> Popover -> Mode Fokus / Side Peek Drawer -> Mobile Sidebar -> Konfirmasi Import -> blur input aktif`).

### L. Responsif Mobile/Android & PWA
- **Installable PWA:** Menggunakan `manifest.json` dan Service Worker `sw.js` dengan versi cache `daily-workspace-v5` (strategi Network-First dengan fallback cache, `self.skipWaiting()`, `self.clients.claim()`, dan pembersihan seluruh cache versi lama saat aktivasi) serta parameter cache-busting `?v=5` pada aset inti (`style.css?v=5`, `js/main.js?v=5`) dan registrasi seluruh modul `js/*.js` di `CORE_ASSETS` agar pengguna desktop dan mobile Android mendapat pembaruan terbaru secara otomatis dan tetap dapat menggunakan aplikasi saat offline.

### M. Custom Workspace Folder (Multi-Folder / Space)
- **Navigasi Sidebar:** Bagian `Folders` pada Sidebar kiri di bawah navigasi utama, dilengkapi tombol `+ Folder Baru` dengan form input inline minimalis (tanpa modal `prompt`).
- **Struktur Folder:** Setiap folder memiliki `id`, `name` (maks 32 karakter), pilihan ikon Lucide terbatas (`Folder`, `BookOpen`, `Briefcase`, `Code`, `Home`, `Layers` — SVG `16px`, `stroke-width: 1.75`), dan titik warna aksen lembut matte (`slate`, `ocean`, `sage`, `amber`, `terracotta`, `violet`).
- **Default & Kompatibilitas:** Menyediakan tampilan default `Semua Folder` (menampilkan seluruh tugas & catatan) serta folder bawaan `Umum` (`id: "umum"`) yang tidak dapat dihapus agar seluruh data `localStorage` dan backup JSON lama tetap 100% kompatibel (otomatis dipetakan ke `Umum`).
- **Penyaringan & Otomasi:** Memilih folder di sidebar menyaring `Daily Tasks` dan `Catatan Kilat` sesuai folder aktif, menampilkan nama folder di header halaman dan breadcrumb Topbar, serta otomatis memasukkan tugas/catatan baru ke `folderId` aktif.
- **Pengelolaan Inline & Aman:** Menu opsi (`...`) pada item folder membuka mode **Ubah Nama / Ikon / Warna** secara inline atau **Hapus Folder** dengan konfirmasi inline. Jika dihapus, tugas di dalamnya otomatis dipindahkan ke folder `Umum` (dan catatan non-kosong digabungkan aman ke `Umum`) disertai **Undo Toast 5 detik** untuk membatalkan penghapusan secara penuh.
- **Integrasi Lintas Fitur:** Pemilih folder tersedia di Quick-Add Bar, Side Peek Drawer, badge folder pada List/Board saat mode `Semua Folder`, dan daftar Folder di Command Palette (`Ctrl+K`) untuk lompat cepat.

### N. Custom Background & Cover Input Gambar
- **Custom Cover Banner:** Pengguna dapat memilih 5 matte cover bawaan ATAU mengunggah gambar lokal dari perangkat (`<input type="file" accept="image/*">`), mengatur posisi vertikal fokus gambar (`Atas`, `Tengah`, `Bawah`), serta mereset ke preset bawaan lewat kontrol `Cover` di Topbar maupun `Profil -> Tampilan`.
- **Custom Background Workspace:** Pengguna dapat mengunggah gambar kustom sebagai latar belakang global area utama aplikasi (atau menonaktifkannya kembali ke warna solid tema aktif dengan tombol 1-klik `Hapus / Reset Background`), dilengkapi slider **Opasitas Overlay** (`55%–95%`, default `82%`) yang mengikuti warna dasar `--bg-main` tema aktif (`Warm Dark`, `Midnight Slate`, `Warm Light`) tanpa heavy glassmorphism agar teks dan kartu tetap tajam.
- **Optimasi & Keamanan Memori:** Gambar yang diunggah dikompres otomatis melalui HTML5 `<canvas>` (lebar maksimal `1440px`, format WebP/JPEG kualitas `0.78`) sebelum disimpan ke `localStorage`. Kegagalan penyimpanan (`QuotaExceededError`) ditangani dengan rollback aman dan toast peringatan ramah. Data pengaturan cover/background ikut tersimpan di Export/Import Backup JSON.

---

## 3. Batasan Ketat / Di Luar Ruang Lingkup (Out-of-Scope)
Agen **DILARANG** menambahkan atau merancang fitur di luar batasan berikut agar aplikasi tetap fokus, ringan, dan tidak berantakan:

1. **Tanpa Backend & Autentikasi:** Tidak ada server API, database eksternal, halaman login/register, sinkronisasi cloud, atau multi-user. Profil bersifat lokal sepenuhnya (bukan akun); foto tidak diunggah ke server mana pun dan backup dilakukan manual lewat file JSON.
2. **Tanpa Framework & Bundler:** Dilarang menggunakan React, Vue, Tailwind CSS, Bootstrap, Vite, npm packages, atau library eksternal selain Google Fonts (`Inter` & `JetBrains Mono`).
3. **Tanpa Full Notion Block Engine:** Dilarang membuat *rich-text WYSIWYG editor* kompleks, menu slash command (`/table`, `/embed`, `/code`), nested sub-pages tak terbatas, atau relasi antar database.
4. **Tanpa Fitur Tambahan di Luar Permintaan:** Mode Fokus / Pomodoro timer (chime Web Audio API + toggle opt-in Browser `Notification` API tanpa server push) dan Ringkasan Statistik murni CSS pada Dashboard termasuk dalam cakupan resmi. Tetap dilarang menambahkan library chart eksternal, sistem gamifikasi/XP, server push notifications, atau fitur ekspor PDF/CSV kecuali diminta secara eksplisit di iterasi berikutnya.
5. **Tanpa Form CRUD Kasar:** Dilarang memunculkan `<select>` dan `<input type="date">` bawaan browser, kotak form input bertumpuk di setiap bagian, atau modal `window.alert()` / `window.prompt()` / `window.confirm()`.

---

## 4. Batasan Desain & Standar Teknis (Anti-AI Slop)

### Design Tokens (Wajib via `:root`)
- **Tema via `:root[data-theme]`:** `warm-dark` (default), `midnight-slate`, `warm-light` — seluruh warna permukaan, border, teks, overlay, dan shadow wajib berupa token (`--bg-main`, `--bg-surface`, `--bg-elevated`, `--bg-popover`, `--border-color`, `--text-primary`, dst.), tanpa warna hard-coded di komponen.
- **Teks (Warm Dark):** Utama `#EFEFED`, Body `#D7D6D3`, Sekunder `#9B9A97`, Overdue `#E06C75`.
- **Aksen via `:root[data-accent]`:** `--accent` (default Ocean Blue `#2383E2`), `--accent-hover`, `--accent-soft` (tint transparan).
- **Muted Category Pills (6 Pilihan Warna Matte):** Warna `ocean` (biru), `sage` (hijau), `amber` (amber), `terracotta` (merah bata), `violet` (ungu redup), dan `slate` (abu-abu lembut) — teks per tema, background berupa tint `color-mix` dari warna teks, dengan dot `6px`. Kategori bawaan (`Kuliah` -> `ocean`, `Coding` -> `sage`, `Harian` -> `amber`) memakai token warna yang sama agar konsisten dengan kategori kustom.
- **Larangan Visual:** Dilarang hitam pekat (`#000000`), gradasi neon, glassmorphism (`backdrop-filter: blur` berlebihan), drop-shadow tebal, nested cards, teks motivasi klise, dan **dilarang emoji di seluruh UI** (wajib SVG inline bergaya Lucide `16px`, `stroke-width: 1.75`).

### Kualitas Kode & Skema Data
- Gunakan semantic HTML5, skala spasi kelipatan `4px`, dan angka `font-variant-numeric: tabular-nums`.
- Gunakan *event delegation* tanpa inline `onclick` di HTML, serta gunakan `textContent` (bukan `innerHTML`) untuk seluruh input pengguna demi mencegah XSS.
- Keyboard shortcut `N` (Quick-Add tugas baru), `F` (Mode Fokus), `1`/`2`/`3` (view List/Board/Calendar), `?` (modal pintasan keyboard), dan `Ctrl+K` (command palette) tersedia secara global; shortcut non-kombinasi (`N`, `F`, `1`, `2`, `3`, `?`) **wajib diabaikan** ketika fokus berada di dalam `input`, `textarea`, atau elemen `contenteditable`. Urutan penutupan `Esc`: `Modal Shortcut / Command Palette -> Popover -> Mode Fokus / Side Peek Drawer -> Mobile Sidebar -> Konfirmasi Import -> blur input aktif`.
- **Skema `localStorage` (`daily_workspace_notion_v2`):**
  ```json
  {
    "pageTitle": "Daily Tasks",
    "notesTitle": "Catatan Kilat",
    "focusDate": "YYYY-MM-DD",
    "activePage": "tasks",
    "activeView": "list",
    "activeFolderId": "all",
    "categoryFilter": "all",
    "coverVisible": true,
    "coverPreset": "1-5",
    "coverCustomImage": "data:image/...|null",
    "coverPosition": "top|center|bottom",
    "bgCustomImage": "data:image/...|null",
    "bgOverlayOpacity": 82,
    "fullWidth": false,
    "sidebarCollapsed": false,
    "dayStatus": "Fokus",
    "theme": "warm-dark|midnight-slate|warm-light",
    "accent": "ocean|sage|amber|terracotta|violet",
    "sortMode": "manual|due|priority|newest",
    "dueFilter": "all|today|overdue",
    "statsCollapsed": false,
    "focusSoundEnabled": true,
    "focusNotificationEnabled": false,
    "starterBannerDismissed": false,
    "lastBackupAt": null,
    "focusStats": {
      "YYYY-MM-DD": { "minutes": 0, "sessions": 0 }
    },
    "categories": [
      { "id": "cat-kuliah", "name": "Kuliah", "color": "ocean" },
      { "id": "cat-coding", "name": "Coding", "color": "sage" },
      { "id": "cat-harian", "name": "Harian", "color": "amber" }
    ],
    "folders": [
      { "id": "umum", "name": "Umum", "icon": "folder|book-open|briefcase|code|home|layers", "color": "slate|ocean|sage|amber|terracotta|violet" }
    ],
    "quickNotes": [
      {
        "id": "string",
        "folderId": "umum",
        "title": "string",
        "content": "string",
        "pinned": false,
        "pinnedAt": 0,
        "checklist": [ { "id": "string", "text": "string", "done": false } ],
        "createdAt": 0,
        "updatedAt": 0
      }
    ],
    "folderNotes": {
      "umum": { "content": "string", "updatedAt": 0 }
    },
    "tasks": [
      {
        "id": "string", "text": "string", "category": "string", "status": "todo|in-progress|done",
        "folderId": "umum",
        "recurrence": "none|daily|weekly|monthly",
        "dueDate": "YYYY-MM-DD|null", "isPriority": false, "archived": false, "createdAt": 0,
        "notes": "string",
        "subtasks": [ { "id": "string", "text": "string", "done": false } ]
      }
    ],
    "profile": {
      "name": "Pengguna",
      "bio": "",
      "avatar": "data:image/jpeg;base64,...|null",
      "role": "Fokus|Santai|Sibuk|Offline",
      "location": "",
      "links": { "github": "", "linkedin": "", "website": "" }
    },
    "notes": "string",
    "notesUpdatedAt": 0
  }
  ```
