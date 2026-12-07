# PRD — Daily Workspace (Notion Dark Mode)

## 1. Ringkasan Produk
- **Nama Project:** Daily Workspace (`iseng-aja`)
- **Tujuan:** Aplikasi web pengelola tugas dan catatan harian yang meniru estetika, kepadatan informasi, dan alur interaksi **Notion Dark Mode** secara ringan tanpa *bloat*.
- **Target Pengguna:** Pengguna tunggal (personal productivity) di browser desktop maupun mobile.
- **Tech Stack (Wajib):** Murni 3 file statis (`index.html`, `style.css`, `app.js`) menggunakan Vanilla HTML5, CSS3, dan ES6+ JavaScript. Berjalan langsung via file statis atau GitHub Pages tanpa proses *build*.

---

## 2. Ruang Lingkup Fitur (In-Scope)

### A. Notion App Shell
- **Sidebar Kiri (240px, collapsible):** Blok profil di kiri atas (avatar mini `24px` dengan fallback inisial + nama pengguna, dapat diklik membuka halaman `Profil`), pemicu pencarian (`Ctrl+K`), navigasi halaman (`Daily Tasks`, `Catatan Kilat`, `Arsip Selesai`), item navigasi `Profil` di bagian bawah (di atas ringkasan progres), dan ringkasan progres mini.
- **Topbar Sticky (44px):** Toggle sidebar, breadcrumb halaman aktif, indikator status simpan (`Menyimpan...` / `Tersimpan`), serta toggle tampilan (`Cover` dan `Full Width`).
- **Page Header:** Cover banner gelap minimalis (3 preset non-neon), ikon halaman SVG, judul halaman *inline-editable*, dan blok **Page Properties** (Tanggal fokus yang dapat diklik lewat Custom Date Picker, Progres bar tipis + angka, Kuota Prioritas `x/3`, Status Hari Ini).

### B. Prioritas Hari Ini (Callout Block)
- Maksimal **3 item** prioritas aktif dalam satu waktu.
- Dapat diisi langsung melalui baris ghost `+ Tambah prioritas` atau disematkan (*pin*) dari Daftar Kegiatan.
- Jika kuota mencapai `3/3`, input tambah baru dan tombol pin otomatis nonaktif dengan keterangan singkat.

### C. Database Daftar Kegiatan (Triple View)
- **List View:** Baris rapat (`~36px`), drag handle 6 titik (`⋮⋮`) saat hover, checkbox kotak, teks tugas *inline-editable*, due date (`dueDate`, opsional) yang dapat diklik, badge status & pill kategori dengan *custom popover menu*, serta tombol aksi saat hover.
- **Board View (Kanban):** 3 kolom tetap (`To Do`, `In Progress`, `Done`) dengan *drag-and-drop* antar kolom yang otomatis menyinkronkan status dan checkbox, lengkap dengan indikator due date.
- **Calendar View (Bulanan):** Grid bulanan 7 kolom (`Sen`–`Min`) dengan border tipis `1px solid #2F2F2F`, navigasi bulan (`<`, `>`), tombol `Hari Ini`, kartu tugas mini pada kotak tanggal sesuai `dueDate` (dapat dicentang & diedit inline), serta tombol `+` saat hover di pojok setiap kotak tanggal untuk langsung menambah tugas pada tanggal tersebut.
- **Custom Date Picker Popover:** Menggantikan `<input type="date">` bawaan browser; bergaya popover gelap Notion (`#202020`, border `#2F2F2F`) dengan navigasi bulan/tahun berbahasa Indonesia, indikator hari ini, highlight tanggal terpilih (`#2383E2`), dan pintasan cepat (`Hari Ini`, `Besok`, `Hapus Tanggal`). Tugas yang melewati hari ini dan belum selesai menampilkan teks tanggal berwarna merah redup Notion (`#E06C75`).
- **Toolbar Database:** Switcher view (`List` / `Board` / `Calendar`), filter kategori (`Semua`, `Kuliah`, `Coding`, `Harian`), pencarian inline, dan tombol biru ramping `New` (tinggi `28px`) ditambah baris ghost `+ New task`.

### D. Catatan Kilat & Utilitas
- **Catatan Kilat:** Area penulisan bersih ala dokumen Notion dengan *auto-resize* dan *auto-save*.
- **Command Palette (`Ctrl+K`):** Modal pencarian cepat untuk mencari tugas, berpindah halaman/view (`List`, `Board`, `Calendar`), atau membuat tugas baru.
- **Starter Data:** Pada kunjungan pertama (`localStorage` kosong), isi otomatis 3 tugas contoh lintas status (dengan contoh `dueDate`) dan 1 catatan ringkas agar workspace langsung tampak hidup.

