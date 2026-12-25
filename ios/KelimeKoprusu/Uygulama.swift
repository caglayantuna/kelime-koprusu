import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let ayar = UISceneConfiguration(name: nil, sessionRole: session.role)
        ayar.delegateClass = SceneDelegate.self
        return ayar
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: scene)
        window?.rootViewController = OyunViewController()
        window?.makeKeyAndVisible()
    }
}

/// Uygulama paketindeki site dosyalarını gösterir. Ağ bağlantısı kullanmaz.
final class OyunViewController: UIViewController, WKScriptMessageHandler {
    private var web: WKWebView!

    override func loadView() {
        let ayar = WKWebViewConfiguration()
        ayar.setURLSchemeHandler(PaketDosyalari(), forURLScheme: "kopru")
        ayar.userContentController.add(self, name: "paylas")
        web = WKWebView(frame: .zero, configuration: ayar)
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Zemin")
        web.scrollView.contentInsetAdjustmentBehavior = .never
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.load(URLRequest(url: URL(string: "kopru://oyun/index.html")!))
    }

    func userContentController(_ c: WKUserContentController, didReceive mesaj: WKScriptMessage) {
        guard let metin = mesaj.body as? String else { return }
        let paylas = UIActivityViewController(activityItems: [metin], applicationActivities: nil)
        paylas.popoverPresentationController?.sourceView = view
        paylas.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(paylas, animated: true)
    }
}

/// kopru://oyun/... adreslerini paketteki dosyalarla yanıtlar.
/// Sabit bir köken sağladığı için localStorage (ilerleme) kalıcı olur.
final class PaketDosyalari: NSObject, WKURLSchemeHandler {
    private let turler = ["html": "text/html", "css": "text/css", "js": "text/javascript", "svg": "image/svg+xml"]

    func webView(_ webView: WKWebView, start gorev: WKURLSchemeTask) {
        let url = gorev.request.url!
        let kok = Bundle.main.resourceURL!.standardizedFileURL
        let dosya = kok.appendingPathComponent(url.path).standardizedFileURL
        guard dosya.path.hasPrefix(kok.path + "/"), let tur = turler[dosya.pathExtension], let veri = try? Data(contentsOf: dosya) else {
            gorev.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        gorev.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                         headerFields: ["Content-Type": tur + "; charset=utf-8", "Content-Length": String(veri.count)])!)
        gorev.didReceive(veri)
        gorev.didFinish()
    }

    func webView(_ webView: WKWebView, stop gorev: WKURLSchemeTask) {}
}
