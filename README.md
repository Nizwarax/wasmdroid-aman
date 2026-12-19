# wasmdroid-aman

**wasmdroid-aman by Deki_niswara** — Android (LineageOS) yang jalan utuh di tab
browser lewat WebAssembly, di-host sepenuhnya di server sendiri.

- Repo: [github.com/Nizwarax/wasmdroid-aman](https://github.com/Nizwarax/wasmdroid-aman)
- Host pemilik: [android.badut.biz.id](https://android.badut.biz.id)

Versi ini dibuat supaya pemiliknya bisa menjalankan HP virtual **sepenuhnya di
server sendiri** (STB di rumah), tanpa backend pihak lain: tanpa relay publik,
tanpa captcha, tanpa analitik, tanpa fitur Share. HP virtual tetap jalan di
browser HP/laptop pemilik; server hanya menyediakan halaman, image Android,
snapshot, dan relay internet milik sendiri.

## Status

Sudah terpasang di STB pemilik (2026-12-19) di `android.badut.biz.id`:
relay internet HP virtual lewat STB sendiri,
gerbang login pemilik di depan halaman + relay, sehingga SD STB hanya
terpakai ~167 MB.

Semua aset (halaman, image Android, snapshot HP) dimirror ke release
repo ini sendiri, tag `v0.0.1-aman`, dengan SHA-256 yang sama persis
seperti asalnya dan terverifikasi sebelum di-upload. Skrip deploy
(`deploy/serve.mjs`, `deploy/fetch-page.sh`, `deploy/update.sh`)
mengarah ke release `Nizwarax/wasmdroid-aman`, bukan ke upstream lagi.
File Android besar tetap di-stream per range saat browser meminta dan
tersimpan di browser pengguna, bukan di SD STB.

- `docs/AUDIT.md` — audit backend versi upstream dan risikonya.
- `docs/RENCANA-AMAN.md` — rancangan versi self-host aman dan kebutuhan ukurannya.
- `deploy/` — server host, gerbang login, skrip update, dan unit systemd yang
  dipakai di STB. `auth.json` (hash kata sandi + rahasia cookie) tidak ikut
  repo dan wajib dibuat sendiri di server (mode 600).

## Kredit dan lisensi

- Kredit lisensi: berbasis wasmdroid © 2026 Aditya Salunkhe (MIT).
- unkernel (submodule): GPL-2.0-or-later,
  patch kernel Linux GPL-2.0-only, SDK JavaScript dan halaman web MIT.
- Relay membawa pustaka standar Go (BSD-3-Clause) dan github.com/coder/websocket (ISC).
- Image Android berisi LineageOS, microG, Aurora Store, Fennec, dan aplikasi F-Droid lain,
  masing-masing dengan lisensinya sendiri.
- Android dan Google Play adalah merek dagang Google LLC. Proyek ini tidak berafiliasi
  dengan Google, LineageOS, atau microG.

Perubahan versi aman ini dicatat di `docs/RENCANA-AMAN.md`.
