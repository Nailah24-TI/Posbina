/* =====================================================================
   POSBINA - util.js : helper umum + perhitungan standar pertumbuhan WHO
   ===================================================================== */
(function (W) {
  'use strict';

  /* ---------- Template HTML aman (auto-escape) ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  W.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  W.Raw = Raw;
  W.raw = (s) => new Raw(s);
  function val(v) {
    if (v instanceof Raw) return v.s;
    if (Array.isArray(v)) return v.map(val).join('');
    if (v === null || v === undefined || v === false) return '';
    return W.esc(v);
  }
  W.html = (strs, ...vals) =>
    new Raw(strs.reduce((a, s, i) => a + s + (i < vals.length ? val(vals[i]) : ''), ''));

  W.$ = (sel, root = document) => root.querySelector(sel);
  W.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Tanggal (zona Asia/Jakarta) ---------- */
  const fmtISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
  W.today = () => fmtISO.format(new Date());
  const D = (s) => new Date(s + 'T00:00:00Z');
  W.addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  W.diffDays = (a, b) => Math.round((D(a) - D(b)) / 864e5);
  W.fmtDate = (s) => (s ? new Date(s + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-');
  W.fmtDateTime = (s) => (s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-');
  W.monthStart = (s) => s.slice(0, 7) + '-01';
  W.monthEnd = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
  W.bulanNama = (ym) => new Date(ym + '-01T00:00:00Z').toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  /** umur dalam bulan penuh */
  W.umurBulanPenuh = (dob, ref = W.today()) => {
    const a = D(dob), b = D(ref);
    let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
    if (b.getUTCDate() < a.getUTCDate()) m--;
    return Math.max(0, m);
  };
  /** umur dalam bulan desimal (untuk kurva) */
  W.umurBulan = (dob, ref = W.today()) => W.diffDays(ref, dob) / 30.4375;
  W.umurText = (dob, ref = W.today()) => {
    const m = W.umurBulanPenuh(dob, ref);
    if (m < 1) return Math.max(0, W.diffDays(ref, dob)) + ' hari';
    const y = Math.floor(m / 12), mm = m % 12;
    return y > 0 ? `${y} th ${mm} bln` : `${mm} bln`;
  };

  /* ---------- Nomor WhatsApp ---------- */
  W.normWa = (s) => {
    let d = String(s || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('0')) d = '62' + d.slice(1);
    else if (d.startsWith('8')) d = '62' + d;
    return d;
  };
  W.maskWa = (s) => (s && s.length > 7 ? s.slice(0, 4) + '****' + s.slice(-3) : s || '-');

  W.num = (v, d = 1) => (v === null || v === undefined || v === '' ? '-' : Number(v).toFixed(d).replace('.', ','));

  /* ---------- CSV ---------- */
  W.downloadCSV = (nama, rows) => {
    const csv = rows.map((r) => r.map((c) => {
      const t = c === null || c === undefined ? '' : String(c);
      return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    }).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* =====================================================================
     STANDAR PERTUMBUHAN WHO 2006 (metode LMS) - usia 0-60 bulan
     ind: 'bb' = berat badan/umur (kg), 'tb' = panjang/tinggi badan/umur (cm)
     sex: 'L' | 'P'
     ===================================================================== */
  const G = {
    lms(sex, ind, m) {
      const t = W.WHO_LMS[sex][ind];
      m = Math.max(0, Math.min(60, m));
      const i = Math.floor(m), f = m - i;
      const a = t[i], b = t[Math.min(i + 1, 60)];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    },
    z(sex, ind, m, x) {
      if (x === null || x === undefined || x === '' || m < 0 || m > 60) return null;
      const [L, M, S] = G.lms(sex, ind, m);
      const z = L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
      return Number.isFinite(z) ? z : null;
    },
    nilai(sex, ind, m, z) {
      const [L, M, S] = G.lms(sex, ind, m);
      return L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
    },
    /** klasifikasi mengacu pada Permenkes No. 2 Tahun 2020 (standar antropometri anak) */
    status(ind, z) {
      if (z === null || z === undefined) return { label: 'Tidak dapat dihitung', level: 'na' };
      if (ind === 'bb') {
        if (z < -3) return { label: 'Berat badan sangat kurang', level: 'danger' };
        if (z < -2) return { label: 'Berat badan kurang', level: 'warn' };
        if (z <= 1) return { label: 'Berat badan normal', level: 'ok' };
        return { label: 'Risiko berat badan lebih', level: 'warn' };
      }
      if (z < -3) return { label: 'Sangat pendek', level: 'danger' };
      if (z < -2) return { label: 'Pendek', level: 'warn' };
      if (z <= 3) return { label: 'Tinggi badan normal', level: 'ok' };
      return { label: 'Tinggi', level: 'info' };
    },
    /** hitung semua indikator untuk satu pemeriksaan */
    hitung(balita, p) {
      const m = W.umurBulan(balita.tanggal_lahir, p.tanggal);
      const zbb = G.z(balita.jenis_kelamin, 'bb', m, p.berat_kg);
      const ztb = G.z(balita.jenis_kelamin, 'tb', m, p.tinggi_cm);
      return { umur: m, zbb, ztb, sbb: G.status('bb', zbb), stb: G.status('tb', ztb) };
    },
    /** apakah ada indikator yang perlu ditinjau tenaga kesehatan */
    perluTinjau(h) {
      return [h.sbb, h.stb].some((s) => s.level === 'danger' || s.level === 'warn' || s.level === 'info');
    },
    badge(s) {
      return W.html`<span class="badge lv-${s.level}">${s.label}</span>`;
    },
    zText(z) { return z === null || z === undefined ? '-' : (z > 0 ? '+' : '') + z.toFixed(1).replace('.', ','); },

    /**
     * Grafik seperti buku KMS: pita warna (merah / kuning / hijau), bukan garis polos.
     * BB/U: hijau = -2 s.d. +1 SD, kuning = kurang atau risiko lebih, merah = di bawah -3 SD.
     * TB/U: hijau = -2 s.d. +3 SD, kuning = pendek, merah = sangat pendek.
     */
    chart(canvas, { sex, ind, pts, xmax }) {
      const zones = ind === 'bb'
        ? [
          { z0: -3.7, z1: -3, fill: 'rgba(214, 69, 69, .34)', line: '#c0392b', label: 'Sangat kurang', ink: '#7a241c' },
          { z0: -3, z1: -2, fill: 'rgba(240, 184, 48, .5)', line: '#d4a017', label: 'Kurang', ink: '#7a5600' },
          { z0: -2, z1: 1, fill: 'rgba(46, 168, 107, .32)', line: '#1d9a58', label: 'Normal', ink: '#0f6b38' },
          { z0: 1, z1: 3.1, fill: 'rgba(240, 184, 48, .42)', line: '#d4a017', label: 'Risiko lebih', ink: '#7a5600' },
        ]
        : [
          { z0: -3.7, z1: -3, fill: 'rgba(214, 69, 69, .34)', line: '#c0392b', label: 'Sangat pendek', ink: '#7a241c' },
          { z0: -3, z1: -2, fill: 'rgba(240, 184, 48, .5)', line: '#d4a017', label: 'Pendek', ink: '#7a5600' },
          { z0: -2, z1: 3, fill: 'rgba(46, 168, 107, .26)', line: '#1d9a58', label: 'Normal', ink: '#0f6b38' },
          { z0: 3, z1: 3.8, fill: 'rgba(80, 140, 220, .28)', line: '#3f7fd0', label: 'Tinggi', ink: '#214f8f' },
        ];
      const kurva = (z) => Array.from({ length: xmax + 1 }, (_, m) => {
        const y = G.nilai(sex, ind, m, z);
        return { x: m, y: Number.isFinite(y) ? +y.toFixed(2) : null };
      });
      const sets = [{ data: kurva(zones[0].z0), borderWidth: 0, pointRadius: 0, fill: false, order: 5 }];
      zones.forEach((z) => {
        const edge = z.z1 === -2 || z.z1 === 1 || z.z1 === 3 || z.z1 === -3;
        sets.push({
          data: kurva(z.z1),
          borderColor: z.line,
          borderWidth: edge ? 1.6 : 1,
          borderDash: Math.abs(z.z1) === 3 ? [5, 4] : [],
          pointRadius: 0,
          tension: 0.32,
          fill: '-1',
          backgroundColor: z.fill,
          order: 4,
        });
      });
      sets.push({
        data: kurva(0),
        borderColor: 'rgba(15, 107, 56, .85)',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.32,
        fill: false,
        order: 3,
      });
      const titik = sex === 'P' ? '#c2256a' : '#2f6fbe';
      const unit = ind === 'bb' ? 'kg' : 'cm';
      sets.push({
        label: 'Pengukuran anak',
        data: pts,
        borderColor: '#3a1d2a',
        backgroundColor: '#fff',
        borderWidth: 2.6,
        pointRadius: 6,
        pointHoverRadius: 8,
        pointBackgroundColor: '#fff',
        pointBorderColor: titik,
        pointBorderWidth: 3,
        tension: 0,
        fill: false,
        order: 1,
      });
      const zonaPlugin = {
        id: 'kmsZona',
        afterDatasetsDraw(chart) {
          const meta = chart.options.plugins && chart.options.plugins.kmsZona;
          if (!meta) return;
          const { ctx, chartArea, scales } = chart;
          const xAt = Math.max(1, meta.xmax * 0.58);
          ctx.save();
          ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          meta.zones.forEach((z) => {
            const yA = G.nilai(meta.sex, meta.ind, xAt, z.z0);
            const yB = G.nilai(meta.sex, meta.ind, xAt, z.z1);
            if (!Number.isFinite(yA) || !Number.isFinite(yB)) return;
            const p1 = scales.y.getPixelForValue(yA);
            const p2 = scales.y.getPixelForValue(yB);
            const py = (p1 + p2) / 2;
            if (Math.abs(p1 - p2) < 22) return;
            if (py < chartArea.top + 10 || py > chartArea.bottom - 10) return;
            const px = scales.x.getPixelForValue(xAt);
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(255,255,255,.82)';
            ctx.strokeText(z.label, px, py);
            ctx.fillStyle = z.ink;
            ctx.fillText(z.label, px, py);
          });
          ctx.restore();
        },
      };
      const grid = sex === 'P' ? 'rgba(194, 37, 106, .1)' : 'rgba(47, 111, 190, .12)';
      return new W.Chart(canvas, {
        type: 'line',
        plugins: [zonaPlugin],
        data: { datasets: sets },
        options: {
          parsing: false, responsive: true, maintainAspectRatio: false, animation: { duration: 450 },
          interaction: { mode: 'nearest', intersect: false },
          scales: {
            x: {
              type: 'linear', min: 0, max: xmax,
              ticks: { stepSize: xmax > 30 ? 6 : 2, color: '#8d6576' },
              title: { display: true, text: 'Umur (bulan)', color: '#5c3a48', font: { weight: 700 } },
              grid: { color: grid },
            },
            y: {
              grace: '6%',
              ticks: { color: '#8d6576', callback: (v) => String(v).replace('.', ',') },
              title: { display: true, text: ind === 'bb' ? 'Berat badan (kg)' : 'Panjang / tinggi badan (cm)', color: '#5c3a48', font: { weight: 700 } },
              grid: { color: grid },
            },
          },
          plugins: {
            legend: { display: false },
            kmsZona: { sex, ind, xmax, zones },
            tooltip: {
              filter: (i) => i.dataset.label === 'Pengukuran anak',
              callbacks: {
                title: (items) => `Umur ${items[0].parsed.x.toFixed(1).replace('.', ',')} bulan`,
                label: (c) => {
                  const st = G.status(ind, G.z(sex, ind, c.parsed.x, c.parsed.y));
                  return `${String(c.parsed.y).replace('.', ',')} ${unit} · ${st.label}`;
                },
              },
            },
          },
        },
      });
    },
  };
  W.Growth = G;
})(window);
