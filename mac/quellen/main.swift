// Inventarium für den Mac: ein Fenster mit WebKit, dahinter der Scanner in Swift
import AppKit
import WebKit

final class Fenster: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var fenster: NSWindow!
    var web: WKWebView!
    var auftraege: Auftraege!
    let schlange = DispatchQueue(label: "inventarium.arbeit", qos: .userInitiated, attributes: .concurrent)

    func applicationDidFinishLaunching(_ n: Notification) {
        auftraege = Auftraege { [weak self] name, d in self?.js("ereignis", [name, d]) }
        menue()
        let k = WKWebViewConfiguration()
        k.userContentController.add(self, name: "inventarium")
        k.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: k)
        web.navigationDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        let platz = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 860)
        fenster = NSWindow(contentRect: NSRect(x: 0, y: 0, width: min(1440, platz.width - 40), height: min(840, platz.height - 60)),
                           styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        fenster.title = "Inventarium"
        fenster.appearance = NSAppearance(named: .darkAqua)
        fenster.titlebarAppearsTransparent = true
        fenster.backgroundColor = NSColor(red: 5 / 255, green: 6 / 255, blue: 26 / 255, alpha: 1)
        fenster.contentMinSize = NSSize(width: 1100, height: 680)
        fenster.collectionBehavior = .fullScreenPrimary
        fenster.contentView = web
        fenster.center()
        fenster.setFrameAutosaveName("Hauptfenster")
        fenster.isReleasedWhenClosed = false
        let o = Bundle.main.resourceURL!.appendingPathComponent("oberflaeche")
        web.loadFileURL(o.appendingPathComponent("index.html"), allowingReadAccessTo: o)
        fenster.makeKeyAndOrderFront(nil)
        fenster.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)
        #if PROBE
        Probe(self).los()
        #endif
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }

    func webView(_ w: WKWebView, decidePolicyFor n: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(n.request.url?.isFileURL == true && n.request.url?.lastPathComponent == "index.html" ? .allow : .cancel)
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let t = m.body as? String, let a = (try? JSONSerialization.jsonObject(with: Data(t.utf8))) as? [String: Any], let id = a["id"] as? Int else { return }
        schlange.async {
            do { self.js("antwort", [id, true, try self.auftraege.ausfuehren(a)]) }
            catch { self.js("antwort", [id, false, (error as? Fehler)?.text ?? error.localizedDescription]) }
        }
    }

    func js(_ funktion: String, _ werte: [Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: werte) else { return }
        let t = String(decoding: d, as: UTF8.self).replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
        DispatchQueue.main.async { self.web.evaluateJavaScript("\(funktion)(...\(t))", completionHandler: nil) }
    }

    /// Ohne dieses Menü funktionieren Kopieren, Einsetzen und Beenden per Tastatur nicht
    private func menue() {
        let leiste = NSMenu()
        func reiter(_ titel: String, _ punkte: [(String, Selector?, String)]) {
            let m = NSMenu(title: titel), p = NSMenuItem()
            for (t, s, k) in punkte { m.addItem(t == "-" ? .separator() : NSMenuItem(title: t, action: s, keyEquivalent: k)) }
            p.submenu = m
            leiste.addItem(p)
        }
        reiter("Inventarium", [("Über Inventarium", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), ("-", nil, ""), ("Inventarium ausblenden", #selector(NSApplication.hide(_:)), "h"), ("-", nil, ""), ("Inventarium beenden", #selector(NSApplication.terminate(_:)), "q")])
        reiter("Bearbeiten", [("Widerrufen", Selector(("undo:")), "z"), ("Wiederholen", Selector(("redo:")), "Z"), ("-", nil, ""), ("Ausschneiden", #selector(NSText.cut(_:)), "x"), ("Kopieren", #selector(NSText.copy(_:)), "c"), ("Einsetzen", #selector(NSText.paste(_:)), "v"), ("Alles auswählen", #selector(NSText.selectAll(_:)), "a")])
        reiter("Fenster", [("Im Dock ablegen", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Vollbild", #selector(NSWindow.toggleFullScreen(_:)), "f"), ("Schließen", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = leiste
    }
}

#if PROBE
if CommandLine.arguments.contains("--regeln") { regelnPruefen(); exit(0) }
if CommandLine.arguments.contains("--suchen") { do { print("GITHUB:", try updateSuchen()?.version ?? "nichts Neueres als \(eigeneVersion)") } catch { print("GITHUB-FEHLER:", (error as? Fehler)?.text ?? "\(error)") }; exit(0) }
#endif
if CommandLine.arguments.contains("--json") {
    let i = allesScannen { _, _ in }
    let k = JSONEncoder()
    k.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
    print(String(decoding: try! k.encode(i.apps.map { a -> Programm in var b = a; b.bild = a.bild.isEmpty ? "" : "ja"; return b }), as: UTF8.self))
} else {
    let app = NSApplication.shared
    let f = Fenster()
    app.delegate = f
    app.setActivationPolicy(.regular)
    app.run()
}
