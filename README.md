# POSBINA - Sistem Informasi Posyandu (Prototipe)

Posyandu Berbasis Informasi dan Pemantauan Anak: pencatatan data ibu & balita, KMS digital (standar WHO), jadwal imunisasi, pengingat WhatsApp, dan laporan. Dibuat sesuai proposal BKP Proyek Independen Kelompok 3.

**Teknologi:** HTML + CSS + JavaScript + Bootstrap 5 + Chart.js (tanpa proses build), database & login **Supabase** (PostgreSQL), pengirim WhatsApp lewat **Supabase Edge Function**.

> Frontend berupa file statis, jadi cukup diunggah ke hosting gratis (Netlify / Vercel / Cloudflare Pages / GitHub Pages). Database, login, dan fungsi WhatsApp semuanya sudah ada di Supabase. Tidak perlu server sendiri.

---

## 1. Siapkan Supabase (database)

1. Daftar di <https://supabase.com> lalu **New project** (pilih region Singapore, simpan password database).
2. Buka **SQL Editor** > **New query** > tempel seluruh isi `supabase/schema.sql` > **Run**. Ini membuat tabel, hak akses (RLS), fungsi, dan data awal jadwal imunisasi.
3. (Opsional, untuk uji coba) jalankan juga `supabase/seed_demo.sql` untuk memuat data simulasi 5 ibu dan 7 balita fiktif.
4. **Authentication > Providers > Email**: matikan **Confirm email** selama pengujian agar pendaftaran langsung bisa masuk. Untuk penggunaan nyata, nyalakan kembali.
5. **Project Settings > API**: salin **Project URL** dan **anon / publishable key**.

## 2. Isi konfigurasi

Edit `js/config.js`:

```js
window.POSBINA_CONFIG = {
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ...'
};
```

Kunci `anon` memang boleh berada di frontend, karena data dijaga oleh RLS di database. **Jangan pernah** menaruh kunci `service_role` di file ini.

## 3. Coba di komputer

```bash
cd posbina
python3 -m http.server 8080      # atau: npx serve
```
Buka <http://localhost:8080>.

**Akun pertama yang mendaftar otomatis menjadi Kader/Admin.** Akun berikutnya menjadi Orang Tua. Untuk menambah bidan/kader lain: minta mereka mendaftar, lalu ubah perannya di menu **Pengguna**.

## 4. Hosting (pilih salah satu)

| Cara | Langkah singkat |
|---|---|
| **Netlify Drop** (paling mudah) | Buka <https://app.netlify.com/drop>, seret seluruh folder `posbina`. Selesai, langsung dapat URL. |
| **Cloudflare Pages** | Pages > Create > Upload assets > unggah folder. |
| **Vercel** | `npx vercel` di dalam folder, jawab pertanyaan default (Framework: Other). |
| **GitHub Pages** | Unggah ke repositori, Settings > Pages > branch `main` / root. |

Setelah mendapat URL, isi di Supabase: **Authentication > URL Configuration > Site URL** dengan URL hosting tersebut (diperlukan bila konfirmasi email dinyalakan).

Aplikasi memakai routing berbasis `#/`, sehingga tidak butuh pengaturan rewrite di hosting mana pun.

## 5. Aktifkan pengingat WhatsApp

Tanpa langkah ini seluruh aplikasi tetap berfungsi, hanya tombol "Susun & kirim pengingat" yang belum bisa mengirim.

```bash
npm i -g supabase               # atau gunakan: npx supabase ...
supabase login
supabase link --project-ref <PROJECT_REF>      # ada di URL project / Settings > General

# pilih penyedia (lihat tabel di bawah)
supabase secrets set WA_PROVIDER=mock CRON_SECRET=$(openssl rand -hex 24)

supabase functions deploy kirim-pengingat --no-verify-jwt
```

| `WA_PROVIDER` | Keterangan | Secret tambahan |
|---|---|---|
| `mock` (default) | Simulasi. Seluruh alur berjalan dan status tercatat, tetapi **tidak ada pesan nyata** yang dikirim. Cocok untuk pengujian. | - |
| `meta` | **WhatsApp Business Platform (Cloud API) resmi**, sesuai proposal bagian 3.4. | `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN`, `WA_TEMPLATE_NAME`, `WA_TEMPLATE_LANG` (default `id`) |
| `fonnte` | Gateway pihak ketiga, lebih cepat untuk uji coba. Bukan API resmi WhatsApp, sehingga ada risiko nomor dibatasi. | `FONNTE_TOKEN` |

**Template untuk `meta`:** buat template kategori *Utility* di Meta Business Manager dengan satu variabel, misalnya:

