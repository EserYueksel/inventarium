// Der ganze Ablauf: alle Quellen nacheinander, dann zuordnen
import Foundation

let quellenTitel = ["Programme-Ordner", "Homebrew", "Steam-Spiele", "Ordner zuordnen", "Symbole"]

func allesScannen(_ melden: (Int, Int?) -> Void) -> Inventar {
    let voll = hatVollzugriff()
    var apps: [Programm] = []
    let quellen: [() -> [Programm]] = [{ programmeScannen(voll) }, { homebrewScannen() }, { steamScannen() }]
    for (i, hole) in quellen.enumerated() {
        melden(i, nil)
        let neu = hole()
        apps += neu
        melden(i, neu.filter { $0.her != "macos" }.count)
    }
    melden(3, nil)
    zuordnen(&apps)
    melden(3, apps.reduce(0) { $0 + $1.orte.count })
    melden(4, nil)
    for i in apps.indices where apps[i].bild.isEmpty && apps[i].id.hasPrefix("/") && apps[i].id.hasSuffix(".app") { apps[i].bild = symbolBild(apps[i].id) }
    melden(4, apps.filter { !$0.bild.isEmpty }.count)
    return Inventar(zeit: Date().timeIntervalSince1970, vollzugriff: voll, apps: apps)
}
