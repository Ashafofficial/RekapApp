const fs = require("fs");
const path = require("path");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk("src-tauri/gen/android");
for (const f of files) {
  if (f.endsWith("src/main/AndroidManifest.xml")) {
    let xml = fs.readFileSync(f, "utf8");
    const perms = [
      '<uses-permission android:name="android.permission.CAMERA" />',
      '<uses-feature android:name="android.hardware.camera" android:required="false" />',
      '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />'
    ];
    const add = perms.filter(p => !xml.includes(p)).join("\n    ");
    if (add) {
      xml = xml.replace("<application", add + "\n    <application");
      fs.writeFileSync(f, xml);
    }
    console.log("OK Manifest:", f);
  }
  if (f.endsWith("MainActivity.kt")) {
    let kt = fs.readFileSync(f, "utf8");
    if (!kt.includes("Manifest.permission.CAMERA")) {
      const pkg = (kt.match(/^package\s+[^\s]+/m) || ["package com.rekap.app"])[0];
      const imps = [
        "import android.Manifest",
        "import android.content.pm.PackageManager",
        "import android.os.Bundle",
        "import androidx.core.app.ActivityCompat",
        "import androidx.core.content.ContextCompat"
      ].filter(x => !kt.includes(x)).join("\n");
      const req = "\n    if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {\n      ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), 1001)\n    }";
      if (/super\.onCreate\s*\([^)]*\)/.test(kt)) {
        kt = kt.replace(pkg, pkg + "\n" + imps);
        kt = kt.replace(/super\.onCreate\s*\([^)]*\)/, m => m + req);
      } else {
        kt = pkg + "\n\n" + imps + "\n\nclass MainActivity : TauriActivity() {\n  override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)" + req + "\n  }\n}\n";
      }
      fs.writeFileSync(f, kt);
    }
    console.log("OK MainActivity:", f);
  }
}

const ymlPath = ".github/workflows/android-build.yml";
if (fs.existsSync(ymlPath)) {
  let yml = fs.readFileSync(ymlPath, "utf8");
  if (!yml.includes("patch-android-camera.cjs")) {
    yml = yml.replace(/^([ \t]*)(run:\s*)?([^\n]*tauri\s+android\s+build[^\n]*)/m,
      (_, s, r, cmd) => s + (r || "") + "node scripts/patch-android-camera.cjs && " + cmd);
    fs.writeFileSync(ymlPath, yml);
    console.log("OK Workflow:", ymlPath);
  }
}
