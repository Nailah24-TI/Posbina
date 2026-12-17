/* POSBINA - halaman: Dashboard, Data Ibu & Balita, Pemeriksaan */
(function (W) {
  'use strict';
  const { html, raw, $, S, q, qcount } = W;
  const sb = () => W.sb;

  const LOG_OP = { INSERT: 'Menambah', UPDATE: 'Mengubah', DELETE: 'Menghapus' };
  const LOG_TBL = { ibu: 'data ibu', balita: 'data balita', pemeriksaan: 'hasil pemeriksaan', imunisasi: 'data imunisasi', tindak_lanjut: 'tindak lanjut' };
  const logText = (a) => { const [op, t] = a.split(' '); return (LOG_OP[op] || op) + ' ' + (LOG_TBL[t] || t); };
  W.empty = (icon, text) => html`<div class="empty"><i class="bi ${icon}"></i>${text}</div>`;

  /* =====================================================================
     DASHBOARD (kader & tenaga kesehatan)
     ===================================================================== */
  W.Pages.dashboard = {
    roles: ['kader', 'nakes'],
    async render() {
      const t = W.today();
      const [nBal, nIbu, nPem, nLewat, akan, nKirim, lat, logs, profs] = await Promise.all([
        qcount(sb().from('balita').select('id', { count: 'exact', head: true })),
        qcount(sb().from('ibu').select('id', { count: 'exact', head: true })),
        qcount(sb().from('pemeriksaan').select('id', { count: 'exact', head: true }).gte('tanggal', W.monthStart(t))),
        qcount(sb().from('imunisasi').select('id', { count: 'exact', head: true }).eq('status', 'terjadwal').lt('tanggal_rencana', t)),
        q(sb().from('imunisasi').select('id,tanggal_rencana,balita(id,nama),jenis_imunisasi(nama)').eq('status', 'terjadwal').gte('tanggal_rencana', t).lte('tanggal_rencana', W.addDays(t, 14)).order('tanggal_rencana').limit(8)),
        qcount(sb().from('notifikasi_wa').select('id', { count: 'exact', head: true }).eq('status', 'terkirim').gte('dikirim_pada', W.addDays(t, -30))),
        q(sb().from('pemeriksaan').select('balita_id,tanggal,berat_kg,tinggi_cm,balita(id,nama,tanggal_lahir,jenis_kelamin)').order('tanggal', { ascending: false }).order('created_at', { ascending: false }).limit(1000)),
        q(sb().from('log_aktivitas').select('*').order('created_at', { ascending: false }).limit(8)),
        q(sb().from('profiles').select('id,nama')),
      ]);
      const nama = Object.fromEntries(profs.map((p) => [p.id, p.nama]));

      const seen = new Set(), tinjau = [];
      lat.forEach((p) => {
        if (seen.has(p.balita_id) || !p.balita) return;
        seen.add(p.balita_id);
        const hh = W.Growth.hitung(p.balita, p);
        if (hh.umur <= 60 && W.Growth.perluTinjau(hh)) tinjau.push({ p, hh });
      });

      const stat = (ico, cls, v, l) => html`<div class="col-6 col-xl-3"><div class="card h-100"><div class="card-body stat"><div class="ico ${cls}"><i class="bi ${ico}"></i></div><div><div class="v">${v}</div><div class="l">${l}</div></div></div></div></div>`;
      return html`
        <div class="page-head">
          <div><h1>Dashboard</h1><p>${S.settings.nama_posyandu} &middot; ${W.fmtDate(t)}</p></div>
          ${W.isKader() ? html`<div class="d-flex gap-2 flex-wrap">
            <a class="btn btn-primary" href="#/pemeriksaan"><i class="bi bi-clipboard2-plus me-1"></i>Input Pemeriksaan</a>
            <a class="btn btn-outline-primary" href="#/data"><i class="bi bi-person-plus me-1"></i>Data Sasaran</a></div>` : ''}
        </div>
        <div class="row g-3 mb-3">
          ${stat('bi-emoji-smile-fill', 'ico-teal', nBal, `Balita terdaftar (${nIbu} ibu/wali)`)}
          ${stat('bi-clipboard2-pulse-fill', 'ico-coral', nPem, 'Pemeriksaan bulan ini')}
          ${stat('bi-exclamation-triangle-fill', 'ico-amber', nLewat, 'Imunisasi terlewat jadwal')}
          ${stat('bi-whatsapp', 'ico-blue', nKirim, 'Pengingat terkirim (30 hari)')}
        </div>
        <div class="row g-3">
          <div class="col-lg-6"><div class="card h-100"><div class="card-header"><i class="bi bi-calendar-event me-2"></i>Imunisasi 14 hari ke depan</div>
            <div class="card-body p-0">${akan.length ? html`<ul class="list-group list-group-flush">${akan.map((i) => html`
              <li class="list-group-item d-flex justify-content-between align-items-center">
                <div><a class="fw-semibold text-decoration-none" href="#/kms/${i.balita.id}">${i.balita.nama}</a><div class="small text-muted">${i.jenis_imunisasi.nama}</div></div>
                <span class="badge lv-info">${W.fmtDate(i.tanggal_rencana)}</span></li>`)}</ul>` : W.empty('bi-calendar-check', 'Tidak ada jadwal dalam 14 hari ke depan.')}</div>
            <div class="card-footer bg-transparent text-end"><a href="#/imunisasi" class="small fw-semibold">Lihat semua jadwal &rarr;</a></div></div></div>
          <div class="col-lg-6"><div class="card h-100"><div class="card-header"><i class="bi bi-eye me-2"></i>Perlu ditinjau tenaga kesehatan</div>
            <div class="card-body p-0">${tinjau.length ? html`<ul class="list-group list-group-flush">${tinjau.slice(0, 8).map(({ p, hh }) => html`
              <li class="list-group-item"><div class="d-flex justify-content-between"><a class="fw-semibold text-decoration-none" href="#/kms/${p.balita.id}">${p.balita.nama}</a><span class="small text-muted">${W.fmtDate(p.tanggal)}</span></div>
                <div class="mt-1 d-flex gap-1 flex-wrap">${hh.sbb.level !== 'ok' ? W.Growth.badge(hh.sbb) : ''}${hh.stb.level !== 'ok' ? W.Growth.badge(hh.stb) : ''}</div></li>`)}</ul>` : W.empty('bi-check2-circle', 'Tidak ada hasil pengukuran terakhir yang perlu ditinjau.')}</div></div></div>
          <div class="col-12"><div class="card"><div class="card-header"><i class="bi bi-clock-history me-2"></i>Aktivitas terbaru</div>
            <div class="card-body p-0">${logs.length ? html`<table class="table mb-0"><tbody>${logs.map((l) => html`<tr><td>${logText(l.aksi)}</td><td class="text-muted">${nama[l.user_id] || '-'}</td><td class="text-muted text-end">${W.fmtDateTime(l.created_at)}</td></tr>`)}</tbody></table>` : W.empty('bi-clock', 'Belum ada aktivitas.')}</div></div></div>
        </div>`;
    },
  };

  /* =====================================================================
     DATA IBU & BALITA
     ===================================================================== */

W.Pages.data = {
  roles: ['kader', 'nakes'],

  async render(arg, h) {
    const st = { tab: 'balita', q: '' };
    const kader = W.isKader();

    let ibu = [];
    let prof = {};
    let akunOrtu = [];

    // Memuat data ibu, balita, dan SEMUA akun orang tua
    const load = async () => {
      const hasil = await Promise.all([
        q(
          sb().from('ibu')
            .select('*,balita(*)')
            .order('nama')
        ),
        q(
          sb().from('profiles')
            .select('id,nama,email,no_wa,peran')
            .eq('peran', 'ortu')
            .order('nama')
        ),
      ]);

      ibu = hasil[0] || [];
      akunOrtu = hasil[1] || [];

      prof = {};
      akunOrtu.forEach((p) => {
        prof[p.id] = p;
      });
    };

    await load();

    const match = (s) =>
      !st.q || String(s || '').toLowerCase().includes(st.q.toLowerCase());

    // Mencari akun yang sudah tertaut
    const ibuTertaut = (userId) =>
      ibu.find((i) => i.user_id === userId);

    // Tabel balita
    const tabelBalita = () => {
      const rows = ibu
        .flatMap((i) =>
          (i.balita || []).map((b) => ({ ...b, ibu: i }))
        )
        .filter((b) => match(b.nama) || match(b.ibu.nama))
        .sort((a, b) => a.nama.localeCompare(b.nama));

      if (!rows.length) {
        return W.empty(
          'bi-emoji-smile',
          st.q ? 'Tidak ada balita yang cocok.' : 'Belum ada data balita.'
        );
      }

      return html`
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Nama balita</th>
                <th>JK</th>
                <th>Tgl lahir</th>
                <th>Umur</th>
                <th>Ibu / wali</th>
                <th class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((b) => html`
                <tr>
                  <td>
                    <a class="fw-semibold text-decoration-none" href="#/kms/${b.id}">
                      ${b.nama}
                    </a>
                  </td>
                  <td>${b.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</td>
                  <td>${W.fmtDate(b.tanggal_lahir)}</td>
                  <td>${W.umurText(b.tanggal_lahir)}</td>
                  <td>${b.ibu.nama}</td>
                  <td class="text-end table-actions text-nowrap">
                    <a class="btn btn-sm btn-outline-primary" href="#/kms/${b.id}">
                      <i class="bi bi-graph-up-arrow"></i>
                    </a>
                    ${kader ? html`
                      <button class="btn btn-sm btn-outline-secondary"
                        data-act="editBalita" data-id="${b.id}">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-danger"
                        data-act="hapusBalita" data-id="${b.id}">
                        <i class="bi bi-trash"></i>
                      </button>
                    ` : ''}
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      `;
    };

    // Tabel ibu / wali
    const tabelIbu = () => {
      const rows = ibu.filter((i) =>
        match(i.nama) ||
        match(i.alamat || '') ||
        (i.balita || []).some((b) => match(b.nama))
      );

      if (!rows.length) {
        return W.empty(
          'bi-people',
          st.q ? 'Tidak ada data yang cocok.' : 'Belum ada data ibu / wali.'
        );
      }

      return html`
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Nama ibu / wali</th>
                <th>Alamat</th>
                <th>WhatsApp</th>
                <th>Persetujuan</th>
                <th>Akun</th>
                <th>Balita</th>
                <th class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((i) => html`
                <tr>
                  <td class="fw-semibold">${i.nama}</td>
                  <td>${i.alamat || '-'}</td>
                  <td>${W.maskWa(i.no_wa)}</td>
                  <td>
                    <span class="badge ${i.persetujuan_data ? 'lv-ok' : 'lv-warn'}">Data</span>
                    <span class="badge ${i.persetujuan_wa ? 'lv-ok' : 'lv-muted'}">WA</span>
                  </td>
                  <td>
                    ${i.user_id && prof[i.user_id]
                      ? html`<span class="small">${prof[i.user_id].nama}</span>`
                      : html`<span class="text-muted small">Belum tertaut</span>`}
                  </td>
                  <td>${(i.balita || []).length}</td>
                  <td class="text-end table-actions text-nowrap">
                    ${kader ? html`
                      <button class="btn btn-sm btn-outline-primary"
                        data-act="tambahBalita" data-id="${i.id}" title="Tambah balita">
                        <i class="bi bi-plus-lg"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-secondary"
                        data-act="tautkan" data-id="${i.id}" title="Tautkan akun orang tua">
                        <i class="bi bi-link-45deg"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-secondary"
                        data-act="editIbu" data-id="${i.id}">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-danger"
                        data-act="hapusIbu" data-id="${i.id}">
                        <i class="bi bi-trash"></i>
                      </button>
                    ` : ''}
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      `;
    };

    // Tabel semua akun orang tua yang mendaftar
    const tabelAkunOrtu = () => {
      const rows = akunOrtu.filter((p) =>
        match(p.nama) ||
        match(p.email) ||
        match(p.no_wa)
      );

      if (!rows.length) {
        return W.empty(
          'bi-person-circle',
          st.q ? 'Tidak ada akun yang cocok.' : 'Belum ada akun orang tua yang terdaftar.'
        );
      }

      return html`
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Nama orang tua</th>
                <th>Email</th>
                <th>WhatsApp</th>
                <th>Status tautan</th>
                <th>Data ibu / wali</th>
                <th class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((p) => {
                const tertaut = ibuTertaut(p.id);

                return html`
                  <tr>
                    <td class="fw-semibold">${p.nama || '-'}</td>
                    <td>${p.email || '-'}</td>
                    <td>${p.no_wa ? W.maskWa(p.no_wa) : '-'}</td>
                    <td>
                      ${tertaut
                        ? html`<span class="badge lv-ok">Sudah tertaut</span>`
                        : html`<span class="badge lv-warn">Belum tertaut</span>`}
                    </td>
                    <td>${tertaut ? tertaut.nama : '-'}</td>
                    <td class="text-end">
                      ${kader && tertaut
                        ? html`
                          <button class="btn btn-sm btn-outline-danger"
                            data-act="lepas" data-id="${tertaut.id}">
                            Lepas tautan
                          </button>
                        `
                        : ''}
                    </td>
                  </tr>
                `;
              })}
            </tbody>
          </table>
        </div>
      `;
    };

    // Menggambar isi tabel dan tab
    const drawTbl = () => {
      const isi =
        st.tab === 'balita' ? tabelBalita() :
        st.tab === 'ibu' ? tabelIbu() :
        tabelAkunOrtu();

      $('#tbl').innerHTML = isi.s;

      $('#tb-balita').className =
        'btn ' + (st.tab === 'balita' ? 'btn-primary' : 'btn-outline-primary');

      $('#tb-ibu').className =
        'btn ' + (st.tab === 'ibu' ? 'btn-primary' : 'btn-outline-primary');

      $('#tb-akun').className =
        'btn ' + (st.tab === 'akun' ? 'btn-primary' : 'btn-outline-primary');
    };

    const reload = async () => {
      await load();
      drawTbl();
    };

    h.act.tab = (el) => {
      st.tab = el.dataset.v;
      drawTbl();
    };

    h.input.cari = (el) => {
      st.q = el.value;
      drawTbl();
    };

    // Form ibu
    const formIbu = (i = {}) => html`
      <form data-form="ibu" id="f-ibu">
        <input type="hidden" name="id" value="${i.id || ''}">

        <div class="mb-3">
          <label class="form-label">Nama ibu / wali *</label>
          <input class="form-control" name="nama" required maxlength="80"
            value="${i.nama || ''}">
        </div>

        <div class="mb-3">
          <label class="form-label">Alamat</label>
          <textarea class="form-control" name="alamat" rows="2"
            maxlength="200">${i.alamat || ''}</textarea>
        </div>

        <div class="mb-3">
          <label class="form-label">Nomor WhatsApp</label>
          <input class="form-control" type="tel" name="no_wa"
            placeholder="08xxxxxxxxxx" maxlength="20" value="${i.no_wa || ''}">
        </div>

        <div class="form-check mb-2">
          <input class="form-check-input" type="checkbox"
            name="persetujuan_data" id="pd"
            ${i.persetujuan_data ? 'checked' : ''} required>
          <label class="form-check-label" for="pd">
            Ibu/wali menyetujui data dirinya dan anaknya dicatat di sistem ini *
          </label>
        </div>

        <div class="form-check mb-3">
          <input class="form-check-input" type="checkbox"
            name="persetujuan_wa" id="pw"
            ${i.persetujuan_wa ? 'checked' : ''}>
          <label class="form-check-label" for="pw">
            Ibu/wali menyetujui menerima pengingat imunisasi lewat WhatsApp
          </label>
        </div>

        <div>
          <label class="form-label">Catatan</label>
          <input class="form-control" name="catatan" maxlength="200"
            value="${i.catatan || ''}">
        </div>
      </form>
    `;

    h.act.tambahIbu = () => W.openModal({
      title: 'Tambah Ibu / Wali',
      body: formIbu(),
      footer: html`
        <button class="btn btn-light" data-bs-dismiss="modal">Batal</button>
        <button class="btn btn-primary" type="submit" form="f-ibu">Simpan</button>
      `,
    });

    h.act.editIbu = (el) => {
      const i = ibu.find((x) => x.id === el.dataset.id);

      W.openModal({
        title: 'Ubah Ibu / Wali',
        body: formIbu(i),
        footer: html`
          <button class="btn btn-light" data-bs-dismiss="modal">Batal</button>
          <button class="btn btn-primary" type="submit" form="f-ibu">Simpan</button>
        `,
      });
    };

    h.form.ibu = async (f) => {
      const d = W.fd(f);
      const wa = W.normWa(d.no_wa);
      const pwa = !!f.elements.persetujuan_wa.checked;

      if (pwa && !wa) {
        return W.toast('Isi nomor WhatsApp bila ibu/wali menyetujui pengingat.', 'danger');
      }

      const old = d.id ? ibu.find((x) => x.id === d.id) : null;

      const row = {
        nama: d.nama.trim(),
        alamat: W.val(d.alamat),
        no_wa: wa || null,
        catatan: W.val(d.catatan),
        persetujuan_data: !!f.elements.persetujuan_data.checked,
        persetujuan_wa: pwa,
        tanggal_persetujuan:
          pwa || f.elements.persetujuan_data.checked
            ? (old && old.tanggal_persetujuan) || W.today()
            : null,
      };

      if (d.id) {
        await q(sb().from('ibu').update(row).eq('id', d.id));
      } else {
        await q(sb().from('ibu').insert(row));
      }

      W.closeModal();
      W.toast('Data ibu / wali disimpan.');
      await reload();
    };

    h.act.hapusIbu = async (el) => {
      const i = ibu.find((x) => x.id === el.dataset.id);

      if (!(await W.konfirmasi(
        html`Hapus <b>${i.nama}</b> beserta ${(i.balita || []).length}
        balita, seluruh riwayat pemeriksaan, dan imunisasinya?`,
        { ok: 'Hapus', danger: true }
      ))) return;

      await q(sb().from('ibu').delete().eq('id', i.id));
      W.toast('Data dihapus.');
      await reload();
    };

    // Form balita
    const formBalita = (b = {}, ibuId = '') => html`
      <form data-form="balita" id="f-balita">
        <input type="hidden" name="id" value="${b.id || ''}">

        <div class="mb-3">
          <label class="form-label">Ibu / wali *</label>
          <select class="form-select" name="ibu_id" required>
            <option value="">- pilih -</option>
            ${ibu.map((i) => html`
              <option value="${i.id}"
                ${(b.ibu_id || ibuId) === i.id ? 'selected' : ''}>
                ${i.nama}
              </option>
            `)}
          </select>
        </div>

        <div class="mb-3">
          <label class="form-label">Nama balita *</label>
          <input class="form-control" name="nama" required maxlength="80"
            value="${b.nama || ''}">
        </div>

        <div class="row g-3 mb-3">
          <div class="col-7">
            <label class="form-label">Tanggal lahir *</label>
            <input class="form-control" type="date" name="tanggal_lahir"
              required max="${W.today()}"
              min="${W.addDays(W.today(), -365 * 7)}"
              value="${b.tanggal_lahir || ''}">
          </div>

          <div class="col-5">
            <label class="form-label">Jenis kelamin *</label>
            <select class="form-select" name="jenis_kelamin" required>
              <option value="">-</option>
              <option value="L" ${b.jenis_kelamin === 'L' ? 'selected' : ''}>Laki-laki</option>
              <option value="P" ${b.jenis_kelamin === 'P' ? 'selected' : ''}>Perempuan</option>
            </select>
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label">Catatan</label>
          <input class="form-control" name="catatan" maxlength="200"
            value="${b.catatan || ''}">
        </div>

        ${b.id ? '' : html`
          <div class="form-check">
            <input class="form-check-input" type="checkbox" name="jadwal" id="jd" checked>
            <label class="form-check-label" for="jd">
              Buat jadwal imunisasi otomatis dari tanggal lahir
            </label>
          </div>
        `}
      </form>
    `;

    const modalBalita = (title, b, ibuId) => W.openModal({
      title,
      body: formBalita(b, ibuId),
      footer: html`
        <button class="btn btn-light" data-bs-dismiss="modal">Batal</button>
        <button class="btn btn-primary" type="submit" form="f-balita">Simpan</button>
      `,
    });

    h.act.tambahBalita = (el) => {
      if (!ibu.length) {
        return W.toast('Tambahkan data ibu / wali terlebih dahulu.', 'danger');
      }

      modalBalita('Tambah Balita', {}, el.dataset.id || '');
    };

    h.act.editBalita = (el) => {
      const b = ibu.flatMap((i) => i.balita || [])
        .find((x) => x.id === el.dataset.id);

      modalBalita('Ubah Balita', b);
    };

    h.form.balita = async (f) => {
      const d = W.fd(f);

      const row = {
        ibu_id: d.ibu_id,
        nama: d.nama.trim(),
        tanggal_lahir: d.tanggal_lahir,
        jenis_kelamin: d.jenis_kelamin,
        catatan: W.val(d.catatan),
      };

      if (d.id) {
        await q(sb().from('balita').update(row).eq('id', d.id));
      } else {
        const nb = await q(
          sb().from('balita').insert(row).select().single()
        );

        if (f.elements.jadwal && f.elements.jadwal.checked) {
          await q(sb().rpc('buat_jadwal_otomatis', { p_balita: nb.id }));
        }
      }

      W.closeModal();
      W.toast('Data balita disimpan.');
      await reload();
    };

    h.act.hapusBalita = async (el) => {
      const b = ibu.flatMap((i) => i.balita || [])
        .find((x) => x.id === el.dataset.id);

      if (!(await W.konfirmasi(
        html`Hapus <b>${b.nama}</b> beserta seluruh riwayat pemeriksaan dan imunisasinya?`,
        { ok: 'Hapus', danger: true }
      ))) return;

      await q(sb().from('balita').delete().eq('id', b.id));
      W.toast('Data balita dihapus.');
      await reload();
    };

    // Tautkan akun orang tua dari daftar akun profiles
    h.act.tautkan = (el) => {
      const i = ibu.find((x) => x.id === el.dataset.id);

      const tersedia = akunOrtu.filter((p) => {
        const tertaut = ibuTertaut(p.id);
        return !tertaut || tertaut.id === i.id;
      });

      W.openModal({
        title: 'Tautkan Akun Orang Tua',
        body: html`
          <form data-form="tautkan" id="f-tautkan">
            <input type="hidden" name="id" value="${i.id}">

            <div class="mb-3">
              <label class="form-label">Ibu / wali</label>
              <input class="form-control" value="${i.nama}" disabled>
            </div>

            <div class="mb-0">
              <label class="form-label">Pilih akun orang tua *</label>
              <select class="form-select" name="email" required>
                <option value="">- Pilih akun -</option>
                ${tersedia.map((p) => html`
                  <option value="${p.email}"
                    ${i.user_id === p.id ? 'selected' : ''}>
                    ${p.nama || 'Tanpa nama'} - ${p.email}
                  </option>
                `)}
              </select>

              ${tersedia.length === 0
                ? html`<div class="small text-danger mt-2">
                    Tidak ada akun orang tua yang tersedia untuk ditautkan.
                  </div>`
                : ''}
            </div>
          </form>
        `,
        footer: html`
          ${i.user_id ? html`
            <button class="btn btn-outline-danger me-auto"
              data-act="lepas" data-id="${i.id}">
              Lepas tautan
            </button>
          ` : ''}
          <button class="btn btn-light" data-bs-dismiss="modal">Batal</button>
          <button class="btn btn-primary" type="submit" form="f-tautkan"
            ${tersedia.length === 0 ? 'disabled' : ''}>
            Tautkan
          </button>
        `,
      });
    };

    h.form.tautkan = async (f) => {
      const d = W.fd(f);

      const nama = await q(
        sb().rpc('tautkan_ortu', {
          p_ibu: d.id,
          p_email: d.email,
        })
      );

      W.closeModal();
      W.toast('Akun ' + nama + ' berhasil ditautkan.');
      await reload();
    };

    h.act.lepas = async (el) => {
      await q(
        sb().from('ibu')
          .update({ user_id: null })
          .eq('id', el.dataset.id)
      );

      W.closeModal();
      W.toast('Tautan akun dilepas.');
      await reload();
    };

    h.after = drawTbl;

    return html`
      <div class="page-head">
        <div>
          <h1>Data Ibu &amp; Balita</h1>
          <p>${kader
            ? 'Kelola data sasaran dan akun orang tua Posyandu.'
            : 'Data sasaran Posyandu (hanya lihat).'}</p>
        </div>

        ${kader ? html`
          <div class="d-flex gap-2 flex-wrap">
            <button class="btn btn-outline-primary" data-act="tambahIbu">
              <i class="bi bi-person-plus me-1"></i>Ibu / Wali
            </button>
            <button class="btn btn-primary" data-act="tambahBalita">
              <i class="bi bi-plus-lg me-1"></i>Balita
            </button>
          </div>
        ` : ''}
      </div>

      <div class="card">
        <div class="card-body">
          <div class="d-flex flex-wrap gap-2 justify-content-between mb-3">
            <div class="btn-group pill-tabs">
              <button class="btn btn-primary" id="tb-balita"
                data-act="tab" data-v="balita">
                Balita
              </button>

              <button class="btn btn-outline-primary" id="tb-ibu"
                data-act="tab" data-v="ibu">
                Ibu / Wali
              </button>

              ${kader ? html`
                <button class="btn btn-outline-primary" id="tb-akun"
                  data-act="tab" data-v="akun">
                  Akun Orang Tua
                  <span class="badge bg-light text-dark ms-1">${akunOrtu.length}</span>
                </button>
              ` : ''}
            </div>

            <div class="search" style="min-width:240px">
              <i class="bi bi-search"></i>
              <input class="form-control" placeholder="Cari nama, email..."
                data-input="cari">
            </div>
          </div>

          <div id="tbl"></div>
        </div>
      </div>
    `;
  },
};
 

  /* =====================================================================
     PEMERIKSAAN
     ===================================================================== */
  W.Pages.pemeriksaan = {
    roles: ['kader', 'nakes'],
    async render(arg, h) {
      const kader = W.isKader();
      let balita = await q(sb().from('balita').select('id,nama,tanggal_lahir,jenis_kelamin,ibu(nama)').order('nama'));
      let recent = [];
      const loadRecent = async () => { recent = await q(sb().from('pemeriksaan').select('*,balita(id,nama,tanggal_lahir,jenis_kelamin)').order('created_at', { ascending: false }).limit(15)); };
      await loadRecent();
      const pre = sessionStorage.getItem('pb_balita') || '';
      sessionStorage.removeItem('pb_balita');
      let filter = '';

      const opsi = (sel) => balita.filter((b) => !filter || b.nama.toLowerCase().includes(filter) || (b.ibu && b.ibu.nama.toLowerCase().includes(filter)))
        .map((b) => html`<option value="${b.id}" ${b.id === sel ? 'selected' : ''}>${b.nama} (${b.jenis_kelamin === 'L' ? 'L' : 'P'}, ${W.umurText(b.tanggal_lahir)}) - ${b.ibu ? b.ibu.nama : ''}</option>`);

      const tabel = () => recent.length ? html`<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th>Tanggal</th><th>Balita</th><th>BB (kg)</th><th>TB/PB (cm)</th><th>LK (cm)</th><th>LILA (cm)</th><th>Hasil</th><th></th></tr></thead><tbody>
        ${recent.map((p) => { const hh = W.Growth.hitung(p.balita, p); return html`<tr>
          <td>${W.fmtDate(p.tanggal)}</td><td><a class="text-decoration-none fw-semibold" href="#/kms/${p.balita.id}">${p.balita.nama}</a></td>
          <td>${W.num(p.berat_kg, 1)}</td><td>${W.num(p.tinggi_cm, 1)}</td><td>${W.num(p.lingkar_kepala_cm, 1)}</td><td>${W.num(p.lingkar_lengan_cm, 1)}</td>
          <td>${p.berat_kg !== null ? W.Growth.badge(hh.sbb) : ''} ${p.tinggi_cm !== null ? W.Growth.badge(hh.stb) : ''} ${hh.zlk !== null ? W.Growth.badge(hh.slk) : ''} ${hh.slila ? W.Growth.badge(hh.slila) : ''}</td>
          <td class="text-end table-actions text-nowrap"><button class="btn btn-sm btn-outline-secondary" data-act="editPem" data-id="${p.id}"><i class="bi bi-pencil"></i></button>
            ${kader ? html` <button class="btn btn-sm btn-outline-danger" data-act="hapusPem" data-id="${p.id}"><i class="bi bi-trash"></i></button>` : ''}</td></tr>`; })}
        </tbody></table></div>` : W.empty('bi-clipboard2', 'Belum ada pemeriksaan.');
      const drawRecent = () => { $('#recent').innerHTML = tabel().s; };

      const angka = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
      /* hasil perhitungan langsung */
      const hasilHtml = (b, tgl, bb, tb, lk, lila) => {
        if (!b || !tgl) return '';
        const hh = W.Growth.hitung(b, { tanggal: tgl, berat_kg: bb, tinggi_cm: tb, lingkar_kepala_cm: lk, lingkar_lengan_cm: lila });
        if (hh.umur < 0) return html`<div class="alert alert-danger py-2 mb-0">Tanggal pemeriksaan sebelum tanggal lahir.</div>`;
        if (!bb && !tb && !lk && !lila) return '';
        const ganjil = [hh.zbb, hh.ztb, hh.zlk].some((z) => z !== null && Math.abs(z) > 5);
        const batas = hh.umur > 60 ? html`<div class="alert alert-secondary py-2">Standar berat, tinggi, dan lingkar kepala ini berlaku untuk usia 0–60 bulan.</div>` : '';
        return html`${batas}${W.Growth.kotak(hh, W.umurText(b.tanggal_lahir, tgl))}${ganjil ? html`<div class="small text-danger mt-2"><i class="bi bi-exclamation-triangle me-1"></i>Nilai sangat jauh dari standar. Periksa kembali angka yang dimasukkan.</div>` : ''}`;
      };
      const live = () => {
        const f = $('#f-pem'); if (!f) return;
        const b = balita.find((x) => x.id === f.elements.balita_id.value);
        $('#live').innerHTML = hasilHtml(b, f.elements.tanggal.value, angka(f.elements.berat_kg.value), angka(f.elements.tinggi_cm.value), angka(f.elements.lingkar_kepala_cm.value), angka(f.elements.lingkar_lengan_cm.value)).toString();
      };
      h.input.live = live;
      h.input.cariBalita = (el) => {
        filter = el.value.trim().toLowerCase();
        const s = $('#sel-balita'); const cur = s.value;
        s.innerHTML = '<option value="">- pilih balita -</option>' + opsi(cur).map(String).join('');
        live();
      };

      h.form.pem = async (f) => {
        const d = W.fd(f);
        const b = balita.find((x) => x.id === d.balita_id);
        if (!b) return W.toast('Pilih balita terlebih dahulu.', 'danger');
        if (d.tanggal < b.tanggal_lahir) return W.toast('Tanggal pemeriksaan tidak boleh sebelum tanggal lahir.', 'danger');
        const bb = d.berat_kg ? +d.berat_kg : null, tb = d.tinggi_cm ? +d.tinggi_cm : null, lk = d.lingkar_kepala_cm ? +d.lingkar_kepala_cm : null, lila = d.lingkar_lengan_cm ? +d.lingkar_lengan_cm : null;
        if (!bb && !tb && !lk && !lila) return W.toast('Isi minimal satu pengukuran.', 'danger');
        await q(sb().from('pemeriksaan').insert({ balita_id: b.id, tanggal: d.tanggal, berat_kg: bb, tinggi_cm: tb, lingkar_kepala_cm: lk, lingkar_lengan_cm: lila, catatan: W.val(d.catatan), petugas_id: S.user.id }));
        const hh = W.Growth.hitung(b, { tanggal: d.tanggal, berat_kg: bb, tinggi_cm: tb, lingkar_kepala_cm: lk, lingkar_lengan_cm: lila });
        W.toast('Pemeriksaan ' + b.nama + ' tersimpan.');
        $('#hasil-simpan').innerHTML = html`<div class="alert alert-success d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"><div><b>${b.nama}</b> tersimpan.</div><a class="btn btn-sm btn-success" href="#/kms/${b.id}">Lihat KMS</a></div>${W.Growth.kotak(hh, W.umurText(b.tanggal_lahir, d.tanggal))}`.s;
        ['berat_kg', 'tinggi_cm', 'lingkar_kepala_cm', 'lingkar_lengan_cm', 'catatan'].forEach((n) => (f.elements[n].value = ''));
        f.elements.balita_id.value = ''; $('#live').innerHTML = '';
        await loadRecent(); drawRecent();
      };

      /* ubah & hapus */
      h.act.editPem = (el) => {
        const p = recent.find((x) => x.id === el.dataset.id);
        W.openModal({
          title: 'Ubah Pemeriksaan - ' + p.balita.nama,
          body: html`<form data-form="pemEdit" id="f-pemedit"><input type="hidden" name="id" value="${p.id}">
            <div class="mb-3"><label class="form-label">Tanggal</label><input class="form-control" type="date" name="tanggal" required max="${W.today()}" min="${p.balita.tanggal_lahir}" value="${p.tanggal}"></div>
            <div class="row g-3 mb-3"><div class="col-6"><label class="form-label">BB (kg)</label><input class="form-control" type="number" step="0.01" min="0.5" max="39" name="berat_kg" value="${p.berat_kg ?? ''}"></div>
              <div class="col-6"><label class="form-label">TB/PB (cm)</label><input class="form-control" type="number" step="0.1" min="25" max="149" name="tinggi_cm" value="${p.tinggi_cm ?? ''}"></div>
              <div class="col-6"><label class="form-label">Lingkar kepala (cm)</label><input class="form-control" type="number" step="0.1" min="20" max="69" name="lingkar_kepala_cm" value="${p.lingkar_kepala_cm ?? ''}"></div>
              <div class="col-6"><label class="form-label">LILA (cm)</label><input class="form-control" type="number" step="0.1" min="6" max="25" name="lingkar_lengan_cm" value="${p.lingkar_lengan_cm ?? ''}"></div></div>
            <div class="mb-0"><label class="form-label">Catatan</label><input class="form-control" name="catatan" maxlength="200" value="${p.catatan || ''}"></div></form>`,
          footer: html`<button class="btn btn-light" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" type="submit" form="f-pemedit">Simpan</button>`,
        });
      };
      h.form.pemEdit = async (f) => {
        const d = W.fd(f);
        if (!d.berat_kg && !d.tinggi_cm && !d.lingkar_kepala_cm && !d.lingkar_lengan_cm) return W.toast('Isi minimal satu pengukuran.', 'danger');
        await q(sb().from('pemeriksaan').update({ tanggal: d.tanggal, berat_kg: d.berat_kg ? +d.berat_kg : null, tinggi_cm: d.tinggi_cm ? +d.tinggi_cm : null, lingkar_kepala_cm: d.lingkar_kepala_cm ? +d.lingkar_kepala_cm : null, lingkar_lengan_cm: d.lingkar_lengan_cm ? +d.lingkar_lengan_cm : null, catatan: W.val(d.catatan) }).eq('id', d.id));
        W.closeModal(); W.toast('Pemeriksaan diperbarui.'); await loadRecent(); drawRecent();
      };
      h.act.hapusPem = async (el) => {
        if (!(await W.konfirmasi('Hapus hasil pemeriksaan ini?', { ok: 'Hapus', danger: true }))) return;
        await q(sb().from('pemeriksaan').delete().eq('id', el.dataset.id)); W.toast('Pemeriksaan dihapus.'); await loadRecent(); drawRecent();
      };

      h.after = () => { drawRecent(); live(); };
      return html`
        <div class="page-head"><div><h1>Pemeriksaan</h1><p>Catat hasil pengukuran balita.</p></div></div>
        <div class="row g-3">
          <div class="col-lg-5"><div class="card"><div class="card-header">Formulir pengukuran</div><div class="card-body">
            <form data-form="pem" id="f-pem" data-input="live">
              <div class="mb-2"><div class="search"><i class="bi bi-search"></i><input class="form-control form-control-sm" placeholder="Cari nama balita / ibu..." data-input="cariBalita"></div></div>
              <div class="mb-3"><label class="form-label">Balita *</label><select class="form-select" name="balita_id" id="sel-balita" required data-input="live"><option value="">- pilih balita -</option>${opsi(pre)}</select></div>
              <div class="mb-3"><label class="form-label">Tanggal pemeriksaan *</label><input class="form-control" type="date" name="tanggal" required max="${W.today()}" value="${W.today()}" data-input="live"></div>
              <div class="row g-3 mb-3">
                <div class="col-6"><label class="form-label">Berat badan (kg)</label><input class="form-control" type="number" inputmode="decimal" step="0.01" min="0.5" max="39" name="berat_kg" placeholder="mis. 8,4" data-input="live"></div>
                <div class="col-6"><label class="form-label">Panjang/tinggi (cm)</label><input class="form-control" type="number" inputmode="decimal" step="0.1" min="25" max="149" name="tinggi_cm" placeholder="mis. 70,5" data-input="live"></div>
                <div class="col-6"><label class="form-label">Lingkar kepala (cm)</label><input class="form-control" type="number" inputmode="decimal" step="0.1" min="20" max="69" name="lingkar_kepala_cm" placeholder="mis. 44" data-input="live"></div>
                <div class="col-6"><label class="form-label">Lingkar lengan / LILA (cm)</label><input class="form-control" type="number" inputmode="decimal" step="0.1" min="6" max="25" name="lingkar_lengan_cm" placeholder="mis. 13,5" data-input="live"></div>
              </div>
              <div class="mb-3"><label class="form-label">Catatan</label><input class="form-control" name="catatan" maxlength="200"></div>
              <div id="live" class="mb-3"></div>
              <button class="btn btn-primary w-100" type="submit"><i class="bi bi-check2-circle me-1"></i>Simpan Pemeriksaan</button>
            </form></div></div></div>
          <div class="col-lg-7"><div id="hasil-simpan"></div><div class="card"><div class="card-header">Pemeriksaan terbaru</div><div class="card-body p-0" id="recent"></div></div></div>
        </div>`;
    },
  };
})(window);
