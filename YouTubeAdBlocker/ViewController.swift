import Cocoa
import SafariServices
import WebKit

class ViewController: NSViewController, WKNavigationDelegate {
    @IBOutlet var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        if let url = Bundle.main.url(forResource: "Main", withExtension: "html") {
            webView.loadFileURL(url, allowingReadAccessTo: url)
        }
        SFSafariExtensionManager.getStateOfSafariExtension(withIdentifier: "com.joanrodriguez.YouTubeAdBlocker.Extension") { state, error in
            DispatchQueue.main.async {
                if let state = state {
                    let script = "updateExtensionState(\(state.isEnabled))"
                    self.webView.evaluateJavaScript(script, completionHandler: nil)
                }
            }
        }
    }
}