> Yth. Ibu/Bapak, kami mengingatkan jadwal imunisasi: {{1}}. Mohon membawa Buku KIA. Jika jadwal perlu dikonfirmasi atau diubah, silakan menghubungi kader Posyandu. Terima kasih.

Sistem mengisi `{{1}}` dengan teks seperti *"BCG untuk Aisyah pada 12-01-2027 di Posyandu Melati"*. Pesan yang dikirim ke pihak di luar jendela 24 jam wajib memakai template yang sudah disetujui Meta.

**Cara kerja:** fungsi menyusun antrean untuk imunisasi berstatus *terjadwal* milik ibu yang **menyetujui WhatsApp**, pada H-3 dan H-1 (dapat diubah di menu Pengaturan), lalu mengirim dan menyimpan status serta respons API. Persetujuan dan status imunisasi diperiksa ulang tepat sebelum kirim, jadi imunisasi yang sudah diberikan/dibatalkan tidak diingatkan.

**Jadwal harian otomatis (opsional):** di Supabase aktifkan extension `pg_cron` dan `pg_net` (Database > Extensions), lalu jalankan blok `cron.schedule` yang tertera (dikomentari) di bagian akhir `schema.sql` setelah mengganti `<PROJECT_REF>` dan `<CRON_SECRET>`.

## 6. Hak akses

| Fitur | Kader/Admin | Bidan/Nakes | Orang Tua |
|---|:-:|:-:|:-:|
| Dashboard, Laporan | ✔ | ✔ | - |
| Tambah/ubah/hapus data ibu & balita | ✔ | lihat saja | - |
| Input pemeriksaan | ✔ | ✔ | - |
| Catat imunisasi | ✔ | ✔ | - |
| Tindak lanjut kesehatan | ✔ | ✔ | lihat |
| Notifikasi WhatsApp, Pengguna, Pengaturan | ✔ | - | - |
| KMS & jadwal anak sendiri | ✔ | ✔ | ✔ (hanya yang tertaut ke akunnya) |

Pembatasan ini dipaksa di database (RLS), bukan hanya disembunyikan di tampilan. Menautkan orang tua ke data anak: menu **Data Ibu & Balita > Ibu/Wali >** ikon tautan, masukkan email akun orang tua.

## 7. Struktur folder

```
index.html              halaman tunggal (SPA)
css/style.css           tema
js/config.js            <- isi URL & anon key Supabase
js/who-data.js          parameter LMS standar WHO 2006 (BB/U, TB/U, 0-60 bulan)
js/util.js              helper + perhitungan z-score & grafik KMS
js/app.js               sesi, router, layout, modal
js/pages-*.js, pages.js halaman-halaman aplikasi
supabase/schema.sql     tabel + RLS + fungsi + seed jenis imunisasi
supabase/seed_demo.sql  data simulasi (opsional)
supabase/functions/kirim-pengingat/index.ts   Edge Function WhatsApp
```

## 8. Catatan penting

- **Verifikasi klinis.** Jadwal imunisasi bawaan adalah contoh awal. Cocokkan dengan pedoman imunisasi Kemenkes terbaru bersama bidan, lalu sesuaikan di menu Pengaturan. Klasifikasi status gizi mengikuti Permenkes No. 2 Tahun 2020 dengan standar WHO 2006; validasi tampilan dan perhitungan bersama tenaga kesehatan (proposal 3.3). Sistem bukan alat diagnosis.
- **Data nyata.** Pakai data simulasi untuk pengujian. Untuk data warga sungguhan, ikuti persetujuan mitra, etik, dan aturan pelindungan data pribadi (proposal 3.7). Aktifkan backup di Supabase.
- **Paket gratis Supabase** menjeda project yang tidak aktif sekitar 1 minggu; buka dashboard untuk mengaktifkannya kembali.
- **Perbedaan dengan tabel 3.5 proposal:** backend memakai Supabase (PostgreSQL, setara basis data relasional seperti MySQL) sebagai pengganti PHP/Laravel + MySQL, agar hosting mudah dan database ikut tersedia.

## 9. Daftar uji (proposal 3.6)

1. **Login**: akun benar masuk, akun salah ditolak.
2. **Data balita**: tambah, ubah, cari, lihat.
3. **Pemeriksaan**: simpan hasil dengan tanggal dan identitas yang tepat.
4. **KMS digital**: grafik sesuai data tersimpan.
5. **Imunisasi**: jadwal dan status sesuai input petugas.
6. **WhatsApp**: menu Notifikasi > Pesan uji ke nomor yang menyetujui; status tercatat sesuai respons API.
7. **Laporan**: buka, unduh CSV, cetak.
8. **Hak akses**: masuk sebagai Orang Tua lalu buka `#/pengguna` atau `#/data`; akan dialihkan, dan data anak lain tidak terlihat.
