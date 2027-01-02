// Alles, was die Oberfläche auslösen darf. Entfernt wird nur, was vorher in einer Vorschau stand.
import AppKit

final class Ablage {
    let ordner = library + "/Application Support/Inventarium"
    func lesen<T: Decodable>(_ name: String, _ typ: T.Type) -> T? { dateien.contents(atPath: "\(ordner)/\(name).json").flatMap { try? JSONDecoder().decode(typ, from: $0) } }
    func schreiben<T: Encodable>(_ name: String, _ wert: T) {
        try? dateien.createDirectory(atPath: ordner, withIntermediateDirectories: true)
        if let d = try? JSONEncoder().encode(wert) { try? d.write(to: URL(fileURLWithPath: "\(ordner)/\(name).json"), options: .atomic) }
    }
}

/// Was Eser selbst festlegt: Notizen, Kategorien, Aussehen
struct Eigenes: Codable {
    var notizen: [String: String] = [:]
    var kategorien: [String: String] = [:]
    var farbe = "mitternacht"
    var ton = false
    var voll = true
    var bewegung = true
    var updates = true

    init() {}
    /// Fehlende Felder aus älteren Fassungen behalten ihren Vorgabewert, Notizen gehen so nie verloren
    init(from d: Decoder) throws {
        let c = try d.container(keyedBy: CodingKeys.self)
        notizen = (try? c.decode([String: String].self, forKey: .notizen)) ?? [:]
        kategorien = (try? c.decode([String: String].self, forKey: .kategorien)) ?? [:]
        farbe = (try? c.decode(String.self, forKey: .farbe)) ?? "mitternacht"
        ton = (try? c.decode(Bool.self, forKey: .ton)) ?? false
        voll = (try? c.decode(Bool.self, forKey: .voll)) ?? true
        updates = (try? c.decode(Bool.self, forKey: .updates)) ?? true
        bewegung = (try? c.decode(Bool.self, forKey: .bewegung)) ?? true
    }
}

/// Ein Eintrag der Chronik: was wann gegangen ist und wo es lag
struct Eintrag: Codable { var zeit: Double; var name: String; var papierkorb: Int64; var befreit: Int64; var orte: [String] }

struct Fehler: Error { var text: String }

final class Auftraege {
    let ablage = Ablage()
    var inventar: Inventar?
    var eigenes: Eigenes
    let schloss = NSLock()
    var plan: Plan?
    var sammelplan: Sammelplan?
    var funde: [Fund] = []
    var neues: Neues?
    let ereignis: (String, [String: Any]) -> Void

    init(ereignis: @escaping (String, [String: Any]) -> Void) {
        self.ereignis = ereignis
        eigenes = ablage.lesen("eigenes", Eigenes.self) ?? Eigenes()
    }

    func json<T: Encodable>(_ w: T) -> Any { (try? JSONSerialization.jsonObject(with: JSONEncoder().encode(w), options: .fragmentsAllowed)) ?? [:] }

    func platte() -> [String: Any] {
        let w = try? URL(fileURLWithPath: heim).resourceValues(forKeys: [.volumeTotalCapacityKey, .volumeAvailableCapacityForImportantUsageKey])
        return ["gesamt": w?.volumeTotalCapacity ?? 0, "frei": w?.volumeAvailableCapacityForImportantUsage ?? 0]
    }

    func uebersicht() -> [String: Any] {
        ["apps": json(inventar?.apps ?? []), "zeit": inventar?.zeit ?? 0, "vollzugriff": inventar?.vollzugriff ?? false, "platte": platte()]
    }

    func notieren(_ name: String, _ e: Ergebnis) {
        guard !e.weg.isEmpty else { return }
        let alt = ablage.lesen("chronik", [Eintrag].self) ?? []
        ablage.schreiben("chronik", Array(([Eintrag(zeit: Date().timeIntervalSince1970, name: name, papierkorb: e.papierkorb, befreit: e.befreit, orte: e.weg)] + alt).prefix(500)))
    }

    /// Nach dem Entfernen: nur wirklich Verschwundenes austragen und die Summen neu bilden
    func aufraeumenImInventar(_ id: String) {
        guard var i = inventar else { return }
        i.apps.removeAll { a in a.id == id && !a.orte.contains { ["Programm", "Spielordner"].contains($0.art) && gibtEs($0.pfad) } }
        for n in i.apps.indices {
            i.apps[n].orte.removeAll { !["Programm", "Spielordner", "Sammelordner"].contains($0.art) && !gibtEs($0.pfad) }
            for m in i.apps[n].orte.indices { i.apps[n].orte[m].geteilt = false }
            i.apps[n].d = 0
            i.apps[n].c = 0
        }
        zuordnen(&i.apps)
        inventar = i
        ablage.schreiben("inventar", i)
    }

