# Audit backend wasmdroid

Tanggal audit: 2026-12-19. Sumber: clone dangkal repo upstream wasmdroid
commit `2e83d866` (2026-12-13), dibaca statis, tidak dijalankan.

Catatan cakupan penting: source halaman web ada di submodule `unkernel`
(submodule unkernel upstream, cabang `wasmdroid/v3`) dan **belum diaudit**.
Isi image Android (LineageOS + microG + Aurora + Fennec) juga tidak bisa
diaudit dari repo ini; yang bisa dicek hanya hash-nya.

## Backend yang ditemukan (semuanya terbuka, tidak ada yang disembunyikan di repo utama)

1. **Relay publik penulis** — HP virtual internetan lewat server Wisp di Finlandia
   (`wisp.wasmdroid.dev`), diteruskan Worker Cloudflare dengan IP pengunjung
   (`X-Real-IP`) dan kunci rahasia server. Batas 3 MB/detik, TCP port web saja.
   Relay melihat: nama domain tujuan + port tiap koneksi, waktu, dan jumlah byte.
   Isi trafik HTTPS **tidak** bisa dibaca relay (TLS ujung-ke-ujung antara aplikasi
   di HP virtual dan server tujuan), kecuali aplikasi memakai HTTP polos.
2. **Captcha Cloudflare Turnstile** — token + IP pengunjung dikirim ke
   `challenges.cloudflare.com` untuk verifikasi, lalu diberi cookie sesi 12 jam.
   Cookie itu gerbang unduhan image/snapshot dan relay.
3. **Unduhan image + snapshot** — dari bucket R2 pribadi penulis lewat Worker,
   hanya dengan cookie sesi. Di browser disimpan di OPFS, dicek SHA-256.
4. **Fitur Share** — ruang sinyal di Durable Object Cloudflare: hanya pesan
   penyiapan WebRTC (SDP tanpa alamat jaringan) dan progres; HP-nya sendiri
   dikirim browser-ke-browser terenkripsi, rahasia tautan ada di fragment `#`
   yang tidak terkirim ke server. STUN memakai `stun.cloudflare.com:3478`
   (Cloudflare melihat IP kedua pihak).
5. **Analitik/telemetri** — tidak ditemukan di repo utama (tidak ada
   gtag/plausible/posthog/sentry). Halaman web belum diaudit (submodule).
   Cloudflare sebagai CDN tetap melihat request seperti situs mana pun.

## Local run

`node local/run.mjs`: unduh file release dari GitHub (halaman 15 MB, image
983 MB, satu HP ~296 MB; total awal ~1,3 GB, semua HP ~2,14 GB), tiap file
dicek SHA-256 terhadap `local/release.json`, lalu sajikan di `127.0.0.1:8497`
dengan relay lokal sendiri. Tanpa captcha, tanpa Share, tanpa backend penulis
setelah unduhan. Relay lokal hanya mau koneksi TCP ke alamat publik
(alamat privat/loopback ditolak setelah resolusi DNS).

Kelemahan local run kalau dibuka ke publik apa adanya:

- Kunci cookie tertulis di kode (`wasmdroid-local-cookie-key`) dan token sesi
  dummy diketahui umum: siapa pun bisa dapat sesi. Wajib ada login pemilik di depan.
- Endpoint debug `/__log`, `/__stats`, `/__share` terbuka.
- Halaman release dibangun dengan relay `ws://127.0.0.1:8497/wisp/` terkunci:
  untuk domain sendiri halaman harus dibangun ulang dari submodule dengan
  alamat relay `wss://<domain>/wisp/`.
- Relay lokal mengizinkan port berapa pun ke alamat publik; untuk pemakaian
  sendiri sebaiknya dibatasi (mis. 80/443) dan diberi batas kecepatan.

## Risiko nyata

- Percaya pada image/snapshot biner penulis: hash membuktikan file sama dengan
  yang di repo, bukan membuktikan isinya bersih. Login akun uang di HP virtual
  publik = mempertaruhkan akun pada biner yang belum diaudit isinya.
- Relay publik melihat domain tujuan HP virtual (metadata), walau isi HTTPS aman.
- Tab browser harus tetap terbuka; HP virtual makan RAM ~2 GB + browser.
