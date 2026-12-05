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

let okCount = 0, failCount = 0;

for (const file of htmlFiles) {
  const fullPath = path.join(srcDir, file);
  let html = fs.readFileSync(fullPath, "utf8");

  // Buat Google Fonts tidak memblokir loading saat offline
  html = html.replace(/<link([^>]*href=["']https:\/\/fonts\.googleapis\.com[^"']+["'][^>]*)>/gi, (tag) => {
    if (tag.includes("onload=")) return tag;
    return tag.replace(/>$/, ' media="print" onload="this.media=\'all\'">');
  });

  // Unduh semua <script src="https://...">
  const scriptMatches = [...html.matchAll(/<script[^>]*\bsrc=["'](https:\/\/[^"']+)["'][^>]*>/gi)];
  for (const m of scriptMatches) {
    const url = m[1];
    if (!urlMap.has(url)) {
      const fname = slugName(url, "js");
      const dest = path.join(vendorDir, fname);
      if (downloadFile(url, dest)) {
        urlMap.set(url, "vendor/" + fname);
        okCount++;
        console.log("OK JS :", fname);
      } else {
        urlMap.set(url, null);
        failCount++;
        console.warn("GAGAL JS:", url);
      }
    }
    const localRef = urlMap.get(url);
    if (localRef) html = html.split(url).join(localRef);
  }

  // Unduh semua <link rel="stylesheet" href="https://..."> (selain Google Fonts)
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
        okCount++;
        console.log("OK CSS:", fname);
      } else {
        urlMap.set(url, null);
        failCount++;
        console.warn("GAGAL CSS:", url);
      }
    }
    const localRef = urlMap.get(url);
    if (localRef) html = html.split(url).join(localRef);
  }

  fs.writeFileSync(fullPath, html);
}

console.log(`SELESAI Langkah 1: ${okCount} library berhasil dilokalkan ke src/vendor/ (${failCount} gagal).`);
