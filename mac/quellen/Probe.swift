// Nur für die Prüfung auf GitHub (-D PROBE): klickt sich durch und macht Bilder vom Fenster
#if PROBE
import AppKit
import WebKit

final class Probe {
    let f: Fenster
    let ziel = ProcessInfo.processInfo.environment["PROBE_ZIEL"] ?? "/tmp"
    init(_ f: Fenster) { self.f = f }

    func los() {
        // Zweiter Durchgang: nur das Update, aus einer vorbereiteten Datei
        let update: [(String, Double)] = [("1", 4), ("updateDialog();1", 3), ("document.querySelector('#dialog .aktiv').click();1", 12), ("document.querySelector('#dialog .fokus').click();1", 20)]
        let schritte: [(String, Double)] = ProcessInfo.processInfo.environment["PROBE_UPDATE"] != nil ? update : [("1", 3), ("scannen();1", 1), ("1", 60), ("regal();1", 3), ("document.body.classList.remove('ruhig');Buehne.an=true;1", 3), ("liste({});1", 1), ("waehleName('Google Chrome');1", 1), ("eigenes.voll=false;liste({her:'brew'});1", 1), ("eigenes.voll=true;liste({her:'macos'});1", 1), ("einstellungen();1", 1),
            ("schliessen();waehleName('Testling');vorschau(APPS.find(a=>a.name==='Testling'));1", 4),            // 10: läuft noch
            ("document.querySelector('#dialog .laeuft .knopf').click();1", 5),                                     // 11: beendet
            ("document.querySelectorAll('.stufen .knopf')[2].click();document.querySelector('#dialog .los').click();1", 6),
            ("zuMachen();vorschau(APPS.find(a=>a.name==='hello'));1", 4),                                          // 13: Homebrew
            ("document.querySelector('#dialog .los').click();1", 25),
            ("zuMachen();window.B=APPS.find(a=>a.name==='Rectangle');B?vorschau(B):0;1", 4),                        // 15: Cask
            ("B&&document.querySelector('#dialog .los').click();1", 25),
            ("zuMachen&&zuMachen();spuren();1", 45),                                                               // 17: Spurensuche
            ("window.F=document.querySelectorAll('.spurzeile').length;document.querySelector('.seite .los').click();1", 10),
            ("zuMachen();1", 40), ("location.reload();1", 4), ("chronik();1", 2),
            ("vorschau(APPS.find(a=>a.name==='libogg'));1", 4),                                                    // 22: wird noch gebraucht
            ("schliessen();vorschauViele(APPS.filter(a=>['Zwilling Eins','Zwilling Zwei','libogg','libvorbis','Homebrew-Bausteine'].includes(a.name)));1", 6),
            ("document.querySelector('#dialog .laeuft .knopf').click();1", 7),
            ("document.querySelector('#dialog .los').click();1", 30), ("zuMachen();chronik();1", 3)]
        f.fenster.setContentSize(NSSize(width: 1440, height: 812))
        DispatchQueue.global().async {
            // Auf langsamen Rechnern dauert der erste Start: erst klicken, wenn die Oberfläche steht
            for _ in 0..<120 {
                var bereit = false
                let s = DispatchSemaphore(value: 0)
                DispatchQueue.main.async { self.f.web.evaluateJavaScript("typeof scannen==='function' && (!$('#titel').hidden && $('#titelmenue').children.length>0 || !$('#haupt').hidden)") { w, _ in bereit = w as? Bool ?? false; s.signal() } }
                _ = s.wait(timeout: .now() + 5)
                if bereit { break }
                Thread.sleep(forTimeInterval: 0.5)
            }
            for (i, (js, warten)) in schritte.enumerated() {
                DispatchQueue.main.sync { self.f.web.evaluateJavaScript(js) { _, e in if let e = e { print("JS-FEHLER \(i): \(e)") } }
                    self.f.web.evaluateJavaScript("JSON.stringify([document.hidden,Buehne.an,Math.round(performance.now()-Buehne.letzte),Z.ort])") { w, _ in print("LAUF \(i): \(w ?? "")  Fenster sichtbar: \(self.f.fenster.occlusionState.contains(.visible))") } }
                Thread.sleep(forTimeInterval: i == 2 && schritte.count > 4 ? 1 : warten)
                if i == 17, let d = try? JSONEncoder().encode(self.f.auftraege.funde) { try? d.write(to: URL(fileURLWithPath: self.ziel + "/funde.json")) }
                if i == 2 && schritte.count > 4 {      // auf das Ende des Scans warten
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

/// Was nie angefasst werden darf, und was erlaubt ist
func regelnPruefen() {
    let nie = ["/", "/Applications", "/Applications/", heim, library, support, heim + "/Documents/Steuer.pdf", "/System/Applications/Mail.app", "/Applications/Safari.app", support + "/Steam", support + "/Steam/steamapps",
               support + "/Steam/steamapps/common", support + "/Steam/userdata/7", support + "/Google", support + "/AddressBook", support + "/MobileSync", support + "/com.apple.TCC", library + "/Containers/com.apple.mail",
               library + "/Group Containers/group.com.apple.notes", library + "/Preferences/com.apple.finder.plist", library + "/Keychains/login.keychain-db", library + "/Mail", caches + "/../Keychains", caches + "/", caches + "/a/b",
               "/Applications/Eine.app/Contents/Zwei.app", "/Library/LaunchDaemons/com.apple.x.plist", "/Library/LaunchDaemons", caches + "/io.github.eseryueksel.inventarium", "/usr/bin/ssh", "/private/var", support + "/Inventarium", "Applications/X.app", support + "/Google/Chrome/Default"]
    let ja = ["/Applications/Testling.app", heim + "/Applications/X.app", "/Applications/Ordner/X.app", caches + "/com.firma.x", support + "/Testling", library + "/Preferences/com.firma.x.plist", support + "/Google/Chrome",
              "/Library/LaunchDaemons/com.firma.x.plist", support + "/Steam/steamapps/common/Pilzretter", support + "/Steam/steamapps/appmanifest_4711.acf", support + "/Steam/userdata/7/4711", support + "/Steam/steamapps/workshop/content/4711"]
    for p in nie where darfWeg(p) { print("REGEL VERLETZT, erlaubt:", p); exit(1) }
    for p in ja where !darfWeg(p) { print("REGEL ZU STRENG:", p) ; exit(1) }
    precondition(istKennung("com.firma.programm") && !istKennung("Mein.Programm") && !istKennung("Fotokiste") && hersteller("com.github.abc.x") == "com.github.abc" && lesbar("com.firma.mein-programm") == "Mein programm")
    print("Regeln in Ordnung:", nie.count, "verboten,", ja.count, "erlaubt")
}
#endif
