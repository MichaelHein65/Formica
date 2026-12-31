import SwiftUI
import WebKit

#if os(macOS)
  typealias PlatformView = NSViewRepresentable
#else
  typealias PlatformView = UIViewRepresentable
#endif

struct Habitat: PlatformView {
  @ObservedObject var model: Colony
  @MainActor final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    let model: Colony
    var ready = false
    var language: Language?
    var last: Data?
    var command = -1
    init(_ model: Colony) { self.model = model }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
      last = nil
      ready = false
      language = nil
      command = -1
      webView.reload()
    }
    func userContentController(
      _ controller: WKUserContentController, didReceive message: WKScriptMessage
    ) {
      guard let text = message.body as? String, let web = message.webView else { return }
      if text == "ready" {
        ready = true
        sync(web)
      } else if let id = Int64(text) {
        model.watch(id)
      } else {
        model.notice = "3D-Ansicht ist nicht verfügbar."
      }
    }
    func sync(_ web: WKWebView) {
      guard ready else { return }
      if language != model.language {
        language = model.language
        web.evaluateJavaScript("window.setLanguage('\(model.language.rawValue)')")
      }
      guard let data = model.sceneData else { return }
      if last != data {
        last = data
        web.evaluateJavaScript("window.applyState(" + String(decoding: data, as: UTF8.self) + ")") {
          [weak self] _, err in
          if let err {
            NSLog("Formica: %@", err.localizedDescription)
            self?.model.notice = "Die Ansicht konnte nicht aktualisiert werden."
          }
        }
      }
      if command != model.command {
        let key = command == -1 ? model.camera : model.commandKey
        command = model.command
        web.callAsyncJavaScript(
          "window.aim(key,id)", arguments: ["key": key, "id": model.parameter], in: nil, in: .page,
          completionHandler: nil)
      }
    }
  }
  func makeCoordinator() -> Coordinator { Coordinator(model) }
  func create(_ context: Context) -> WKWebView {
    let config = WKWebViewConfiguration()
    config.userContentController.addUserScript(
      WKUserScript(
        source: "window.formicaLanguage='\(model.language.rawValue)'",
        injectionTime: .atDocumentStart, forMainFrameOnly: true))
    config.websiteDataStore = .nonPersistent()
    config.userContentController.add(context.coordinator, name: "formica")
    let view = WKWebView(frame: .zero, configuration: config)
    view.navigationDelegate = context.coordinator
    #if os(iOS)
      view.scrollView.isScrollEnabled = false
      view.scrollView.contentInsetAdjustmentBehavior = .never
    #endif
    let url = Bundle.main.url(forResource: "scene", withExtension: "html", subdirectory: "Scene")!
    view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    return view
  }
  #if os(macOS)
    func makeNSView(context: Context) -> WKWebView { create(context) }
    func updateNSView(_ v: WKWebView, context: Context) { context.coordinator.sync(v) }
  #else
    func makeUIView(context: Context) -> WKWebView { create(context) }
    func updateUIView(_ v: WKWebView, context: Context) { context.coordinator.sync(v) }
  #endif
}
