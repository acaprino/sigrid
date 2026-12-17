// The Android side of `tauri-plugin-sigrid`. It owns what only the activity can do for a page that should feel like
// an app of the phone:
// - the insets: the page is drawn edge to edge and told the room of the bars and of a notch (`--safe-*`, in CSS
//   pixels), and the keyboard resizes it, so that the page's own bottom bar stays above the keyboard;
// - the system bars: their icons take the scheme of the page, and the ground behind them its colour;
// - the first frame: a cover with the launch background stays over the page until the page says it has painted;
// - the accent of the wallpaper's colours (Android 12 and later) and the share sheet, files included.
// Every value that reaches the page is a number the plugin measured: nothing the page sent is written back into it.
package app.sigrid.plugin

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.File
import java.util.Locale

/** A provider of the plugin's own name, so that its manifest entry never meets another library's. */
class SigridFileProvider : FileProvider()

/** `plugins.sigrid` of `tauri.conf.json`, which the Rust side has already checked. */
@InvokeArg
class SigridConfig {
  var insets: String = "edge"
  var holdFirstFrame: Boolean = false
  var holdTimeoutMs: Long? = null
}

@InvokeArg
class SystemBarsArgs {
  lateinit var theme: String
  var background: String? = null
}

@InvokeArg
class ShareArgs {
  var text: String? = null
  var title: String? = null
  var url: String? = null
  var files: List<String> = emptyList()
  var mimeType: String? = null
}

/** The room the system takes at each side, in device pixels. */
private data class Room(val top: Int = 0, val right: Int = 0, val bottom: Int = 0, val left: Int = 0, val keyboard: Int = 0)

@TauriPlugin
class SigridPlugin(private val activity: Activity) : Plugin(activity) {
  private val main = Handler(Looper.getMainLooper())
  private var webView: WebView? = null
  private var mode = "edge"
  private var room = Room()
  private var cover: View? = null

  private val content: View
    get() = activity.findViewById(android.R.id.content)

  override fun load(webView: WebView) {
    this.webView = webView
    // No `plugins.sigrid` is a configuration of `null`: the defaults. One that does not read is said, not hidden.
    val config =
      runCatching { getConfig(SigridConfig::class.java) }
        .onFailure { Log.w("tauri-plugin-sigrid", "plugins.sigrid was not read, the defaults apply: ${it.message}") }
        .getOrNull() ?: SigridConfig()
    mode = config.insets
    activity.runOnUiThread {
      if (mode != "off") ownInsets()
      if (config.holdFirstFrame) holdFirstFrame(config.holdTimeoutMs ?: 3000L)
    }
  }

