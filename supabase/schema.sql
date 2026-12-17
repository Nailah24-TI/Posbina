-- =====================================================================
--  POSBINA - Skema database Supabase (PostgreSQL)
--  Cara pakai: Supabase Dashboard > SQL Editor > New query > tempel
--  seluruh isi file ini > Run. Aman dijalankan ulang (idempotent).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- Profil pengguna (1 baris per akun Supabase Auth)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nama        text not null,
  email       text,
  no_wa       text,
  peran       text not null default 'ortu' check (peran in ('kader','nakes','ortu')),
  created_at  timestamptz not null default now()
);

-- Pengaturan Posyandu (selalu 1 baris)
create table if not exists public.pengaturan (
  id              int primary key default 1 check (id = 1),
  nama_posyandu   text not null default 'Posyandu',
  hari_pengingat  int[] not null default '{3,1}',
  template_pesan  text not null default
    'Yth. Ibu/Bapak, kami mengingatkan bahwa jadwal imunisasi {imunisasi} untuk {nama_anak} direncanakan pada {tanggal} di {posyandu}. Mohon membawa Buku KIA. Jika jadwal perlu dikonfirmasi atau diubah, silakan menghubungi kader Posyandu. Terima kasih.'
);
insert into public.pengaturan (id) values (1) on conflict do nothing;

-- Ibu / wali
create table if not exists public.ibu (
  id                  uuid primary key default gen_random_uuid(),
  nama                text not null,
  alamat              text,
  no_wa               text,
  persetujuan_data    boolean not null default false,
  persetujuan_wa      boolean not null default false,
  tanggal_persetujuan date,
  user_id             uuid references public.profiles(id) on delete set null, -- akun orang tua yang tertaut
  catatan             text,
  created_at          timestamptz not null default now()
);

-- Balita
create table if not exists public.balita (
  id             uuid primary key default gen_random_uuid(),
  ibu_id         uuid not null references public.ibu(id) on delete cascade,
  nama           text not null,
  tanggal_lahir  date not null,
  jenis_kelamin  text not null check (jenis_kelamin in ('L','P')),
  catatan        text,
  created_at     timestamptz not null default now()
);
create index if not exists balita_ibu_idx on public.balita(ibu_id);

-- Hasil pemeriksaan / pengukuran (riwayat, setiap pengukuran = 1 baris baru)
create table if not exists public.pemeriksaan (
  id                 uuid primary key default gen_random_uuid(),
  balita_id          uuid not null references public.balita(id) on delete cascade,
  tanggal            date not null default current_date,
  berat_kg           numeric(5,2) check (berat_kg > 0 and berat_kg < 40),
  tinggi_cm          numeric(5,1) check (tinggi_cm > 20 and tinggi_cm < 150),
  lingkar_kepala_cm  numeric(4,1) check (lingkar_kepala_cm > 20 and lingkar_kepala_cm < 70),
  lingkar_lengan_cm  numeric(4,1) check (lingkar_lengan_cm is null or (lingkar_lengan_cm > 5 and lingkar_lengan_cm < 30)),
  catatan            text,
  petugas_id         uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at         timestamptz not null default now()
);
create index if not exists pemeriksaan_balita_idx on public.pemeriksaan(balita_id, tanggal);
alter table public.pemeriksaan add column if not exists lingkar_lengan_cm numeric(4,1);
alter table public.pemeriksaan drop constraint if exists pemeriksaan_lingkar_lengan_cm_check;
alter table public.pemeriksaan add constraint pemeriksaan_lingkar_lengan_cm_check
  check (lingkar_lengan_cm is null or (lingkar_lengan_cm > 5 and lingkar_lengan_cm < 30));

-- Master jenis imunisasi
create table if not exists public.jenis_imunisasi (
  id           serial primary key,
  nama         text not null unique,
  usia_bulan   int  not null check (usia_bulan >= 0),
  aktif        boolean not null default true
);

-- Jadwal & riwayat imunisasi anak
create table if not exists public.imunisasi (
  id                uuid primary key default gen_random_uuid(),
  balita_id         uuid not null references public.balita(id) on delete cascade,
  jenis_id          int  not null references public.jenis_imunisasi(id),
  tanggal_rencana   date not null,
  tanggal_pemberian date,
  status            text not null default 'terjadwal'
                    check (status in ('terjadwal','diberikan','terlewat','dibatalkan')),
  catatan           text,
  petugas_id        uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  unique (balita_id, jenis_id)
);
create index if not exists imunisasi_tgl_idx on public.imunisasi(tanggal_rencana, status);

