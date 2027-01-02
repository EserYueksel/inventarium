// Updates: neue Version bei GitHub finden, prüfen und gegen die laufende App tauschen
import AppKit
import CryptoKit

struct Neues: Codable { var version: String; var notizen: String; var url: String; var sha256: String }

let eigeneVersion = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
private let liste = "https://api.github.com/repos/EserYueksel/inventarium/releases?per_page=30"

private func quelle() -> String {
    #if PROBE
    if let p = ProcessInfo.processInfo.environment["PROBE_UPDATE"] { return p }
    #endif
    return liste
}

private func erlaubt(_ u: URL) -> Bool {
    #if PROBE
    if u.isFileURL { return true }
    #endif
    return u.scheme == "https" && ["api.github.com", "github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"].contains(u.host ?? "")
}

/// Folgt Umleitungen nur zu GitHub selbst
private final class Waechter: NSObject, URLSessionTaskDelegate {
    func urlSession(_ s: URLSession, task: URLSessionTask, willPerformHTTPRedirection r: HTTPURLResponse, newRequest n: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(n.url.map(erlaubt) == true ? n : nil)
    }
}

private func holen(_ adresse: String, grenze: Int, zeit: Double) throws -> Data {
    guard let u = URL(string: adresse), erlaubt(u) else { throw Fehler(text: "Diese Adresse gehört nicht zu GitHub.") }
    let k = URLSessionConfiguration.ephemeral
    k.timeoutIntervalForRequest = 20
    k.timeoutIntervalForResource = zeit
    let s = URLSession(configuration: k, delegate: Waechter(), delegateQueue: nil), fertig = DispatchSemaphore(value: 0)
    defer { s.finishTasksAndInvalidate() }
    var a = URLRequest(url: u), daten: Data?, code = 0
    a.setValue("Inventarium-Mac/" + eigeneVersion, forHTTPHeaderField: "User-Agent")
    s.dataTask(with: a) { d, r, _ in
        daten = d
        code = (r as? HTTPURLResponse)?.statusCode ?? (u.isFileURL ? 200 : 0)
        fertig.signal()
    }.resume()
    fertig.wait()
    guard let d = daten, code != 0 else { throw Fehler(text: "Keine Verbindung zu GitHub.") }
    guard code == 200 else { throw Fehler(text: "GitHub antwortet gerade nicht richtig (Fehler \(code)).") }
    guard d.count <= grenze else { throw Fehler(text: "Die Update-Datei ist unerwartet groß.") }
    return d
}

/// Die neueste Mac-Fassung, egal in welcher Veröffentlichung sie steckt. nil = nichts Neueres.
func updateSuchen() throws -> Neues? {
    guard let l = (try? JSONSerialization.jsonObject(with: holen(quelle(), grenze: 5_000_000, zeit: 40))) as? [[String: Any]] else { throw Fehler(text: "Keine Verbindung zu GitHub.") }
    var bestes: Neues?
    for r in l where r["draft"] as? Bool != true {
        for a in r["assets"] as? [[String: Any]] ?? [] {
            guard let n = a["name"] as? String, n.range(of: #"^Inventarium-mac-\d+\.\d+\.\d+\.zip$"#, options: .regularExpression) != nil else { continue }
            let v = String(n.dropFirst("Inventarium-mac-".count).dropLast(4))
            guard v.compare(bestes?.version ?? eigeneVersion, options: .numeric) == .orderedDescending else { continue }
            bestes = Neues(version: v, notizen: String((r["body"] as? String ?? "").prefix(3000)), url: a["browser_download_url"] as? String ?? "", sha256: (a["digest"] as? String ?? "").replacingOccurrences(of: "sha256:", with: ""))
        }
    }
    return bestes
}

/// Lädt, prüft und tauscht. Bis zum Schluss bleibt die alte App unberührt.
func updateEinspielen(_ n: Neues, _ melden: (String) -> Void) throws {
    let app = Bundle.main.bundleURL
    if app.path.contains("/AppTranslocation/") { throw Fehler(text: "Inventarium läuft noch aus dem Download. Zieh es zuerst in den Programme-Ordner und starte es dort.") }
    guard n.sha256.range(of: "^[0-9a-f]{64}$", options: .regularExpression) != nil else { throw Fehler(text: "Das Update hat keine gültige Prüfsumme und wird deshalb nicht installiert.") }
    melden("Lade Version \(n.version)")
    let d = try holen(n.url, grenze: 100_000_000, zeit: 600)
    melden("Prüfe die Datei")
    guard SHA256.hash(data: d).map({ String(format: "%02x", $0) }).joined() == n.sha256 else { throw Fehler(text: "Die Prüfsumme stimmt nicht. Das Update wurde verworfen.") }
    let ordner = support + "/Inventarium/Update"
    try? dateien.removeItem(atPath: ordner)
    try dateien.createDirectory(atPath: ordner, withIntermediateDirectories: true)
    let zip = ordner + "/neu.zip", neu = ordner + "/Inventarium.app"
    try d.write(to: URL(fileURLWithPath: zip))
    guard befehl("/usr/bin/ditto", ["-x", "-k", zip, ordner], zeit: 120).code == 0 else { throw Fehler(text: "Das Update ließ sich nicht auspacken.") }
    try? dateien.removeItem(atPath: zip)
    let i = plist(neu + "/Contents/Info.plist")
    guard (i["CFBundleIdentifier"] as? String)?.lowercased() == eigeneKennung, i["CFBundleShortVersionString"] as? String == n.version,
          befehl("/usr/bin/codesign", ["--verify", "--deep", "--strict", neu], zeit: 60).code == 0 else {
        try? dateien.removeItem(atPath: ordner)
        throw Fehler(text: "Das Update ist beschädigt und wurde verworfen.")
    }
    melden("Tausche die App")
    do { _ = try dateien.replaceItemAt(app, withItemAt: URL(fileURLWithPath: neu)) } catch {
        // Manchmal erlaubt macOS den Tausch nicht. Dann liegt die geprüfte neue App bereit.
        if gibtEs(neu) { DispatchQueue.main.async { NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: neu)]) } }
        throw Fehler(text: "macOS lässt den Tausch nicht zu. Die neue Version liegt im Finder bereit: Beende Inventarium und zieh sie in den Programme-Ordner.")
    }
    try? dateien.removeItem(atPath: ordner)
}

/// Startet die App neu, sobald diese hier beendet ist
func neuStarten() {
    let p = Process()
    p.executableURL = URL(fileURLWithPath: "/bin/sh")
    p.arguments = ["-c", "while kill -0 \"$1\" 2>/dev/null; do sleep 0.2; done; open \"$2\"", "neustart", String(getpid()), Bundle.main.bundlePath]
    try? p.run()
    DispatchQueue.main.async { NSApp.terminate(nil) }
}
