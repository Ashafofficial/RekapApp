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
    // Hapus semua izin lama terkait agar tidak ada duplikasi maxSdkVersion
    xml = xml.replace(/^\s*<uses-permission[^>]*android:name="android\.permission\.(CAMERA|POST_NOTIFICATIONS|WRITE_EXTERNAL_STORAGE|READ_EXTERNAL_STORAGE)"[^>]*\/>\s*\r?\n?/gm, "");
    xml = xml.replace(/^\s*<uses-feature[^>]*android:name="android\.hardware\.camera(\.autofocus)?"[^>]*\/>\s*\r?\n?/gm, "");
    xml = xml.replace(/\s+android:requestLegacyExternalStorage="true"/g, "");

    const perms = [
      '    <uses-permission android:name="android.permission.CAMERA" />',
      '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
      '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />',
      '    <uses-feature android:name="android.hardware.camera" android:required="false" />',
      '    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />'
    ].join("\n");

    xml = xml.replace(/<application\b/, perms + '\n    <application android:requestLegacyExternalStorage="true"');
    fs.writeFileSync(f, xml);
    console.log("OK Manifest bersih:", f);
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
    console.log("OK ProGuard:", f);
  }

  if (f.endsWith("MainActivity.kt")) {
    const cur = fs.readFileSync(f, "utf8");
    const pkg = (cur.match(/^package\s+[^\s]+/m) || ["package com.hmr.rekap"])[0];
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
import android.graphics.Bitmap
import android.os.Message
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream

class MainActivity : TauriActivity() {
  private val attachedViews = HashSet<Int>()
  private var reloadedOnce = false
  private var pendingVideoRequest: PermissionRequest? = null
  private var pendingVideoResources: Array<String>? = null
  private val dlBridge by lazy { AndroidDownloadBridge(this) }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    mintaIzinAndroid()
    val root = window?.decorView
    attachToWebViews(root)
    root?.post { attachToWebViews(window?.decorView) }
    root?.postDelayed({ attachToWebViews(window?.decorView) }, 400)
    root?.postDelayed({ attachToWebViews(window?.decorView) }, 1200)
  }

  override fun onResume() {
    super.onResume()
    attachToWebViews(window?.decorView)
  }

  private fun mintaIzinAndroid() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
    val perlu = ArrayList<String>()
    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      perlu.add(Manifest.permission.CAMERA)
    }
    if (Build.VERSION.SDK_INT >= 33) {
      val notifPerm = "android.permission.POST_NOTIFICATIONS"
      if (checkSelfPermission(notifPerm) != PackageManager.PERMISSION_GRANTED) {
        perlu.add(notifPerm)
      }
    }
    if (Build.VERSION.SDK_INT <= 28) {
      if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
        perlu.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
      }
    }
    if (perlu.isNotEmpty()) {
      requestPermissions(perlu.toTypedArray(), 1001)
    }
  }

  private fun bindBridge(wv: WebView) {
    val id = System.identityHashCode(wv)
    if (attachedViews.add(id)) {
      wv.settings.javaScriptEnabled = true
      wv.settings.domStorageEnabled = true
      wv.settings.mediaPlaybackRequiresUserGesture = false
      wv.addJavascriptInterface(dlBridge, "AndroidNativeDownload")
      wv.postDelayed({
        wv.evaluateJavascript("typeof window.AndroidNativeDownload === 'object'") { res ->
          if (res != "true" && !reloadedOnce) {
            reloadedOnce = true
            wv.reload()
          }
        }
      }, 450)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val prevChrome = wv.webChromeClient
      if (prevChrome !is CameraAwareWebChromeClient) {
        wv.webChromeClient = CameraAwareWebChromeClient(
          this,
          prevChrome,
          onNeedCameraPermission = { req, res ->
            pendingVideoRequest = req
            pendingVideoResources = res
            requestPermissions(arrayOf(Manifest.permission.CAMERA), 1002)
          },
          onPermissionCanceled = { req ->
            if (pendingVideoRequest === req) {
              pendingVideoRequest = null
              pendingVideoResources = null
            }
          }
        )
      }
    }
  }

  override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    if (requestCode == 1002) {
      val req = pendingVideoRequest
      val res = pendingVideoResources ?: arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
      pendingVideoRequest = null
      pendingVideoResources = null
      if (req != null) {
        val ok = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
        runOnUiThread {
          try {
            if (ok) req.grant(res) else req.deny()
          } catch (_: Exception) {}
        }
      }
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

class CameraAwareWebChromeClient(
  private val activity: Activity,
  private val prev: WebChromeClient?,
  private val onNeedCameraPermission: (PermissionRequest, Array<String>) -> Unit,
  private val onPermissionCanceled: (PermissionRequest) -> Unit
) : WebChromeClient() {
  override fun onPermissionRequest(request: PermissionRequest?) {
    if (request == null) return
    val host = (request.origin?.host ?: "").lowercase()
    val trusted = host.isEmpty() || host == "ashafofficial.github.io" || host == "localhost" || host == "127.0.0.1" || host.endsWith(".tauri.localhost")
    val allowed = request.resources.filter { it == PermissionRequest.RESOURCE_VIDEO_CAPTURE }.toTypedArray()
    if (trusted && allowed.isNotEmpty()) {
      val hasCam = Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
        activity.checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
      if (hasCam) {
        activity.runOnUiThread {
          try { request.grant(allowed) } catch (_: Exception) { try { request.deny() } catch (_: Exception) {} }
        }
      } else {
        onNeedCameraPermission(request, allowed)
      }
    } else if (prev != null) {
      prev.onPermissionRequest(request)
    } else {
      super.onPermissionRequest(request)
    }
  }
  override fun onPermissionRequestCanceled(request: PermissionRequest?) {
    if (request != null) onPermissionCanceled(request)
    prev?.onPermissionRequestCanceled(request)
  }
  override fun onShowFileChooser(webView: WebView?, filePathCallback: ValueCallback<Array<Uri>>?, fileChooserParams: FileChooserParams?): Boolean =
    prev?.onShowFileChooser(webView, filePathCallback, fileChooserParams) ?: super.onShowFileChooser(webView, filePathCallback, fileChooserParams)
  override fun onJsAlert(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean =
    prev?.onJsAlert(view, url, message, result) ?: super.onJsAlert(view, url, message, result)
  override fun onJsConfirm(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean =
    prev?.onJsConfirm(view, url, message, result) ?: super.onJsConfirm(view, url, message, result)
  override fun onJsPrompt(view: WebView?, url: String?, message: String?, defaultValue: String?, result: JsPromptResult?): Boolean =
    prev?.onJsPrompt(view, url, message, defaultValue, result) ?: super.onJsPrompt(view, url, message, defaultValue, result)
  override fun onJsBeforeUnload(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean =
    prev?.onJsBeforeUnload(view, url, message, result) ?: super.onJsBeforeUnload(view, url, message, result)
  override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean =
    prev?.onConsoleMessage(consoleMessage) ?: super.onConsoleMessage(consoleMessage)
  override fun onProgressChanged(view: WebView?, newProgress: Int) { prev?.onProgressChanged(view, newProgress) }
  override fun onReceivedTitle(view: WebView?, title: String?) { prev?.onReceivedTitle(view, title) }
  override fun onReceivedIcon(view: WebView?, icon: Bitmap?) { prev?.onReceivedIcon(view, icon) }
  override fun onGeolocationPermissionsShowPrompt(origin: String?, callback: GeolocationPermissions.Callback?) { prev?.onGeolocationPermissionsShowPrompt(origin, callback) }
  override fun onGeolocationPermissionsHidePrompt() { prev?.onGeolocationPermissionsHidePrompt() }
  override fun onShowCustomView(view: View?, callback: CustomViewCallback?) { prev?.onShowCustomView(view, callback) }
  override fun onHideCustomView() { prev?.onHideCustomView() }
  override fun onCreateWindow(view: WebView?, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message?): Boolean =
    prev?.onCreateWindow(view, isDialog, isUserGesture, resultMsg) ?: super.onCreateWindow(view, isDialog, isUserGesture, resultMsg)
  override fun onCloseWindow(window: WebView?) { prev?.onCloseWindow(window) }
  override fun onRequestFocus(view: WebView?) { prev?.onRequestFocus(view) }
  override fun getDefaultVideoPoster(): Bitmap? = prev?.defaultVideoPoster ?: super.getDefaultVideoPoster()
  override fun getVideoLoadingProgressView(): View? = prev?.videoLoadingProgressView ?: super.getVideoLoadingProgressView()
  override fun getVisitedHistory(callback: ValueCallback<Array<String>>?) { prev?.getVisitedHistory(callback) }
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
        savedUri = try {
          androidx.core.content.FileProvider.getUriForFile(activity, activity.packageName + ".fileprovider", outFile)
        } catch (_: Exception) {
          Uri.fromFile(outFile)
        }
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
    console.log("OK MainActivity bersih:", f);
  }
}
