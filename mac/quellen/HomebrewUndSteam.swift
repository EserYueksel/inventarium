// Terminal-Programme aus Homebrew und Spiele aus Steam
import Foundation

func homebrewScannen() -> [Programm] {
    var ergebnis: [Programm] = []
    for (w, chip) in [("/opt/homebrew", "a"), ("/usr/local", "i")] where istOrdner(w + "/Cellar") {
        let alle = gleichzeitig(inhalt(w + "/Cellar").filter { !$0.hasPrefix(".") }) { name -> (Programm, Bool) in
            let ordner = "\(w)/Cellar/\(name)"
            let v = inhalt(ordner).filter { !$0.hasPrefix(".") }.max { $0.compare($1, options: .numeric) == .orderedAscending } ?? ""
            let j = dateien.contents(atPath: "\(ordner)/\(v)/INSTALL_RECEIPT.json").flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            var a = Programm(id: ordner, name: name, kat: "terminal", her: "brew")
            a.version = v
            a.chip = chip
            a.p = groesse(ordner)
            a.seit = (j["time"] as? NSNumber)?.doubleValue ?? zeitpunkt(ordner)
            a.orte = [Ort(art: "Programm", pfad: ordner, groesse: a.p)]
            let rezept = textDatei("\(ordner)/\(v)/.brew/\(name).rb")
            if let r = rezept.range(of: #"(?m)^\s*desc "[^"]+""#, options: .regularExpression) {
                a.text = rezept[r].components(separatedBy: "\"")[1]
            }
            return (a, j["installed_on_request"] as? Bool ?? true)
        }
        ergebnis += alle.filter { $0.1 }.map { $0.0 }
        // Was nur als Zubehör mitkam, steht gesammelt in einer Zeile
        let teile = alle.filter { !$0.1 }.map { $0.0 }
        if !teile.isEmpty {
            var a = Programm(id: w + "/Cellar", name: "Homebrew-Bausteine", kat: "terminal", her: "brew")
            a.p = teile.reduce(0) { $0 + $1.p }
            a.chip = chip
            a.text = "\(teile.count) Bausteine, die andere Terminal-Programme mitgebracht haben"
            a.orte = [Ort(art: "Sammelordner", pfad: w + "/Cellar", groesse: a.p)]
            ergebnis.append(a)
        }
    }
    return ergebnis
}

/// Kleiner Leser für Valves Textformat
func vdf(_ text: String) -> [String: Any] {
    final class Knoten { var d: [String: Any] = [:] }
    let r = try! NSRegularExpression(pattern: #""((?:[^"\\]|\\.)*)"|([{}])"#), ns = text as NSString
    var stapel: [(String, Knoten)] = [("", Knoten())], schluessel: String?
    r.enumerateMatches(in: text, range: NSRange(location: 0, length: ns.length)) { m, _, _ in
        guard let m = m else { return }
        if m.range(at: 2).location != NSNotFound {
            if ns.substring(with: m.range(at: 2)) == "{" { stapel.append((schluessel ?? "", Knoten())) }
            else if stapel.count > 1 { let (n, k) = stapel.removeLast(); stapel.last!.1.d[n] = k.d }
            schluessel = nil
        } else {
            let wert = ns.substring(with: m.range(at: 1)).replacingOccurrences(of: "\\\"", with: "\"").replacingOccurrences(of: "\\\\", with: "\\")
            if let s = schluessel { stapel.last!.1.d[s] = wert; schluessel = nil } else { schluessel = wert }
        }
    }
    while stapel.count > 1 { let (n, k) = stapel.removeLast(); stapel.last!.1.d[n] = k.d }
    return stapel[0].1.d
}

private func suchen(_ d: [String: Any], _ name: String) -> [String: Any]? {
    d.first { $0.key.lowercased() == name }?.value as? [String: Any]
}

/// Letzter Start je Spiel laut Steam
private func zuletztGespielt(_ steam: String) -> [String: Double] {
    var z: [String: Double] = [:]
    for nutzer in inhalt(steam + "/userdata") {
        var d: [String: Any]? = vdf(textDatei("\(steam)/userdata/\(nutzer)/config/localconfig.vdf"))
        for teil in ["userlocalconfigstore", "software", "valve", "steam", "apps"] { d = d.flatMap { suchen($0, teil) } }
        for (nr, w) in d ?? [:] { if let t = (w as? [String: Any])?["LastPlayed"] as? String, let n = Double(t) { z[nr] = max(z[nr] ?? 0, n) } }
    }
    return z
}

func steamScannen(wurzel steam: String = library + "/Application Support/Steam") -> [Programm] {
    var ordner = [steam]
    for (_, b) in suchen(vdf(textDatei(steam + "/steamapps/libraryfolders.vdf")), "libraryfolders") ?? [:] {
        if let p = (b as? [String: Any])?["path"] as? String ?? b as? String, p.hasPrefix("/") { ordner.append(p) }
    }
    let gespielt = zuletztGespielt(steam)
    let bibs = Array(Set(ordner.map { aufgeloest($0 + "/steamapps") })).filter(istOrdner).sorted()
    return bibs.flatMap { bib in
        gleichzeitig(inhalt(bib).filter { $0.hasPrefix("appmanifest_") && $0.hasSuffix(".acf") }) { datei -> Programm? in
            guard let s = suchen(vdf(textDatei("\(bib)/\(datei)")), "appstate"), let nr = s["appid"] as? String, Int(nr) != nil,
                  let ziel = s["installdir"] as? String, !ziel.isEmpty, !ziel.contains("/"), ziel != "..", ziel != "." else { return nil }
            let pfad = "\(bib)/common/\(ziel)"
            guard istOrdner(pfad) else { return nil }
            var a = Programm(id: "steam:\(nr):\(bib)", name: s["name"] as? String ?? ziel, kat: "spiele", her: "steam")
            a.p = groesse(pfad)
            a.version = "Build " + (s["buildid"] as? String ?? "?")
            a.benutzt = gespielt[nr] ?? 0
            a.seit = zeitpunkt("\(bib)/\(datei)")
            a.text = "Spiel aus deiner Steam-Bibliothek"
            a.orte = [Ort(art: "Spielordner", pfad: pfad, groesse: a.p)]
            for (art, p) in [("Daten", "\(bib)/workshop/content/\(nr)"), ("Cache", "\(bib)/shadercache/\(nr)"), ("Cache", "\(bib)/downloading/\(nr)")] where gibtEs(p) {
                a.orte.append(Ort(art: art, pfad: p, groesse: groesse(p)))
            }
            for n in inhalt(steam + "/userdata") where gibtEs("\(steam)/userdata/\(n)/\(nr)") {
                a.orte.append(Ort(art: "Spielstände", pfad: "\(steam)/userdata/\(n)/\(nr)", groesse: 0))
            }
            if let b = buendel(pfad, tiefe: 2).first {
                let arch = (Bundle(path: b)?.executableArchitectures ?? []).map { $0.intValue }
                a.chip = arch.contains(0x0100000C) ? (arch.contains(0x01000007) ? "u" : "a") : arch.isEmpty ? "" : "i"
                a.bild = symbolBild(b)
            }
            return a
        }.compactMap { $0 }
    }
}
