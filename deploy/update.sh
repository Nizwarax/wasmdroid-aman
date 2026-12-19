#!/bin/sh
# Upgrade wasmdroid-aman di STB ke versi terbaru.
# Kode + halaman diambil ulang dari repo/release upstream; file Android besar
# di-stream dari release, jadi upgrade tidak mengunduh 1,3 GB ke SD.
set -e
cd /opt/wasmdroid/app
echo "== versi sekarang =="
cat /opt/wasmdroid/VERSION.txt 2>/dev/null || true
git pull --ff-only
/opt/wasmdroid/fetch-page.sh
# Jaga-jaga: tautan terlihat pengguna tetap ke repo pemilik sesudah update.
sed -i -E 's|https://github\.com/Aditya1404Sal/[^`"'"'"' )]*|https://github.com/Nizwarax/wasmdroid-aman|g' /opt/wasmdroid/site/assets/*.js /opt/wasmdroid/site/index.html
sed -i 's|<title>wasmdroid</title>|<title>wasmdroid-aman by Deki_niswara</title>|' /opt/wasmdroid/site/index.html
systemctl restart wasmdroid wasmdroid-gate
sleep 2
{
  echo "commit: $(git rev-parse --short HEAD) $(git log -1 --format=%cs)"
  echo "release: $(python3 -c 'import json;print(json.load(open("local/release.json"))["tag"])')"
  echo "node: $(/opt/wasmdroid/node --version)"
  echo "mode: stream (file Android tidak disimpan di SD)"
  echo "diperbarui: $(date '+%Y-%m-%d %H:%M %Z')"
} > /opt/wasmdroid/VERSION.txt
cat /opt/wasmdroid/VERSION.txt
df -h / | tail -1
curl -s -o /dev/null -w 'gerbang login: HTTP %{http_code}\n' http://127.0.0.1:8794/
