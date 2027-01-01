// Programme aus den Programme-Ordnern samt allem, was sie in der Library liegen haben
import AppKit
import CoreServices
import Security

private let caches = library + "/Caches", support = library + "/Application Support"

/// Ordner, die anders heißen als ihr Programm: Anfang der Kennung -> [(Art, Pfad)]
private let eigeneOrdner: [(String, [(String, String)])] = [
    ("com.google.Chrome", [("Daten", support + "/Google/Chrome"), ("Cache", caches + "/Google/Chrome")]),
    ("com.brave.Browser", [("Daten", support + "/BraveSoftware/Brave-Browser"), ("Cache", caches + "/BraveSoftware/Brave-Browser")]),
    ("org.mozilla.firefox", [("Daten", support + "/Firefox"), ("Cache", caches + "/Firefox")]),
    ("com.microsoft.VSCode", [("Daten", support + "/Code"), ("Daten", heim + "/.vscode")]),
    ("com.mojang.minecraftlauncher", [("Daten", support + "/minecraft")]),
    ("com.electron.ollama", [("Daten", heim + "/.ollama")]),
    ("ai.elementlabs.lmstudio", [("Daten", heim + "/.lmstudio"), ("Cache", heim + "/.cache/lm-studio")]),
    ("com.apple.dt.Xcode", [("Daten", library + "/Developer/Xcode"), ("Daten", library + "/Developer/CoreSimulator")]),
    ("com.valvesoftware.steam", [("Daten", support + "/Steam")]),
]
/// Namen, unter denen in „Application Support“ Gemeinsames liegt
private let zuAllgemein: Set<String> = ["google", "microsoft", "adobe", "apple", "mozilla", "app", "application", "electron", "launcher", "steam", "crashreporter", "com.apple.tcc", "update", "updater", "helper"]

/// Alle .app-Bündel unter einem Ordner, ohne in Bündel hineinzusehen
func buendel(_ ordner: String, tiefe: Int) -> [String] {
    inhalt(ordner).flatMap { name -> [String] in
        let p = ordner + "/" + name
        if name.hasPrefix(".") { return [] }
        if name.hasSuffix(".app") { return [p] }
        let verknuepft = (try? dateien.destinationOfSymbolicLink(atPath: p)) != nil
        return tiefe > 0 && !verknuepft && istOrdner(p) ? buendel(p, tiefe: tiefe - 1) : []
    }
}

/// Programme, die über „brew install --cask“ kamen: Name der .app -> Cask
func casks() -> [String: String] {
    var d: [String: String] = [:]
    for w in ["/opt/homebrew/Caskroom", "/usr/local/Caskroom"] {
        for cask in inhalt(w) where !cask.hasPrefix(".") {
            for v in inhalt("\(w)/\(cask)") where !v.hasPrefix(".") {
                for x in inhalt("\(w)/\(cask)/\(v)") where x.hasSuffix(".app") { d[x] = cask }
            }
        }
    }
    return d
}

struct Dienst { var pfad: String; var kennungen: [String]; var startet: Bool; var ziel: String }

func dienste() -> [Dienst] {
    [library + "/LaunchAgents", "/Library/LaunchAgents", "/Library/LaunchDaemons"].flatMap { o in
        inhalt(o).filter { $0.hasSuffix(".plist") }.map { name in
            let i = plist(o + "/" + name), arg = i["ProgramArguments"] as? [String] ?? []
            let zu = i["AssociatedBundleIdentifiers"]
            return Dienst(pfad: o + "/" + name, kennungen: (zu as? [String] ?? [zu as? String].compactMap { $0 }) + [i["Label"] as? String ?? ""],
                          startet: i["RunAtLoad"] as? Bool ?? false || i["KeepAlive"] != nil, ziel: i["Program"] as? String ?? arg.first ?? "")
        }
    }
}

private func chip(_ b: Bundle?) -> String {
    let a = (b?.executableArchitectures ?? []).map { $0.intValue }
    let apple = a.contains(0x0100000C), intel = a.contains(0x01000007) || a.contains(7)
    return apple && intel ? "u" : apple ? "a" : intel ? "i" : ""
}