-- Tindak lanjut dari tenaga kesehatan
create table if not exists public.tindak_lanjut (
  id             uuid primary key default gen_random_uuid(),
  balita_id      uuid not null references public.balita(id) on delete cascade,
  pemeriksaan_id uuid references public.pemeriksaan(id) on delete set null,
  catatan        text not null,
  nakes_id       uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now()
);

-- Antrean & status pengiriman WhatsApp
create table if not exists public.notifikasi_wa (
  id            uuid primary key default gen_random_uuid(),
  imunisasi_id  uuid not null references public.imunisasi(id) on delete cascade,
  balita_id     uuid not null references public.balita(id) on delete cascade,
  no_tujuan     text not null,
  jenis         text not null,                 -- 'H-3', 'H-1', 'manual'
  tanggal_kirim date not null,
  pesan         text not null,
  ringkasan     text,                          -- isi parameter template resmi WhatsApp
  status        text not null default 'menunggu'
                check (status in ('menunggu','terkirim','gagal','dilewati')),
  respon        text,
  dikirim_pada  timestamptz,
  created_at    timestamptz not null default now(),
  unique (imunisasi_id, jenis)
);
alter table public.notifikasi_wa add column if not exists ringkasan text;
create index if not exists notif_status_idx on public.notifikasi_wa(status, tanggal_kirim);

-- Log aktivitas penting (diisi otomatis oleh trigger)
create table if not exists public.log_aktivitas (
  id          bigserial primary key,
  user_id     uuid,
  aksi        text not null,
  detail      jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. FUNGSI BANTU
-- ---------------------------------------------------------------------

create or replace function public.hari_ini() returns date
language sql stable as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create or replace function public.peran_saya() returns text
language sql stable security definer set search_path = public as $$
  select peran from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staf() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.peran_saya() in ('kader','nakes'), false)
$$;

create or replace function public.is_kader() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.peran_saya() = 'kader', false)
$$;

create or replace function public.boleh_lihat_balita(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staf() or exists (
    select 1 from public.balita bl join public.ibu i on i.id = bl.ibu_id
    where bl.id = b and i.user_id = auth.uid()
  )
$$;

-- ---------------------------------------------------------------------
-- 3. TRIGGER: profil otomatis saat daftar akun
--    Akun PERTAMA yang mendaftar menjadi 'kader' (admin). Selanjutnya 'ortu'.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  r := case when exists (select 1 from public.profiles) then 'ortu' else 'kader' end;
  insert into public.profiles (id, nama, email, no_wa, peran)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'nama',''), split_part(new.email,'@',1)),
          new.email,
          new.raw_user_meta_data->>'no_wa',
          r);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 4. TRIGGER: log aktivitas (hanya ID, tanpa menyalin data pribadi)
