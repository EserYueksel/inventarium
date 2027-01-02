// Entfernen mit Vorschau. Dateien kommen immer in den Papierkorb, nie direkt ins Nichts.
import AppKit

/// Ein Ort, der mitgehen kann. „an“ gibt es in zwei Stufen: normal und alles.
struct Rest: Codable {
    var art: String
    var pfad: String
    var groesse: Int64
    var stufe: String          // normal = gefahrlos, alles = kann Persönliches enthalten, bleibt = wird nicht angeboten
    var grund = ""             // warum es bleibt
}

struct Plan: Codable {
    var id = UUID().uuidString
    var app: String
    var haupt: [Rest] = []     // das Programm selbst
    var reste: [Rest] = []
    var hinweise: [String] = []
    var sperre = ""            // gefüllt = hier geht nichts
    var laeuft = false
    var brew: [String] = []    // Auftrag an Homebrew statt Papierkorb
    var brewPfad = ""
    var vorher: [String] = []  // Homebrew-Programme aus derselben Auswahl, die zuerst gehen müssen
}

/// Vorschau für mehrere Programme
struct Sammelplan: Codable {
    struct Aus: Codable { var name: String; var grund: String }
    struct Teil: Codable { var name: String; var plan: Plan }
    var id = UUID().uuidString
    var teile: [Teil] = []
    var ausgelassen: [Aus] = []
}

struct Ergebnis: Codable {
    var befreit: Int64 = 0
    var papierkorb: Int64 = 0
    var fehler: [String] = []
    var weg: [String] = []     // Orte, die wirklich verschwunden sind
}

// MARK: - Was überhaupt angefasst werden darf

/// Ordner in der Library, deren direkte Einträge einzelnen Programmen gehören
let programmOrdner = ["Application Support", "Caches", "Logs", "Containers", "Group Containers", "HTTPStorages", "WebKit", "Preferences", "Saved Application State", "LaunchAgents", "Application Scripts"].map { library + "/" + $0 }

/// Gehört macOS selbst. Im Zweifel lieber einmal zu oft ja.
func vonMacos(_ name: String) -> Bool {
    let n = name.lowercased()
    return n.hasPrefix(".") || n.hasPrefix("com.apple") || n.contains(".com.apple") || n.hasPrefix("apple") || n.contains("is.workflow.") || n.hasPrefix("systemgroup.") || n.hasPrefix("org.cups.") || macosNamen.contains(n)
}

