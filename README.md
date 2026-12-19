# wasmdroid-aman

Fork aman dari [wasmdroid](https://github.com/Aditya1404Sal/wasmdroid) karya **Aditya Salunkhe** —
Android (LineageOS) yang jalan utuh di tab browser lewat WebAssembly.

Fork ini dibuat supaya pemiliknya bisa menjalankan wasmdroid **sepenuhnya di server sendiri**
(STB di rumah), tanpa backend penulis asli: tanpa relay publik, tanpa captcha, tanpa analitik,
tanpa fitur Share. HP virtual tetap jalan di browser HP/laptop pemilik; server hanya
menyediakan halaman, image Android, snapshot, dan relay internet milik sendiri.

## Status

Sudah terpasang di STB pemilik (2026-12-19) di `android.badut.biz.id`:
relay internet HP virtual lewat STB sendiri (bukan relay penulis di Finlandia),
gerbang login pemilik di depan halaman + relay, file Android besar di-stream
per range dari release GitHub resmi (SHA-256 terverifikasi) sehingga SD STB
hanya terpakai ~167 MB.

- `docs/AUDIT.md` — backend apa saja yang ada di wasmdroid asli dan risikonya.
- `docs/RENCANA-AMAN.md` — rancangan versi self-host aman dan kebutuhan ukurannya.
- `deploy/` — server host, gerbang login, skrip update, dan unit systemd yang
  dipakai di STB. `auth.json` (hash kata sandi + rahasia cookie) tidak ikut
  repo dan wajib dibuat sendiri di server (mode 600).

## Kredit dan lisensi

- wasmdroid: © 2026 Aditya Salunkhe, lisensi MIT. Atribusi ini wajib tetap ada.
- unkernel (submodule, fork Aditya dari unkernel karya Pooya Parsa): GPL-2.0-or-later,
  patch kernel Linux GPL-2.0-only, SDK JavaScript dan halaman web MIT.
- Relay membawa pustaka standar Go (BSD-3-Clause) dan github.com/coder/websocket (ISC).
- Image Android berisi LineageOS, microG, Aurora Store, Fennec, dan aplikasi F-Droid lain,
  masing-masing dengan lisensinya sendiri.
- Android dan Google Play adalah merek dagang Google LLC. Proyek ini tidak berafiliasi
  dengan Google, LineageOS, atau microG.

Perubahan fork ini (setelah diterapkan) akan dicatat di sini satu per satu.
