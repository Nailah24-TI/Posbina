// =====================================================================
// POSBINA - Edge Function "kirim-pengingat"
// Tugas: (1) menyusun antrean pengingat imunisasi, (2) mengirimnya lewat
// WhatsApp, (3) menyimpan status pengiriman.
//
// Dipanggil oleh:
//   - tombol "Susun & kirim pengingat" di web (login sebagai Kader), atau
//   - pg_cron harian dengan header  x-cron-secret: <CRON_SECRET>
//
// Secret yang perlu diset (supabase secrets set ...):
//   WA_PROVIDER      = mock | fonnte | meta        (default: mock)
//   CRON_SECRET      = string acak panjang (untuk pg_cron)
//   -- bila fonnte:
//   FONNTE_TOKEN
//   -- bila meta (WhatsApp Business Platform / Cloud API resmi):
//   WA_PHONE_NUMBER_ID, WA_ACCESS_TOKEN, WA_TEMPLATE_NAME, WA_TEMPLATE_LANG (default id)
// =====================================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Hasil = { ok: boolean; respon: string };
const provider = () => (Deno.env.get("WA_PROVIDER") || "mock").toLowerCase().trim();

function normWa(raw: string): string {
  let d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d;
}

async function kirim(rawNo: string, pesan: string, ringkasan: string): Promise<Hasil> {
  const no = normWa(rawNo);
  if (no.length < 10) return { ok: false, respon: "Nomor WhatsApp tidak valid" };

  const p = provider();
  try {
    if (p === "fonnte") {
      const token = (Deno.env.get("FONNTE_TOKEN") ?? "").trim();
      if (!token) return { ok: false, respon: "Secret FONNTE_TOKEN belum diset di Supabase" };
      const r = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: { Authorization: token },
        body: new URLSearchParams({ target: no, message: pesan, countryCode: "62" }),
      });
      const j = await r.json().catch(() => ({}));
      const ok = r.ok && (j.status === true || j.status === "true");
      return { ok, respon: JSON.stringify(j).slice(0, 500) };
    }
    if (p === "meta") {
      const id = Deno.env.get("WA_PHONE_NUMBER_ID");
      const token = Deno.env.get("WA_ACCESS_TOKEN");
      const tpl = Deno.env.get("WA_TEMPLATE_NAME");
      const lang = Deno.env.get("WA_TEMPLATE_LANG") || "id";
      if (!id || !token) return { ok: false, respon: "WA_PHONE_NUMBER_ID / WA_ACCESS_TOKEN belum diset" };
      const body = tpl
        ? { messaging_product: "whatsapp", to: no, type: "template",
            template: { name: tpl, language: { code: lang },
              components: [{ type: "body", parameters: [{ type: "text", text: ringkasan }] }] } }
        : { messaging_product: "whatsapp", to: no, type: "text", text: { body: pesan } };
      const r = await fetch(`https://graph.facebook.com/v20.0/${id}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({}));
      return { ok: r.ok, respon: JSON.stringify(j).slice(0, 500) };
    }
    // mock: tidak mengirim apa pun, hanya mensimulasikan alur
    return { ok: true, respon: "[SIMULASI] WA_PROVIDER=mock, pesan tidak benar-benar dikirim" };
  } catch (e) {
    return { ok: false, respon: String((e as Error).message || e).slice(0, 500) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // --- otorisasi: pg_cron (secret) atau kader yang sedang login ---
    const secret = Deno.env.get("CRON_SECRET");
    let boleh = !!secret && req.headers.get("x-cron-secret") === secret;
    if (!boleh) {
      const auth = req.headers.get("Authorization") ?? "";
      const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
      const { data: { user } } = await userClient.auth.getUser();
      if (user) {
        const { data: p } = await admin.from("profiles").select("peran").eq("id", user.id).maybeSingle();
        boleh = p?.peran === "kader";
      }
    }
    if (!boleh) return json({ error: "Tidak berwenang. Masuk sebagai kader." }, 401);

    const body = await req.json().catch(() => ({}));

    // --- pesan uji ---
    if (body.test_to) {
      const r = await kirim(String(body.test_to), "Pesan uji POSBINA: sistem pengingat imunisasi berfungsi.", "uji coba sistem POSBINA");
      return json({ ok: r.ok, respon: r.respon, provider: provider() });
    }

    // --- 1) susun antrean ---
    const { data: disusun, error: e1 } = await admin.rpc("buat_antrean_pengingat");
    if (e1) throw e1;

    // --- 2) kirim yang sudah waktunya ---
    const { data: antre, error: e2 } = await admin.rpc("ambil_antrean_kirim");
    if (e2) throw e2;

    let terkirim = 0, gagal = 0;
    for (const n of antre ?? []) {
      const r = await kirim(n.no_tujuan, n.pesan, n.ringkasan ?? "");
      await admin.from("notifikasi_wa").update({
        status: r.ok ? "terkirim" : "gagal",
        respon: r.respon,
        dikirim_pada: new Date().toISOString(),
      }).eq("id", n.id);
      r.ok ? terkirim++ : gagal++;
      await sleep(400); // jeda agar tidak terkena pembatasan laju
    }
    return json({ disusun: disusun ?? 0, terkirim, gagal, provider: provider() });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
