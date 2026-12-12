# point.md - Catatan Diskusi

Terakhir diperbarui: 11 Des 2026. File ini dicatat otomatis agar diskusi bisa dilanjutkan di akun lain.

## Point 1 - Permintaan awal
- Sumber: `PROPOSAL_PROYEK_INDEPENDENT_KLP_3.md` (BKP MBKM, Kelompok 3, Institut Kesehatan Payung Negeri Pekanbaru).
- Produk: **POSBINA** (Posyandu Berbasis Informasi dan Pemantauan Anak), prototipe web: data ibu & balita, pemeriksaan, KMS digital, jadwal imunisasi, notifikasi WhatsApp, laporan.
- Permintaan: dibuatkan web yang **sama persis dengan proposal**, memakai **database Supabase**, dan **mudah di-hosting termasuk databasenya**.
- Preferensi: setiap point diskusi dicatat di `point.md` (terutama sebelum limit token).

## Point 2 - Keputusan teknis
- Frontend statis: HTML + Bootstrap 5 + Chart.js + JS murni, tanpa build, routing `#/`. Bisa diunggah ke Netlify Drop / Vercel / Cloudflare Pages / GitHub Pages.
- Backend: Supabase (PostgreSQL + Auth + Edge Function). Ini pengganti PHP/Laravel + MySQL pada tabel 3.5 proposal, supaya hosting mudah.
- Hak akses dipaksa di database lewat RLS (3 peran: kader/admin, nakes, orang tua). Akun pertama yang mendaftar otomatis jadi kader.
- KMS: parameter LMS WHO 2006 (BB/U dan TB/U, 0-60 bulan) di `js/who-data.js`. Klasifikasi mengikuti Permenkes 2/2020. Tampilan selalu disertai disclaimer "bukan diagnosis".
- WhatsApp: Edge Function `kirim-pengingat` dengan 3 mode: `mock` (simulasi, default), `meta` (WhatsApp Business Platform resmi, sesuai proposal), `fonnte` (gateway pihak ketiga untuk uji). Pengingat H-3 dan H-1, hanya untuk ibu yang menyetujui.
- Fitur tambahan agar proposal terpenuhi: persetujuan data/WA, log aktivitas (trigger), tindak lanjut nakes, tautan akun orang tua, pengaturan template pesan dan master imunisasi.

## Point 3 - Status pekerjaan
- Selesai: `schema.sql` (diuji di Postgres lokal, idempotent, RLS terbukti memblokir orang tua), `seed_demo.sql`, seluruh halaman UI (diuji dengan Supabase tiruan, tanpa error JS), Edge Function, `README.md`.
- Belum diuji dengan Supabase asli milik pengguna (butuh URL & anon key) dan belum diuji kirim WhatsApp sungguhan.
- Paket: `posbina-web.zip`.

## Point 4 - Temuan pada proposal (saran perbaikan)
- Kata Pengantar masih membahas **MindCare** (kesehatan mental remaja) dan bukan POSBINA.
- Bagian **2.5 Rencana Keberlanjutan** juga masih tentang MindCare, dan penomoran 2.5 muncul dua kali (Keunggulan Produk dan Rencana Keberlanjutan). Daftar isi juga belum memuat 2.2-2.4 dan 2.5 Keunggulan.
- Jadwal imunisasi seed hanya contoh; wajib diverifikasi bidan dengan pedoman Kemenkes terbaru.

## Point 5 - Langkah berikutnya untuk pengguna
1. Buat project Supabase, jalankan `supabase/schema.sql` (lalu `seed_demo.sql` bila mau data contoh).
2. Isi `js/config.js` dengan Project URL dan anon key.
3. Unggah folder ke Netlify Drop. Isi Site URL di Supabase Auth.
4. Daftar akun pertama (jadi kader), uji sesuai daftar uji README bagian 9.
5. Aktifkan WhatsApp (README bagian 5), mulai dari mode `mock`.

## Cara melanjutkan di akun lain
Unggah `posbina-web.zip` dan file ini, lalu tulis: "Lanjutkan proyek POSBINA berdasarkan point.md. Saya sudah/belum menjalankan schema di Supabase, kendalanya: ..."
