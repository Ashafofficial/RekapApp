const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const srcDir = "src";
const vendorDir = path.join(srcDir, "vendor");
const fontDir = path.join(vendorDir, "webfonts");
fs.mkdirSync(fontDir, { recursive: true });

const htmlFiles = fs.readdirSync(srcDir).filter(f => f.endsWith(".html"));
const urlMap = new Map();

function slugName(url, ext) {
  const hash = crypto.createHash("md5").update(url).digest("hex").slice(0, 8);
  const clean = url.replace(/^https?:\/\//, "").split("?")[0].replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42);
  return `${clean}-${hash}.${ext}`;
}

function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 200) return true;
  try {
    execFileSync("curl", ["-fsSL", "--retry", "2", "--max-time", "30", "-A", "Mozilla/5.0", url, "-o", dest], { stdio: "pipe" });
    const size = fs.existsSync(dest) ? fs.statSync(dest).size : 0;
    if (size < 200) { if (fs.existsSync(dest)) fs.unlinkSync(dest); return false; }
    if (dest.endsWith(".js")) {
      const head = fs.readFileSync(dest, "utf8").slice(0, 120).trim().toLowerCase();
      if (head.startsWith("<!doctype") || head.startsWith("<html")) { fs.unlinkSync(dest); return false; }
    }
    return true;
  } catch (e) {
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    return false;
  }
}

function downloadCssFonts(cssUrl, cssDest) {
  let css = fs.readFileSync(cssDest, "utf8");
  const base = cssUrl.slice(0, cssUrl.lastIndexOf("/") + 1);
  const matches = [...css.matchAll(/url\((['"]?)([^)'"]+\.(?:woff2|woff|ttf)(?:\?[^)'"]*)?)\1\)/gi)];
  const done = new Set();
  for (const m of matches) {
    const rawRef = m[2];
    if (rawRef.startsWith("data:") || done.has(rawRef)) continue;
    done.add(rawRef);
    const absUrl = new URL(rawRef, base).toString();
    const fname = path.basename(absUrl.split("?")[0]);
    const fDest = path.join(fontDir, fname);
    if (downloadFile(absUrl, fDest)) {
      css = css.split(rawRef).join("./webfonts/" + fname);
    }
  }
  fs.writeFileSync(cssDest, css);
}

function replaceExactAttrUrl(html, oldUrl, newUrl) {
  return html
    .split('"' + oldUrl + '"').join('"' + newUrl + '"')
    .split("'" + oldUrl + "'").join("'" + newUrl + "'");
}

let fixedCount = 0;

for (const file of htmlFiles) {
  const fullPath = path.join(srcDir, file);
  let html = fs.readFileSync(fullPath, "utf8");

  // 1. Pulihkan jalur Flatpickr yang sempat rusak akibat prefix-replace
  const before = html;
  html = html.replace(/vendor\/cdn-jsdelivr-net-npm-flatpickr-[a-f0-9]+\.js(\/[^"']+)/g, "https://cdn.jsdelivr.net/npm/flatpickr$1");
  if (html !== before) {
    fixedCount++;
    console.log("DIPULIHKAN jalur Flatpickr di:", file);
  }

  // 2. Unduh semua <script src="https://...">
  const scriptMatches = [...html.matchAll(/<script[^>]*\bsrc=["'](https:\/\/[^"']+)["'][^>]*>/gi)];
  for (const m of scriptMatches) {
    const url = m[1];
    if (!urlMap.has(url)) {
      const fname = slugName(url, "js");
      const dest = path.join(vendorDir, fname);
      urlMap.set(url, downloadFile(url, dest) ? "vendor/" + fname : null);
      if (urlMap.get(url)) console.log("OK JS :", fname);
      else console.warn("GAGAL JS:", url);
    }
    const localRef = urlMap.get(url);
    if (localRef) html = replaceExactAttrUrl(html, url, localRef);
  }

  // 3. Unduh semua <link rel="stylesheet" href="https://...">
  const linkMatches = [...html.matchAll(/<link[^>]*\bhref=["'](https:\/\/[^"']+)["'][^>]*>/gi)];
  for (const m of linkMatches) {
    const tag = m[0], url = m[1];
    if (url.includes("fonts.googleapis.com") || url.includes("fonts.gstatic.com")) continue;
    if (!/rel=["']stylesheet["']/i.test(tag) && !url.includes(".css")) continue;
    if (!urlMap.has(url)) {
      const fname = slugName(url, "css");
      const dest = path.join(vendorDir, fname);
      if (downloadFile(url, dest)) {
        downloadCssFonts(url, dest);
        urlMap.set(url, "vendor/" + fname);
        console.log("OK CSS:", fname);
      } else {
        urlMap.set(url, null);
        console.warn("GAGAL CSS:", url);
      }
    }
    const localRef = urlMap.get(url);
    if (localRef) html = replaceExactAttrUrl(html, url, localRef);
  }

  fs.writeFileSync(fullPath, html);
}

// 4. Audit ketat: pastikan 100% tautan vendor/... di semua file HTML benar-benar ada di disk
let broken = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(srcDir, file), "utf8");
  const refs = [...html.matchAll(/["'](vendor\/[^"']+)["']/g)].map(m => m[1]);
  for (const r of refs) {
    const p = path.join(srcDir, r.split("?")[0]);
    if (!fs.existsSync(p) || fs.statSync(p).size < 200) broken.push(`${file} -> ${r}`);
  }
}
if (broken.length > 0) {
  console.error("MASIH ADA FILE VENDOR RUSAK:\n" + broken.join("\n"));
  process.exit(1);
}

// 5. Perbarui daftar cache di src/sw.js agar flatpickr.min.css & id.js ikut tersimpan offline
function walkRel(dir, base, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkRel(full, base, out);
    else {
      const rel = "./" + path.relative(base, full).replace(/\\/g, "/");
      if (!rel.endsWith(".DS_Store") && rel !== "./sw.js") out.push(rel);
    }
  }
  return out;
}
if (fs.existsSync("src/sw.js")) {
  let sw = fs.readFileSync("src/sw.js", "utf8");
  const assets = ["./"].concat(walkRel(srcDir, srcDir));
  sw = sw.replace(/const CACHE_NAME = [^;]+;/, `const CACHE_NAME = 'sarimbit-pro-v${Date.now()}';`);
  sw = sw.replace(/const ASSETS_TO_CACHE = \[[\s\S]*?\];/, `const ASSETS_TO_CACHE = ${JSON.stringify(assets, null, 2)};`);
  fs.writeFileSync("src/sw.js", sw);
}

console.log(`SUKSES! ${fixedCount} file HTML dipulihkan, semua aset vendor terverifikasi 100% utuh di disk.`);
