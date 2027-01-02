// Spurensuche: Überbleibsel von Programmen, die es auf diesem Mac nicht mehr gibt
import AppKit

struct Fund: Codable {
    var gruppe: String         // zu welchem Programm es gehörte
    var titel: String
    var art: String
    var pfad: String
    var groesse: Int64
    var zuletzt: Double        // letzte Änderung
    var sicher: Bool           // eindeutig einem verschwundenen Programm zugeordnet
    var an: Bool               // vorausgewählt
    var text: String
    var brew: [String] = []
}

let eigeneKennung = (Bundle.main.bundleIdentifier ?? "inventarium").lowercased()

/// Ordner von macOS, denen man es am Namen nicht ansieht (klein geschrieben)
let macosNamen: Set<String> = ["addressbook", "animoji", "app store", "appstore", "automator", "baseband", "bluetooth", "callhistorydb", "callhistorytransactions", "calendars", "clouddocs", "cloudkit", "colorsync", "contacts", "contactsd", "controlcenter", "contextstoreagent", "crashreporter", "default.store", "diagnosticreports", "differentialprivacy", "discrecording", "diskimages", "diskutility", "dock", "facetime", "familycircled", "fileprovider", "gamekit", "gamed", "geoservices", "homeenergyd", "icdd", "icloud", "icloudmailagent", "identityservicesd", "ilifemediabrowser", "instruments", "intelligenceplatform", "jna", "knowledge", "locationaccessstored", "mail", "mcxtools", "metadata", "mobilesync", "networkserviceproxy", "notificationcenter", "passkit", "photolibraryd", "photosupgrade", "preferencepanes", "privatecloudcomputed", "quick look", "replayd", "safari", "screentimeagent", "sharedfilelist", "sirianalytics", "siritts", "stickersd", "syncservices", "systemprofiler", "tipsd", "transparencyd", "ubiquity", "videosubscriptionsd", "wallpaper", "weather", "xcode", "coresimulator", "developer", "spotlight", "parsecd", "assistantd", "askpermissiond", "cache.db", "stream.log", "sentrycrash", "findmydevice-ui", "mobiledevice", "ichat", "itunes", "photo booth", "quicktime player x", "fsevents", "loginwindow"]
/// Zwischenspeicher von Terminal-Werkzeugen: keine Spuren, sie werden laufend gebraucht
private let werkzeuge: Set<String> = ["homebrew", "pip", "pipx", "pip-tools", "yarn", "npm", "pnpm", "node", "node-gyp", "nodejs", "electron", "electron-builder", "typescript", "ms-playwright", "ms-playwright-go", "puppeteer", "go-build", "golangci-lint", "deno", "bun", "uv", "ruff", "jedi", "virtualenv", "pypoetry", "cocoapods", "carthage", "gradle", "bazel", "ccache", "sccache", "cypress", "selenium", "matplotlib", "fontconfig", "org.swift.swiftpm", "org.llvm.clang", "org.carthage.carthagekit", "gh", "claude", "claude-code", "claude-cli-nodejs", "swiftly", "rubygems", "composer", "nuget", "dotnet", "powershell", "git"]
private let endungen: Set<String> = ["com", "org", "net", "io", "de", "ai", "app", "dev", "co", "me", "eu", "ch", "at", "uk", "us", "fr", "nl", "se", "ru", "jp", "cn", "tv", "fm", "md", "us", "info", "tech", "cc", "im", "ca", "au", "it", "es", "pl", "cz", "cy", "tr", "fi", "no", "dk", "edu", "gg", "company", "notion", "site", "xyz", "in", "be"]

/// Sieht der Name aus wie eine Programmkennung (com.firma.programm)?
func istKennung(_ n: String) -> Bool {
    let t = n.components(separatedBy: ".")
    return t.count >= 2 && !t.contains("") && !n.contains(" ") && (t.count >= 3 || t[0] == "notion") && endungen.contains(t[0].lowercased())
}

/// Der Hersteller-Teil einer Kennung. Bei Sammelstellen wie GitHub zählt ein Teil mehr.
func hersteller(_ k: String) -> String {
    let t = k.lowercased().components(separatedBy: "."), n = t.count > 2 && ["github", "gitlab", "electron", "todesktop", "googlecode", "sourceforge"].contains(t[1]) ? 3 : 2
    return t.prefix(n).joined(separator: ".")
}

