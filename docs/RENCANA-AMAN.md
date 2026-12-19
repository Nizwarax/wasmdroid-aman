# Rencana wasmdroid-aman (self-host di STB)

## Arsitektur

- STB HG680-P hanya jadi host: halaman + image + snapshot + relay Wisp sendiri,
  di belakang login pemilik (domain `android.badut.biz.id` via tunnel yang sudah ada).
- HP virtual jalan di browser HP/laptop pemilik (RAM ~2 GB + browser di perangkat itu).
  STB tidak menjalankan Android; beban STB hanya menyajikan file (range request)
  dan meneruskan relay — ringan untuk RAM 2 GB, tidak mengganggu AdGuard/qris/remot/cloud.
- Tanpa relay penulis, tanpa Turnstile, tanpa Share, tanpa STUN luar.

## Perubahan dari upstream

1. Bangun halaman dari submodule `unkernel` dengan `KW_WISP=wss://android.badut.biz.id/wisp/`,
   tanpa kunci Turnstile asli, fitur Share dimatikan.
2. Server lokal di STB (Node 22+): ganti kunci cookie jadi rahasia pemilik,
   hapus token dummy, matikan `/__log` `/__stats` `/__share`,
   cek Origin terhadap domain sendiri, header COOP/COEP tetap.
3. Login pemilik di depan semua route (halaman, file, relay).
4. Relay: hanya alamat publik (sudah bawaan), batasi port 80/443 (+853 bila perlu),
   batas kecepatan per sesi, tanpa log tujuan.
5. Image/snapshot: ambil dari release upstream, verifikasi SHA-256 terhadap
   `release.json` upstream, simpan hash-nya di repo fork. Hanya satu HP
   (1080, 4 CPU) dulu: total ~1,3 GB. Semua HP ~2,14 GB.
6. Catat versi + hash di repo; upgrade = ganti file + hash, uji, baru pakai.

## Kelayakan STB

- SD 8 GB, bebas terakhir ~3,2 GB: satu HP (~1,3 GB) muat dengan sisa lega;
  semua HP (~2,14 GB) muat tapi sempit untuk layanan lain — tunda sampai SD lebih besar.
- RAM STB 2 GB cukup untuk host+relay; yang berat browser di HP/laptop.
- Unduhan pertama browser ~400 MB dari STB lewat tunnel: perhatikan kuota/kecepatan
  internet rumah; sesudahnya tersimpan di OPFS browser.

## Urutan kerja

1. Audit submodule `unkernel` (halaman web) — cari endpoint/analitik lain.
2. Fork di GitHub pemilik (atribusi + lisensi tetap), terapkan perubahan di atas.
3. Pasang di STB, uji dari browser pemilik: buka, Start, internet HP virtual,
   pasang Fast Pay + Simulasi Bayar, tes LUNAS.
4. Baru nilai aplikasi merchant asli; login akun uang keputusan pemilik setelah
   isi image dinilai.
