# Daily Workspace

Aplikasi web pengelola kegiatan dan catatan harian bergaya **Notion Dark Mode** yang ringan, bersih, dan dibangun murni dengan 3 file statis (`index.html`, `style.css`, `app.js`) tanpa framework maupun proses build.

## Fitur Utama

- **Notion App Shell**
  - Sidebar kiri (`240px`, dapat di-collapse/expand) berisi blok profil mini di kiri atas, pemicu pencarian cepat, navigasi halaman (`Daily Tasks`, `Catatan Kilat`, `Arsip Selesai`, `Profil`), dan ringkasan progres mini.
  - Sticky topbar (`44px`) dengan breadcrumb halaman aktif, indikator auto-save (`Menyimpan...` / `Tersimpan`), serta toggle `Cover` dan `Full Width`.
  - Cover banner gelap minimalis (3 preset matte) yang dapat diganti saat hover, judul halaman *inline-editable*, dan blok **Page Properties** (`Tanggal`, `Progres`, `Prioritas`, `Status Hari Ini`).
- **Prioritas Hari Ini (Callout Block)**
  - Maksimal `3/3` prioritas utama dengan baris ghost `+ Tambah prioritas` atau sematkan (*pin*) langsung dari daftar kegiatan.
- **Database Daftar Kegiatan (3 Tampilan)**
  - **List View:** Baris rapat dengan drag handle 6 titik untuk mengubah urutan, checkbox, edit teks inline, due date, badge status & kategori berbasis custom popover menu, serta aksi saat hover.
  - **Board View (Kanban):** 3 kolom status (`To Do`, `In Progress`, `Done`) dengan drag-and-drop antar kolom yang otomatis memperbarui status dan progres.
  - **Calendar View:** Grid bulanan 7 kolom (`Sen`–`Min`), navigasi bulan (`<`, `Hari Ini`, `>`), kartu tugas mini sesuai `dueDate` (mendukung drag-and-drop pindah tanggal), dan tombol `+` saat hover di tiap kotak tanggal.
- **Custom Date Picker & Due Date**
  - Popover kalender kustom bergaya Notion tanpa `<input type="date">` bawaan browser, navigasi bulan berbahasa Indonesia, pintasan cepat (`Hari Ini`, `Besok`, `Hapus Tanggal`), dan penanda overdue merah redup (`#E06C75`).
- **Catatan Kilat & Arsip Selesai**
  - Halaman dokumen catatan bergaya Notion dengan *auto-resize*, penghitung kata, dan *auto-save* ke `localStorage`.
  - Halaman `Arsip Selesai` untuk meninjau, mengembalikan, atau membersihkan tugas yang sudah selesai.
- **Halaman Profil, Backup/Restore JSON, dan Undo Toast**
  - Blok profil di sidebar (avatar mini `24px` + nama) dan halaman `Profil` dengan avatar besar (`84px`), nama dan bio *inline-editable*, role/status (`Fokus`, `Santai`, `Sibuk`, `Offline`), lokasi/institusi, serta tautan GitHub, LinkedIn, dan Website (validasi `http://` / `https://`).
  - Foto profil otomatis di-*center crop* dan di-*resize* ke `256x256` JPEG lewat `<canvas>` sebelum disimpan, sehingga ringan di `localStorage`.
  - Ringkasan aktivitas (total tugas selesai, tugas aktif, rasio selesai, dan breakdown per kategori) dihitung otomatis dari data tugas.
  - **Backup/Restore JSON:** `Export Backup (.json)` untuk mengunduh seluruh state dan `Import Backup (.json)` untuk memulihkan data dengan validasi struktur file sebelum menimpa data.
  - **Undo Toast:** Notifikasi toast minimalis di pojok kanan bawah (`#252525`, durasi 5 detik) untuk konfirmasi ekspor/impor, validasi tautan, serta tombol `Batalkan` (Undo) saat menghapus tugas atau membersihkan semua tugas selesai di `Arsip Selesai`.
- **Quick Find / Command Palette (`Ctrl + K`)**
  - Mencari tugas, berpindah halaman/tampilan (`List`, `Board`, `Calendar`), mengubah preferensi tampilan, atau membuat tugas baru secara cepat.

## Keyboard Shortcuts

| Shortcut | Fungsi |
| --- | --- |
| `N` | Membuka input inline untuk menambah tugas baru (otomatis diabaikan saat mengetik di input, textarea, atau teks yang sedang diedit) |
| `Ctrl + K` / `Cmd + K` | Membuka atau menutup Quick Find / Command Palette |
| `Esc` | Menutup Command Palette, menutup popover aktif, atau keluar dari input/edit inline |

## Struktur File

- `index.html` — Struktur semantic HTML5 dan ikon SVG inline bergaya Lucide.
- `style.css` — Design system Notion Dark Mode berbasis CSS Custom Properties (`:root`).
- `app.js` — Manajemen state, event delegation, drag-and-drop, custom popover, dan persistensi `localStorage`.
- `PRD.md` — Dokumen spesifikasi produk dan batasan ruang lingkup.

## Data & Privasi

Seluruh data (profil, foto, tugas, catatan) hanya disimpan di `localStorage` browser Anda pada key `daily_workspace_notion_v2`. Tidak ada server maupun akun; gunakan fitur Export Backup di halaman `Profil` untuk memindahkan atau mengamankan data.

## Cara Menjalankan

1. **Langsung di Browser:** Buka `index.html` menggunakan browser modern (Chrome, Edge, Firefox, atau Safari).
2. **Melalui Server Lokal (Opsional):**
   ```bash
   python -m http.server 8765
   ```
   Lalu buka `http://localhost:8765` di browser.
3. **GitHub Pages:** Aktifkan GitHub Pages pada branch `main` (root directory `/`) tanpa konfigurasi build tambahan.