/// Hersteller und App-Gruppen aus der Signatur
private func signatur(_ pfad: String) -> (firma: String, gruppen: [String]) {
    var code: SecStaticCode?
    guard SecStaticCodeCreateWithPath(URL(fileURLWithPath: pfad) as CFURL, [], &code) == errSecSuccess, let code = code else { return ("", []) }
    var info: CFDictionary?
    guard SecCodeCopySigningInformation(code, SecCSFlags(rawValue: kSecCSSigningInformation), &info) == errSecSuccess, let i = info as? [String: Any] else { return ("", []) }
    var firma = ""
    if let z = (i[kSecCodeInfoCertificates as String] as? [SecCertificate])?.first, let s = SecCertificateCopySubjectSummary(z) as String?,
       let r = s.range(of: "Developer ID Application: ") {
        firma = s[r.upperBound...].replacingOccurrences(of: #" \([A-Z0-9]{10}\)$"#, with: "", options: .regularExpression)
    }
    let rechte = i[kSecCodeInfoEntitlementsDict as String] as? [String: Any]
    return (firma, rechte?["com.apple.security.application-groups"] as? [String] ?? [])
}

private func ausCopyright(_ t: String) -> String {
    var s = t
    for m in [#"(?i)all rights reserved\.?.*"#, #"(?i)alle rechte vorbehalten\.?.*"#, #"(?i)copyright|\(c\)|©"#, #"\b(19|20)\d\d\b( ?[-–] ?(\d{2,4}|present))?"#] {
        s = s.replacingOccurrences(of: m, with: "", options: .regularExpression)
    }
    s = s.trimmingCharacters(in: CharacterSet(charactersIn: " ,.;-–\n\t"))
    return s.count <= 48 ? s : ""
}

private func spotlight(_ pfad: String, _ feld: String) -> Double {
    guard let e = MDItemCreate(nil, pfad as CFString), let w = MDItemCopyAttribute(e, feld as CFString) as? Date else { return 0 }
    return w.timeIntervalSince1970
}

func symbolBild(_ pfad: String) -> String {
    let bild = NSWorkspace.shared.icon(forFile: pfad)
    guard let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 32, pixelsHigh: 32, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                   isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0), let k = NSGraphicsContext(bitmapImageRep: r) else { return "" }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = k
    k.imageInterpolation = .high
    bild.draw(in: NSRect(x: 0, y: 0, width: 32, height: 32))
    NSGraphicsContext.restoreGraphicsState()
    guard let d = r.representation(using: .png, properties: [:]) else { return "" }
    return "data:image/png;base64," + d.base64EncodedString()
}

/// Mögliche Ablageorte eines Programms in der Library
private func moeglicheOrte(_ kennung: String, _ namen: [String], _ gruppen: [String]) -> [(String, String)] {
    var l: [(String, String)] = []
    for (anfang, orte) in eigeneOrdner where kennung.lowercased() == anfang.lowercased() { l += orte }
    let gut = namen.filter { $0.count > 2 && !zuAllgemein.contains($0.lowercased()) && !$0.contains("/") }
    for n in gut { l += [("Daten", "\(support)/\(n)"), ("Cache", "\(caches)/\(n)"), ("Protokolle", "\(library)/Logs/\(n)")] }
    if kennung.contains(".") && !kennung.contains("/") {
        l += [("Daten", "\(library)/Containers/\(kennung)"), ("Daten", "\(support)/\(kennung)"), ("Cache", "\(caches)/\(kennung)"), ("Cache", "\(caches)/\(kennung).ShipIt"),
              ("Cache", "\(library)/HTTPStorages/\(kennung)"), ("Daten", "\(library)/WebKit/\(kennung)"), ("Einstellungen", "\(library)/Preferences/\(kennung).plist"),
              ("Fensterzustand", "\(library)/Saved Application State/\(kennung).savedState"), ("Protokolle", "\(library)/Logs/\(kennung)")]
    }
    for g in gruppen where !g.contains("/") { l.append(("Gruppendaten", "\(library)/Group Containers/\(g)")) }
    return l
}

