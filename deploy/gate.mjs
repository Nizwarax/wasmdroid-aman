// Gerbang login + proxy wasmdroid di STB Deki.
// layanan wasmdroid-aman jalan di 127.0.0.1:8497 (local/run.mjs). Proxy ini di 127.0.0.1:8794
// yang di-route Cloudflare Tunnel ke android.badut.biz.id.
// Tanpa login, halaman dan relay internet (/wisp/) tidak bisa dipakai orang lain.
import http from "node:http";
import net from "node:net";
import { readFileSync } from "node:fs";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const UP = { host: "127.0.0.1", port: 8497 };
const PORT = 8794;
const auth = JSON.parse(readFileSync(new URL("./auth.json", import.meta.url), "utf8"));
const COOKIE = "wd_gate";
const TTL = 30 * 24 * 3600 * 1000;

const sign = (exp) =>
  exp + "." + createHmac("sha256", auth.secret).update(String(exp)).digest("base64url");
function loggedIn(req) {
  const raw = (req.headers.cookie || "")
    .split(";").map((s) => s.trim()).find((s) => s.startsWith(COOKIE + "="));
  if (!raw) return false;
  const val = decodeURIComponent(raw.slice(COOKIE.length + 1));
  const exp = Number(val.split(".")[0]);
  if (!exp || exp < Date.now()) return false;
  const want = Buffer.from(sign(exp)), got = Buffer.from(val);
  return want.length === got.length && timingSafeEqual(want, got);
}
function passwordOk(pw) {
  const hash = scryptSync(pw, Buffer.from(auth.salt, "hex"), 32);
  const want = Buffer.from(auth.hash, "hex");
  return hash.length === want.length && timingSafeEqual(hash, want);
}

const attempts = new Map(); // ip -> [timestamps]
function rateLimited(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  attempts.set(ip, list);
  return list.length >= 10;
}

const page = (err) => `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Android di Browser</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#e8ecf8;
font-family:system-ui,sans-serif}form{background:#141b33;border:1px solid #26325c;border-radius:16px;
padding:28px;width:min(320px,88vw);box-shadow:0 0 40px #1d4ed855}h1{font-size:20px;margin:0 0 6px}
p{color:#9fb0d8;font-size:14px;margin:0 0 18px}input{width:100%;box-sizing:border-box;padding:12px;
border-radius:10px;border:1px solid #33437a;background:#0b1020;color:#fff;font-size:16px}
button{width:100%;margin-top:12px;padding:12px;border:0;border-radius:10px;background:#2563eb;
color:#fff;font-size:16px;font-weight:600}.err{color:#fda4af;font-size:14px;margin-top:12px}
</style></head><body><form method="post" action="/masuk">
<h1>Android di Browser</h1><p>Masukkan kata sandi untuk membuka.</p>
<input type="password" name="sandi" autocomplete="current-password" autofocus required>
<button type="submit">Masuk</button>${err ? `<div class="err">${err}</div>` : ""}
</form></body></html>`;

function rewriteHeaders(req) {
  const h = { ...req.headers };
  h.host = `${UP.host}:${UP.port}`;
  if (h.origin) h.origin = `http://${UP.host}:${UP.port}`;
  if (h.referer) h.referer = `http://${UP.host}:${UP.port}/`;
  if (h.cookie) {
    h.cookie = h.cookie.split(";").map((s) => s.trim())
      .filter((s) => s && !s.startsWith(COOKIE + "=")).join("; ");
    if (!h.cookie) delete h.cookie;
  }
  delete h["cf-connecting-ip"]; delete h["x-forwarded-for"];
  delete h["x-forwarded-proto"]; delete h["x-forwarded-host"];
  return h;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/masuk" && req.method === "POST") {
    const ip = req.headers["cf-connecting-ip"] || req.socket.remoteAddress || "?";
    if (rateLimited(ip)) {
      res.writeHead(429, { "content-type": "text/html; charset=utf-8" });
      return res.end(page("Terlalu banyak percobaan. Coba lagi nanti."));
    }
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 4096) req.destroy(); });
    req.on("end", () => {
      const pw = new URLSearchParams(body).get("sandi") || "";
      if (!passwordOk(pw)) {
        attempts.get(ip).push(Date.now());
        res.writeHead(401, { "content-type": "text/html; charset=utf-8" });
        return res.end(page("Kata sandi salah."));
      }
      const exp = Date.now() + TTL;
      const secure = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
      res.writeHead(303, {
        location: "/",
        "set-cookie": `${COOKIE}=${encodeURIComponent(sign(exp))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL / 1000}${secure}`,
      });
      res.end();
    });
    return;
  }
  if (!loggedIn(req)) {
    res.writeHead(401, {
      "content-type": "text/html; charset=utf-8",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-embedder-policy": "require-corp",
      "cross-origin-resource-policy": "same-origin",
      "cache-control": "no-store",
    });
    return res.end(page(""));
  }
  const up = http.request(
    { host: UP.host, port: UP.port, path: req.url, method: req.method, headers: rewriteHeaders(req) },
    (ur) => { res.writeHead(ur.statusCode, ur.headers); ur.pipe(res); }
  );
  up.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    res.end("wasmdroid belum siap, coba lagi sebentar.");
  });
  req.pipe(up);
});

server.on("upgrade", (req, socket, head) => {
  if (!loggedIn(req)) {
    socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
    return;
  }
  const up = net.connect(UP.port, UP.host, () => {
    const h = rewriteHeaders(req);
    let lines = `${req.method} ${req.url} HTTP/1.1\r\n`;
    for (const [k, v] of Object.entries(h)) {
      if (Array.isArray(v)) for (const x of v) lines += `${k}: ${x}\r\n`;
      else if (v !== undefined) lines += `${k}: ${v}\r\n`;
    }
    up.write(lines + "\r\n");
    if (head && head.length) up.write(head);
    up.pipe(socket); socket.pipe(up);
  });
  up.on("error", () => socket.destroy());
  socket.on("error", () => up.destroy());
});

server.listen(PORT, "127.0.0.1", () =>
  console.log(`gerbang wasmdroid di http://127.0.0.1:${PORT} -> ${UP.host}:${UP.port}`));
