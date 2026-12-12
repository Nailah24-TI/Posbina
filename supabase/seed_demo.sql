-- DATA SIMULASI POSBINA (nama fiktif). Jalankan di SQL Editor setelah schema.sql.
-- Hapus kapan saja: delete from public.ibu where alamat like '%(data simulasi)%';
insert into public.ibu (id,nama,alamat,no_wa,persetujuan_data,persetujuan_wa,tanggal_persetujuan) values
('00000000-0000-4000-8000-000000000010','Sri Wahyuni','Jl. Melati No. 3 (data simulasi)','6281200000001',true,true,current_date),
('00000000-0000-4000-8000-000000000011','Rina Marlina','Jl. Mawar No. 12 (data simulasi)','',true,false,current_date),
('00000000-0000-4000-8000-000000000012','Dewi Lestari','Jl. Kenanga No. 7 (data simulasi)','',true,false,current_date),
('00000000-0000-4000-8000-000000000013','Aminah','Jl. Anggrek No. 21 (data simulasi)','',true,false,current_date),
('00000000-0000-4000-8000-000000000014','Lia Sartika','Jl. Dahlia No. 5 (data simulasi)','',true,false,current_date);
update public.ibu set no_wa=null where no_wa='';
insert into public.balita (id,ibu_id,nama,tanggal_lahir,jenis_kelamin) values
('00000000-0000-4000-8000-000000000110','00000000-0000-4000-8000-000000000010','Aisyah Putri',(current_date - interval '2 months' - interval '3 days')::date,'P'),
('00000000-0000-4000-8000-000000000111','00000000-0000-4000-8000-000000000010','Raka Pratama',(current_date - interval '9 months' - interval '3 days')::date,'L'),
('00000000-0000-4000-8000-000000000112','00000000-0000-4000-8000-000000000011','Nadia Safira',(current_date - interval '14 months' - interval '3 days')::date,'P'),
('00000000-0000-4000-8000-000000000113','00000000-0000-4000-8000-000000000011','Fajar Ramadhan',(current_date - interval '5 months' - interval '3 days')::date,'L'),
('00000000-0000-4000-8000-000000000114','00000000-0000-4000-8000-000000000012','Kayla Azzahra',(current_date - interval '20 months' - interval '3 days')::date,'P'),
('00000000-0000-4000-8000-000000000115','00000000-0000-4000-8000-000000000013','Dimas Anugrah',(current_date - interval '32 months' - interval '3 days')::date,'L'),
('00000000-0000-4000-8000-000000000116','00000000-0000-4000-8000-000000000014','Zahra Aulia',(current_date - interval '1 months' - interval '3 days')::date,'P');
insert into public.pemeriksaan (balita_id,tanggal,berat_kg,tinggi_cm,lingkar_kepala_cm) values
('00000000-0000-4000-8000-000000000110',(current_date - interval '2 months')::date,3.47,50.2,35.0),
('00000000-0000-4000-8000-000000000110',(current_date - interval '1 months')::date,4.61,54.3,35.0),
('00000000-0000-4000-8000-000000000110',(current_date - interval '0 months')::date,5.36,57.2,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '8 months')::date,4.49,54.0,35.0),
('00000000-0000-4000-8000-000000000111',(current_date - interval '7 months')::date,5.33,57.2,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '6 months')::date,5.98,60.1,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '5 months')::date,6.84,63.0,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '4 months')::date,7.39,65.2,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '3 months')::date,7.48,66.5,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '2 months')::date,7.84,67.6,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '1 months')::date,8.47,69.2,null),
('00000000-0000-4000-8000-000000000111',(current_date - interval '0 months')::date,8.64,71.0,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '8 months')::date,5.25,60.9,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '7 months')::date,5.52,61.9,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '6 months')::date,6.00,63.4,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '5 months')::date,6.12,65.3,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '4 months')::date,6.07,66.6,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '3 months')::date,6.39,67.3,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '2 months')::date,6.78,67.9,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '1 months')::date,6.73,69.3,null),
('00000000-0000-4000-8000-000000000112',(current_date - interval '0 months')::date,6.72,71.0,null),
('00000000-0000-4000-8000-000000000113',(current_date - interval '5 months')::date,3.88,51.7,35.0),
('00000000-0000-4000-8000-000000000113',(current_date - interval '4 months')::date,5.25,56.2,35.0),
('00000000-0000-4000-8000-000000000113',(current_date - interval '3 months')::date,6.18,59.4,null),
('00000000-0000-4000-8000-000000000113',(current_date - interval '2 months')::date,6.88,62.4,null),
('00000000-0000-4000-8000-000000000113',(current_date - interval '1 months')::date,7.82,65.3,null),
('00000000-0000-4000-8000-000000000113',(current_date - interval '0 months')::date,8.43,67.5,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '8 months')::date,9.03,74.1,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '7 months')::date,8.94,75.7,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '6 months')::date,8.91,77.5,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '5 months')::date,9.49,78.6,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '4 months')::date,9.86,79.1,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '3 months')::date,9.63,79.8,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '2 months')::date,9.78,81.3,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '1 months')::date,10.45,82.9,null),
('00000000-0000-4000-8000-000000000114',(current_date - interval '0 months')::date,10.58,83.8,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '8 months')::date,10.75,82.9,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '7 months')::date,10.60,83.4,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '6 months')::date,11.14,83.3,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '5 months')::date,11.54,84.0,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '4 months')::date,11.24,85.4,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '3 months')::date,11.28,86.6,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '2 months')::date,11.93,86.7,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '1 months')::date,12.08,86.6,null),
('00000000-0000-4000-8000-000000000115',(current_date - interval '0 months')::date,11.71,87.3,null),
('00000000-0000-4000-8000-000000000116',(current_date - interval '1 months')::date,3.33,50.5,35.0),
('00000000-0000-4000-8000-000000000116',(current_date - interval '0 months')::date,4.43,54.7,35.0);
-- jadwal imunisasi otomatis untuk semua balita simulasi
select public.buat_jadwal_otomatis(id) from public.balita where ibu_id in ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000014');
-- tandai imunisasi yang tanggal rencananya sudah lewat >14 hari sebagai sudah diberikan (simulasi)
update public.imunisasi set status='diberikan', tanggal_pemberian=tanggal_rencana where status='terjadwal' and tanggal_rencana < current_date - 14 and balita_id in (select id from public.balita where ibu_id in ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000014'));
