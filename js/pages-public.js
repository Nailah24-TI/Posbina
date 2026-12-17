/* POSBINA - halaman publik: Beranda & Login */
(function (W) {
  'use strict';
  const { html, $, S } = W;

  const pubNav = () => {
    const dest = S.user ? (S.profile.peran === 'ortu' ? 'kms' : 'dashboard') : 'login';
    const onJenis = location.hash.replace(/^#\/?/, '').split('/')[0] === 'jenis-imunisasi';
    return html`
      <nav class="pub-nav no-print"><div class="container d-flex flex-wrap align-items-center justify-content-between gap-2">
        ${W.brandHtml()}
        <div class="d-flex gap-2 align-items-center">
          <a class="pub-link ${onJenis ? 'active' : ''}" href="#/jenis-imunisasi">Jenis Imunisasi</a>
          ${S.user
            ? html`<a class="btn btn-primary" href="#/${dest}"><i class="bi bi-grid-1x2-fill me-1"></i>Buka Aplikasi</a>`
            : html`<a class="btn btn-primary" href="#/login"><i class="bi bi-box-arrow-in-right me-1"></i>Masuk</a>`}
        </div>
      </div></nav>`;
  };

  const JENIS_IMUNISASI = [
    ['Hepatitis B (HB-0)', 'Kurang dari 24 jam setelah lahir', 'Vaksin untuk melindungi bayi dari infeksi virus Hepatitis B yang menyerang organ hati.', 'bi-heart-pulse'],
    ['BCG', '1 bulan', 'Vaksin untuk melindungi anak dari penyakit TBC, terutama TBC berat seperti meningitis tuberkulosis.', 'bi-lungs'],
    ['Polio Tetes (b-OPV)', '0–1, 2, 3, dan 4 bulan', 'Vaksin yang mengandung virus polio hidup yang dilemahkan dan diberikan melalui tetesan ke mulut untuk membentuk kekebalan terhadap polio.', 'bi-droplet'],
    ['DPT-HB-Hib-IPV (Heksavalen)', '2, 3, dan 4 bulan', 'Vaksin kombinasi untuk melindungi anak dari enam penyakit, yaitu difteri, pertusis, tetanus, hepatitis B, infeksi Hib, dan polio.', 'bi-shield-plus'],
    ['PCV (Pneumokokus)', '2, 3, dan 12 bulan', 'Vaksin untuk melindungi anak dari infeksi bakteri pneumokokus yang dapat menyebabkan pneumonia, meningitis, dan infeksi telinga.', 'bi-wind'],
    ['Rotavirus (RV)', '2, 3, dan 4 bulan', 'Vaksin tetes melalui mulut untuk melindungi bayi dari infeksi rotavirus yang dapat menyebabkan diare berat, muntah, dan dehidrasi.', 'bi-moisture'],
    ['Campak Rubela (MR)', '9 bulan dan 18 bulan', 'Vaksin untuk melindungi anak dari penyakit campak dan rubela yang dapat menimbulkan komplikasi kesehatan.', 'bi-virus'],
    ['Japanese Encephalitis (JE)', '10 bulan, khusus wilayah endemis', 'Vaksin untuk melindungi anak dari infeksi virus JE yang menyerang sistem saraf dan dapat menyebabkan radang otak.', 'bi-bug'],
    ['Imunisasi Lanjutan Usia 18 Bulan', '18 bulan', 'Pada usia 18 bulan, anak mendapatkan vaksin yang mengandung DPT dan vaksin MR dosis lanjutan untuk memperkuat perlindungan terhadap penyakit tersebut.', 'bi-arrow-repeat'],
  ];

  const jenisBody = () => html`
    <div class="page-head">
      <div>
        <h1>Jenis-Jenis Imunisasi Anak</h1>
        <p>Panduan singkat untuk orang tua dan pengguna POSBINA, dari lahir sampai usia 18 bulan.</p>
      </div>
    </div>
    <div class="note-box mb-4">
      <i class="bi bi-info-circle me-1"></i>
      Bacaan ini membantu memahami manfaat tiap vaksin. Jadwal yang tercatat di POSBINA tetap mengikuti input kader dan anjuran bidan. Vaksin Japanese Encephalitis diberikan khusus di wilayah endemis.
    </div>
    <div class="row g-3">
      ${JENIS_IMUNISASI.map(([nama, usia, teks, ico], i) => html`
        <div class="col-md-6 col-xl-4">
          <article class="imun-card h-100">
            <div class="d-flex gap-3 align-items-start">
              <div class="imun-no">${i + 1}</div>
              <div>
                <h2>${nama}</h2>
                <span class="badge lv-info"><i class="bi bi-calendar3 me-1"></i>${usia}</span>
              </div>
            </div>
            <p>${teks}</p>
            <i class="bi ${ico} imun-ico" aria-hidden="true"></i>
          </article>
        </div>`)}
    </div>`;

  /* ------------------------------------------------------------------ */
  W.Pages.home = {
    render() {
      const fitur = [
        ['bi-people-fill', 'ico-teal', 'Data Ibu & Balita', 'Identitas ibu dan anak, tanggal lahir, jenis kelamin, alamat, serta kontak wali yang tersimpan terstruktur dan mudah dicari.'],
        ['bi-clipboard2-pulse-fill', 'ico-coral', 'Pemeriksaan', 'Berat badan, panjang/tinggi badan, lingkar kepala, dan lingkar lengan (LILA). Hasilnya menjelaskan stunting, gizi, dan apakah perlu perhatian.'],
        ['bi-graph-up-arrow', 'ico-amber', 'KMS Digital', 'Grafik pertumbuhan berdasarkan umur dan jenis kelamin dengan standar WHO, lengkap dengan tabel riwayat.'],
        ['bi-shield-check', 'ico-blue', 'Jadwal Imunisasi', 'Jenis imunisasi, tanggal rencana, tanggal pemberian, status, dan catatan dalam satu daftar.'],
        ['bi-whatsapp', 'ico-teal', 'Notifikasi WhatsApp', 'Pengingat otomatis sebelum jadwal imunisasi, hanya untuk orang tua yang sudah memberi persetujuan.'],
        ['bi-file-earmark-bar-graph-fill', 'ico-coral', 'Laporan', 'Rekap data sasaran, pemeriksaan, imunisasi, dan aktivitas pengingat. Bisa diunduh sebagai CSV atau dicetak.'],
      ];
      const pengguna = [
        ['bi-person-workspace', 'Admin / Kader Posyandu', 'Mengelola data sasaran, mencatat pemeriksaan, memperbarui imunisasi, dan melihat laporan.'],
        ['bi-heart-pulse-fill', 'Orang Tua / Wali Balita', 'Melihat data anak, grafik pertumbuhan KMS, dan jadwal imunisasi.'],
        ['bi-hospital-fill', 'Bidan / Tenaga Kesehatan', 'Meninjau data pertumbuhan anak dan memberikan tindak lanjut kesehatan.'],
      ];
      $('#app').innerHTML = html`
        ${pubNav()}
        <header class="hero"><div class="container"><div class="row align-items-center g-5">
          <div class="col-lg-6">
            <span class="badge lv-ok mb-3 px-3 py-2"><i class="bi bi-heart-pulse me-1"></i>Sistem Informasi Posyandu</span>
            <h1 class="mb-3">Posyandu lebih rapi, <em>tumbuh kembang anak</em> lebih terpantau.</h1>
            <p class="lead mb-4">POSBINA menyatukan pencatatan data ibu dan balita, KMS digital, serta pengingat imunisasi melalui WhatsApp dalam satu website.</p>
            <div class="d-flex flex-wrap gap-2">
              <a class="btn btn-coral btn-lg px-4" href="#/${S.user ? (S.profile.peran === 'ortu' ? 'kms' : 'dashboard') : 'login'}">${S.user ? 'Buka Aplikasi' : 'Masuk ke Sistem'}<i class="bi bi-arrow-right ms-2"></i></a>
              <a class="btn btn-outline-primary btn-lg px-4" href="#/jenis-imunisasi"><i class="bi bi-journal-medical me-2"></i>Jenis Imunisasi Anak</a>
            </div>
            <div class="d-flex gap-4 mt-4 text-muted small flex-wrap">
              <span><i class="bi bi-phone me-1"></i>Responsif di HP &amp; laptop</span>
              <span><i class="bi bi-lock me-1"></i>Hak akses per peran</span>
              <span><i class="bi bi-graph-up me-1"></i>Standar WHO</span>
            </div>
          </div>
          <div class="col-lg-6">
            <div class="hero-card p-0">
              <div class="px-3 py-2 text-white d-flex justify-content-between align-items-center" style="background:linear-gradient(115deg,#f7a0c0,#c2256a)">
                <div><div class="fw-bold" style="letter-spacing:.12em;font-size:.68rem">KARTU MENUJU SEHAT</div><div class="fw-bold">Berat badan menurut umur</div></div>
                <span class="badge" style="background:rgba(255,255,255,.22)">Anak perempuan</span>
              </div>
              <div class="p-3">
              <svg viewBox="0 0 420 210" width="100%" role="img" aria-label="Contoh pita warna buku KMS">
                <rect x="0" y="0" width="420" height="210" rx="14" fill="#fff7fa"/>
                <path d="M18 196 C100 186 180 168 260 150 S370 118 404 108 L404 168 C360 176 280 188 200 198 S80 206 18 206 Z" fill="#f5b7b1"/>
                <path d="M18 168 C100 150 180 124 260 100 S370 68 404 56 L404 108 C370 118 300 132 220 150 S90 176 18 196 Z" fill="#ffe08a"/>
                <path d="M18 118 C100 96 180 70 250 50 S350 28 404 18 L404 56 C370 68 300 86 220 108 S90 140 18 168 Z" fill="#a8e6c5"/>
                <path d="M18 78 C110 58 190 40 260 28 S360 16 404 10 L404 18 C350 28 280 40 210 58 S90 92 18 118 Z" fill="#ffe08a"/>
                <path d="M18 168 C100 150 180 124 260 100 S370 68 404 56" fill="none" stroke="#d4a017" stroke-width="1.4"/>
                <path d="M18 118 C100 96 180 70 250 50 S350 28 404 18" fill="none" stroke="#1d9a58" stroke-width="1.6"/>
                <text x="250" y="92" fill="#0f6b38" font-size="13" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Normal</text>
                <text x="248" y="146" fill="#7a5600" font-size="12" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">Kurang</text>
                <polyline points="36,150 96,132 156,112 214,96 274,84 332,70" fill="none" stroke="#3a1d2a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
                <g fill="#fff" stroke="#c2256a" stroke-width="3"><circle cx="36" cy="150" r="6"/><circle cx="96" cy="132" r="6"/><circle cx="156" cy="112" r="6"/><circle cx="214" cy="96" r="6"/><circle cx="274" cy="84" r="6"/><circle cx="332" cy="70" r="6"/></g>
              </svg>
              <div class="d-flex gap-2 flex-wrap mt-2 small fw-semibold">
                <span class="px-2 py-1 rounded-3" style="background:#e5f7ec;color:#146c3a">Hijau · normal</span>
                <span class="px-2 py-1 rounded-3" style="background:#fff4d4;color:#7a5b00">Kuning · perhatian</span>
                <span class="px-2 py-1 rounded-3" style="background:#fde8e6;color:#922b21">Merah · sangat kurang</span>
              </div>
              <div class="d-flex gap-2 align-items-start mt-3 p-3 rounded-4" style="background:#fff0f5">
                <i class="bi bi-whatsapp fs-4" style="color:#c2256a"></i>
                <div class="small"><b>Pengingat imunisasi</b><br>Yth. Ibu/Bapak, kami mengingatkan bahwa jadwal imunisasi anak Anda direncanakan besok di Posyandu. Mohon membawa Buku KIA.</div>
              </div>
              </div>
            </div>
          </div>
        </div></div></header>

        <section class="py-5"><div class="container">
          <h2 class="section-title mb-4">Fitur utama</h2>
          <div class="row g-3">
            ${fitur.map(([i, c, t, d]) => html`<div class="col-md-6 col-lg-4"><div class="feat"><div class="ico ${c}"><i class="bi ${i}"></i></div><h5>${t}</h5><p>${d}</p></div></div>`)}
          </div>
        </div></section>

        <section class="py-5" style="background:#fff"><div class="container">
          <h2 class="section-title mb-4">Pengguna sistem</h2>
          <div class="row g-3">
            ${pengguna.map(([i, t, d]) => html`<div class="col-md-4"><div class="feat"><div class="ico ico-teal"><i class="bi ${i}"></i></div><h5>${t}</h5><p>${d}</p></div></div>`)}
          </div>
        </div></section>

        <section class="py-5"><div class="container">
          <div class="row align-items-center g-4">
            <div class="col-lg-7">
              <h2 class="section-title mb-2">Kenali imunisasi anak</h2>
              <p class="mb-0" style="color:#6d4456">Hepatitis B, BCG, polio, vaksin heksavalen, PCV, rotavirus, campak rubela, Japanese Encephalitis, dan imunisasi lanjutan usia 18 bulan dijelaskan dalam bahasa yang mudah dibaca orang tua.</p>
            </div>
            <div class="col-lg-5 text-lg-end">
              <a class="btn btn-primary btn-lg" href="#/jenis-imunisasi">Baca jenis imunisasi<i class="bi bi-arrow-right ms-2"></i></a>
            </div>
          </div>
        </div></section>

        <footer class="foot"><div class="container d-flex flex-wrap justify-content-between gap-2">
          <span>POSBINA &middot; Sistem Informasi Posyandu</span>
          <span>Institut Kesehatan Payung Negeri Pekanbaru</span>
        </div></footer>`.s;
    },
  };

  /* ------------------------------------------------------------------ */
  W.Pages.login = {
    render(h) {
      $('#app').innerHTML = html`
        ${pubNav()}
        <div class="auth-wrap"><div class="card auth-card"><div class="card-body p-4">
          <div class="text-center mb-3">
            <h4 class="mb-1">Selamat datang</h4>
            <p class="text-muted mb-0 small">Masuk untuk mengakses POSBINA</p>
          </div>
          <div class="btn-group w-100 mb-3 pill-tabs" role="group">
            <button class="btn btn-primary" data-act="tab" data-v="masuk" id="t-masuk">Masuk</button>
            <button class="btn btn-outline-primary" data-act="tab" data-v="daftar" id="t-daftar">Daftar (Orang Tua)</button>
          </div>

          <form data-form="login" id="f-login" autocomplete="on">
            <div class="mb-3"><label class="form-label">Email</label><input class="form-control" type="email" name="email" required autocomplete="username"></div>
            <div class="mb-3"><label class="form-label">Kata sandi</label><input class="form-control" type="password" name="password" required autocomplete="current-password"></div>
            <button class="btn btn-primary w-100" type="submit">Masuk</button>
          </form>

          <form data-form="daftar" id="f-daftar" class="d-none" autocomplete="on">
            <div class="mb-3"><label class="form-label">Nama lengkap</label><input class="form-control" name="nama" required maxlength="80"></div>
            <div class="mb-3"><label class="form-label">Nomor WhatsApp</label><input class="form-control" type="tel" name="no_wa" placeholder="08xxxxxxxxxx" maxlength="20"></div>
            <div class="mb-3"><label class="form-label">Email</label><input class="form-control" type="email" name="email" required autocomplete="username"></div>
            <div class="mb-3"><label class="form-label">Kata sandi (min. 6 karakter)</label><input class="form-control" type="password" name="password" minlength="6" required autocomplete="new-password"></div>
            <button class="btn btn-primary w-100" type="submit">Buat Akun</button>
          </form>
        </div></div></div>`.s;

      h.act.tab = (el) => {
        const masuk = el.dataset.v === 'masuk';
        $('#f-login').classList.toggle('d-none', !masuk);
        $('#f-daftar').classList.toggle('d-none', masuk);
        $('#t-masuk').className = 'btn ' + (masuk ? 'btn-primary' : 'btn-outline-primary');
        $('#t-daftar').className = 'btn ' + (masuk ? 'btn-outline-primary' : 'btn-primary');
      };
      h.form.login = async (f) => {
        const { email, password } = W.fd(f);
        const { error } = await W.sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        // perpindahan halaman ditangani onAuthStateChange
      };
      h.form.daftar = async (f) => {
        const d = W.fd(f);
        const { data, error } = await W.sb.auth.signUp({
          email: d.email.trim(), password: d.password,
          options: { data: { nama: d.nama.trim(), no_wa: W.normWa(d.no_wa) } },
        });
        if (error) throw error;
        if (!data.session) {
          W.toast('Akun dibuat. Silakan cek email Anda untuk konfirmasi, lalu masuk.');
          h.act.tab({ dataset: { v: 'masuk' } });
        }
      };
    },
  };

  /* ------------------------------------------------------------------ */
  W.Pages['jenis-imunisasi'] = {
    roles: ['kader', 'nakes', 'ortu'],
    render() {
      if (!S.user) {
        $('#app').innerHTML = html`
          ${pubNav()}
          <section class="py-5"><div class="container">${jenisBody()}</div></section>
          <footer class="foot"><div class="container d-flex flex-wrap justify-content-between gap-2">
            <span>POSBINA &middot; Panduan imunisasi untuk orang tua</span>
            <a class="link-light" href="#/">Kembali ke beranda</a>
          </div></footer>`.s;
        window.scrollTo(0, 0);
        return;
      }
      return jenisBody();
    },
  };
})(window);
