// Nur für die Prüfung auf GitHub (-D PROBE): klickt sich durch und macht Bilder vom Fenster
#if PROBE
import AppKit
import WebKit

final class Probe {
    let f: Fenster
    let ziel = ProcessInfo.processInfo.environment["PROBE_ZIEL"] ?? "/tmp"
    init(_ f: Fenster) { self.f = f }

    func los() {
        let schritte: [(String, Double)] = [("1", 3), ("scannen();1", 1), ("1", 60), ("document.querySelector('#kampfbalken .knopf').click();1", 2), ("Z.reiter=1;waehleName('Google Chrome');1", 1), ("Z.reiter=0;liste({her:'brew'});1", 1), ("tipps();1", 1), ("einstellungen();1", 1), ("location.reload();1", 4)]
        f.fenster.setContentSize(NSSize(width: 1440, height: 812))
        DispatchQueue.global().async {
            for (i, (js, warten)) in schritte.enumerated() {
                DispatchQueue.main.sync { self.f.web.evaluateJavaScript(js) { _, e in if let e = e { print("JS-FEHLER \(i): \(e)") } }
                    self.f.web.evaluateJavaScript("window.__f=window.__f||[];window.onerror=(m,q,z)=>__f.push(m+' '+z);JSON.stringify([document.hidden,Buehne.an,Math.round(Buehne.letzte),Math.round(performance.now()),Buehne.szenen.size,__f])") { w, _ in print("LAUF \(i): \(w ?? "") sichtbar: \(self.f.fenster.occlusionState.contains(.visible))") } }
                Thread.sleep(forTimeInterval: i == 2 ? 1 : warten)
                if i == 2 {      // auf das Ende des Scans warten
                    for _ in 0..<Int(warten * 4) {
                        var fertig = false
                        DispatchQueue.main.sync { fertig = self.f.auftraege.inventar != nil }
                        if fertig { break }
                        Thread.sleep(forTimeInterval: 1)
                    }
                    Thread.sleep(forTimeInterval: 2)
                }
                let s = DispatchSemaphore(value: 0)
                DispatchQueue.main.async {
                    self.f.web.takeSnapshot(with: nil) { b, e in
                        if let b = b, let t = b.tiffRepresentation, let r = NSBitmapImageRep(data: t) { try? r.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: "\(self.ziel)/\(i).png")) } else { print("BILD-FEHLER \(i): \(String(describing: e))") }
                        s.signal()
                    }
                }
                _ = s.wait(timeout: .now() + 20)
            }
            DispatchQueue.main.async { NSApp.terminate(nil) }
        }
    }
}
#endif