### E. Halaman Profil Pengguna, Backup Data (JSON), dan Undo Toast
- **Navigasi Profil:** Blok kiri atas sidebar menampilkan avatar mini (`24px`, radius `6px`; fallback inisial nama) dan nama pengguna; klik membuka halaman `Profil`. Item `Profil` juga tersedia di bawah sidebar.
- **Header Profil:** Avatar besar (`84px`) dengan overlay hover `Ganti Foto` (unggah gambar lokal) dan `Hapus Foto`. Nama dan bio singkat *inline-editable* tanpa border kasar.
- **Pemrosesan Foto (Wajib):** Gambar lokal otomatis di-*center crop* persegi dan di-*resize* ke `256x256px` (JPEG quality `0.8`) lewat `<canvas>` sebelum disimpan sebagai DataURL di `localStorage`, agar ringan dan tidak memicu `QuotaExceededError`. Gagal simpan ditangani dengan toast error tanpa merusak data lama.
- **Properti Profil (2 kolom khas Notion):** `Role/Status` (custom popover pill: `Fokus`, `Santai`, `Sibuk`, `Offline`), `Lokasi/Institusi` (opsional), dan Tautan Sosial (`GitHub`, `LinkedIn`, `Website`) yang dapat diedit dan dibuka di tab baru (`rel="noopener noreferrer"`). Validasi hanya mengizinkan protokol `https://` atau `http://`.
- **Ringkasan Aktivitas (Read-only):** 3 blok stat datar (`#202020`, border `1px solid #2F2F2F`, `JetBrains Mono` tabular-nums): Total Tugas Selesai, Tugas Aktif, Rasio Selesai (%), ditambah breakdown jumlah tugas per kategori (`Kuliah`, `Coding`, `Harian`) berupa bar tipis minimalis.
- **Pengaturan Data:** Tombol `Export Backup (.json)` mengunduh seluruh state (profil, tugas, catatan, preferensi). Tombol `Import Backup (.json)` memvalidasi struktur file sebelum menimpa data, dan hasilnya dikonfirmasi lewat toast tipis di kanan bawah (`#252525`, border `1px solid #2F2F2F`, durasi `5 detik`, bukan `window.alert`).
- **Undo Toast & Notifikasi:** Toast notifikasi minimalis di pojok kanan bawah (`#252525`, border `1px solid #2F2F2F`, durasi `5 detik`) untuk konfirmasi ekspor/impor backup, pembaruan profil/validasi tautan, serta tombol `Batalkan` (Undo) setiap kali pengguna menghapus tugas satuan atau membersihkan semua tugas selesai di `Arsip Selesai`.

---

## 3. Batasan Ketat / Di Luar Ruang Lingkup (Out-of-Scope)
Agen **DILARANG** menambahkan atau merancang fitur di luar batasan berikut agar aplikasi tetap fokus, ringan, dan tidak berantakan:

1. **Tanpa Backend & Autentikasi:** Tidak ada server API, database eksternal, halaman login/register, sinkronisasi cloud, atau multi-user. Profil bersifat lokal sepenuhnya (bukan akun); foto tidak diunggah ke server mana pun dan backup dilakukan manual lewat file JSON.
2. **Tanpa Framework & Bundler:** Dilarang menggunakan React, Vue, Tailwind CSS, Bootstrap, Vite, npm packages, atau library eksternal selain Google Fonts (`Inter` & `JetBrains Mono`).
3. **Tanpa Full Notion Block Engine:** Dilarang membuat *rich-text WYSIWYG editor* kompleks, menu slash command (`/table`, `/embed`, `/code`), nested sub-pages tak terbatas, atau relasi antar database.
4. **Tanpa Fitur Tambahan di Luar Permintaan:** Jangan menambahkan Pomodoro timer, chart/grafik analitik, sistem gamifikasi/XP, notifikasi browser, atau fitur ekspor PDF/CSV kecuali diminta secara eksplisit di iterasi berikutnya.
5. **Tanpa Form CRUD Kasar:** Dilarang memunculkan `<select>` dan `<input type="date">` bawaan browser, kotak form input bertumpuk di setiap bagian, atau modal `window.alert()` / `window.prompt()` / `window.confirm()`.

---

## 4. Batasan Desain & Standar Teknis (Anti-AI Slop)

### Design Tokens (Wajib via `:root`)
- **Permukaan:** Canvas `#191919`, Sidebar/Card `#202020`, Callout/Hover `#252525`–`#262626`, Border `1px solid #2F2F2F`.
- **Teks:** Utama `#EBEBEB`, Body `#D4D4D4`, Sekunder `#8B8A87`, Overdue `#E06C75`.
- **Aksen:** Notion Blue `#2383E2` (hover `#1B6EC2`).
- **Muted Category Pills:** Kuliah (`#1E3348` / `#68A8E8`), Coding (`#1E352B` / `#66B98F`), Harian (`#3A2D1D` / `#DFAB60`).
- **Larangan Visual:** Dilarang hitam pekat (`#000000`), gradasi neon, glassmorphism (`backdrop-filter: blur` berlebihan), drop-shadow tebal, nested cards, teks motivasi klise, dan **dilarang emoji di seluruh UI** (wajib SVG inline bergaya Lucide `16px`, `stroke-width: 1.75`).

### Kualitas Kode & Skema Data
- Gunakan semantic HTML5, skala spasi kelipatan `4px`, dan angka `font-variant-numeric: tabular-nums`.
- Gunakan *event delegation* tanpa inline `onclick` di HTML, serta gunakan `textContent` (bukan `innerHTML`) untuk seluruh input pengguna demi mencegah XSS.
- Keyboard shortcut `N` (tugas baru) dan `Ctrl+K` (command palette) **wajib diabaikan** (`N`) ketika fokus berada di dalam `input`, `textarea`, atau elemen `contenteditable`.
- **Skema `localStorage` (`daily_workspace_notion_v2`):**
  ```json
  {
    "pageTitle": "Daily Tasks",
    "notesTitle": "Catatan Kilat",
    "focusDate": "YYYY-MM-DD",
    "activePage": "tasks",
    "activeView": "list",
    "categoryFilter": "all",
    "coverVisible": true,
    "coverPreset": 1,
    "fullWidth": false,
    "sidebarCollapsed": false,
    "dayStatus": "Fokus",
    "tasks": [
      { "id": "string", "text": "string", "category": "Kuliah|Coding|Harian", "status": "todo|in-progress|done", "dueDate": "YYYY-MM-DD|null", "isPriority": false, "createdAt": 0 }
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
