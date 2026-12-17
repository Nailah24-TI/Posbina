/* POSBINA - halaman: KMS Digital (daftar & detail) dan Jadwal Imunisasi */
(function (W) {
  'use strict';
  const { html, $, S, q } = W;
  const sb = () => W.sb;

  /* ---------- status imunisasi ---------- */
  W.imStatus = (im) => {
    if (im.status === 'terjadwal') return im.tanggal_rencana < W.today() ? { label: 'Terlewat jadwal', level: 'danger' } : { label: 'Terjadwal', level: 'info' };
    if (im.status === 'diberikan') return { label: 'Diberikan', level: 'ok' };
    if (im.status === 'terlewat') return { label: 'Terlewat', level: 'danger' };
    return { label: 'Dibatalkan', level: 'na' };
  };
  const imBadge = (im) => W.Growth.badge(W.imStatus(im));

  /* ---------- aksi imunisasi (dipakai halaman KMS & Jadwal Imunisasi) ---------- */
  function registerImun(h, find, reload) {
    const foot = (id) => html`<button class="btn btn-light" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" type="submit" form="${id}">Simpan</button>`;
    h.act.imBerikan = (el) => {
      const im = find(el.dataset.id);
      W.openModal({
        title: 'Catat Imunisasi Diberikan',
        body: html`<form data-form="imBerikan" id="f-imb"><input type="hidden" name="id" value="${im.id}">
          <p class="mb-3"><b>${im.jenis_imunisasi.nama}</b></p>
          <div class="mb-3"><label class="form-label">Tanggal pemberian *</label><input class="form-control" type="date" name="tgl" required max="${W.today()}" value="${W.today()}"></div>
          <div class="mb-0"><label class="form-label">Catatan (lot/vaksin/reaksi, bila ada)</label><input class="form-control" name="catatan" maxlength="200" value="${im.catatan || ''}"></div></form>`,
        footer: foot('f-imb'),
      });
    };
    h.form.imBerikan = async (f) => {
      const d = W.fd(f);
      await q(sb().from('imunisasi').update({ status: 'diberikan', tanggal_pemberian: d.tgl, catatan: W.val(d.catatan), petugas_id: S.user.id }).eq('id', d.id));
      W.closeModal(); W.toast('Imunisasi dicatat sebagai diberikan.'); await reload();
    };
    h.act.imUbah = (el) => {
      const im = find(el.dataset.id);
      W.openModal({
        title: 'Ubah Tanggal Rencana',
        body: html`<form data-form="imUbah" id="f-imu"><input type="hidden" name="id" value="${im.id}">
          <p class="mb-3"><b>${im.jenis_imunisasi.nama}</b></p>
          <div class="mb-0"><label class="form-label">Tanggal rencana *</label><input class="form-control" type="date" name="tgl" required value="${im.tanggal_rencana}"></div></form>`,
        footer: foot('f-imu'),
      });
    };
    h.form.imUbah = async (f) => {
      const d = W.fd(f);
      await q(sb().from('imunisasi').update({ tanggal_rencana: d.tgl }).eq('id', d.id));
      W.closeModal(); W.toast('Tanggal rencana diperbarui.'); await reload();
    };
    h.act.imBatal = async (el) => {
      const im = find(el.dataset.id);
      if (!(await W.konfirmasi(html`Batalkan jadwal <b>${im.jenis_imunisasi.nama}</b>? Pengingat WhatsApp untuk jadwal ini tidak akan dikirim.`, { ok: 'Batalkan jadwal', danger: true }))) return;
      await q(sb().from('imunisasi').update({ status: 'dibatalkan' }).eq('id', im.id)); W.toast('Jadwal dibatalkan.'); await reload();
    };
    h.act.imKembali = async (el) => {
      const im = find(el.dataset.id);
      if (!(await W.konfirmasi(html`Kembalikan <b>${im.jenis_imunisasi.nama}</b> ke status terjadwal?`))) return;
      await q(sb().from('imunisasi').update({ status: 'terjadwal', tanggal_pemberian: null }).eq('id', im.id)); W.toast('Status dikembalikan.'); await reload();
    };
  }
  const aksiImun = (im) => W.isStaf() ? html`
    ${im.status === 'terjadwal' ? html`<button class="btn btn-sm btn-success" data-act="imBerikan" data-id="${im.id}" title="Tandai diberikan"><i class="bi bi-check2"></i></button>
      <button class="btn btn-sm btn-outline-secondary" data-act="imUbah" data-id="${im.id}" title="Ubah tanggal"><i class="bi bi-calendar2-event"></i></button>
      <button class="btn btn-sm btn-outline-danger" data-act="imBatal" data-id="${im.id}" title="Batalkan"><i class="bi bi-x-lg"></i></button>`
      : html`<button class="btn btn-sm btn-outline-secondary" data-act="imKembali" data-id="${im.id}" title="Kembalikan ke terjadwal"><i class="bi bi-arrow-counterclockwise"></i></button>`}` : '';

  /* =====================================================================
     KMS DIGITAL
     ===================================================================== */
  W.Pages.kms = {
    roles: ['kader', 'nakes', 'ortu'],
    async render(arg, h) { return arg ? detail(arg, h) : daftar(h); },
  };

  async function daftar(h) {
    const ortu = S.profile.peran === 'ortu';
    const bal = await q(sb().from('balita').select('id,nama,tanggal_lahir,jenis_kelamin,ibu(nama)').order('nama'));
    const pem = bal.length ? await q(sb().from('pemeriksaan').select('balita_id,tanggal,berat_kg,tinggi_cm').order('tanggal', { ascending: false }).order('created_at', { ascending: false }).limit(3000)) : [];
    const last = {};
    pem.forEach((p) => { if (!last[p.balita_id]) last[p.balita_id] = p; });
    let filter = '';

    const cards = () => {
      const rows = bal.filter((b) => !filter || b.nama.toLowerCase().includes(filter) || (b.ibu && b.ibu.nama.toLowerCase().includes(filter)));
      if (!bal.length) {
        return ortu
          ? html`<div class="card"><div class="card-body">${W.empty('bi-link-45deg', '')}<p class="text-center mb-1"><b>Belum ada data anak yang tertaut ke akun Anda.</b></p>
              <p class="text-center text-muted mb-0">${S.profile.email}</p></div></div>`
          : W.empty('bi-emoji-smile', 'Belum ada data balita.');
      }
      if (!rows.length) return W.empty('bi-search', 'Tidak ada balita yang cocok.');
      return html`<div class="row g-3">${rows.map((b) => {
        const p = last[b.id];
        const hh = p ? W.Growth.hitung(b, p) : null;
        return html`<div class="col-md-6 col-xl-4"><a class="card anak-card h-100" href="#/kms/${b.id}"><div class="card-body">
          <div class="d-flex gap-3 align-items-center mb-3"><div class="kms-head"><div class="avatar av-${b.jenis_kelamin}"><i class="bi bi-emoji-smile"></i></div></div>
            <div><div class="fw-bold fs-6 text-dark">${b.nama}</div><div class="small text-muted">${b.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} &middot; ${W.umurText(b.tanggal_lahir)}</div>${b.ibu ? html`<div class="small text-muted">Ibu/wali: ${b.ibu.nama}</div>` : ''}</div></div>
          ${hh ? html`<div class="small text-muted mb-1">Pengukuran terakhir ${W.fmtDate(p.tanggal)}</div>
            <div class="d-flex gap-1 flex-wrap">${p.berat_kg ? W.Growth.badge(hh.sbb) : ''}${p.tinggi_cm ? W.Growth.badge(hh.stb) : ''}</div>`
            : html`<div class="small text-muted">Belum ada pengukuran.</div>`}
        </div></a></div>`;
      })}</div>`;
    };
    h.input.cari = (el) => { filter = el.value.trim().toLowerCase(); $('#cards').innerHTML = cards().s; };
    return html`
      <div class="page-head"><div><h1>${ortu ? 'Anak Saya' : 'KMS Digital'}</h1><p>${ortu ? 'Pantau pertumbuhan dan jadwal imunisasi anak Anda.' : 'Pilih balita untuk melihat grafik pertumbuhan.'}</p></div>
        ${bal.length > 6 ? html`<div class="search" style="min-width:240px"><i class="bi bi-search"></i><input class="form-control" placeholder="Cari nama..." data-input="cari"></div>` : ''}</div>
      <div id="cards">${cards()}</div>`;
  }

  async function detail(id, h) {
    const load = async () => {
      const [b, pem, imu, tl] = await Promise.all([
        q(sb().from('balita').select('*,ibu(nama,no_wa,persetujuan_wa)').eq('id', id).maybeSingle()),
        q(sb().from('pemeriksaan').select('*').eq('balita_id', id).order('tanggal').order('created_at')),
        q(sb().from('imunisasi').select('*,jenis_imunisasi(nama,usia_bulan)').eq('balita_id', id).order('tanggal_rencana')),
        q(sb().from('tindak_lanjut').select('*').eq('balita_id', id).order('created_at', { ascending: false })),
      ]);
      return { b, pem, imu, tl };
    };
    let D = await load();
    if (!D.b) return html`<div class="alert alert-warning">Data balita tidak ditemukan atau Anda tidak memiliki akses. <a href="#/kms">Kembali</a></div>`;
    const staf = W.isStaf();
    const nm = {};
    if (staf && D.tl.length) (await q(sb().from('profiles').select('id,nama'))).forEach((p) => (nm[p.id] = p.nama));
    let ind = 'bb', range = 'auto', chart = null;

    const rows = () => D.pem.map((p) => ({ p, hh: W.Growth.hitung(D.b, p) }));
    const umurNow = W.umurBulan(D.b.tanggal_lahir);

    const drawChart = () => {
      if (chart) { chart.destroy(); W.charts = W.charts.filter((c) => c !== chart); chart = null; }
      const cv = $('#kms-canvas'); if (!cv) return;
      const key = ind === 'bb' ? 'berat_kg' : 'tinggi_cm';
      const pts = rows().filter((r) => r.p[key] !== null && r.hh.umur >= 0 && r.hh.umur <= 60).map((r) => ({ x: +r.hh.umur.toFixed(2), y: +r.p[key] }));
      const maxAge = Math.max(Math.min(umurNow, 60), ...pts.map((p) => p.x));
      const xmax = range === '60' ? 60 : range === '24' ? 24 : (maxAge > 22 ? 60 : 24);
      chart = W.track(W.Growth.chart(cv, { sex: D.b.jenis_kelamin, ind, pts, xmax }));
      const sub = $('#buku-sub');
      if (sub) sub.textContent = ind === 'bb' ? 'Berat badan menurut umur' : 'Panjang / tinggi badan menurut umur';
      const copy = ind === 'bb'
        ? { ok: ['Normal', 'Berat badan sesuai umur'], warn: ['Perlu perhatian', 'Kurang, atau risiko lebih'], danger: ['Sangat kurang', 'Gizi buruk, perlu perhatian segera'] }
        : { ok: ['Tidak stunting', 'Tinggi badan sesuai umur'], warn: ['Stunting', 'Tinggi badan pendek untuk umur'], danger: ['Stunting berat', 'Sangat pendek, perlu perhatian segera'] };
      const last = [...rows()].reverse().find((r) => r.p[key] !== null && r.hh.umur >= 0 && r.hh.umur <= 60);
      const lv = last ? (ind === 'bb' ? last.hh.sbb.level : last.hh.stb.level) : '';
      W.$$('#jalur .jalur').forEach((el) => {
        const c = copy[el.dataset.lv];
        if (c) { el.querySelector('b').textContent = c[0]; el.querySelector('span').textContent = c[1]; }
        el.classList.toggle('on', el.dataset.lv === lv);
      });
      const note = $('#jalur-note');
      if (note) {
        const st = last ? (ind === 'bb' ? last.hh.sbb : last.hh.stb) : null;
        note.textContent = st ? `Titik terakhir: ${st.label}.` : 'Belum ada titik pengukuran pada grafik ini.';
      }
      W.$$('[data-act="range"]').forEach((b) => { b.className = 'btn btn-sm ' + (b.dataset.v === range ? 'btn-primary' : 'btn-outline-primary'); });
    };
    h.act.ind = (el) => {
      ind = el.dataset.v;
      $('#b-bb').className = 'btn btn-sm ' + (ind === 'bb' ? 'btn-primary' : 'btn-outline-primary');
      $('#b-tb').className = 'btn btn-sm ' + (ind === 'tb' ? 'btn-primary' : 'btn-outline-primary');
      drawChart();
    };
    h.act.range = (el) => { range = el.dataset.v; drawChart(); };

    const redraw = async () => { D = await load(); $('#content').innerHTML = view().s; h.act.ind({ dataset: { v: ind } }); };
    registerImun(h, (i) => D.imu.find((x) => x.id === i), redraw);

    h.act.jadwalOto = async () => { const n = await q(sb().rpc('buat_jadwal_otomatis', { p_balita: id })); W.toast(n ? n + ' jadwal imunisasi ditambahkan.' : 'Semua jadwal sudah ada.'); await redraw(); };
    h.act.tambahUkur = () => { sessionStorage.setItem('pb_balita', id); W.go('#/pemeriksaan'); };
    h.form.tl = async (f) => {
      const d = W.fd(f);
      await q(sb().from('tindak_lanjut').insert({ balita_id: id, catatan: d.catatan.trim(), nakes_id: S.user.id }));
      W.toast('Tindak lanjut disimpan.'); await redraw();
    };
    h.act.hapusTl = async (el) => {
      if (!(await W.konfirmasi('Hapus catatan tindak lanjut ini?', { ok: 'Hapus', danger: true }))) return;
      await q(sb().from('tindak_lanjut').delete().eq('id', el.dataset.id)); await redraw();
    };

    const view = () => {
      const b = D.b, R = rows(), lastR = R[R.length - 1];
      const lewat60 = umurNow > 60;
      let prevBB = null;
      const withDelta = R.map((r) => { let d = null; if (r.p.berat_kg !== null) { if (prevBB !== null) d = r.p.berat_kg - prevBB; prevBB = r.p.berat_kg; } return { ...r, d }; }).reverse();
      const bbPts = R.filter((r) => r.p.berat_kg !== null);
      let arah = null;
      if (bbPts.length >= 2) {
        const d = bbPts[bbPts.length - 1].p.berat_kg - bbPts[bbPts.length - 2].p.berat_kg;
        arah = { naik: d > 0, d };
      }
      const perempuan = b.jenis_kelamin === 'P';
      return html`
        <div class="kms-page jk-${b.jenis_kelamin}">
        <div class="page-head no-print"><div><a href="#/kms" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> ${S.profile.peran === 'ortu' ? 'Anak saya' : 'Daftar KMS'}</a></div>
          <div class="d-flex gap-2 flex-wrap"><button class="btn btn-outline-primary" data-act="print"><i class="bi bi-printer me-1"></i>Cetak</button>
            ${staf ? html`<button class="btn btn-primary" data-act="tambahUkur"><i class="bi bi-clipboard2-plus me-1"></i>Tambah Pengukuran</button>` : ''}</div></div>

        <div class="card mb-3"><div class="card-body kms-head kms-ident d-flex flex-wrap gap-3 align-items-center">
          <div class="avatar av-${b.jenis_kelamin}"><i class="bi bi-emoji-smile"></i></div>
          <div class="flex-grow-1"><h1 class="h4 mb-1">${b.nama}</h1>
            <div class="text-muted">${perempuan ? 'Perempuan' : 'Laki-laki'} &middot; lahir ${W.fmtDate(b.tanggal_lahir)} &middot; umur <b>${W.umurText(b.tanggal_lahir)}</b>${b.ibu ? html` &middot; ibu/wali ${b.ibu.nama}` : ''}</div></div>
          ${lastR ? html`<div class="text-md-end"><div class="small text-muted mb-1">Pengukuran terakhir ${W.fmtDate(lastR.p.tanggal)}</div>
            <div class="d-flex gap-1 flex-wrap justify-content-md-end">${lastR.p.berat_kg !== null ? html`<span class="badge lv-muted">${W.num(lastR.p.berat_kg, 1)} kg</span>${W.Growth.badge(lastR.hh.sbb)}` : ''}${lastR.p.tinggi_cm !== null ? html`<span class="badge lv-muted">${W.num(lastR.p.tinggi_cm, 1)} cm</span>${W.Growth.badge(lastR.hh.stb)}` : ''}${lastR.hh.zlk !== null ? W.Growth.badge(lastR.hh.slk) : ''}${lastR.hh.slila ? W.Growth.badge(lastR.hh.slila) : ''}</div></div>` : ''}
        </div></div>

        <div class="buku-kms jk-${b.jenis_kelamin} mb-3">
          <div class="buku-top">
            <div><div class="buku-kicker">KARTU MENUJU SEHAT</div><h2 id="buku-sub">Berat badan menurut umur</h2></div>
            <div class="sex-pill">${perempuan ? 'Anak perempuan' : 'Anak laki-laki'}</div>
          </div>
          <div class="buku-tools no-print">
            <div class="btn-group"><button class="btn btn-sm btn-primary" id="b-bb" data-act="ind" data-v="bb">Berat badan</button><button class="btn btn-sm btn-outline-primary" id="b-tb" data-act="ind" data-v="tb">Tinggi badan</button></div>
            <div class="btn-group"><button class="btn btn-sm btn-outline-primary" data-act="range" data-v="24">0–24 bln</button><button class="btn btn-sm btn-outline-primary" data-act="range" data-v="60">0–60 bln</button></div>
          </div>
          <div class="buku-body">${lewat60 ? html`<div class="alert alert-secondary mb-0">Anak berusia lebih dari 60 bulan. Standar KMS ini berlaku untuk usia 0–60 bulan.</div>`
            : html`${arah ? html`<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div class="stempel ${arah.naik ? 'naik' : 'tidak'}"><i class="bi ${arah.naik ? 'bi-arrow-up-right' : 'bi-arrow-right'}"></i><span>${arah.naik ? 'BERAT BADAN NAIK' : 'BERAT BADAN TIDAK NAIK'}<small>dibanding pengukuran sebelumnya (${arah.d > 0 ? '+' : ''}${arah.d.toFixed(2).replace('.', ',')} kg)</small></span></div>
              </div>` : ''}
              <div class="chart-box"><canvas id="kms-canvas"></canvas></div>
              <div class="kms-legend">
                <span><i class="swatch" style="background:#7dcea0"></i>Jalur hijau · normal</span>
                <span><i class="swatch" style="background:#f6d365"></i>Jalur kuning · perlu perhatian</span>
                <span><i class="swatch" style="background:#f1948a"></i>Jalur merah · sangat kurang / sangat pendek</span>
                <span><i class="swatch anak"></i>Titik putih · pengukuran anak</span>
              </div>
              <div class="jalur-row" id="jalur">
                <div class="jalur hijau" data-lv="ok"><i class="bi bi-emoji-smile"></i><b>Normal</b><span>Jalur hijau</span></div>
                <div class="jalur kuning" data-lv="warn"><i class="bi bi-emoji-neutral"></i><b>Perlu perhatian</b><span>Jalur kuning</span></div>
                <div class="jalur merah" data-lv="danger"><i class="bi bi-emoji-frown"></i><b>Perlu ditinjau</b><span>Jalur merah</span></div>
              </div>
              <p class="small fw-semibold mt-2 mb-0" id="jalur-note"></p>`}
          </div>
        </div>

        ${lastR ? html`<div class="card mb-3"><div class="card-header"><i class="bi bi-clipboard2-pulse me-2"></i>Arti hasil pengukuran terakhir</div><div class="card-body">${W.Growth.kotak(lastR.hh, W.umurText(b.tanggal_lahir, lastR.p.tanggal))}</div></div>` : ''}

        <div class="card mb-3"><div class="card-header"><i class="bi bi-table me-2"></i>Riwayat pengukuran</div>
          <div class="card-body p-0">${withDelta.length ? html`<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Tanggal</th><th>Umur</th><th>BB (kg)</th><th>Selisih</th><th>TB/PB (cm)</th><th>LK (cm)</th><th>LILA (cm)</th><th>BB/U</th><th>TB/U</th><th>LK/U</th><th>LILA</th><th>Catatan</th></tr></thead><tbody>
            ${withDelta.map(({ p, hh, d }) => html`<tr><td class="text-nowrap">${W.fmtDate(p.tanggal)}</td><td class="text-nowrap">${W.umurText(b.tanggal_lahir, p.tanggal)}</td>
              <td>${W.num(p.berat_kg, 1)}</td><td class="${d !== null && d < 0 ? 'text-danger' : ''}">${d === null ? '-' : (d > 0 ? '+' : '') + d.toFixed(2).replace('.', ',')}</td>
              <td>${W.num(p.tinggi_cm, 1)}</td><td>${W.num(p.lingkar_kepala_cm, 1)}</td><td>${W.num(p.lingkar_lengan_cm, 1)}</td>
              <td>${hh.zbb !== null ? html`${W.Growth.badge(hh.sbb)}<div class="small text-muted">z ${W.Growth.zText(hh.zbb)}</div>` : '-'}</td>
              <td>${hh.ztb !== null ? html`${W.Growth.badge(hh.stb)}<div class="small text-muted">z ${W.Growth.zText(hh.ztb)}</div>` : '-'}</td>
              <td>${hh.zlk !== null ? html`${W.Growth.badge(hh.slk)}<div class="small text-muted">z ${W.Growth.zText(hh.zlk)}</div>` : '-'}</td>
              <td>${hh.slila ? W.Growth.badge(hh.slila) : '-'}</td><td>${p.catatan || ''}</td></tr>`)}
            </tbody></table></div>` : W.empty('bi-clipboard2', 'Belum ada pengukuran.')}</div></div>

        <div class="card mb-3"><div class="card-header d-flex justify-content-between align-items-center"><span><i class="bi bi-shield-check me-2"></i>Jadwal &amp; riwayat imunisasi</span>
          ${staf ? html`<button class="btn btn-sm btn-outline-primary no-print" data-act="jadwalOto"><i class="bi bi-magic me-1"></i>Buat jadwal otomatis</button>` : ''}</div>
          <div class="card-body p-0">${D.imu.length ? html`<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Imunisasi</th><th>Rencana</th><th>Status</th><th>Diberikan</th><th>Catatan</th>${staf ? html`<th class="no-print"></th>` : ''}</tr></thead><tbody>
            ${D.imu.map((im) => html`<tr><td class="fw-semibold">${im.jenis_imunisasi.nama}</td><td class="text-nowrap">${W.fmtDate(im.tanggal_rencana)}</td><td>${imBadge(im)}</td><td class="text-nowrap">${W.fmtDate(im.tanggal_pemberian)}</td><td>${im.catatan || ''}</td>
              ${staf ? html`<td class="text-end text-nowrap table-actions no-print">${aksiImun(im)}</td>` : ''}</tr>`)}</tbody></table></div>`
            : W.empty('bi-shield', 'Belum ada jadwal imunisasi.')}</div></div>

        <div class="card"><div class="card-header"><i class="bi bi-chat-square-text me-2"></i>Tindak lanjut tenaga kesehatan</div>
          <div class="card-body">
            ${D.tl.length ? html`<ul class="list-group list-group-flush mb-3">${D.tl.map((t) => html`<li class="list-group-item px-0 d-flex justify-content-between gap-3"><div><div>${t.catatan}</div><div class="small text-muted">${nm[t.nakes_id] || 'Tenaga kesehatan'} &middot; ${W.fmtDateTime(t.created_at)}</div></div>
              ${W.isKader() ? html`<button class="btn btn-sm btn-outline-danger align-self-start no-print" data-act="hapusTl" data-id="${t.id}"><i class="bi bi-trash"></i></button>` : ''}</li>`)}</ul>` : html`<p class="text-muted">Belum ada catatan tindak lanjut.</p>`}
            ${staf ? html`<form data-form="tl" class="no-print"><label class="form-label">Tambah catatan tindak lanjut</label><div class="input-group"><input class="form-control" name="catatan" required maxlength="500" placeholder="Tulis catatan tindak lanjut..."><button class="btn btn-primary" type="submit">Simpan</button></div></form>` : ''}
          </div></div>
        </div>`;
    };
    h.after = drawChart;
    return view();
  }

  /* =====================================================================
     JADWAL IMUNISASI (semua anak)
     ===================================================================== */
  W.Pages.imunisasi = {
    roles: ['kader', 'nakes', 'ortu'],
    async render(arg, h) {
      const st = { status: 'perlu', range: 'semua', q: '' };
      let list = [];
      const load = async () => { list = await q(sb().from('imunisasi').select('*,balita(id,nama,ibu(nama)),jenis_imunisasi(nama,usia_bulan)').order('tanggal_rencana').limit(3000)); };
      await load();
      const t = W.today();
      const filtered = () => list.filter((im) => {
        const s = W.imStatus(im).label;
        if (st.status === 'perlu' && im.status !== 'terjadwal') return false;
        if (st.status === 'terlewat' && !(im.status === 'terjadwal' && im.tanggal_rencana < t) && im.status !== 'terlewat') return false;
        if (st.status === 'terjadwal' && !(im.status === 'terjadwal' && im.tanggal_rencana >= t)) return false;
        if (st.status === 'diberikan' && im.status !== 'diberikan') return false;
        if (st.status === 'dibatalkan' && im.status !== 'dibatalkan') return false;
        if (st.range === '7' && !(im.tanggal_rencana >= t && im.tanggal_rencana <= W.addDays(t, 7))) return false;
        if (st.range === '30' && !(im.tanggal_rencana >= t && im.tanggal_rencana <= W.addDays(t, 30))) return false;
        if (st.range === 'bulan' && im.tanggal_rencana.slice(0, 7) !== t.slice(0, 7)) return false;
        const k = st.q.toLowerCase();
        if (k && !(im.balita.nama.toLowerCase().includes(k) || (im.balita.ibu && im.balita.ibu.nama.toLowerCase().includes(k)) || im.jenis_imunisasi.nama.toLowerCase().includes(k))) return false;
        return s || true;
      });
      const staf = W.isStaf();
      const tabel = () => {
        const rows = filtered();
        if (!rows.length) return W.empty('bi-shield-check', 'Tidak ada data imunisasi untuk filter ini.');
        return html`<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th>Balita</th><th>Imunisasi</th><th>Rencana</th><th>Status</th><th>Diberikan</th>${staf ? html`<th></th>` : ''}</tr></thead><tbody>
          ${rows.slice(0, 400).map((im) => html`<tr><td><a class="fw-semibold text-decoration-none" href="#/kms/${im.balita.id}">${im.balita.nama}</a>${im.balita.ibu ? html`<div class="small text-muted">${im.balita.ibu.nama}</div>` : ''}</td>
            <td>${im.jenis_imunisasi.nama}</td><td class="text-nowrap">${W.fmtDate(im.tanggal_rencana)}</td><td>${imBadge(im)}</td><td class="text-nowrap">${W.fmtDate(im.tanggal_pemberian)}</td>
            ${staf ? html`<td class="text-end text-nowrap table-actions">${aksiImun(im)}</td>` : ''}</tr>`)}
        </tbody></table></div>${rows.length > 400 ? html`<div class="p-3 small text-muted">Menampilkan 400 dari ${rows.length} data. Persempit dengan filter.</div>` : ''}`;
      };
      const draw = () => { $('#tbl').innerHTML = tabel().s; };
      h.input.fStatus = (el) => { st.status = el.value; draw(); };
      h.input.fRange = (el) => { st.range = el.value; draw(); };
      h.input.fCari = (el) => { st.q = el.value; draw(); };
      registerImun(h, (i) => list.find((x) => x.id === i), async () => { await load(); draw(); });
      h.after = draw;
      return html`
        <div class="page-head"><div><h1>Jadwal Imunisasi</h1><p>${staf ? 'Pantau jadwal dan catat imunisasi yang telah diberikan.' : 'Jadwal imunisasi anak Anda.'}</p></div>
          <a class="btn btn-outline-primary" href="#/jenis-imunisasi"><i class="bi bi-journal-medical me-1"></i>Jenis imunisasi</a></div>
        <div class="card"><div class="card-body">
          <div class="row g-2 mb-3">
            <div class="col-md-3"><select class="form-select" data-input="fStatus"><option value="perlu">Belum diberikan</option><option value="terlewat">Terlewat jadwal</option><option value="terjadwal">Terjadwal (akan datang)</option><option value="diberikan">Sudah diberikan</option><option value="dibatalkan">Dibatalkan</option><option value="semua">Semua</option></select></div>
            <div class="col-md-3"><select class="form-select" data-input="fRange"><option value="semua">Semua tanggal</option><option value="7">7 hari ke depan</option><option value="30">30 hari ke depan</option><option value="bulan">Bulan ini</option></select></div>
            <div class="col-md-6"><div class="search"><i class="bi bi-search"></i><input class="form-control" placeholder="Cari balita, ibu, atau jenis imunisasi..." data-input="fCari"></div></div>
          </div>
          <div id="tbl"></div>
        </div></div>`;
    },
  };
})(window);
