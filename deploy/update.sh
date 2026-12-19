#!/bin/sh
# Upgrade wasmdroid-aman di STB.
# Semua diambil dari akun pemilik: skrip deploy dari repo
# Nizwarax/wasmdroid-aman, halaman + file Android besar dari release
# Nizwarax/wasmdroid-aman tag v0.0.1-aman (file besar di-stream saat
# browser meminta, jadi upgrade tidak mengunduh GB-an ke SD).
# Kode aplikasi di /opt/wasmdroid/app tetap versi terpasang (pinned);
# tidak ada lagi tarikan dari repo upstream.
set -e
REPO_RAW="https://raw.githubusercontent.com/Nizwarax/wasmdroid-aman/main/deploy"
RELEASE_TAG="v0.0.1-aman"
echo "== versi sekarang =="
cat /opt/wasmdroid/VERSION.txt 2>/dev/null || true
for f in serve.mjs gate.mjs fetch-page.sh update.sh; do
  curl -sL --retry 3 -o "/opt/wasmdroid/$f.new" "$REPO_RAW/$f"
  test -s "/opt/wasmdroid/$f.new"
  mv "/opt/wasmdroid/$f.new" "/opt/wasmdroid/$f"
done
chmod +x /opt/wasmdroid/fetch-page.sh /opt/wasmdroid/update.sh
/opt/wasmdroid/fetch-page.sh
systemctl restart wasmdroid wasmdroid-gate
sleep 2
{
  echo "release: $RELEASE_TAG (Nizwarax/wasmdroid-aman)"
  echo "node: $(/opt/wasmdroid/node --version)"
  echo "mode: stream dari release pemilik (file Android tidak disimpan di SD)"
  echo "diperbarui: $(date '+%Y-%m-%d %H:%M %Z')"
} > /opt/wasmdroid/VERSION.txt
cat /opt/wasmdroid/VERSION.txt
df -h / | tail -1
curl -s -o /dev/null -w 'gerbang login: HTTP %{http_code}\n' http://127.0.0.1:8794/