/// Erlaubnisliste: Alles, was hier nicht passt, wird nie bewegt, egal was die Oberfläche schickt.
func darfWeg(_ pfad: String) -> Bool {
    let teile = pfad.components(separatedBy: "/")
    guard pfad.hasPrefix("/"), teile.count > 3 || pfad.hasPrefix("/Applications/"), !teile.dropFirst().contains(where: { $0.isEmpty || $0 == "." || $0 == ".." }) else { return false }
    let ordner = (pfad as NSString).deletingLastPathComponent, name = teile.last!
    guard aufgeloest(ordner) == ordner else { return false }          // kein Umweg über Verknüpfungen
    if pfad == Bundle.main.bundlePath || name.lowercased().hasPrefix(eigeneKennung) || name == "Inventarium" { return false }
    if name.hasSuffix(".app") {
        guard ["/Applications/", heim + "/Applications/"].contains(where: { pfad.hasPrefix($0) }), !teile.dropLast().contains(where: { $0.hasSuffix(".app") }) else { return false }
        return plist(pfad + "/Contents/Info.plist")["CFBundleIdentifier"] as? String != "com.apple.Safari"
    }
    if programmOrdner.contains(ordner) { return !vonMacos(name) && !(ordner == support && zuAllgemein.contains(name.lowercased())) }
    if ["/Library/LaunchAgents", "/Library/LaunchDaemons"].contains(ordner) { return name.hasSuffix(".plist") && !vonMacos(name) }
    if eigeneOrdner.contains(where: { $0.1.contains { $0.1 == pfad } }) { return pfad != support + "/Steam" }
    // Steam: nur einzelne Spiele, nie die Bibliothek
    let nr = Int(name) != nil
    if let i = teile.lastIndex(of: "steamapps"), teile[..<i].joined(separator: "/") != "" {
        let r = Array(teile[(i + 1)...])
        if r.count == 1 { return name.range(of: #"^appmanifest_\d+\.acf$"#, options: .regularExpression) != nil }
        if r.count == 2 { return r[0] == "common" || ["shadercache", "downloading"].contains(r[0]) && nr }
        return r.count == 3 && r[0] == "workshop" && r[1] == "content" && nr
    }
    return nr && (ordner as NSString).deletingLastPathComponent == support + "/Steam/userdata"
}

// MARK: - Bewegen

/// Startet ein Programm ohne Shell und wartet höchstens so lange wie angegeben.
func befehl(_ programm: String, _ werte: [String], zeit: Double = 300) -> (code: Int32, text: String) {
    let p = Process(), rohr = Pipe()
    p.executableURL = URL(fileURLWithPath: programm)
    p.arguments = werte
    var u = ProcessInfo.processInfo.environment
    u["PATH"] = (programm as NSString).deletingLastPathComponent + ":/usr/bin:/bin:/usr/sbin:/sbin"
    for k in ["HOMEBREW_NO_AUTO_UPDATE", "HOMEBREW_NO_AUTOREMOVE", "HOMEBREW_NO_ENV_HINTS", "HOMEBREW_NO_COLOR", "HOMEBREW_NO_EMOJI", "HOMEBREW_NO_ANALYTICS"] { u[k] = "1" }
    p.environment = u
    p.standardInput = FileHandle.nullDevice
    p.standardOutput = rohr
    p.standardError = rohr
    do { try p.run() } catch { return (-1, error.localizedDescription) }
    let ende = DispatchWorkItem { p.terminate() }
    DispatchQueue.global().asyncAfter(deadline: .now() + zeit, execute: ende)
    let d = rohr.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    ende.cancel()
    return (p.terminationStatus, String(decoding: d, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines))
}

/// Bittet den Finder, Programme zu bewegen, die dem System gehören. Er fragt selbst nach dem Passwort, für alle zusammen einmal.
func mitFinder(_ pfade: [String]) -> String? {
    guard pfade.allSatisfy(darfWeg) else { return "gehört nicht zu den erlaubten Orten" }
    let skript = ["on run a", "set l to {}", "repeat with p in a", "set end of l to (POSIX file (p as text) as alias)", "end repeat", "with timeout of 600 seconds", "tell application \"Finder\" to delete l", "end timeout", "end run"]
    let (code, text) = befehl("/usr/bin/osascript", skript.flatMap { ["-e", $0] } + pfade, zeit: 620)
    if code == 0 && !pfade.contains(where: gibtEs) { return nil }
    if text.contains("-128") { return "abgebrochen" }
    if text.contains("-1743") { return "Inventarium darf den Finder nicht bitten. Erlaube es in den Systemeinstellungen unter „Datenschutz & Sicherheit“, „Automation“." }
    return "macOS hat es nicht erlaubt"
}

/// Legt einen Ort in den Papierkorb. Gibt nil zurück, wenn es geklappt hat, sonst den Grund.
func inPapierkorb(_ pfad: String) -> String? {
    guard darfWeg(pfad) else { return "gehört nicht zu den erlaubten Orten" }
    guard (try? dateien.attributesOfItem(atPath: pfad)) != nil else { return nil }          // schon weg
    if pfad.hasPrefix(library + "/LaunchAgents/") { _ = befehl("/bin/launchctl", ["bootout", "gui/\(getuid())", pfad], zeit: 15) }
    do {
        try dateien.trashItem(at: URL(fileURLWithPath: pfad), resultingItemURL: nil)
        return nil
    } catch {
        // Programme aus dem App Store gehören dem System. Der Finder darf sie bewegen und fragt selbst nach dem Passwort.
        guard pfad.hasSuffix(".app") || pfad.hasPrefix("/Library/") else { return error.localizedDescription }
        return mitFinder([pfad])
    }
}

func laufende(_ orte: [String]) -> [NSRunningApplication] {
    NSWorkspace.shared.runningApplications.filter { r in
        guard let p = r.bundleURL?.path, r.processIdentifier != getpid() else { return false }
        return orte.contains { p == $0 || p.hasPrefix($0 + "/") }
    }
}

private func hauptorte(_ a: Programm) -> [String] { a.orte.filter { ["Programm", "Spielordner"].contains($0.art) }.map { $0.pfad } }

/// Bittet das Programm höflich, sich zu beenden. Ungespeichertes kann es dabei noch retten.
func beenden(_ a: Programm) throws {
    laufende(hauptorte(a)).forEach { $0.terminate() }
    for _ in 0..<40 where !laufende(hauptorte(a)).isEmpty { Thread.sleep(forTimeInterval: 0.25) }
    if !laufende(hauptorte(a)).isEmpty { throw Fehler(text: "\(a.name) hat sich nicht beendet. Vielleicht wartet es noch auf eine Antwort von dir.") }
}

// MARK: - Vorschau

/// Welche anderen Homebrew-Programme brauchen dieses? Steht in deren Quittungen.
private func gebrauchtVon(_ name: String, _ keller: String) -> [String] {
    inhalt(keller).filter { $0 != name && !$0.hasPrefix(".") }.filter { n in
        inhalt("\(keller)/\(n)").contains { v in
            let j = dateien.contents(atPath: "\(keller)/\(n)/\(v)/INSTALL_RECEIPT.json").flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
            return (j?["runtime_dependencies"] as? [[String: Any]] ?? []).contains { (($0["full_name"] as? String ?? "") as NSString).lastPathComponent == name }
        }
    }
}

func planen(_ a: Programm, vollzugriff: Bool, zusammen: Set<String> = []) -> Plan {
    var p = Plan(app: a.id)
    let orte = a.orte.filter { gibtEs($0.pfad) }
    p.laeuft = !laufende(hauptorte(a)).isEmpty
    if a.her == "macos" { p.sperre = "Gehört zu macOS und bleibt." }
    if a.id == Bundle.main.bundlePath || a.kennung.lowercased() == eigeneKennung { p.sperre = "Sich selbst entfernt Inventarium nicht." }
    if orte.contains(where: { $0.art == "Sammelordner" }) { p.sperre = "Diese Bausteine gehören zu anderen Homebrew-Programmen. Übrig gebliebene findet die Spurensuche." }

    if a.her == "steam" {
        let teile = a.id.components(separatedBy: ":")
        if teile.count >= 3 {
            let schein = teile[2...].joined(separator: ":") + "/appmanifest_\(teile[1]).acf"
            p.haupt = orte.filter { $0.art == "Spielordner" }.map { Rest(art: "Spiel", pfad: $0.pfad, groesse: groesse($0.pfad), stufe: "normal") } + [Rest(art: "Eintrag in Steam", pfad: schein, groesse: 0, stufe: "normal")]
        }
        if !NSRunningApplication.runningApplications(withBundleIdentifier: "com.valvesoftware.steam").isEmpty { p.sperre = "Steam läuft gerade. Beende es zuerst, sonst lädt es das Spiel womöglich gleich wieder." }
        p.hinweise.append("Das Spiel bleibt in deiner Steam-Bibliothek und lässt sich jederzeit neu laden.")
    } else if a.her == "brew" {
        let wurzel = a.id.hasPrefix("/usr/local/") ? "/usr/local" : "/opt/homebrew"
        var cask = ""
        if a.id.hasSuffix(".app") {
            cask = casks()[(a.id as NSString).lastPathComponent] ?? ""
            p.brewPfad = ["/opt/homebrew", "/usr/local"].first { !cask.isEmpty && istOrdner("\($0)/Caskroom/\(cask)") }.map { $0 + "/bin/brew" } ?? ""
            p.brew = ["uninstall", "--cask", cask]
        } else if p.sperre.isEmpty {
            let alle = gebrauchtVon(a.name, wurzel + "/Cellar"), wer = alle.filter { !zusammen.contains($0) }
            p.vorher = alle.filter { zusammen.contains($0) }
            if !wer.isEmpty { p.sperre = "Wird noch gebraucht von: " + wer.prefix(12).joined(separator: ", ") + (wer.count > 12 ? " und \(wer.count - 12) weiteren" : "") }
            p.brewPfad = wurzel + "/bin/brew"
            p.brew = ["uninstall", "--formula", a.name]
        }
        if p.sperre.isEmpty && !dateien.isExecutableFile(atPath: p.brewPfad) { p.sperre = "Homebrew selbst wurde nicht gefunden." }
        p.hinweise.append("Das Programm entfernt Homebrew selbst, also ohne Papierkorb. Zurück kommt es mit: brew install " + (cask.isEmpty ? a.name : "--cask " + cask))
        p.haupt = orte.filter { $0.art == "Programm" }.map { Rest(art: "Programm", pfad: $0.pfad, groesse: groesse($0.pfad), stufe: "normal") }
    } else {
        p.haupt = orte.filter { $0.art == "Programm" }.map { Rest(art: "Programm", pfad: $0.pfad, groesse: groesse($0.pfad), stufe: "normal") }
        if p.sperre.isEmpty && !p.haupt.allSatisfy({ darfWeg($0.pfad) }) { p.sperre = "Dieser Ort ist geschützt." }
    }
    if p.haupt.isEmpty && p.sperre.isEmpty { p.sperre = "Das Programm liegt nicht mehr dort. Scanne am besten neu." }

    for o in orte where !["Programm", "Spielordner", "Sammelordner"].contains(o.art) {
        let verschlossen = !vollzugriff && (o.pfad.hasPrefix(library + "/Containers/") || o.pfad.hasPrefix(library + "/Group Containers/"))
        var r = Rest(art: o.art, pfad: o.pfad, groesse: verschlossen ? 0 : groesse(o.pfad), stufe: ["Daten", "Gruppendaten", "Spielstände"].contains(o.art) ? "alles" : "normal")
        if o.pfad == support + "/Steam" { r.grund = "Hier liegen deine Spiele" }
        else if o.geteilt { r.grund = "Nutzen auch andere Programme" }
        else if verschlossen { r.grund = "Verschlossen, braucht den Festplattenvollzugriff" }
        else if !darfWeg(o.pfad) { r.grund = "Geschützt" }
        if !r.grund.isEmpty { r.stufe = "bleibt" }
        p.reste.append(r)
    }
    if p.reste.contains(where: { $0.pfad.hasPrefix("/Library/") && $0.stufe != "bleibt" }) { p.hinweise.append("Ein Hintergrunddienst liegt im Systemordner. Dafür fragt der Finder nach deinem Passwort.") }
    return p
}

// MARK: - Ausführen

func entfernen(_ a: Programm, _ p: Plan, auswahl: Set<Int>, _ melden: (String) -> Void) throws -> Ergebnis {
    guard p.sperre.isEmpty else { throw Fehler(text: p.sperre) }
    guard laufende(hauptorte(a)).isEmpty else { throw Fehler(text: "\(a.name) läuft noch. Beende es zuerst.") }
    var e = Ergebnis()
    // Erst das Programm. Klappt das nicht oder bricht jemand ab, bleiben auch seine Daten, wo sie sind.
    melden(a.name)
    if !p.brew.isEmpty {
        let (code, text) = befehl(p.brewPfad, p.brew, zeit: 600)
        guard code == 0, !p.haupt.contains(where: { gibtEs($0.pfad) }) else {
            let sudo = text.lowercased().contains("sudo") || text.lowercased().contains("password")
            throw Fehler(text: sudo ? "Homebrew braucht dafür dein Passwort. Gib im Terminal ein: brew " + p.brew.joined(separator: " ") : "Homebrew meldet: " + String(text.suffix(300)))
        }
        e.befreit += p.haupt.reduce(0) { $0 + $1.groesse }
        e.weg += p.haupt.map { $0.pfad }
    } else {
        for (i, h) in p.haupt.enumerated() {
            if let grund = inPapierkorb(h.pfad) {
                if i == 0 { throw Fehler(text: grund == "abgebrochen" ? "Abgebrochen. Es wurde nichts entfernt." : "\(a.name) ließ sich nicht entfernen: \(grund)") }
                e.fehler.append("\(h.art): \(grund)")
            } else { e.papierkorb += h.groesse; e.weg.append(h.pfad) }
        }
    }
    for (i, r) in p.reste.enumerated() where auswahl.contains(i) && r.stufe != "bleibt" {
        melden((r.pfad as NSString).lastPathComponent)
        if let grund = inPapierkorb(r.pfad) { e.fehler.append("\((r.pfad as NSString).lastPathComponent): \(grund)") } else { e.papierkorb += r.groesse; e.weg.append(r.pfad) }
    }
    return e
}

// MARK: - Mehrere auf einmal

func planenViele(_ apps: [Programm], vollzugriff: Bool) -> Sammelplan {
    // Ein Baustein darf mit, wenn alles mitgeht, was ihn braucht. Bleibt eins davon, bleibt auch er: so lange, bis sich nichts mehr ändert.
    var zusammen = Set(apps.filter { $0.her == "brew" && !$0.id.hasSuffix(".app") }.map { $0.name })
    var plaene: [(Programm, Plan)] = []
    while true {
        plaene = apps.map { ($0, planen($0, vollzugriff: vollzugriff, zusammen: zusammen)) }
        let bleibt = Set(plaene.filter { !$0.1.sperre.isEmpty }.map { $0.0.name }).intersection(zusammen)
        if bleibt.isEmpty { break }
        zusammen.subtract(bleibt)
    }
    return Sammelplan(teile: plaene.filter { $0.1.sperre.isEmpty }.map { .init(name: $0.0.name, plan: $0.1) }, ausgelassen: plaene.filter { !$0.1.sperre.isEmpty }.map { .init(name: $0.0.name, grund: $0.1.sperre) })
}

/// Eins nach dem anderen. Scheitert eins, geht es mit den übrigen weiter. fertig meldet jedes, das wirklich weg ist.
func entfernenViele(_ s: Sammelplan, _ apps: [Programm], auswahl: [String: Set<Int>], _ melden: (String) -> Void, fertig: (Programm, Ergebnis) -> Void) -> Ergebnis {
    var e = Ergebnis(), offen = s.teile.compactMap { t in apps.first { $0.id == t.plan.app }.map { ($0, t.plan) } }
    // Programme, die dem System gehören, in einer einzigen Bitte an den Finder
    let fremd = offen.filter { $0.1.brew.isEmpty && laufende([$0.0.id]).isEmpty && $0.0.id.hasSuffix(".app") && ((try? dateien.attributesOfItem(atPath: $0.0.id))?[.ownerAccountID] as? NSNumber)?.uint32Value != getuid() }
    if fremd.count > 1 {
        melden("Der Finder fragt nach deinem Passwort")
        if let grund = mitFinder(fremd.map { $0.0.id }) {
            for (a, _) in fremd where gibtEs(a.id) { e.fehler.append("\(a.name): \(grund)") }
            offen.removeAll { o in gibtEs(o.0.id) && fremd.contains { $0.0.id == o.0.id } }
        }
    }
    while !offen.isEmpty {
        // Zuerst, was kein anderes aus der Auswahl mehr braucht
        let n = offen.firstIndex { o in !offen.contains { o.1.vorher.contains($0.0.name) } } ?? 0
        let (a, p) = offen.remove(at: n)
        do {
            let r = try entfernen(a, p, auswahl: auswahl[a.id] ?? [], melden)
            e.befreit += r.befreit
            e.papierkorb += r.papierkorb
            e.fehler += r.fehler
            e.weg += r.weg
            fertig(a, r)
        } catch { e.fehler.append("\(a.name): \((error as? Fehler)?.text ?? error.localizedDescription)") }
    }
    return e
}
