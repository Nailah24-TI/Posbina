/* =====================================================================
   POSBINA - app.js : inti aplikasi (Supabase, sesi, router, layout, modal)
   ===================================================================== */
(function (W) {
  'use strict';
  const CFG = W.POSBINA_CONFIG || {};
  const TERSETEL = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && !/GANTI/.test(CFG.SUPABASE_URL + CFG.SUPABASE_ANON_KEY);
  const S = (W.S = { user: null, profile: null, settings: null, jenis: [] });
  W.H = { act: {}, form: {}, input: {} };
  W.Pages = {};
  W.sb = null;
  W.charts = [];

  const PERAN = { kader: 'Kader / Admin', nakes: 'Tenaga Kesehatan', ortu: 'Orang Tua / Wali' };
  W.PERAN = PERAN;
  const NAV = {
    kader: [['dashboard', 'Dashboard', 'bi-grid-1x2-fill'], ['data', 'Data Ibu & Balita', 'bi-people-fill'], ['pemeriksaan', 'Pemeriksaan', 'bi-clipboard2-pulse-fill'], ['kms', 'KMS Digital', 'bi-graph-up-arrow'], ['imunisasi', 'Jadwal Imunisasi', 'bi-shield-check'], ['jenis-imunisasi', 'Jenis Imunisasi', 'bi-journal-medical'], ['notifikasi', 'Notifikasi WhatsApp', 'bi-whatsapp'], ['laporan', 'Laporan', 'bi-file-earmark-bar-graph-fill'], ['pengguna', 'Pengguna', 'bi-person-gear'], ['pengaturan', 'Pengaturan', 'bi-sliders']],
    nakes: [['dashboard', 'Dashboard', 'bi-grid-1x2-fill'], ['data', 'Data Ibu & Balita', 'bi-people-fill'], ['pemeriksaan', 'Pemeriksaan', 'bi-clipboard2-pulse-fill'], ['kms', 'KMS Digital', 'bi-graph-up-arrow'], ['imunisasi', 'Jadwal Imunisasi', 'bi-shield-check'], ['jenis-imunisasi', 'Jenis Imunisasi', 'bi-journal-medical'], ['laporan', 'Laporan', 'bi-file-earmark-bar-graph-fill']],
    ortu: [['kms', 'Anak Saya', 'bi-heart-pulse-fill'], ['imunisasi', 'Jadwal Imunisasi', 'bi-shield-check'], ['jenis-imunisasi', 'Jenis Imunisasi', 'bi-journal-medical']],
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  W.go = (h) => { if (location.hash === h) route(); else location.hash = h; };

  /* ---------- helper query ---------- */
  W.q = async (p) => { const { data, error } = await p; if (error) throw error; return data; };
  W.qcount = async (p) => { const { count, error } = await p; if (error) throw error; return count || 0; };
  W.isStaf = () => S.profile && (S.profile.peran === 'kader' || S.profile.peran === 'nakes');
  W.isKader = () => S.profile && S.profile.peran === 'kader';
  W.fd = (form) => Object.fromEntries(new FormData(form));
  W.val = (v) => { v = (v ?? '').toString().trim(); return v === '' ? null : v; };

  /* ---------- toast & error ---------- */
  W.toast = (msg, type = 'success') => {
    const el = document.createElement('div');
    el.className = `toast align-items-center text-bg-${type === 'danger' ? 'danger' : 'success'} border-0`;
    el.innerHTML = `<div class="d-flex"><div class="toast-body">${W.esc(msg)}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
    W.$('#toasts').appendChild(el);
    new bootstrap.Toast(el, { delay: 4500 }).show();
    el.addEventListener('hidden.bs.toast', () => el.remove());
  };
  W.fail = (e) => {
    console.error(e);
    let m = (e && (e.message || e.error_description)) || String(e);
    if (/row-level security|permission denied/i.test(m)) m = 'Anda tidak memiliki izin untuk tindakan ini.';
    else if (/duplicate key|unique constraint/i.test(m)) m = 'Data tersebut sudah ada (duplikat).';
    else if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Tidak dapat terhubung ke server. Periksa koneksi internet.';
    else if (/Invalid login credentials/i.test(m)) m = 'Email atau kata sandi salah.';
    else if (/Email not confirmed/i.test(m)) m = 'Email belum dikonfirmasi. Periksa kotak masuk email Anda.';
    else if (/User already registered/i.test(m)) m = 'Email sudah terdaftar. Silakan masuk.';
    else if (/Password should be/i.test(m)) m = 'Kata sandi minimal 6 karakter.';
    W.toast(m, 'danger');
  };

  /* ---------- modal ---------- */
  const modalEl = () => W.$('#modal');
  let modalObj = null;
  W.openModal = ({ title, body, footer, size = '' }) => {
    const el = modalEl();
    modalObj = modalObj || new bootstrap.Modal(el);
    el.querySelector('.modal-dialog').className = 'modal-dialog modal-dialog-scrollable ' + size;
    el.querySelector('.modal-content').innerHTML = W.html`
      <div class="modal-header"><h5 class="modal-title">${title}</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
      <div class="modal-body">${body}</div>
      ${footer ? W.html`<div class="modal-footer">${footer}</div>` : ''}`.s;
    modalObj.show();
  };
  W.closeModal = () => { if (modalObj) modalObj.hide(); };
  W.konfirmasi = (msg, { ok = 'Ya, lanjutkan', danger = false, title = 'Konfirmasi' } = {}) =>
    new Promise((res) => {
      let done = false;
      W.H.act.__yes = () => { done = true; W.closeModal(); res(true); };
      W.openModal({ title, body: W.html`<p class="mb-0">${msg}</p>`, footer: W.html`<button class="btn btn-light" data-bs-dismiss="modal">Batal</button><button class="btn btn-${danger ? 'danger' : 'primary'}" data-act="__yes">${ok}</button>` });
      modalEl().addEventListener('hidden.bs.modal', () => { if (!done) res(false); }, { once: true });
    });

  /* ---------- grafik ---------- */
  W.destroyCharts = () => { W.charts.forEach((c) => { try { c.destroy(); } catch (e) { /* abaikan */ } }); W.charts = []; };
  W.track = (c) => { W.charts.push(c); return c; };

  /* ---------- event delegasi ---------- */
  const CORE = {
    menu() { W.$('#sidebar')?.classList.toggle('open'); W.$('#scrim')?.classList.toggle('show'); },
    async logout() { await W.sb.auth.signOut(); S.user = S.profile = null; W.go('#/login'); },
    print() { window.print(); },
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = W.H.act[el.dataset.act] || CORE[el.dataset.act];
    if (f) { e.preventDefault(); Promise.resolve().then(() => f(el, e)).catch(W.fail); }
  });
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const f = W.H.form[form.dataset.form];
    if (!f) return;
    const btns = [...form.querySelectorAll('[type=submit]'), ...(form.id ? document.querySelectorAll(`[form="${form.id}"]`) : [])];
    btns.forEach((b) => (b.disabled = true));
    try { await f(form, e); } catch (err) { W.fail(err); } finally { btns.forEach((b) => (b.disabled = false)); }
  });
  ['input', 'change'].forEach((ev) =>
    document.addEventListener(ev, (e) => {
      const el = e.target.closest('[data-input]');
      if (!el || (ev === 'input' && el.tagName === 'SELECT')) return;
      const f = W.H.input[el.dataset.input];
      if (f) Promise.resolve().then(() => f(el, e)).catch(W.fail);
    }));

  /* ---------- sesi ---------- */
  async function loadRef() {
    const [s, j] = await Promise.all([
      W.sb.from('pengaturan').select('*').eq('id', 1).maybeSingle(),
      W.sb.from('jenis_imunisasi').select('*').order('usia_bulan').order('id'),
    ]);
    S.settings = s.data || { nama_posyandu: 'Posyandu', hari_pengingat: [3, 1], template_pesan: '' };
    S.jenis = j.data || [];
  }
  async function setSession(session) {
    if (!session) { S.user = S.profile = null; return; }
    S.user = session.user;
    let prof = null;
    for (let i = 0; i < 4 && !prof; i++) {
      const { data } = await W.sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
      prof = data;
      if (!prof) await sleep(500);
    }
    if (!prof) {
      S.user = null;
      await W.sb.auth.signOut();
      W.toast('Profil pengguna tidak ditemukan. Pastikan file supabase/schema.sql sudah dijalankan.', 'danger');
      return;
    }
    S.profile = prof;
    await loadRef();
  }

  /* ---------- layout ---------- */
  const brandHtml = (cls = '') => W.html`<a class="brand ${cls}" href="#/"><span class="logo"><svg width="22" height="22" viewBox="0 0 64 64"><path d="M10 46c9 0 11-7 18-13s13-4 26-15" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="53" cy="17" r="6" fill="#ffd0e2"/></svg></span><span>POSBINA<small>Posyandu Berbasis Informasi &amp; Pemantauan Anak</small></span></a>`;
  W.brandHtml = brandHtml;

  let shellRole = null;
  function ensureShell() {
    const role = S.profile.peran;
    if (shellRole === role && W.$('#content')) return;
    shellRole = role;
    W.$('#app').innerHTML = W.html`
      <div class="shell">
        <aside class="sidebar" id="sidebar">
          ${brandHtml()}
          <nav class="nav flex-column gap-1" id="nav">
            ${NAV[role].map(([r, l, i]) => W.html`<a class="nav-link" data-r="${r}" href="#/${r}"><i class="bi ${i}"></i>${l}</a>`)}
          </nav>
          <div class="me">
            <b>${S.profile.nama}</b>
            <span class="d-block mb-2 opacity-75">${PERAN[role]}</span>
            <button class="btn btn-sm btn-outline-light w-100" data-act="logout"><i class="bi bi-box-arrow-right me-1"></i>Keluar</button>
          </div>
        </aside>
        <div class="scrim" id="scrim" data-act="menu"></div>
        <div class="main">
          <div class="topbar no-print"><button class="btn btn-sm btn-outline-light" data-act="menu"><i class="bi bi-list fs-5"></i></button><strong>POSBINA</strong><span style="width:40px"></span></div>
          <main class="content" id="content"></main>
        </div>
      </div>`.s;
  }
  function setActive(page) {
    W.$$('#nav .nav-link').forEach((a) => a.classList.toggle('active', a.dataset.r === page || (page === 'kms' && a.dataset.r === 'kms')));
  }

  /* ---------- router ---------- */
  let token = 0;
  async function route() {
    const my = ++token;
    W.destroyCharts();
    const h = { act: {}, form: {}, input: {}, after: null };
    W.H = h;
    const raw = location.hash.replace(/^#\/?/, '');
    const [page = '', arg] = raw.split('/');

    if (!TERSETEL) return renderSetup();
    if (!S.user) {
      if (page === '') return W.Pages.home && W.Pages.home.render(h);
      if (page === 'jenis-imunisasi') return W.Pages['jenis-imunisasi'] && W.Pages['jenis-imunisasi'].render(h);
      if (page !== 'login') return W.go('#/login');
      return W.Pages.login.render(h);
    }
    if (page === 'login') return W.go('#/' + (S.profile.peran === 'ortu' ? 'kms' : 'dashboard'));
    if (page === '') { shellRole = null; return W.Pages.home.render(h); }

    const def = S.profile.peran === 'ortu' ? 'kms' : 'dashboard';
    const p = W.Pages[page];
    if (!p || !p.roles || !p.roles.includes(S.profile.peran)) return W.go('#/' + def);

    ensureShell();
    W.$('#sidebar').classList.remove('open'); W.$('#scrim').classList.remove('show');
    setActive(page);
    const box = W.$('#content');
    box.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary"></div></div>';
    try {
      const out = await p.render(arg, h);
      if (my !== token) return;
      box.innerHTML = out.s;
      window.scrollTo(0, 0);
      if (h.after) h.after();
    } catch (e) {
      if (my !== token) return;
      console.error(e);
      box.innerHTML = W.html`<div class="alert alert-danger"><b>Gagal memuat halaman.</b><br>${e.message || String(e)}<div class="mt-2"><button class="btn btn-sm btn-outline-danger" onclick="location.reload()">Muat ulang</button></div></div>`.s;
    }
  }
  W.route = route;

  function renderSetup() {
    shellRole = null;
    W.$('#app').innerHTML = W.html`
      <div class="auth-wrap"><div class="card auth-card" style="max-width:640px"><div class="card-body p-4">
        <h4 class="mb-2"><i class="bi bi-gear-fill text-primary me-2"></i>Konfigurasi Supabase belum diisi</h4>
        <p>Buka file <code>js/config.js</code>, lalu isi <code>SUPABASE_URL</code> dan <code>SUPABASE_ANON_KEY</code> dari
          <b>Supabase Dashboard &rarr; Project Settings &rarr; API</b>. Setelah itu muat ulang halaman ini.</p>
        <p class="mb-0 text-muted small">Pastikan juga <code>supabase/schema.sql</code> sudah dijalankan di SQL Editor. Panduan lengkap ada di <code>README.md</code>.</p>
      </div></div></div>`.s;
  }

  /* ---------- boot ---------- */
  async function boot() {
    if (!TERSETEL) return renderSetup();
    W.sb = W.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    try {
      const { data } = await W.sb.auth.getSession();
      await setSession(data.session);
    } catch (e) { W.fail(e); }
    W.sb.auth.onAuthStateChange((ev, session) => {
      const id = session && session.user && session.user.id;
      if (ev === 'SIGNED_OUT' && S.user) setTimeout(async () => { await setSession(null); route(); }, 0);
      if (ev === 'SIGNED_IN' && id && id !== (S.user && S.user.id)) setTimeout(async () => { await setSession(session); route(); }, 0);
    });
    window.addEventListener('hashchange', route);
    route();
  }
  W.setSession = setSession;
  W.refSettings = loadRef;
  window.addEventListener('DOMContentLoaded', boot);
})(window);