    func ausfuehren(_ a: [String: Any]) throws -> [String: Any] {
        switch a["was"] as? String ?? "" {
        case "start":
            inventar = ablage.lesen("inventar", Inventar.self)
            var d: [String: Any] = ["version": Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "?", "quellen": quellenTitel, "eigenes": json(eigenes), "heim": heim]
            if let i = inventar { d["letzter"] = ["zeit": i.zeit, "anzahl": i.apps.filter { $0.her != "macos" }.count] }
            return d
        case "scan":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            let neu = allesScannen { nr, n in ereignis("scan", ["nr": nr, "stand": n == nil ? "sucht" : "fertig", "anzahl": n ?? 0]) }
            inventar = neu
            ablage.schreiben("inventar", neu)
            return uebersicht()
        case "laden":
            return uebersicht()
        case "merken":
            guard let w = a["wert"] as? [String: Any], let d = try? JSONSerialization.data(withJSONObject: w), let e = try? JSONDecoder().decode(Eigenes.self, from: d) else { throw Fehler(text: "Das ließ sich nicht speichern.") }
            eigenes = e
            ablage.schreiben("eigenes", e)
            return [:]
        case "zeigen":
            // Nur Orte aus dem Inventar, und nur anzeigen: nie etwas starten
            guard let p = a["pfad"] as? String, inventar?.apps.contains(where: { $0.orte.contains { $0.pfad == p } }) == true || funde.contains(where: { $0.pfad == p }) else { throw Fehler(text: "Diesen Ort kennt das Inventar nicht.") }
            guard gibtEs(p) else { throw Fehler(text: "Diesen Ort gibt es nicht mehr. Scanne am besten neu.") }
            DispatchQueue.main.async { NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: p)]) }
            return [:]
        case "plan", "programm_beenden":
            guard let id = a["programm"] as? String, let app = inventar?.apps.first(where: { $0.id == id }) else { throw Fehler(text: "Dieses Programm kennt das Inventar nicht mehr. Scanne am besten neu.") }
            if a["was"] as? String == "programm_beenden" { try beenden(app) }
            let p = planen(app, vollzugriff: hatVollzugriff())
            plan = p
            return json(p) as? [String: Any] ?? [:]
        case "entfernen":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            guard let p = plan, p.id == a["plan"] as? String, let app = inventar?.apps.first(where: { $0.id == p.app }) else { throw Fehler(text: "Die Vorschau ist veraltet. Öffne sie bitte noch einmal.") }
            plan = nil
            let e = try entfernen(app, p, auswahl: Set(a["auswahl"] as? [Int] ?? [])) { ereignis("arbeit", ["zeile": $0]) }
            notieren(app.name, e)
            aufraeumenImInventar(app.id)
            return uebersicht().merging(json(e) as? [String: Any] ?? [:]) { $1 }
        case "plan_viele", "viele_beenden":
            let ids = Set(a["programme"] as? [String] ?? []), apps = (inventar?.apps ?? []).filter { ids.contains($0.id) }
            guard !apps.isEmpty else { throw Fehler(text: "Diese Programme kennt das Inventar nicht mehr. Scanne am besten neu.") }
            if a["was"] as? String == "viele_beenden" { for x in apps { try beenden(x) } }
            let s = planenViele(apps, vollzugriff: hatVollzugriff())
            sammelplan = s
            return json(s) as? [String: Any] ?? [:]
        case "entfernen_viele":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            guard let s = sammelplan, s.id == a["plan"] as? String, let wahl = a["auswahl"] as? [String: [Int]] else { throw Fehler(text: "Die Vorschau ist veraltet. Öffne sie bitte noch einmal.") }
            sammelplan = nil
            var weg: [String] = []
            let e = entfernenViele(s, inventar?.apps ?? [], auswahl: wahl.mapValues { Set($0) }, { ereignis("arbeit", ["zeile": $0]) }) { app, r in
                notieren(app.name, r)
                weg.append(app.id)
            }
            weg.forEach(aufraeumenImInventar)
            return uebersicht().merging(json(e) as? [String: Any] ?? [:]) { $1 }.merging(["ids": weg]) { $1 }
        case "spuren":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            let voll = hatVollzugriff()
            funde = spurenSuchen(vollzugriff: voll)
            return ["funde": json(funde), "vollzugriff": voll]
        case "spuren_weg":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            let wahl = Set(a["auswahl"] as? [Int] ?? []), dran = funde.enumerated().filter { wahl.contains($0.offset) }.map { $0.element }
            funde = []
            let e = spurenEntfernen(dran) { ereignis("arbeit", ["zeile": $0]) }
            notieren("Spurensuche", e)
            return uebersicht().merging(json(e) as? [String: Any] ?? [:]) { $1 }
        case "chronik":
            return ["chronik": json(ablage.lesen("chronik", [Eintrag].self) ?? [])]
        case "update_suchen":
            neues = try updateSuchen()
            return ["neu": neues != nil, "version": neues?.version ?? eigeneVersion, "notizen": neues?.notizen ?? ""]
        case "update_einspielen":
            guard schloss.try() else { throw Fehler(text: "Es läuft noch ein anderer Vorgang.") }
            defer { schloss.unlock() }
            guard let n = neues else { throw Fehler(text: "Es gibt gerade kein Update.") }
            try updateEinspielen(n) { ereignis("arbeit", ["zeile": $0]) }
            neues = nil
            return [:]
        case "neustart":
            neuStarten()
            return [:]
        case "papierkorb":
            DispatchQueue.main.async { NSWorkspace.shared.open(URL(fileURLWithPath: heim + "/.Trash")) }
            return [:]
        case "vollzugriff":
            DispatchQueue.main.async { NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles")!) }
            return [:]
        case "beenden":
            DispatchQueue.main.async { NSApp.terminate(nil) }
            return [:]
        default:
            throw Fehler(text: "Unbekannter Auftrag")
        }
    }
}