  /** One owner for the bars, a notch and the keyboard: what it pays is taken out of what the views below receive. */
  private fun ownInsets() {
    val window = activity.window
    @Suppress("DEPRECATION")
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    if (mode == "edge") {
      WindowCompat.setDecorFitsSystemWindows(window, false)
      // The page paints behind the bars: the system adds no colour and no scrim of its own over it.
      @Suppress("DEPRECATION")
      window.statusBarColor = Color.TRANSPARENT
      @Suppress("DEPRECATION")
      window.navigationBarColor = Color.TRANSPARENT
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) window.isNavigationBarContrastEnforced = false
    }
    val paid = WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val next = measure(insets)
      if (mode == "padded") {
        // The native view keeps clear of everything, and the page sees no inset at all.
        view.setPadding(next.left, next.top, next.right, maxOf(next.bottom, next.keyboard))
        room = Room(keyboard = next.keyboard)
      } else {
        // The keyboard resizes the page. While it is open it covers the gesture bar: the foot keeps no room.
        view.setPadding(0, 0, 0, next.keyboard)
        room = if (next.keyboard > 0) next.copy(bottom = 0) else next
      }
      publish()
      WindowInsetsCompat.Builder(insets).setInsets(paid, Insets.NONE).build()
    }
    ViewCompat.requestApplyInsets(content)
  }

  private fun measure(insets: WindowInsetsCompat?): Room {
    if (insets == null) return Room()
    val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
    return Room(bars.top, bars.right, bars.bottom, bars.left, insets.getInsets(WindowInsetsCompat.Type.ime()).bottom)
  }

  private fun cssPixels(pixels: Int): Double = pixels / activity.resources.displayMetrics.density.toDouble()

  /** Writes the insets on the page, each only when it changed. Only numbers measured here are in the script. */
  private fun publish() {
    val view = webView ?: return
    if (mode == "off") return
    val values = listOf("top" to room.top, "right" to room.right, "bottom" to room.bottom, "left" to room.left)
      .joinToString(",") { (side, pixels) -> "'--safe-$side':'${String.format(Locale.US, "%.2f", cssPixels(pixels))}px'" }
    view.evaluateJavascript(
      "(function(){var r=document.documentElement;if(!r)return;var v={$values};" +
        "for(var k in v)if(r.style.getPropertyValue(k)!==v[k])r.style.setProperty(k,v[k]);})()",
      null,
    )
  }

  @Command
  fun getInsets(invoke: Invoke) {
    activity.runOnUiThread {
      // Without an owner the insets are read as the system gives them, and nothing is written on the page.
      if (mode == "off") room = measure(ViewCompat.getRootWindowInsets(content))
      publish()
      invoke.resolve(
        JSObject()
          .put("top", cssPixels(room.top))
          .put("right", cssPixels(room.right))
          .put("bottom", cssPixels(room.bottom))
          .put("left", cssPixels(room.left))
          .put("keyboard", cssPixels(room.keyboard)),
      )
    }
  }

  @Command
  fun setSystemBars(invoke: Invoke) {
    val args = invoke.parseArgs(SystemBarsArgs::class.java)
    activity.runOnUiThread {
      try {
        val window = activity.window
        args.background?.let { colour ->
          // What shows behind the page while it loads, and under the bars where the native view is padded.
          val ground = Color.parseColor(colour)
          content.setBackgroundColor(ground)
          window.decorView.setBackgroundColor(ground)
        }
        val light = args.theme == "light"
        val bars = WindowCompat.getInsetsController(window, window.decorView)
        bars.isAppearanceLightStatusBars = light
        bars.isAppearanceLightNavigationBars = light
        invoke.resolve()
      } catch (error: IllegalArgumentException) {
        invoke.reject("The system bars were not set: ${error.message}")
      }
    }
  }

  /** Covers the page with the launch background, taking its touches, until `appReady` or the timeout. */
  private fun holdFirstFrame(timeoutMs: Long) {
    val host = content as? ViewGroup
    if (host == null) {
      Log.w("tauri-plugin-sigrid", "holdFirstFrame was not applied: the activity has no content view to cover")
      return
    }
    val attributes = activity.theme.obtainStyledAttributes(intArrayOf(android.R.attr.windowBackground))
    val ground = attributes.getDrawable(0)
    attributes.recycle()
    val view = View(activity)
    view.background = ground
    view.isClickable = true
    host.addView(view, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    cover = view
    main.postDelayed({ reveal() }, timeoutMs)
  }

  private fun reveal() {
    val view = cover ?: return
    cover = null
    // The system's own animator: it is instant where the person turned animations off.
    view.animate().alpha(0f).setDuration(120L).withEndAction { (view.parent as? ViewGroup)?.removeView(view) }.start()
  }

  @Command
  fun appReady(invoke: Invoke) {
    activity.runOnUiThread {
      reveal()
      invoke.resolve()
    }
  }

  @Command
  fun getSystemAccent(invoke: Invoke) {
    // The accent of the wallpaper's colours exists from Android 12. Before it the answer has no value: `null`.
    val value =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        String.format(Locale.US, "#%06x", ContextCompat.getColor(activity, android.R.color.system_accent1_500) and 0xffffff)
      } else {
        null
      }
    invoke.resolve(JSObject().put("value", value))
  }

  @Command
  fun share(invoke: Invoke) {
    val args = invoke.parseArgs(ShareArgs::class.java)
    val uris =
      try {
        args.files.map(::sharedUri)
      } catch (error: IllegalArgumentException) {
        invoke.reject("The share sheet did not open: ${error.message}")
        return
      }
    val words = listOfNotNull(args.text, args.url).joinToString("\n")
    val intent = Intent(if (uris.size > 1) Intent.ACTION_SEND_MULTIPLE else Intent.ACTION_SEND)
    intent.type =
      if (uris.isEmpty()) "text/plain"
      else args.mimeType ?: uris.map { activity.contentResolver.getType(it) }.distinct().singleOrNull() ?: "*/*"
    if (words.isNotEmpty()) intent.putExtra(Intent.EXTRA_TEXT, words)
    args.title?.let { title ->
      intent.putExtra(Intent.EXTRA_SUBJECT, title)
      intent.putExtra(Intent.EXTRA_TITLE, title)
    }
    if (uris.size == 1) intent.putExtra(Intent.EXTRA_STREAM, uris[0])
    if (uris.size > 1) intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList(uris))
    if (uris.isNotEmpty()) {
      // The grant reaches the app the person chooses through the clip, for these files and for reading only.
      val clip = ClipData.newRawUri("", uris[0])
      uris.drop(1).forEach { clip.addItem(ClipData.Item(it)) }
      intent.clipData = clip
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    activity.runOnUiThread {
      try {
        activity.startActivity(Intent.createChooser(intent, args.title))
        invoke.resolve()
      } catch (error: Exception) {
        invoke.reject("The share sheet did not open: ${error.message}")
      }
    }
  }

  /** A file of the app as an address another app may read. One that is missing, or outside the app's own files and
   * cache folders, is refused here: the chosen app would otherwise receive nothing, with no word to the page. */
  private fun sharedUri(file: String): Uri {
    if (file.startsWith("content://")) return Uri.parse(file)
    val shared = File(file.removePrefix("file://"))
    require(shared.isFile) { "${shared.name} was not found" }
    return FileProvider.getUriForFile(activity, "${activity.packageName}.sigrid.files", shared)
  }
}