-- ---------------------------------------------------------------------
create or replace function public.catat_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.log_aktivitas (user_id, aksi, detail)
  values (auth.uid(), tg_op || ' ' || tg_table_name,
          jsonb_build_object('id', coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id')));
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['ibu','balita','pemeriksaan','imunisasi','tindak_lanjut'] loop
    execute format('drop trigger if exists log_%1$s on public.%1$s', t);
    execute format('create trigger log_%1$s after insert or update or delete on public.%1$s
                    for each row execute function public.catat_log()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (hak akses per peran)
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.pengaturan      enable row level security;
alter table public.ibu             enable row level security;
alter table public.balita          enable row level security;
alter table public.pemeriksaan     enable row level security;
alter table public.jenis_imunisasi enable row level security;
alter table public.imunisasi       enable row level security;
alter table public.tindak_lanjut   enable row level security;
alter table public.notifikasi_wa   enable row level security;
alter table public.log_aktivitas   enable row level security;

-- bersihkan kebijakan lama agar skrip bisa dijalankan ulang
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staf());
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_kader()) with check (public.is_kader());

-- pengaturan
create policy pengaturan_select on public.pengaturan for select to authenticated using (true);
create policy pengaturan_update on public.pengaturan for update to authenticated
  using (public.is_kader()) with check (public.is_kader());

-- ibu
create policy ibu_select on public.ibu for select to authenticated
  using (public.is_staf() or user_id = auth.uid());
create policy ibu_insert on public.ibu for insert to authenticated with check (public.is_kader());
create policy ibu_update on public.ibu for update to authenticated
  using (public.is_kader()) with check (public.is_kader());
create policy ibu_delete on public.ibu for delete to authenticated using (public.is_kader());

-- balita
create policy balita_select on public.balita for select to authenticated
  using (public.boleh_lihat_balita(id));
create policy balita_insert on public.balita for insert to authenticated with check (public.is_kader());
create policy balita_update on public.balita for update to authenticated
  using (public.is_kader()) with check (public.is_kader());
create policy balita_delete on public.balita for delete to authenticated using (public.is_kader());

-- pemeriksaan
create policy pemeriksaan_select on public.pemeriksaan for select to authenticated
  using (public.boleh_lihat_balita(balita_id));
create policy pemeriksaan_insert on public.pemeriksaan for insert to authenticated with check (public.is_staf());
create policy pemeriksaan_update on public.pemeriksaan for update to authenticated
  using (public.is_staf()) with check (public.is_staf());
create policy pemeriksaan_delete on public.pemeriksaan for delete to authenticated using (public.is_kader());

-- jenis imunisasi
create policy jenis_select on public.jenis_imunisasi for select to authenticated using (true);
create policy jenis_write  on public.jenis_imunisasi for all to authenticated
  using (public.is_kader()) with check (public.is_kader());

-- imunisasi
create policy imunisasi_select on public.imunisasi for select to authenticated
  using (public.boleh_lihat_balita(balita_id));
create policy imunisasi_insert on public.imunisasi for insert to authenticated with check (public.is_staf());
create policy imunisasi_update on public.imunisasi for update to authenticated
  using (public.is_staf()) with check (public.is_staf());
create policy imunisasi_delete on public.imunisasi for delete to authenticated using (public.is_kader());

-- tindak lanjut
create policy tl_select on public.tindak_lanjut for select to authenticated
  using (public.boleh_lihat_balita(balita_id));
create policy tl_insert on public.tindak_lanjut for insert to authenticated with check (public.is_staf());
create policy tl_update on public.tindak_lanjut for update to authenticated
  using (public.is_staf()) with check (public.is_staf());
create policy tl_delete on public.tindak_lanjut for delete to authenticated using (public.is_kader());

-- notifikasi WhatsApp (hanya staf yang melihat; orang tua menerima lewat WhatsApp)
create policy notif_select on public.notifikasi_wa for select to authenticated using (public.is_staf());
create policy notif_insert on public.notifikasi_wa for insert to authenticated with check (public.is_kader());
create policy notif_update on public.notifikasi_wa for update to authenticated
  using (public.is_kader()) with check (public.is_kader());

-- log aktivitas
create policy log_select on public.log_aktivitas for select to authenticated using (public.is_staf());

-- ---------------------------------------------------------------------
-- 6. FUNGSI APLIKASI (RPC)
-- ---------------------------------------------------------------------

-- Tautkan akun orang tua (berdasarkan email) ke data ibu
create or replace function public.tautkan_ortu(p_ibu uuid, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid; n text;
begin
  if not public.is_kader() then raise exception 'Hanya kader yang boleh menautkan akun'; end if;
  select id, nama into u, n from public.profiles where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Akun dengan email % belum terdaftar', p_email; end if;
  update public.ibu set user_id = u where id = p_ibu;
  return n;
end $$;

-- Buat jadwal imunisasi otomatis dari tanggal lahir (tanggal masih bisa diubah petugas)
create or replace function public.buat_jadwal_otomatis(p_balita uuid) returns int
language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  insert into public.imunisasi (balita_id, jenis_id, tanggal_rencana)
  select b.id, j.id, (b.tanggal_lahir + make_interval(months => j.usia_bulan))::date
  from public.balita b cross join public.jenis_imunisasi j
  where b.id = p_balita and j.aktif
  on conflict (balita_id, jenis_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Susun antrean pengingat WhatsApp (dipanggil Edge Function / pg_cron)
create or replace function public.buat_antrean_pengingat() returns int
language plpgsql security definer set search_path = public as $$
declare peng record; h int; c int; n int := 0;
begin
  select * into peng from public.pengaturan where id = 1;
  foreach h in array peng.hari_pengingat loop
    insert into public.notifikasi_wa (imunisasi_id, balita_id, no_tujuan, jenis, tanggal_kirim, pesan, ringkasan)
    select im.id, im.balita_id, i.no_wa, 'H-' || h, im.tanggal_rencana - h,
           replace(replace(replace(replace(peng.template_pesan,
             '{nama_anak}', b.nama),
             '{tanggal}', to_char(im.tanggal_rencana, 'DD-MM-YYYY')),
             '{posyandu}', peng.nama_posyandu),
             '{imunisasi}', j.nama),
           j.nama || ' untuk ' || b.nama || ' pada ' || to_char(im.tanggal_rencana, 'DD-MM-YYYY') || ' di ' || peng.nama_posyandu
    from public.imunisasi im
      join public.balita b on b.id = im.balita_id
      join public.ibu i on i.id = b.ibu_id
      join public.jenis_imunisasi j on j.id = im.jenis_id
    where im.status = 'terjadwal'
      and i.persetujuan_wa and coalesce(trim(i.no_wa), '') <> ''
      and im.tanggal_rencana >= public.hari_ini()
      and im.tanggal_rencana - h <= public.hari_ini()
    on conflict (imunisasi_id, jenis) do nothing;
    get diagnostics c = row_count;
    n := n + c;
  end loop;
  return n;
end $$;

-- Ambil pesan yang siap dikirim (cek ulang persetujuan & status imunisasi saat ini)
create or replace function public.ambil_antrean_kirim() returns setof public.notifikasi_wa
language sql security definer set search_path = public as $$
  select n.* from public.notifikasi_wa n
    join public.imunisasi im on im.id = n.imunisasi_id
    join public.balita b on b.id = n.balita_id
    join public.ibu i on i.id = b.ibu_id
  where n.status = 'menunggu'
    and n.tanggal_kirim <= public.hari_ini()
    and im.status = 'terjadwal' and im.tanggal_rencana >= public.hari_ini()
    and i.persetujuan_wa
  order by n.tanggal_kirim
  limit 200
$$;

-- fungsi internal: hanya boleh dipanggil oleh Edge Function (service_role)
revoke all on function public.buat_antrean_pengingat() from public, anon, authenticated;
revoke all on function public.ambil_antrean_kirim()   from public, anon, authenticated;
grant execute on function public.buat_antrean_pengingat() to service_role;
grant execute on function public.ambil_antrean_kirim()   to service_role;

-- ---------------------------------------------------------------------
-- 7. DATA AWAL: jadwal imunisasi dasar (PERIKSA & SESUAIKAN dengan
--    pedoman Kemenkes terbaru bersama bidan; bisa diubah di menu Pengaturan)
-- ---------------------------------------------------------------------
insert into public.jenis_imunisasi (nama, usia_bulan) values
  ('Hepatitis B (HB-0)',            0),
  ('BCG',                           1),
  ('Polio tetes 1 (OPV)',           1),
  ('DPT-HB-Hib 1',                  2),
  ('Polio tetes 2 (OPV)',           2),
  ('PCV 1',                         2),
  ('Rotavirus 1',                   2),
  ('DPT-HB-Hib 2',                  3),
  ('Polio tetes 3 (OPV)',           3),
  ('PCV 2',                         3),
  ('Rotavirus 2',                   3),
  ('DPT-HB-Hib 3',                  4),
  ('Polio tetes 4 (OPV)',           4),
  ('Polio suntik 1 (IPV)',          4),
  ('Rotavirus 3',                   4),
  ('Campak-Rubella (MR) 1',         9),
  ('Polio suntik 2 (IPV)',          9),
  ('PCV 3',                        12),
  ('DPT-HB-Hib lanjutan',          18),
  ('Campak-Rubella (MR) lanjutan', 18)
on conflict (nama) do nothing;

-- ---------------------------------------------------------------------
-- 8. (OPSIONAL) Jadwal otomatis harian pukul 08.00 WIB
--    Aktifkan dulu extension pg_cron dan pg_net di Dashboard > Database >
--    Extensions, deploy Edge Function 'kirim-pengingat', lalu ganti
--    <PROJECT_REF> dan <CRON_SECRET> dan jalankan blok di bawah ini.
-- ---------------------------------------------------------------------
-- select cron.schedule('posbina-pengingat-wa', '0 1 * * *', $job$
--   select net.http_post(
--     url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/kirim-pengingat',
--     headers := jsonb_build_object('Content-Type','application/json',
--                                   'x-cron-secret','<CRON_SECRET>'),
--     body    := '{}'::jsonb);
-- $job$);