/// Alles, was auf diesem Mac noch da ist: Kennungen samt Erweiterungen, und Namen
struct Vorhanden {
    var kennungen = Set<String>()
    var namen = Set<String>()
    var firmen = Set<String>()

    static func glatt(_ s: String) -> String { s.lowercased().filter { $0.isLetter || $0.isNumber } }

    mutating func dazu(kennung k: String) {
        guard !k.isEmpty else { return }
        kennungen.insert(k.lowercased())
        if !k.lowercased().hasPrefix("com.apple.") { firmen.insert(hersteller(k)) }
    }

    /// Gehört diese Kennung zu etwas, das es noch gibt?
    func kennt(_ k: String) -> Bool {
        let k = k.lowercased()
        return kennungen.contains { s in s == k || k.hasPrefix(s + ".") || k.hasPrefix(s + "-") || s.hasPrefix(k + ".") }
    }

    /// Gleicht der Ordnername einem vorhandenen Programm, auch nur teilweise?
    func kenntName(_ n: String) -> Bool {
        let g = Vorhanden.glatt(n)
        guard g.count > 2 else { return true }
        return namen.contains { $0 == g || $0.count > 3 && g.hasPrefix($0) || g.count > 3 && $0.hasPrefix(g) } || kennungen.contains { $0.components(separatedBy: ".").contains { Vorhanden.glatt($0) == g } }
    }
}

private func bestand() -> Vorhanden {
    var v = Vorhanden()
    let fest = buendel("/Applications", tiefe: 3) + buendel(heim + "/Applications", tiefe: 3) + buendel("/System/Applications", tiefe: 2) + buendel("/System/Library/CoreServices", tiefe: 1)
        + buendel("/Library/Application Support", tiefe: 3) + buendel(support, tiefe: 3)
    // Spotlight kennt auch Programme an ungewöhnlichen Orten und auf anderen Platten
    let gesucht = befehl("/usr/bin/mdfind", ["kMDItemContentType == 'com.apple.application-bundle'"], zeit: 30)
    let weitere = gesucht.code == 0 ? gesucht.text.components(separatedBy: "\n").filter { $0.hasPrefix("/") && !$0.contains("/.Trash") } : []
    let innen: Set<String> = ["app", "appex", "xpc", "systemextension", "framework", "bundle", "plugin", "prefpane", "qlgenerator", "mdimporter", "driver", "saver"]
    func lies(_ b: String, _ tiefe: Int) -> [[String]] {
        let i = gibtEs(b + "/Contents/Info.plist") ? plist(b + "/Contents/Info.plist") : plist(b + "/Resources/Info.plist")
        var l = [[i["CFBundleIdentifier"] as? String ?? "", i["CFBundleName"] as? String ?? "", i["CFBundleDisplayName"] as? String ?? "", i["CFBundleExecutable"] as? String ?? "", ((b as NSString).lastPathComponent as NSString).deletingPathExtension]]
        guard tiefe > 0 else { return l }
        for o in ["PlugIns", "Extensions", "XPCServices", "Frameworks", "Helpers", "MacOS", "Applications", "Resources", "SharedSupport", "Library/LoginItems", "Library/LaunchServices", "Library/SystemExtensions", "Library/QuickLook", "Library/Spotlight"] {
            for n in inhalt("\(b)/Contents/\(o)") where innen.contains((n as NSString).pathExtension.lowercased()) { l += lies("\(b)/Contents/\(o)/\(n)", tiefe - 1) }
        }
        return l
    }
    let alle = Array(Set((fest + weitere).filter { $0 != "" }))
    for (i, l) in gleichzeitig(alle, { lies($0, 2) }).enumerated() {
        for (n, t) in l.enumerated() {
            v.dazu(kennung: t[0])
            // Namen zählen nur beim Programm selbst und nicht bei macOS
            if n == 0 && !alle[i].hasPrefix("/System/") { for x in t[1...] { let g = Vorhanden.glatt(x); if g.count > 2 { v.namen.insert(g) } } }
        }
    }
    for w in ["/opt/homebrew", "/usr/local"] { for n in inhalt(w + "/Cellar") + inhalt(w + "/Caskroom") + inhalt(w + "/bin") { let g = Vorhanden.glatt(n); if g.count > 2 { v.namen.insert(g) } } }
    // Liegt im Systemordner noch etwas mit diesem Namen, ist das Programm vermutlich noch da (Treiber, Dienste)
    for n in inhalt("/Library/Application Support") + inhalt("/Library/PreferencePanes") + inhalt("/Library/Input Methods") { if istKennung(n) { v.dazu(kennung: n) } else { let g = Vorhanden.glatt((n as NSString).deletingPathExtension); if g.count > 2 { v.namen.insert(g) } } }
    for d in dienste() where d.ziel.hasPrefix("/") && gibtEs(d.ziel) { d.kennungen.forEach { v.dazu(kennung: $0) } }
    for r in NSWorkspace.shared.runningApplications { if let k = r.bundleIdentifier { v.dazu(kennung: k) } }
    return v
}

