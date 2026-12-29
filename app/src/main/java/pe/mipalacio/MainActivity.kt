package pe.mipalacio

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class Files(private val root: File) {
    private fun f(p: String): File {
        val x = File(root, p).canonicalFile
        require(x.path.startsWith(root.canonicalPath)) { "ruta inválida" }
        return x
    }
    @JavascriptInterface fun exists(p: String) = f(p).exists()
    @JavascriptInterface fun mkdir(p: String) = f(p).mkdirs()
    @JavascriptInterface fun read(p: String) = f(p).takeIf { it.isFile }?.readText() ?: ""
    @JavascriptInterface fun readB64(p: String): String = Base64.encodeToString(f(p).readBytes(), Base64.NO_WRAP)
    @JavascriptInterface fun write(p: String, t: String) = save(p, t.toByteArray())
    @JavascriptInterface fun writeB64(p: String, t: String) = save(p, Base64.decode(t, Base64.NO_WRAP))
    @JavascriptInterface fun remove(p: String) = f(p).delete()
    private fun save(p: String, b: ByteArray): Boolean = runCatching {
        val x = f(p); x.parentFile?.mkdirs()
        val tmp = File(x.path + ".tmp"); tmp.writeBytes(b); check(tmp.renameTo(x))
    }.isSuccess
    @JavascriptInterface fun list(): String {
        val a = JSONArray()
        root.walkTopDown().drop(1).forEach {
            a.put(JSONObject().put("p", it.relativeTo(root).invariantSeparatorsPath)
                .put("d", it.isDirectory).put("m", it.lastModified()).put("s", it.length()))
        }
        return a.toString()
    }
}

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var pick: ValueCallback<Array<Uri>>? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web = WebView(this)
        web.fitsSystemWindows = true
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.addJavascriptInterface(Files(File(filesDir, "vault").apply { mkdirs() }), "Android")
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
            // Solo la app navega dentro del WebView (protege el puente de archivos)
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) =
                r.url.host != "appassets.androidplatform.net"
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                pick?.onReceiveValue(null); pick = cb
                startActivityForResult(p.createIntent(), 1)
                return true
            }
        }
        setContentView(web)
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    override fun onActivityResult(req: Int, res: Int, data: Intent?) {
        pick?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); pick = null
    }
}
