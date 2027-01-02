// Alles, was die Oberfläche auslösen darf. Diese Fassung liest nur und löscht nichts.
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

    init() {}
    /// Fehlende Felder aus älteren Fassungen behalten ihren Vorgabewert, Notizen gehen so nie verloren
    init(from d: Decoder) throws {
        let c = try d.container(keyedBy: CodingKeys.self)
        notizen = (try? c.decode([String: String].self, forKey: .notizen)) ?? [:]
        kategorien = (try? c.decode([String: String].self, forKey: .kategorien)) ?? [:]
        farbe = (try? c.decode(String.self, forKey: .farbe)) ?? "mitternacht"
        ton = (try? c.decode(Bool.self, forKey: .ton)) ?? false
        voll = (try? c.decode(Bool.self, forKey: .voll)) ?? true
        bewegung = (try? c.decode(Bool.self, forKey: .bewegung)) ?? true
    }
}

struct Fehler: Error { var text: String }

final class Auftraege {
    let ablage = Ablage()
    var inventar: Inventar?
    var eigenes: Eigenes
    let schloss = NSLock()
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

    func ausfuehren(_ a: [String: Any]) throws -> [String: Any] {
        switch a["was"] as? String ?? "" {
        case "start":
            inventar = ablage.lesen("inventar", Inventar.self)
            var d: [String: Any] = ["version": Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "?", "quellen": quellenTitel, "eigenes": json(eigenes), "heim": heim]
            if let i = inventar { d["letzter"] = ["zeit": i.zeit, "anzahl": i.apps.filter { $0.her != "macos" }.count] }
            return d
        case "scan":
            guard schloss.try() else { throw Fehler(text: "Ilva ist schon unterwegs.") }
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
            guard let p = a["pfad"] as? String, inventar?.apps.contains(where: { $0.orte.contains { $0.pfad == p } }) == true else { throw Fehler(text: "Diesen Ort kennt das Inventar nicht.") }
            guard gibtEs(p) else { throw Fehler(text: "Diesen Ort gibt es nicht mehr. Scanne am besten neu.") }
            DispatchQueue.main.async { NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: p)]) }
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
