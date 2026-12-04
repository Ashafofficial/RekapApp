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

const androidRoot = "src-tauri/gen/android";
const files = walk(androidRoot);
let cntManifest = 0, cntMain = 0, cntProguard = 0;

for (const f of files) {
  if (f.endsWith("src/main/AndroidManifest.xml")) {
    let xml = fs.readFileSync(f, "utf8");
    const perms = [
      '<uses-permission android:name="android.permission.CAMERA" />',
      '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
      '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />',
      '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
      '<uses-feature android:name="android.hardware.camera" android:required="false" />',
      '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />'
    ];
    const add = perms.filter(p => !xml.includes(p)).join("\n    ");
    if (add) xml = xml.replace("<application", add + "\n    <application");
    if (!xml.includes("requestLegacyExternalStorage")) {
      xml = xml.replace("<application", '<application android:requestLegacyExternalStorage="true"');
    }
    fs.writeFileSync(f, xml);
    cntManifest++;
    console.log("OK Manifest:", f);
  }

  if (f.endsWith("proguard-rules.pro")) {
    let pg = fs.readFileSync(f, "utf8");
    const rule = [
      "-keepattributes *Annotation*",
      "-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }",
      "-keep class **.AndroidDownloadBridge { *; }",
      "-keepclassmembers class **.AndroidDownloadBridge { *; }"
    ].join("\n");
    if (!pg.includes("AndroidDownloadBridge")) {
      pg = pg.trimEnd() + "\n\n" + rule + "\n";
      fs.writeFileSync(f, pg);
    }
    cntProguard++;
    console.log("OK ProGuard:", f);
  }

  if (f.endsWith("MainActivity.kt")) {
    const cur = fs.readFileSync(f, "utf8");
    const pkg = (cur.match(/^package\s+[^\s]+/m) || ["package com.rekap.app"])[0];
    const kt = `${pkg}

import android.Manifest
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream

class MainActivity : TauriActivity() {
  private val attachedViews = HashSet<Int>()
  private val dlBridge by lazy { AndroidDownloadBridge(this) }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    mintaIzinAndroid()
    window.decorView.post { attachToWebViews(window.decorView) }
    window.decorView.postDelayed({ attachToWebViews(window.decorView) }, 500)
    window.decorView.postDelayed({ attachToWebViews(window.decorView) }, 1500)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    bindBridge(webView)
  }

  private fun mintaIzinAndroid() {
    val perlu = ArrayList<String>()
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      perlu.add(Manifest.permission.CAMERA)
    }
    if (Build.VERSION.SDK_INT >= 33) {
      val notifPerm = "android.permission.POST_NOTIFICATIONS"
      if (ContextCompat.checkSelfPermission(this, notifPerm) != PackageManager.PERMISSION_GRANTED) {
        perlu.add(notifPerm)
      }
    }
    if (Build.VERSION.SDK_INT <= 28) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
        perlu.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
      }
    }
    if (perlu.isNotEmpty()) {
      ActivityCompat.requestPermissions(this, perlu.toTypedArray(), 1001)
    }
  }

  private fun bindBridge(wv: WebView) {
    val id = System.identityHashCode(wv)
    if (attachedViews.add(id)) {
      wv.settings.javaScriptEnabled = true
      wv.settings.domStorageEnabled = true
      wv.addJavascriptInterface(dlBridge, "AndroidNativeDownload")
    }
  }

  private fun attachToWebViews(v: View?) {
    if (v == null) return
    if (v is WebView) {
      bindBridge(v)
      return
    }
    if (v is ViewGroup) {
      for (i in 0 until v.childCount) attachToWebViews(v.getChildAt(i))
    }
  }
}

class AndroidDownloadBridge(private val activity: Activity) {
  private var lastUri: Uri? = null
  private var lastMime: String = "application/pdf"
  private var lastName: String = "Dokumen_HMR.pdf"
  private var chunkBuffer: ByteArrayOutputStream? = null
  private var pendingName: String = "Dokumen_HMR.pdf"
  private var pendingMime: String = "application/pdf"

  @JavascriptInterface
  fun ping(): String = "OK"

  @JavascriptInterface
  fun beginFile(fileName: String, mimeType: String): String {
    pendingName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
    pendingMime = if (mimeType.isNotBlank()) mimeType else "application/pdf"
    chunkBuffer = ByteArrayOutputStream()
    return "OK"
  }

  @JavascriptInterface
  fun appendChunk(base64Chunk: String): String {
    return try {
      val part = Base64.decode(base64Chunk, Base64.DEFAULT)
      chunkBuffer?.write(part)
      "OK"
    } catch (e: Exception) {
      "ERR:" + (e.message ?: "Chunk gagal")
    }
  }

  @JavascriptInterface
  fun finishFile(): String {
    val bytes = chunkBuffer?.toByteArray() ?: return "ERR:Buffer kosong"
    chunkBuffer = null
    return writeBytesToDownloads(bytes, pendingName, pendingMime)
  }

  @JavascriptInterface
  fun saveFile(base64Data: String, fileName: String, mimeType: String): String {
    return try {
      val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
      val mime = if (mimeType.isNotBlank()) mimeType else "application/pdf"
      val bytes = Base64.decode(base64Data, Base64.DEFAULT)
      writeBytesToDownloads(bytes, safeName, mime)
    } catch (e: Exception) {
      "ERR:" + (e.message ?: "Gagal decode file")
    }
  }

  private fun writeBytesToDownloads(bytes: ByteArray, safeName: String, mime: String): String {
    return try {
      var savedUri: Uri? = null
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val values = ContentValues().apply {
          put(MediaStore.Downloads.DISPLAY_NAME, safeName)
          put(MediaStore.Downloads.MIME_TYPE, mime)
          put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
          put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val resolver = activity.contentResolver
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
          ?: return "ERR:Gagal membuat file di MediaStore"
        resolver.openOutputStream(uri)?.use { it.write(bytes) }
        values.clear()
        values.put(MediaStore.Downloads.IS_PENDING, 0)
        resolver.update(uri, values, null, null)
        savedUri = uri
      } else {
        val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
          ?: activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
          ?: activity.filesDir
        if (!dir.exists()) dir.mkdirs()
        val outFile = File(dir, safeName)
        FileOutputStream(outFile).use { it.write(bytes) }
        savedUri = Uri.fromFile(outFile)
        MediaScannerConnection.scanFile(activity, arrayOf(outFile.absolutePath), arrayOf(mime)) { _, contentUri ->
          if (contentUri != null) lastUri = contentUri
        }
      }

      lastUri = savedUri
      lastMime = mime
      lastName = safeName
      kirimNotifDownload(savedUri, safeName, mime)
      "OK:" + safeName
    } catch (e: Exception) {
      "ERR:" + (e.message ?: "Gagal menyimpan")
    }
  }

  private fun kirimNotifDownload(uri: Uri?, fileName: String, mime: String) {
    try {
      val nm = activity.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      val chId = "hmr_downloads"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val ch = NotificationChannel(chId, "Unduhan Dokumen", NotificationManager.IMPORTANCE_HIGH)
        nm.createNotificationChannel(ch)
      }
      val openIntent = Intent(Intent.ACTION_VIEW).apply {
        if (uri != null) setDataAndType(uri, mime)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      val piFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      } else {
        PendingIntent.FLAG_UPDATE_CURRENT
      }
      val pi = PendingIntent.getActivity(activity, (System.currentTimeMillis() % 100000).toInt(), openIntent, piFlags)
      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(activity, chId)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(activity)
      }
      val notif = builder
        .setSmallIcon(activity.applicationInfo.icon)
        .setContentTitle("Unduhan Selesai")
        .setContentText(fileName + " (Ketuk untuk membuka)")
        .setAutoCancel(true)
        .setContentIntent(pi)
        .build()
      nm.notify((System.currentTimeMillis() % 100000).toInt(), notif)
    } catch (_: Exception) {}
  }

  @JavascriptInterface
  fun openLastFile(): Boolean {
    val uri = lastUri ?: return false
    activity.runOnUiThread {
      try {
        val intent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(uri, lastMime)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        activity.startActivity(Intent.createChooser(intent, "Buka " + lastName))
      } catch (_: Exception) {
        shareLastFile()
      }
    }
    return true
  }

  @JavascriptInterface
  fun shareLastFile(): Boolean {
    val uri = lastUri ?: return false
    activity.runOnUiThread {
      try {
        val intent = Intent(Intent.ACTION_SEND).apply {
          type = lastMime
          putExtra(Intent.EXTRA_STREAM, uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        activity.startActivity(Intent.createChooser(intent, "Bagikan " + lastName))
      } catch (_: Exception) {}
    }
    return true
  }
}
`;
    fs.writeFileSync(f, kt);
    cntMain++;
    console.log("OK MainActivity:", f);
  }
}

const ymlPath = ".github/workflows/android-build.yml";
if (fs.existsSync(ymlPath)) {
  let yml = fs.readFileSync(ymlPath, "utf8");
  if (!yml.includes("patch-android-camera.cjs")) {
    yml = yml.replace(/^([ \t]*)(run:\s*)?([^\n]*(?:tauri\s+android\s+build|gradlew)[^\n]*)/m,
      (_, s, r, cmd) => s + (r || "") + "node scripts/patch-android-camera.cjs && " + cmd);
    fs.writeFileSync(ymlPath, yml);
  }
  const ln = yml.split("\n").find(x => x.includes("patch-android-camera.cjs"));
  console.log("OK Workflow:", ln ? ln.trim() : "PERINGATAN: belum terpasang di android-build.yml!");
}

console.log("Ringkasan patch:", { cntManifest, cntMain, cntProguard });
