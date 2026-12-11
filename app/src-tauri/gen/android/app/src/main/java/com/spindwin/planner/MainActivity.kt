package com.spindwin.planner

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.content.FileProvider
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : TauriActivity() {
  private var webView: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    this.webView = webView
    webView.addJavascriptInterface(ApkUpdater(), "SpindwinApk")
    webView.addJavascriptInterface(Widget(), "SpindwinWidget")
  }

  /** Tell the page how the update is going: progress 0..1, or a state string. */
  private fun emit(json: String) {
    val wv = webView ?: return
    wv.post { wv.evaluateJavascript("window.__spindwinApk && window.__spindwinApk($json)", null) }
  }

  private val apkFile get() = File(cacheDir, "updates/spindwin-update.apk")

  inner class Widget {
    @JavascriptInterface
    fun update(json: String) = WidgetData.save(applicationContext, json)
  }

  inner class ApkUpdater {
    @Volatile private var running = false

    /** Download the APK (only from our GitHub releases) and hand it to Android's installer. */
    @JavascriptInterface
    fun downloadAndInstall(url: String) {
      if (running) return
      if (!url.startsWith("https://github.com/Axello47/spindwin/releases/")) {
        emit("{\"state\":\"error\",\"message\":\"Bad update link\"}")
        return
      }
      running = true
      Thread {
        try {
          val dest = apkFile
          dest.parentFile?.mkdirs()
          val tmp = File(dest.parentFile, "download.part")
          var conn = URL(url).openConnection() as HttpURLConnection
          var hops = 0
          // GitHub redirects to its file CDN; follow https redirects only.
          while (conn.responseCode in 300..399 && hops++ < 5) {
            val next = conn.getHeaderField("Location") ?: break
            conn.disconnect()
            if (!next.startsWith("https://")) throw IllegalStateException("insecure redirect")
            conn = URL(next).openConnection() as HttpURLConnection
          }
          if (conn.responseCode != 200) throw IllegalStateException("HTTP ${conn.responseCode}")
          val total = conn.contentLengthLong
          var got = 0L
          var lastPct = -1
          conn.inputStream.use { input ->
            tmp.outputStream().use { out ->
              val buf = ByteArray(64 * 1024)
              while (true) {
                val n = input.read(buf)
                if (n < 0) break
                out.write(buf, 0, n)
                got += n
                if (total > 0) {
                  val pct = (got * 100 / total).toInt()
                  if (pct != lastPct) { lastPct = pct; emit("{\"progress\":${got.toDouble() / total}}") }
                }
              }
            }
          }
          conn.disconnect()
          if (dest.exists()) dest.delete()
          tmp.renameTo(dest)
          runOnUiThread { install() }
        } catch (e: Exception) {
          emit("{\"state\":\"error\",\"message\":\"Download failed\"}")
        } finally {
          running = false
        }
      }.start()
    }

    /** Retry the install step (after the user allowed installs from Spindwin). */
    @JavascriptInterface
    fun installDownloaded(): Boolean {
      if (!apkFile.exists()) return false
      runOnUiThread { install() }
      return true
    }
  }

  private fun install() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
      emit("{\"state\":\"permission\"}")
      startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
      return
    }
    val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apkFile)
    val intent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(uri, "application/vnd.android.package-archive")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    emit("{\"state\":\"installing\"}")
    startActivity(intent)
  }
}
