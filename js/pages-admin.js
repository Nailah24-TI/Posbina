/* POSBINA - halaman: Notifikasi WhatsApp, Laporan, Pengguna, Pengaturan */
(function (W) {
  'use strict';
  const { html, $, S, q } = W;
  const sb = () => W.sb;

  /* =====================================================================
     NOTIFIKASI WHATSAPP
     ===================================================================== */
  const NOTIF = { menunggu: ['Menunggu', 'info'], terkirim: ['Terkirim', 'ok'], gagal: ['Gagal', 'danger'], dilewati: ['Dilewati', 'na'] };
  const hariList = () => (Array.isArray(S.settings.hari_pengingat) && S.settings.hari_pengingat.length ? S.settings.hari_pengingat : [3, 1]);
  const contohPesan = (tpl, posyandu) => String(tpl || '')
    .replaceAll('{nama_anak}', 'Aisyah')
    .replaceAll('{imunisasi}', 'Campak Rubela (MR)')
    .replaceAll('{tanggal}', '12-01-2027')
    .replaceAll('{posyandu}', posyandu || S.settings.nama_posyandu || 'Posyandu');
  const waChat = (pesan, meta) => html`<div class="wa-screen"><div class="wa-bar"><i class="bi bi-whatsapp me-1"></i>WhatsApp</div><div class="wa-thread"><div class="wa-bubble">${pesan || 'Pesan masih kosong.'}${meta ? html`<div class="wa-meta">${meta}</div>` : ''}</div></div></div>`;
  async function panggilFungsi(body) {
    const { data, error } = await sb().functions.invoke('kirim-pengingat', { body });
    if (error) {
      let m = error.message || 'Gagal memanggil fungsi.';
      try { const j = await error.context.json(); if (j && (j.error || j.message)) m = j.error || j.message; } catch (e) { /* abaikan */ }
      if (/not.?found|Failed to send|NOT_FOUND/i.test(m)) m = 'Layanan pengiriman WhatsApp belum tersedia. Hubungi administrator.';
      throw new Error(m);
    }
    if (data && data.error) throw new Error(data.error);
    return data;
  }

  W.Pages.notifikasi = {
    roles: ['kader'],
    async render(arg, h) {
      let list = [];
      const load = async () => { list = await q(sb().from('notifikasi_wa').select('*,balita(id,nama)').order('tanggal_kirim', { ascending: false }).order('created_at', { ascending: false }).limit(150)); };
      await load();
      const hitung = () => ['menunggu', 'terkirim', 'gagal', 'dilewati'].map((s) => [s, list.filter((n) => n.status === s).length]);
      const tabel = () => list.length ? html`<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th>Tgl kirim</th><th>Balita</th><th>Tujuan</th><th>Status</th><th>Pesan ke orang tua</th><th></th></tr></thead><tbody>
        ${list.map((n) => {
          const status = NOTIF[n.status] || ['Tidak dikenal', 'na'];
          const balita = n.balita;
          return html`<tr><td class="text-nowrap">${W.fmtDate(n.tanggal_kirim)}<div class="small text-muted">${n.jenis}</div></td><td>${balita ? html`<a class="text-decoration-none fw-semibold" href="#/kms/${balita.id}">${balita.nama}</a>` : '-'}</td>
          <td>${W.maskWa(n.no_tujuan)}</td><td><span class="badge lv-${status[1]}">${status[0]}</span>${n.dikirim_pada ? html`<div class="small text-muted">${W.fmtDateTime(n.dikirim_pada)}</div>` : ''}${n.status === 'gagal' && n.respon ? html`<div class="small text-danger mt-1">${n.respon}</div>` : ''}</td>
          <td style="min-width:240px">${waChat(n.pesan, n.status === 'terkirim' ? 'Terkirim' : n.jenis)}</td>
          <td class="text-end text-nowrap table-actions">${n.status === 'gagal' ? html`<button class="btn btn-sm btn-outline-primary" data-act="ulang" data-id="${n.id}" title="Kirim ulang"><i class="bi bi-arrow-repeat"></i></button>` : ''}
            ${n.status === 'menunggu' ? html`<button class="btn btn-sm btn-outline-secondary" data-act="lewati" data-id="${n.id}" title="Lewati"><i class="bi bi-skip-forward"></i></button>` : ''}</td></tr>`;
        })}
        </tbody></table></div>` : W.empty('bi-whatsapp', 'Belum ada riwayat notifikasi.');
      const draw = () => {
        $('#tbl').innerHTML = tabel().s;
        $('#cnt').innerHTML = hitung().map(([s, n]) => html`<div class="col-6 col-md-3"><div class="card"><div class="card-body py-3"><div class="small text-muted">${NOTIF[s][0]}</div><div class="fs-3 fw-bold">${n}</div></div></div></div>`).map(String).join('');
      };
      const reload = async () => { await load(); draw(); };

      h.act.proses = async (el) => {
        el.disabled = true;
        try {
          const r = await panggilFungsi({});
          if (r.provider === 'mock') {
            W.toast(`Mode masih SIMULASI (mock): antrean ${r.disusun}, disimulasikan ${r.terkirim}. Pesan belum dikirim ke WhatsApp nyata.`, 'danger');
          } else {
            W.toast(`Antrean baru: ${r.disusun}. Terkirim: ${r.terkirim}. Gagal: ${r.gagal}. (mode ${r.provider})`, r.gagal && !r.terkirim ? 'danger' : 'success');
          }
          await reload();
        } finally { el.disabled = false; }
      };
      h.form.uji = async (f) => {
        const no = W.normWa(W.fd(f).no);
        if (no.length < 10) return W.toast('Nomor tidak valid.', 'danger');
        const r = await panggilFungsi({ test_to: no });
        if (r.ok && r.provider === 'mock') {
          W.toast('Mode masih SIMULASI (WA_PROVIDER=mock). Pesan belum dikirim ke WhatsApp nyata.', 'danger');
        } else {
          W.toast(r.ok ? `Pesan uji dikirim (mode ${r.provider}).` : 'Pesan uji gagal: ' + r.respon, r.ok ? 'success' : 'danger');
        }
      };
      h.act.ulang = async (el) => { await q(sb().from('notifikasi_wa').update({ status: 'menunggu', respon: null }).eq('id', el.dataset.id)); W.toast('Dimasukkan kembali ke antrean.'); await reload(); };
      h.act.lewati = async (el) => { await q(sb().from('notifikasi_wa').update({ status: 'dilewati' }).eq('id', el.dataset.id)); await reload(); };
      h.after = draw;

      return html`
        <div class="page-head"><div><h1>Notifikasi WhatsApp</h1><p>Kelola pengiriman pengingat jadwal imunisasi.</p></div>
          <button class="btn btn-primary" data-act="proses"><i class="bi bi-send me-1"></i>Susun &amp; kirim pengingat</button></div>
        <div class="row g-3 mb-3" id="cnt"></div>
        <div class="row g-3">
          <div class="col-lg-8"><div class="card"><div class="card-header">Riwayat &amp; status pengiriman</div><div class="card-body p-0" id="tbl"></div></div></div>
          <div class="col-lg-4">
            <div class="card mb-3"><div class="card-header">Pesan uji</div><div class="card-body">
              <form data-form="uji"><label class="form-label">Nomor WhatsApp tujuan</label><div class="input-group"><input class="form-control" name="no" type="tel" placeholder="08xxxxxxxxxx" required><button class="btn btn-outline-primary" type="submit">Kirim</button></div></form></div></div>
            <div class="card"><div class="card-header">Contoh chat ke orang tua</div><div class="card-body">
              ${waChat(contohPesan(S.settings.template_pesan, S.settings.nama_posyandu), 'H-' + hariList().join(' dan H-'))}
              <div class="small text-muted mt-2">Nama, imunisasi, dan tanggal di atas adalah contoh. Pesan sungguhan memakai data anak.</div></div></div>
          </div>
        </div>`;
    },
  };

  /* =====================================================================
     LAPORAN
     ===================================================================== */
  const LEVEL_COL = { ok: '#2e9d62', warn: '#e0a100', danger: '#d64545', info: '#3f7fd0', na: '#c9a0b0' };
  W.Pages.laporan = {
    roles: ['kader', 'nakes'],
    async render(arg, h) {
      let ym = W.today().slice(0, 7);
      let D = null;

      const hitungData = async () => {
        const awal = ym + '-01', akhir = W.monthEnd(ym);
        const trenAwal = (() => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 6, 1)); return d.toISOString().slice(0, 10); })();
        const [ibu, balita, pem, imu, notif, tren] = await Promise.all([
          W.qcount(sb().from('ibu').select('id', { count: 'exact', head: true })),
          q(sb().from('balita').select('id,tanggal_lahir,jenis_kelamin')),
          q(sb().from('pemeriksaan').select('*,balita(id,nama,tanggal_lahir,jenis_kelamin)').gte('tanggal', awal).lte('tanggal', akhir).order('tanggal')),
          q(sb().from('imunisasi').select('*,balita(nama),jenis_imunisasi(nama)').gte('tanggal_rencana', awal).lte('tanggal_rencana', akhir).order('tanggal_rencana')),
          q(sb().from('notifikasi_wa').select('status').gte('tanggal_kirim', awal).lte('tanggal_kirim', akhir)),
          q(sb().from('pemeriksaan').select('tanggal').gte('tanggal', trenAwal).lte('tanggal', akhir)),
        ]);
        const kel = { '0-5 bln': 0, '6-11 bln': 0, '12-23 bln': 0, '24-59 bln': 0, '>= 60 bln': 0 };
        balita.forEach((b) => { const m = W.umurBulanPenuh(b.tanggal_lahir); kel[m < 6 ? '0-5 bln' : m < 12 ? '6-11 bln' : m < 24 ? '12-23 bln' : m < 60 ? '24-59 bln' : '>= 60 bln']++; });
        const rows = pem.map((p) => ({ p, hh: W.Growth.hitung(p.balita, p) }));
        const lastBy = {};
        rows.forEach((r) => { lastBy[r.p.balita_id] = r; });
        const distBB = {}, distTB = {};
        Object.values(lastBy).forEach((r) => {
          if (r.hh.umur > 60) return;
          if (r.p.berat_kg !== null) { const k = r.hh.sbb; distBB[k.label] = distBB[k.label] || { n: 0, level: k.level }; distBB[k.label].n++; }
          if (r.p.tinggi_cm !== null) { const k = r.hh.stb; distTB[k.label] = distTB[k.label] || { n: 0, level: k.level }; distTB[k.label].n++; }
        });
        const imS = { diberikan: 0, terjadwal: 0, terlewat: 0, dibatalkan: 0 };
        imu.forEach((i) => { const l = W.imStatus(i).label; imS[l === 'Diberikan' ? 'diberikan' : l === 'Terjadwal' ? 'terjadwal' : l === 'Dibatalkan' ? 'dibatalkan' : 'terlewat']++; });
        const nS = { menunggu: 0, terkirim: 0, gagal: 0, dilewati: 0 };
        notif.forEach((n) => nS[n.status]++);
        const bulan = []; { const [y, m] = ym.split('-').map(Number); for (let i = 5; i >= 0; i--) { const d = new Date(Date.UTC(y, m - 1 - i, 1)); bulan.push(d.toISOString().slice(0, 7)); } }
        const trenN = bulan.map((b) => tren.filter((t) => t.tanggal.slice(0, 7) === b).length);
        D = { ibu, nBal: balita.length, L: balita.filter((b) => b.jenis_kelamin === 'L').length, kel, rows, imu, imS, nS, distBB, distTB, bulan, trenN, uniq: new Set(pem.map((p) => p.balita_id)).size };
      };

      const donutPlugin = {
        id: 'donutTengah',
        afterDraw(chart) {
          const meta = chart.options.plugins && chart.options.plugins.donutTengah;
          if (!meta) return;
          const { ctx, chartArea } = chart;
          const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
          const cx = (chartArea.left + chartArea.right) / 2;
          const cy = (chartArea.top + chartArea.bottom) / 2;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#3d2430';
          ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(String(total), cx, cy - 2);
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#8d6576';
          ctx.fillText(meta.unit, cx, cy + 16);
          ctx.restore();
        },
      };
      const donutDist = (id, dist) => {
        const ent = Object.entries(dist);
        if (!ent.length || !$(id)) return;
        W.track(new W.Chart($(id), {
          type: 'doughnut',
          plugins: [donutPlugin],
          data: { labels: ent.map((e) => e[0]), datasets: [{ data: ent.map((e) => e[1].n), backgroundColor: ent.map((e) => LEVEL_COL[e[1].level]), borderColor: '#fff', borderWidth: 4, hoverOffset: 8 }] },
          options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { display: false }, donutTengah: { unit: 'balita' } } },
        }));
      };
      const draw = () => {
        W.destroyCharts();
        $('#lap').innerHTML = view().s;
        const cv = $('#c-tren');
        if (cv) {
          W.track(new W.Chart(cv, {
            type: 'line',
            data: {
              labels: D.bulan.map((b) => W.bulanNama(b).replace(/ \d{4}$/, '')),
              datasets: [{
                label: 'Jumlah pemeriksaan',
                data: D.trenN,
                borderColor: '#c2256a',
                backgroundColor: (c) => {
                  const { chart } = c;
                  const area = chart.chartArea;
                  if (!area) return 'rgba(194,37,106,.18)';
                  const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
                  g.addColorStop(0, 'rgba(194,37,106,.38)');
                  g.addColorStop(1, 'rgba(194,37,106,0)');
                  return g;
                },
                fill: true, tension: 0.42, borderWidth: 3,
                pointRadius: 5, pointHoverRadius: 7, pointBackgroundColor: '#fff', pointBorderColor: '#c2256a', pointBorderWidth: 2.5,
              }],
            },
            options: {
              responsive: true, maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, ticks: { precision: 0, color: '#8d6576' }, grid: { color: 'rgba(194,37,106,.08)' } }, x: { ticks: { color: '#8d6576' }, grid: { display: false } } },
            },
          }));
        }
        donutDist('#c-bb', D.distBB); donutDist('#c-tb', D.distTB);
      };
      const view = () => {
        const stat = (v, l) => html`<div class="col-6 col-md-3"><div class="card"><div class="card-body py-3"><div class="small text-muted">${l}</div><div class="fs-3 fw-bold">${v}</div></div></div></div>`;
        const warnaUmur = ['#a31858', '#c2256a', '#e0568a', '#f08ab0', '#d4a0c8'];
        const entUmur = Object.entries(D.kel);
        const totUmur = entUmur.reduce((a, [, v]) => a + v, 0);
        const pitaUmur = !totUmur
          ? html`<p class="text-muted mb-0">Belum ada data balita.</p>`
          : html`<div class="pita" role="img" aria-label="Sebaran umur balita">${entUmur.map(([k, v], i) => v ? html`<div class="pita-seg" style="flex:${v};background:${warnaUmur[i]}" title="${k}: ${v}">${v / totUmur >= 0.1 ? html`<span>${v}</span>` : ''}</div>` : '')}</div>
            <div class="pita-key">${entUmur.map(([k, v], i) => html`<span><i style="background:${warnaUmur[i]}"></i>${k} <b class="text-dark ms-1">${v}</b></span>`)}</div>`;
        const legend = (dist) => {
          const ent = Object.entries(dist);
          const tot = ent.reduce((a, e) => a + e[1].n, 0) || 1;
          return html`<ul class="donut-legend">${ent.map(([k, v]) => html`<li><i style="background:${LEVEL_COL[v.level]}"></i><span>${k}</span><b>${v.n}</b><em>${Math.round(v.n / tot * 100)}%</em></li>`)}</ul>`;
        };
        const donutCard = (id, dist, kosong) => Object.keys(dist).length
          ? html`<div class="donut-wrap"><div class="donut-canvas"><canvas id="${id}"></canvas></div>${legend(dist)}</div>`
          : W.empty('bi-pie-chart', kosong);
        return html`
          <div class="row g-3 mb-3">${stat(D.ibu, 'Ibu / wali terdaftar')}${stat(D.nBal, `Balita (L ${D.L} / P ${D.nBal - D.L})`)}${stat(D.rows.length, `Kunjungan pemeriksaan (${D.uniq} balita)`)}${stat(D.imu.length, 'Jadwal imunisasi bulan ini')}</div>
          <div class="row g-3 mb-3">
            <div class="col-lg-7"><div class="card h-100"><div class="card-header">Tren pemeriksaan 6 bulan terakhir</div><div class="card-body"><div style="height:240px"><canvas id="c-tren"></canvas></div></div></div></div>
            <div class="col-lg-5"><div class="card h-100"><div class="card-header">Sasaran menurut kelompok umur</div><div class="card-body">${pitaUmur}</div></div></div>
          </div>
          <div class="row g-3 mb-3">
            <div class="col-lg-6"><div class="card h-100"><div class="card-header">Status BB/U (pengukuran terakhir tiap balita)</div><div class="card-body">${donutCard('c-bb', D.distBB, 'Belum ada data.')}</div></div></div>
            <div class="col-lg-6"><div class="card h-100"><div class="card-header">Status TB/U (pengukuran terakhir tiap balita)</div><div class="card-body">${donutCard('c-tb', D.distTB, 'Belum ada data.')}</div></div></div>
          </div>
          <div class="row g-3">
            <div class="col-md-6"><div class="card h-100"><div class="card-header">Imunisasi (berdasarkan tanggal rencana)</div><div class="card-body p-0"><table class="table mb-0"><tbody>
              <tr><td>Diberikan</td><td class="text-end fw-bold">${D.imS.diberikan}</td></tr><tr><td>Terjadwal</td><td class="text-end fw-bold">${D.imS.terjadwal}</td></tr>
              <tr><td>Terlewat jadwal</td><td class="text-end fw-bold">${D.imS.terlewat}</td></tr><tr><td>Dibatalkan</td><td class="text-end fw-bold">${D.imS.dibatalkan}</td></tr></tbody></table></div></div></div>
            <div class="col-md-6"><div class="card h-100"><div class="card-header">Aktivitas pengingat WhatsApp</div><div class="card-body p-0"><table class="table mb-0"><tbody>
              <tr><td>Terkirim</td><td class="text-end fw-bold">${D.nS.terkirim}</td></tr><tr><td>Menunggu</td><td class="text-end fw-bold">${D.nS.menunggu}</td></tr>
              <tr><td>Gagal</td><td class="text-end fw-bold">${D.nS.gagal}</td></tr><tr><td>Dilewati</td><td class="text-end fw-bold">${D.nS.dilewati}</td></tr></tbody></table></div></div></div>
          </div>`;
      };

      h.input.bulan = async (el) => { if (!el.value) return; ym = el.value; await hitungData(); draw(); };
      h.act.csvPem = () => {
        const r = [['Tanggal', 'Nama balita', 'JK', 'Tanggal lahir', 'Umur (bulan)', 'BB (kg)', 'TB/PB (cm)', 'LK (cm)', 'LILA (cm)', 'z BB/U', 'Status BB/U', 'z TB/U', 'Status TB/U', 'z LK/U', 'Status LK/U', 'Status LILA', 'Catatan']];
        D.rows.forEach(({ p, hh }) => r.push([p.tanggal, p.balita.nama, p.balita.jenis_kelamin, p.balita.tanggal_lahir, hh.umur.toFixed(1), p.berat_kg ?? '', p.tinggi_cm ?? '', p.lingkar_kepala_cm ?? '', p.lingkar_lengan_cm ?? '', hh.zbb === null ? '' : hh.zbb.toFixed(2), hh.zbb !== null ? hh.sbb.label : '', hh.ztb === null ? '' : hh.ztb.toFixed(2), hh.ztb !== null ? hh.stb.label : '', hh.zlk === null ? '' : hh.zlk.toFixed(2), hh.zlk !== null ? hh.slk.label : '', hh.slila ? hh.slila.label : '', p.catatan || '']));
        W.downloadCSV(`posbina-pemeriksaan-${ym}.csv`, r);
      };
      h.act.csvImun = () => {
        const r = [['Balita', 'Imunisasi', 'Tanggal rencana', 'Status', 'Tanggal pemberian', 'Catatan']];
        D.imu.forEach((i) => r.push([i.balita.nama, i.jenis_imunisasi.nama, i.tanggal_rencana, W.imStatus(i).label, i.tanggal_pemberian || '', i.catatan || '']));
        W.downloadCSV(`posbina-imunisasi-${ym}.csv`, r);
      };
      await hitungData();
      h.after = draw;
      return html`
        <div class="page-head"><div><h1>Laporan</h1><p>Rekap kegiatan ${S.settings.nama_posyandu}.</p></div>
          <div class="d-flex gap-2 flex-wrap align-items-center no-print"><input type="month" class="form-control" style="width:auto" value="${ym}" max="${W.today().slice(0, 7)}" data-input="bulan">
            <button class="btn btn-outline-primary" data-act="csvPem"><i class="bi bi-download me-1"></i>CSV Pemeriksaan</button>
            <button class="btn btn-outline-primary" data-act="csvImun"><i class="bi bi-download me-1"></i>CSV Imunisasi</button>
            <button class="btn btn-primary" data-act="print"><i class="bi bi-printer me-1"></i>Cetak</button></div></div>
        <div id="lap"></div>`;
    },
  };

  /* =====================================================================
     PENGGUNA (kader)
     ===================================================================== */
  W.Pages.pengguna = {
    roles: ['kader'],
    async render(arg, h) {
      let profs = [], ibu = [];
      const load = async () => {
        [profs, ibu] = await Promise.all([q(sb().from('profiles').select('*').order('created_at')), q(sb().from('ibu').select('nama,user_id').not('user_id', 'is', null))]);
      };
      await load();
      const tabel = () => html`<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Peran</th><th>Tertaut ke ibu/wali</th><th>Terdaftar</th></tr></thead><tbody>
        ${profs.map((p) => html`<tr><td class="fw-semibold">${p.nama}${p.id === S.user.id ? html` <span class="badge lv-muted">Anda</span>` : ''}</td><td>${p.email}</td><td>${W.maskWa(p.no_wa)}</td>
          <td><select class="form-select form-select-sm" style="min-width:170px" data-input="peran" data-id="${p.id}" ${p.id === S.user.id ? 'disabled' : ''}>
            ${Object.entries(W.PERAN).map(([k, v]) => html`<option value="${k}" ${p.peran === k ? 'selected' : ''}>${v}</option>`)}</select></td>
          <td>${ibu.filter((i) => i.user_id === p.id).map((i) => i.nama).join(', ') || '-'}</td><td class="text-nowrap">${W.fmtDate(p.created_at.slice(0, 10))}</td></tr>`)}
        </tbody></table></div>`;
      h.input.peran = async (el) => {
        const p = profs.find((x) => x.id === el.dataset.id);
        if (el.value === p.peran) return;
        try { await q(sb().from('profiles').update({ peran: el.value }).eq('id', p.id)); p.peran = el.value; W.toast(`Peran ${p.nama} diubah menjadi ${W.PERAN[el.value]}.`); }
        catch (e) { el.value = p.peran; throw e; }
      };
      return html`
        <div class="page-head"><div><h1>Pengguna</h1><p>Kelola peran akun pengguna.</p></div></div>
        <div class="card"><div class="card-body p-0">${tabel()}</div></div>`;
    },
  };

  /* =====================================================================
     PENGATURAN (kader)
     ===================================================================== */
  W.Pages.pengaturan = {
    roles: ['kader'],
    async render(arg, h) {
      const tabelJenis = () => html`<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Imunisasi</th><th>Usia (bulan)</th><th>Aktif</th><th></th></tr></thead><tbody>
        ${S.jenis.map((j) => html`<tr><td>${j.nama}</td><td>${j.usia_bulan}</td><td>${j.aktif ? html`<span class="badge lv-ok">Ya</span>` : html`<span class="badge lv-muted">Tidak</span>`}</td>
          <td class="text-end table-actions"><button class="btn btn-sm btn-outline-secondary" data-act="editJenis" data-id="${j.id}"><i class="bi bi-pencil"></i></button></td></tr>`)}</tbody></table></div>`;
      const draw = () => { $('#jenis').innerHTML = tabelJenis().s; };

      h.input.tpl = () => {
        const f = document.querySelector('[data-form="set"]');
        const box = $('#wa-contoh');
        if (!f || !box) return;
        box.innerHTML = waChat(contohPesan(f.elements.template.value, f.elements.nama.value), 'Contoh chat').s;
      };
      h.form.set = async (f) => {
        const d = W.fd(f);
        const hari = [...new Set(d.hari.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 30))].sort((a, b) => b - a);
        if (!hari.length) return W.toast('Isi minimal satu hari pengingat (mis. 3,1).', 'danger');
        await q(sb().from('pengaturan').update({ nama_posyandu: d.nama.trim(), hari_pengingat: hari, template_pesan: d.template.trim() }).eq('id', 1));
        await W.refSettings(); W.toast('Pengaturan disimpan.');
      };
      const formJenis = (j = {}) => html`<form data-form="jenis" id="f-jenis"><input type="hidden" name="id" value="${j.id || ''}">
        <div class="mb-3"><label class="form-label">Nama imunisasi *</label><input class="form-control" name="nama" required maxlength="80" value="${j.nama || ''}"></div>
        <div class="mb-3"><label class="form-label">Usia pemberian (bulan) *</label><input class="form-control" type="number" min="0" max="120" name="usia" required value="${j.usia_bulan ?? ''}"></div>
        <div class="form-check"><input class="form-check-input" type="checkbox" name="aktif" id="ak" ${j.id && !j.aktif ? '' : 'checked'}><label class="form-check-label" for="ak">Aktif (dipakai pada jadwal otomatis)</label></div></form>`;
      const modalJenis = (title, j) => W.openModal({ title, body: formJenis(j), footer: html`<button class="btn btn-light" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" type="submit" form="f-jenis">Simpan</button>` });
      h.act.tambahJenis = () => modalJenis('Tambah Jenis Imunisasi', {});
      h.act.editJenis = (el) => modalJenis('Ubah Jenis Imunisasi', S.jenis.find((x) => String(x.id) === el.dataset.id));
      h.form.jenis = async (f) => {
        const d = W.fd(f);
        const row = { nama: d.nama.trim(), usia_bulan: +d.usia, aktif: !!f.elements.aktif.checked };
        if (d.id) await q(sb().from('jenis_imunisasi').update(row).eq('id', d.id)); else await q(sb().from('jenis_imunisasi').insert(row));
        await W.refSettings(); W.closeModal(); W.toast('Jenis imunisasi disimpan.'); draw();
      };
      h.after = draw;
      return html`
        <div class="page-head"><div><h1>Pengaturan</h1><p>Identitas Posyandu, pengingat WhatsApp, dan master imunisasi.</p></div></div>
        <div class="row g-3">
          <div class="col-lg-6"><div class="card"><div class="card-header">Posyandu &amp; pengingat</div><div class="card-body">
            <form data-form="set">
              <div class="mb-3"><label class="form-label">Nama Posyandu</label><input class="form-control" name="nama" required maxlength="80" value="${S.settings.nama_posyandu}"></div>
              <div class="mb-3"><label class="form-label">Hari pengingat sebelum jadwal</label><input class="form-control" name="hari" required placeholder="3, 1" value="${hariList().join(', ')}"></div>
              <div class="mb-3"><label class="form-label">Template pesan WhatsApp</label><textarea class="form-control" name="template" rows="6" required maxlength="900" data-input="tpl">${S.settings.template_pesan || ''}</textarea>
                <div class="form-text">Variabel: <code>{nama_anak}</code> <code>{imunisasi}</code> <code>{tanggal}</code> <code>{posyandu}</code></div></div>
              <div class="mb-3" id="wa-contoh">${waChat(contohPesan(S.settings.template_pesan, S.settings.nama_posyandu), 'Contoh chat')}</div>
              <button class="btn btn-primary" type="submit">Simpan Pengaturan</button>
            </form></div></div></div>
          <div class="col-lg-6"><div class="card"><div class="card-header d-flex justify-content-between align-items-center"><span>Master jadwal imunisasi</span><button class="btn btn-sm btn-outline-primary" data-act="tambahJenis"><i class="bi bi-plus-lg"></i> Tambah</button></div>
            <div class="card-body p-0" id="jenis"></div></div></div>
        </div>`;
    },
  };
})(window);
