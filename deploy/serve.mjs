// wasmdroid-aman host STB, mode paling ringan:
// - halaman (site/) disimpan lokal, kecil.
// - file Android besar (image + snapshot HP) TIDAK disimpan di SD;
//   di-stream per range dari release Nizwarax/wasmdroid-aman saat browser
//   meminta. Browser menyimpan unduhannya sendiri (OPFS), kunjungan
//   berikutnya ringan.
// - relay internet HP (/wisp/) tetap lewat STB ini (serve-local.mjs).
import { readFileSync } from "node:fs";
import { serveLocal } from "./app/local/serve-local.mjs";

// Semua aset diambil dari release akun pemilik sendiri, bukan upstream.
// Nama file, ukuran, dan SHA-256 tetap dari release.json bawaan aplikasi.
const RELEASE_TAG = "v0.0.1-aman";
const RELEASE_BASE =
  `https://github.com/Nizwarax/wasmdroid-aman/releases/download/${RELEASE_TAG}/`;

const release = JSON.parse(
  readFileSync(new URL("./app/local/release.json", import.meta.url), "utf8")
);
const byKey = new Map();
byKey.set(release.image.key, release.image);
for (const phone of release.phones)
  for (const f of phone.files) byKey.set(f.key, f);

const etagOf = (f) => `"${f.sha256.slice(0, 16)}"`;

const bucket = {
  calls: [],
  async head(key) {
    const f = byKey.get(key);
    return f ? { size: f.size, httpEtag: etagOf(f) } : null;
  },
  async get(key, opts = {}) {
    const f = byKey.get(key);
    if (!f) return null;
    const httpEtag = etagOf(f);
    const inm = opts.onlyIf?.get?.("if-none-match");
    if (inm && (inm.trim() === "*" || inm.split(",").some((t) => t.trim() === httpEtag)))
      return { size: f.size, httpEtag };
    let offset = 0, length = f.size;
    const r = opts.range;
    if (r?.suffix !== undefined) {
      offset = Math.max(0, f.size - r.suffix);
      length = f.size - offset;
    } else if (r) {
      offset = r.offset ?? 0;
      length = Math.max(0, Math.min(r.length ?? f.size - offset, f.size - offset));
    }
    if (offset >= f.size) throw new Error("range past end");
    const res = await fetch(RELEASE_BASE + encodeURIComponent(f.name), {
      headers: { range: `bytes=${offset}-${offset + length - 1}` },
      redirect: "follow",
    });
    if (res.status !== 206 && res.status !== 200)
      throw new Error(`release file ${f.name}: HTTP ${res.status}`);
    let body = res.body;
    if (res.status === 200 && (offset > 0 || length < f.size)) {
      // Server mengabaikan Range: potong stream sendiri.
      let skip = offset, left = length;
      const reader = body.getReader();
      body = new ReadableStream({
        async pull(c) {
          while (left > 0) {
            const { done, value } = await reader.read();
            if (done) return c.close();
            let chunk = value;
            if (skip > 0) {
              if (chunk.length <= skip) { skip -= chunk.length; continue; }
              chunk = chunk.subarray(skip); skip = 0;
            }
            if (chunk.length > left) chunk = chunk.subarray(0, left);
            left -= chunk.length;
            c.enqueue(chunk);
            if (left === 0) { reader.cancel(); c.close(); }
            return;
          }
          c.close();
        },
        cancel() { reader.cancel(); },
      });
    }
    return { body, size: f.size, httpEtag, range: { offset, length } };
  },
};

await serveLocal({
  site: new URL("./site", import.meta.url).pathname,
  port: 8497,
  bucket,
});
console.log(
  `wasmdroid-aman (stream) di http://127.0.0.1:8497, release ${RELEASE_TAG} (Nizwarax/wasmdroid-aman)`
);
