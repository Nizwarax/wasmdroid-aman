#!/bin/sh
# Unduh halaman wasmdroid-aman dari release Nizwarax/wasmdroid-aman,
# verifikasi SHA-256, bongkar ke /opt/wasmdroid/site, arahkan relay ke
# domain sendiri. Semua aset dari akun pemilik, bukan upstream.
set -e
cd /opt/wasmdroid
python3 - <<'PY'
import json, subprocess, zipfile, os, shutil, hashlib
r = json.load(open('app/local/release.json'))
page = r['page']
RELEASE_TAG = 'v0.0.1-aman'
url = ('https://github.com/Nizwarax/wasmdroid-aman/releases/download/'
       + RELEASE_TAG + '/' + page['name'])
print('unduh halaman', page['size'] // 1000000, 'MB dari', url)
subprocess.run(['curl', '-sL', '--retry', '3', '-o', '/tmp/wd-page.zip', url], check=True)
h = hashlib.sha256(open('/tmp/wd-page.zip', 'rb').read()).hexdigest()
assert h == page['sha256'], f'SHA-256 halaman tidak cocok: {h}'
shutil.rmtree('site.new', ignore_errors=True)
os.makedirs('site.new')
with zipfile.ZipFile('/tmp/wd-page.zip') as z:
    for n in z.namelist():
        assert not n.startswith('/') and '..' not in n.split('/'), n
    z.extractall('site.new')
shutil.rmtree('site', ignore_errors=True)
os.rename('site.new', 'site')
os.remove('/tmp/wd-page.zip')
print('halaman terpasang, release', RELEASE_TAG, '(Nizwarax/wasmdroid-aman)')
PY
sed -i 's|ws://127.0.0.1:8497/wisp/|wss://android.badut.biz.id/wisp/|g' site/assets/*.js
echo "relay diarahkan ke wss://android.badut.biz.id/wisp/"
# Semua tautan yang terlihat pengguna (menu Sumber dll) ke repo pemilik.
sed -i -E 's|https://github\.com/Aditya1404Sal/[^`"'"'"' )]*|https://github.com/Nizwarax/wasmdroid-aman|g' site/assets/*.js site/index.html
sed -i 's|<title>wasmdroid</title>|<title>wasmdroid-aman by Deki_niswara</title>|' site/index.html
echo "tautan Sumber diarahkan ke github.com/Nizwarax/wasmdroid-aman"
du -sh site
