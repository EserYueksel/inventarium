// Gemeinsame Typen und Helfer
import Foundation

struct Ort: Codable {
    var art: String
    var pfad: String
    var groesse: Int64
    var geteilt = false      // gehört mehreren Programmen und zählt nicht in die Summe
    var gesperrt = false     // ohne Festplattenvollzugriff nicht lesbar
}

struct Programm: Codable {
    var id: String
    var name: String
    var kat = "sonstiges"
    var her = "direkt"       // store, direkt, brew, steam, macos
    var p: Int64 = 0         // Programm
    var d: Int64 = 0         // Daten
    var c: Int64 = 0         // Cache
    var benutzt: Double = 0  // Unixzeit, 0 = unbekannt
    var seit: Double = 0
    var chip = ""            // a = Apple, u = beides, i = Intel, leer = unbekannt
    var auto = false
    var dienst = false
    var version = ""
    var firma = ""
    var text = ""
    var kennung = ""
    var orte: [Ort] = []
    var bild = ""            // Symbol als data:-Adresse
}

struct Inventar: Codable {
    var format = 1
    var zeit: Double
    var vollzugriff: Bool
    var apps: [Programm]
}

let dateien = FileManager.default
let heim = dateien.homeDirectoryForCurrentUser.path
let library = heim + "/Library"

func gibtEs(_ pfad: String) -> Bool { dateien.fileExists(atPath: pfad) }

func istOrdner(_ pfad: String) -> Bool {
    var o: ObjCBool = false
    return dateien.fileExists(atPath: pfad, isDirectory: &o) && o.boolValue
}

func inhalt(_ ordner: String) -> [String] { ((try? dateien.contentsOfDirectory(atPath: ordner)) ?? []).sorted() }

func aufgeloest(_ pfad: String) -> String { URL(fileURLWithPath: pfad).resolvingSymlinksInPath().path }

func plist(_ pfad: String) -> [String: Any] {
    guard let d = dateien.contents(atPath: pfad) else { return [:] }
    return (try? PropertyListSerialization.propertyList(from: d, options: [], format: nil)) as? [String: Any] ?? [:]
}

func textDatei(_ pfad: String) -> String {
    guard let d = dateien.contents(atPath: pfad) else { return "" }
    return String(decoding: d, as: UTF8.self)
}

func zeitpunkt(_ pfad: String) -> Double {
    ((try? dateien.attributesOfItem(atPath: pfad))?[.creationDate] as? Date)?.timeIntervalSince1970 ?? 0
}

/// Belegter Platz in Bytes. Folgt keinen Verknüpfungen und bleibt auf derselben Platte.
func groesse(_ pfad: String, ohne: String = "") -> Int64 {
    guard let kopie = strdup(pfad) else { return 0 }
    defer { free(kopie) }
    var ziele: [UnsafeMutablePointer<CChar>?] = [kopie, nil]
    guard let baum = fts_open(&ziele, FTS_PHYSICAL | FTS_NOCHDIR | FTS_XDEV, nil) else { return 0 }
    defer { fts_close(baum) }
    var summe: Int64 = 0
    var mehrfach = Set<UInt64>()
    while let e = fts_read(baum) {
        switch Int32(e.pointee.fts_info) {
        case FTS_D:
            if !ohne.isEmpty, String(cString: e.pointee.fts_path) == ohne { fts_set(baum, e, FTS_SKIP) }
        case FTS_F, FTS_SL, FTS_DEFAULT, FTS_DP:
            guard let s = e.pointee.fts_statp else { continue }
            if s.pointee.st_nlink > 1, Int32(e.pointee.fts_info) == FTS_F, !mehrfach.insert(UInt64(s.pointee.st_ino)).inserted { continue }
            summe += Int64(s.pointee.st_blocks) * 512
        default: break
        }
    }
    return summe
}

/// Rechnet für viele Einträge gleichzeitig und behält die Reihenfolge.
func gleichzeitig<A, B>(_ liste: [A], _ tun: @escaping (A) -> B) -> [B] {
    var ergebnis = [B?](repeating: nil, count: liste.count)
    let schloss = NSLock()
    DispatchQueue.concurrentPerform(iterations: liste.count) { i in
        let wert = autoreleasepool { tun(liste[i]) }
        schloss.lock()
        ergebnis[i] = wert
        schloss.unlock()
    }
    return ergebnis.compactMap { $0 }
}

/// Hat die App Festplattenvollzugriff? Diese Datei ist nur dann lesbar, und der Versuch löst keine Rückfrage aus.
func hatVollzugriff() -> Bool {
    let f = open(library + "/Application Support/com.apple.TCC/TCC.db", O_RDONLY)
    if f >= 0 { close(f) }
    return f >= 0
}
