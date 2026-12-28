import AVFoundation
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Suena mezclado con la música del usuario y respeta el interruptor de silencio
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        app.isIdleTimerDisabled = true
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController(room: options.urlContexts.first.flatMap { roomCode($0.url) })
        window.makeKeyAndVisible()
        self.window = window
    }

    // clockworkkarts://ABCD2345 abre la app directamente en esa sala
    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
        guard let code = contexts.first.flatMap({ roomCode($0.url) }) else { return }
        (window?.rootViewController as? GameController)?.join(code)
    }
}

/// Solo se acepta un código de sala válido: ocho letras o cifras.
func roomCode(_ url: URL) -> String? {
    let code = (url.host ?? "").uppercased()
    return code.range(of: "^[A-Z0-9]{8}$", options: .regularExpression) == nil ? nil : code
}

final class GameController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let room: String?
    private var web: WKWebView!
    private let haptics = [UIImpactFeedbackGenerator(style: .light), UIImpactFeedbackGenerator(style: .medium), UIImpactFeedbackGenerator(style: .heavy)]

    init(room: String?) {
        self.room = room
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) no se usa") }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleFiles(), forURLScheme: BundleFiles.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(WeakHandler(self), name: "native")

        #if DEBUG
        // El simulador dibuja sin tarjeta gráfica: en la prueba automática basta con poca resolución
        if ProcessInfo.processInfo.environment["AUTOSTART"] != nil {
            config.userContentController.addUserScript(WKUserScript(source: "Object.defineProperty(window,'devicePixelRatio',{get:()=>0.5})", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif

        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 1, green: 0.745, blue: 0.043, alpha: 1)
        view.backgroundColor = web.backgroundColor
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        view.addSubview(web)
        web.load(URLRequest(url: BundleFiles.home(room)))
        haptics.forEach { $0.prepare() }
    }

    func join(_ code: String) {
        web.evaluateJavaScript("location.hash='\(code)'")
    }

    // MARK: Mensajes del juego

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let m = message.body as? [String: Any] else { return }
        switch m["t"] as? String {
        case "haptic":
            let g = haptics[min(max(m["v"] as? Int ?? 0, 0), haptics.count - 1)]
            g.impactOccurred()
            g.prepare()
        case "share":
            var items: [Any] = []
            if let text = m["text"] as? String { items.append(text) }
            if let link = m["url"] as? String, let url = URL(string: link) { items.append(url) }
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: 80, y: 120, width: 1, height: 1)
            present(sheet, animated: true)
        default:
            break
        }
    }

    // MARK: Navegación

    func webView(_ w: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == BundleFiles.scheme ? .allow : .cancel)
    }

    // Si iOS cierra el proceso web por memoria, el juego vuelve solo
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

    func webView(_ w: WKWebView, didFinish navigation: WKNavigation!) {
        #if DEBUG
        // Prueba automática en el simulador: apunta el estado del juego y empieza una carrera sin tocar la pantalla
        guard ProcessInfo.processInfo.environment["AUTOSTART"] != nil else { return }
        let note = { (name: String) in
            let js = "JSON.stringify({sala:document.getElementById('net').textContent,on:document.getElementById('net').className,mini:[...document.querySelectorAll('#trk img')].map(i=>i.naturalWidth),pantalla:[innerWidth,innerHeight,devicePixelRatio],tiempo:document.getElementById('tm').textContent})"
            w.evaluateJavaScript(js) { value, error in
                let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
                try? "\(value ?? error.debugDescription)".write(to: dir.appendingPathComponent(name + ".txt"), atomically: true, encoding: .utf8)
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) {
            note("vestibulo")
            w.evaluateJavaScript("document.getElementById('start').click()")
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 50) { note("carrera") }
        #endif
    }

    // MARK: prompt() del juego (nombre y código de sala)

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: prompt, message: nil, preferredStyle: .alert)
        alert.addTextField {
            $0.text = defaultText
            $0.autocorrectionType = .no
            $0.clearButtonMode = .whileEditing
        }
        let kit = Bundle(for: UIApplication.self)
        alert.addAction(UIAlertAction(title: kit.localizedString(forKey: "Cancel", value: "Cancel", table: nil), style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(alert.textFields?.first?.text) })
        guard presentedViewController == nil else { return completionHandler(nil) }
        present(alert, animated: true)
    }
}

/// Evita el ciclo de retención entre WKUserContentController y la pantalla.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(c, didReceive: message)
    }
}

/// Sirve el juego desde dentro de la app: arranca sin conexión y sin esperar a ninguna web.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "game"
    static func home(_ room: String?) -> URL { URL(string: "\(scheme)://app/index.html" + (room.map { "#" + $0 } ?? ""))! }

    private let root = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true)
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "jpg": "image/jpeg", "png": "image/png", "woff2": "font/woff2"]

    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        // lastPathComponent: todos los archivos están en una sola carpeta, así que nunca se sale de ella
        let file = root.appendingPathComponent(url.lastPathComponent)
        guard let type = types[file.pathExtension], let data = try? Data(contentsOf: file) else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!)
            task.didFinish()
            return
        }
        let headers = ["Content-Type": type, "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {}
}