private func lesen(_ pfad: String, _ cask: [String: String], _ alleDienste: [Dienst], _ voll: Bool) -> Programm {
    let datei = (pfad as NSString).lastPathComponent, ios = gibtEs(pfad + "/Wrapper")
    let info = ios ? plist(buendel(pfad + "/Wrapper", tiefe: 0).first.map { $0 + "/Info.plist" } ?? "") : plist(pfad + "/Contents/Info.plist")
    let wert = { (k: String) in info[k] as? String ?? "" }
    var a = Programm(id: pfad, name: dateien.displayName(atPath: pfad).replacingOccurrences(of: ".app", with: ""))
    a.kennung = wert("CFBundleIdentifier")
    let sys = pfad.hasPrefix("/System/") || a.kennung == "com.apple.Safari"      // Safari liegt bei den eigenen Programmen, gehört aber zu macOS
    a.version = wert("CFBundleShortVersionString").isEmpty ? wert("CFBundleVersion") : wert("CFBundleShortVersionString")
    a.chip = ios ? "a" : chip(Bundle(path: pfad))
    a.benutzt = spotlight(pfad, "kMDItemLastUsedDate")
    a.seit = spotlight(pfad, "kMDItemDateAdded")
    if a.seit == 0 { a.seit = zeitpunkt(pfad) }
    let s = signatur(pfad)
    a.firma = sys || a.kennung.hasPrefix("com.apple.") ? "Apple" : s.firma.isEmpty ? ausCopyright(wert("NSHumanReadableCopyright")) : s.firma
    a.her = sys ? "macos" : ios || gibtEs(pfad + "/Contents/_MASReceipt/receipt") ? "store" : cask[datei] != nil ? "brew" : "direkt"
    a.kat = kategorie(kennung: a.kennung, angabe: wert("LSApplicationCategoryType"))
    if sys && a.kat == "sonstiges" { a.kat = "system" }
    a.p = groesse(pfad)
    a.orte = [Ort(art: "Programm", pfad: pfad, groesse: a.p)]
    for d in alleDienste where d.ziel.hasPrefix(pfad + "/") || (!a.kennung.isEmpty && d.kennungen.contains { $0 == a.kennung || $0.hasPrefix(a.kennung + ".") }) {
        a.dienst = true
        a.auto = a.auto || d.startet
        a.orte.append(Ort(art: "Hintergrunddienst", pfad: d.pfad, groesse: 0))
    }
    if sys { return a }          // Die Daten von macOS selbst bleiben außen vor
    let namen = [a.name, (datei as NSString).deletingPathExtension, wert("CFBundleName"), wert("CFBundleExecutable")]
    var gesehen = Set<String>()
    for (art, p) in moeglicheOrte(a.kennung, namen, s.gruppen) where gesehen.insert(p.lowercased()).inserted && gibtEs(p) {
        // Fremde Container zu lesen löst ohne Vollzugriff für jede App eine Rückfrage aus. Darum nur nennen.
        let zu = !voll && (p.hasPrefix(library + "/Containers/") || p.hasPrefix(library + "/Group Containers/"))
        a.orte.append(Ort(art: art, pfad: p, groesse: zu ? 0 : groesse(p, ohne: support + "/Steam/steamapps"), gesperrt: zu))
    }
    return a
}

/// Jeder Ordner zählt nur einmal. Teilen ihn sich mehrere Programme, zählt er bei keinem doppelt.
func zuordnen(_ apps: inout [Programm]) {
    var wer: [String: Int] = [:]
    for a in apps { for o in a.orte { wer[o.pfad.lowercased(), default: 0] += 1 } }
    for i in apps.indices {
        for j in apps[i].orte.indices where !["Programm", "Spielordner", "Sammelordner"].contains(apps[i].orte[j].art) {
            let o = apps[i].orte[j]
            if wer[o.pfad.lowercased()]! > 1 { apps[i].orte[j].geteilt = true; continue }
            if o.art == "Cache" || o.art == "Protokolle" { apps[i].c += o.groesse } else { apps[i].d += o.groesse }
        }
    }
}

func programmeScannen(_ voll: Bool) -> [Programm] {
    // Verknüpfungen auf ein Programm, das schon in der Liste steht, nicht noch einmal zählen
    let gefunden = buendel("/Applications", tiefe: 2) + buendel(heim + "/Applications", tiefe: 2) + buendel("/System/Applications", tiefe: 1)
    var gesehen = Set<String>()
    let echte = gefunden.filter { aufgeloest($0) == $0 }, verknuepft = gefunden.filter { aufgeloest($0) != $0 }
    let pfade = (echte + verknuepft).filter { gesehen.insert(aufgeloest($0)).inserted }
    let c = casks(), d = dienste()
    return gleichzeitig(pfade) { lesen($0, c, d, voll) }.filter { a in
        // Steam legt für Spiele kleine Starter an: die Spiele selbst kommen aus der Steam-Bibliothek
        !textDatei(a.id + "/Contents/MacOS/run.sh").contains("steam://")
    }
}