/// Aus com.firma.mein-programm wird „Mein Programm“
func lesbar(_ k: String) -> String {
    guard istKennung(k) else { return k }
    let t = k.components(separatedBy: ".")
    var n = t.last!
    if ["app", "mac", "macos", "desktop", "client", "helper", "osx", "launcher"].contains(n.lowercased()), t.count > 2 { n = t[t.count - 2] }
    n = n.replacingOccurrences(of: "-", with: " ").replacingOccurrences(of: "_", with: " ")
    return n.prefix(1).uppercased() + n.dropFirst()
}

/// Ordner, Art und abzuschneidende Endung
private let fundorte: [(String, String, [String])] = [
    ("Application Support", "Daten", []), ("Containers", "Daten", []), ("Group Containers", "Gruppendaten", []), ("WebKit", "Daten", []),
    ("Caches", "Cache", [".ShipIt"]), ("HTTPStorages", "Cache", [".binarycookies"]), ("Logs", "Protokolle", []),
    ("Preferences", "Einstellungen", [".plist"]), ("Saved Application State", "Fensterzustand", [".savedState"]), ("Application Scripts", "Skripte", []),
]

func spurenSuchen(vollzugriff: Bool) -> [Fund] {
    let v = bestand()
    var funde: [Fund] = [], gesehen = Set<String>()
    func dazu(_ gruppe: String, _ titel: String, _ art: String, _ pfad: String, sicher: Bool, _ text: String, an: Bool? = nil) {
        guard darfWeg(pfad), gibtEs(pfad), gesehen.insert(pfad.lowercased()).inserted else { return }
        let g = groesse(pfad), w = (try? dateien.attributesOfItem(atPath: pfad))?[.modificationDate] as? Date
        if !sicher && g < 100_000 { return }          // winzige Zweifelsfälle sind die Frage nicht wert
        funde.append(Fund(gruppe: gruppe.lowercased(), titel: titel, art: art, pfad: pfad, groesse: g, zuletzt: w?.timeIntervalSince1970 ?? 0, sicher: sicher,
                          an: an ?? (sicher && !["Daten", "Gruppendaten", "Skripte"].contains(art)), text: text))
    }

    // 1. Ordner, deren frühere Besitzer bekannt sind
    for (k, orte) in eigeneOrdner where !k.hasPrefix("com.valvesoftware") && !k.hasPrefix("com.apple") && !v.kennt(k) && !v.kenntName(lesbar(k)) && !amMac(k) {
        for (art, p) in orte { dazu(k, lesbar(k), art, p, sicher: true, "Das Programm dazu gibt es hier nicht mehr") }
    }
    // 2. Alles, was nach einer Programmkennung oder einem Programm heißt
    for (ordner, art, enden) in fundorte {
        if !vollzugriff && ["Containers", "Group Containers"].contains(ordner) { continue }
        for name in inhalt("\(library)/\(ordner)") where !vonMacos(name) && !zuAllgemein.contains(name.lowercased()) && !werkzeuge.contains(name.lowercased()) {
            var k = name
            for e in enden where k.hasSuffix(e) { k = String(k.dropLast(e.count)) }
            if art == "Einstellungen" && k == name { continue }          // in Preferences zählen nur .plist-Dateien
            if ordner == "Group Containers" {
                k = k.replacingOccurrences(of: #"^[A-Z0-9]{10}\."#, with: "", options: .regularExpression)
                for a in ["group.", "groups."] where k.hasPrefix(a) { k = String(k.dropFirst(a.count)) }
            }
            if vonMacos(k) || werkzeuge.contains(k.lowercased()) { continue }
            if istKennung(k) {
                if v.kennt(k) || amMac(k) { continue }
                // Vom selben Hersteller ist noch etwas da: dann könnte es auch dazugehören
                let verwandt = v.firmen.contains(hersteller(k)), sicher = !verwandt && ordner != "Group Containers"
                dazu(k, lesbar(k), art, "\(library)/\(ordner)/\(name)", sicher: sicher, verwandt ? "Vom selben Hersteller ist noch ein Programm da" : sicher ? "Das Programm dazu gibt es hier nicht mehr" : "Gemeinsamer Ordner, Besitzer nicht eindeutig")
            } else if ["Application Support", "Caches", "Logs"].contains(ordner), UUID(uuidString: k) == nil, !v.kenntName(k) {
                dazu(k, k, art, "\(library)/\(ordner)/\(name)", sicher: false, "Nur am Namen erkannt")
            }
        }
    }
    // 3. Hintergrunddienste, deren Programm fehlt. Auf einer abgezogenen Platte könnte es noch liegen.
    for d in dienste() where d.ziel.hasPrefix("/") && !d.ziel.hasPrefix("/Volumes/") && !gibtEs(d.ziel) {
        let k = d.kennungen.last ?? "", system = d.pfad.hasPrefix("/Library/")
        dazu(k, lesbar(k.isEmpty ? (d.pfad as NSString).lastPathComponent : k), "Hintergrunddienst", d.pfad, sicher: true, system ? "Startet etwas, das fehlt. Der Finder fragt nach deinem Passwort" : "Startet etwas, das fehlt", an: !system)
    }
    // 4. Homebrew weiß selbst, welche Bausteine niemand mehr braucht
    for w in ["/opt/homebrew", "/usr/local"] where dateien.isExecutableFile(atPath: w + "/bin/brew") && istOrdner(w + "/Cellar") {
        let da = Set(inhalt(w + "/Cellar")), r = befehl(w + "/bin/brew", ["autoremove", "--dry-run"], zeit: 60)
        guard r.code == 0 else { continue }
        let namen = r.text.components(separatedBy: .whitespacesAndNewlines).map { ($0 as NSString).lastPathComponent }.filter { da.contains($0) }
        if !namen.isEmpty {
            funde.append(Fund(gruppe: "homebrew", titel: "Homebrew", art: "Bausteine", pfad: w + "/Cellar", groesse: namen.reduce(0) { $0 + groesse("\(w)/Cellar/\($1)") }, zuletzt: 0, sicher: true, an: false,
                              text: "Braucht kein Programm mehr: " + namen.joined(separator: ", ") + ". Homebrew löscht sie ohne Papierkorb", brew: namen))
        }
    }
    // Was zusammengehört, steht zusammen: sichere Gruppen zuerst, darin die größten oben
    let summen = Dictionary(grouping: funde, by: { $0.gruppe }).mapValues { l in (l.contains { $0.sicher }, l.reduce(Int64(0)) { $0 + $1.groesse }) }
    return funde.sorted { a, b in
        let x = summen[a.gruppe]!, y = summen[b.gruppe]!
        if a.gruppe != b.gruppe { return x.0 != y.0 ? x.0 : x.1 != y.1 ? x.1 > y.1 : a.gruppe < b.gruppe }
        return a.groesse != b.groesse ? a.groesse > b.groesse : a.pfad < b.pfad
    }
}

/// macOS führt selbst Buch über Programme, auch an Orten, die der Scan nicht kennt. Der Papierkorb zählt nicht.
private func amMac(_ k: String) -> Bool {
    guard let p = NSWorkspace.shared.urlForApplication(withBundleIdentifier: k)?.path else { return false }
    return gibtEs(p) && !p.contains("/.Trash")
}

func spurenEntfernen(_ funde: [Fund], _ melden: (String) -> Void) -> Ergebnis {
    var e = Ergebnis()
    for f in funde {
        melden(f.brew.isEmpty ? (f.pfad as NSString).lastPathComponent : "Homebrew-Bausteine")
        if !f.brew.isEmpty {
            let r = befehl((f.pfad as NSString).deletingLastPathComponent + "/bin/brew", ["uninstall", "--formula"] + f.brew, zeit: 600)
            if r.code == 0 { e.befreit += f.groesse; e.weg += f.brew.map { f.pfad + "/" + $0 } } else { e.fehler.append("Homebrew: " + String(r.text.suffix(200))) }
        } else if let grund = inPapierkorb(f.pfad) { e.fehler.append("\((f.pfad as NSString).lastPathComponent): \(grund)") } else { e.papierkorb += f.groesse; e.weg.append(f.pfad) }
    }
    return e
}
