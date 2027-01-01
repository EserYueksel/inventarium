// Welches Programm gehört in welches Regalfach?
import Foundation

/// Kennungen, bei denen die Angabe des Herstellers fehlt oder nicht weiterhilft. Anfang genügt.
private let bekannt: [(String, String)] = [
    ("com.google.Chrome.app.", "internet"), ("com.google.Chrome", "internet"), ("org.mozilla.", "internet"), ("com.brave.", "internet"),
    ("com.microsoft.edgemac", "internet"), ("com.operasoftware.", "internet"), ("com.vivaldi.", "internet"), ("company.thebrowser.", "internet"),
    ("com.tinyspeck.", "internet"), ("com.hnc.Discord", "internet"), ("org.whispersystems.", "internet"), ("net.whatsapp.", "internet"),
    ("ru.keepcoder.Telegram", "internet"), ("org.telegram.", "internet"), ("us.zoom.", "internet"), ("com.microsoft.teams", "internet"), ("com.skype.", "internet"),
    ("com.google.drivefs", "internet"), ("com.getdropbox.", "internet"), ("com.microsoft.OneDrive", "internet"), ("io.tailscale.", "internet"),
    ("com.nordvpn.", "internet"), ("ch.protonvpn.", "internet"), ("org.localsend.", "internet"), ("org.transmissionbt.", "internet"), ("org.qbittorrent.", "internet"),
    ("com.anthropic.", "werkzeuge"), ("com.openai.", "werkzeuge"), ("ai.lmstudio", "werkzeuge"), ("com.lmstudio", "werkzeuge"), ("com.electron.ollama", "werkzeuge"), ("com.ollama", "werkzeuge"),
    ("com.microsoft.VSCode", "entwicklung"), ("com.vscodium", "entwicklung"), ("com.github.", "entwicklung"), ("com.docker.", "entwicklung"), ("org.godotengine.", "entwicklung"),
    ("com.unity3d.", "entwicklung"), ("com.epicgames.Unreal", "entwicklung"), ("com.jetbrains.", "entwicklung"), ("com.apple.dt.", "entwicklung"), ("com.sublimetext.", "entwicklung"),
    ("com.googlecode.iterm2", "entwicklung"), ("com.google.android.studio", "entwicklung"), ("org.cmake.", "entwicklung"), ("dev.zed.", "entwicklung"), ("org.python.", "entwicklung"), ("com.microsoft.powershell", "entwicklung"), ("com.todesktop.", "entwicklung"),
    ("org.videolan.", "medien"), ("com.spotify.", "medien"), ("com.colliderli.iina", "medien"), ("org.audacityteam.", "medien"), ("com.obsproject.", "medien"), ("fr.handbrake.", "medien"), ("tv.plex.", "medien"),
    ("org.gimp.", "grafik"), ("org.inkscape.", "grafik"), ("org.kde.krita", "grafik"), ("org.blenderfoundation.", "grafik"), ("com.adobe.", "grafik"), ("com.seriflabs.", "grafik"), ("com.figma.", "grafik"), ("com.aseprite", "grafik"),
    ("org.libreoffice.", "buero"), ("com.microsoft.Word", "buero"), ("com.microsoft.Excel", "buero"), ("com.microsoft.Powerpoint", "buero"), ("com.microsoft.Outlook", "buero"), ("com.microsoft.onenote", "buero"),
    ("com.apple.iWork.", "buero"), ("md.obsidian", "buero"), ("notion.id", "buero"), ("org.openoffice.", "buero"),
    ("com.apple.iMovieApp", "medien"), ("com.apple.garageband", "medien"), ("com.apple.FinalCut", "medien"), ("com.apple.logic", "medien"),
    ("com.valvesoftware.steam", "spiele"), ("com.epicgames.", "spiele"), ("com.gog.", "spiele"), ("com.blizzard.", "spiele"), ("net.battle.", "spiele"), ("com.heroicgameslauncher.", "spiele"),
    ("com.mojang.", "spiele"), ("com.riotgames.", "spiele"), ("com.codeweavers.CrossOver", "spiele"), ("com.isaacmarovitz.Whisky", "spiele"), ("org.openemu.", "spiele"), ("org.scummvm.", "spiele"),
    ("com.utmapp.", "system"), ("com.parallels.", "system"), ("com.vmware.", "system"), ("org.virtualbox.", "system"), ("org.cryptomator", "werkzeuge"),
]

private let vonApple: [(String, String)] = [
    ("games", "spiele"), ("developer-tools", "entwicklung"), ("business", "buero"), ("productivity", "buero"), ("finance", "buero"),
    ("education", "bildung"), ("reference", "bildung"), ("books", "bildung"), ("entertainment", "medien"), ("music", "medien"), ("video", "medien"),
    ("graphics-design", "grafik"), ("photography", "grafik"), ("social-networking", "internet"), ("news", "internet"), ("weather", "internet"), ("travel", "internet"),
    ("utilities", "werkzeuge"),
]

func kategorie(kennung: String, angabe: String) -> String {
    let k = kennung.lowercased()
    if let t = bekannt.first(where: { k.hasPrefix($0.0.lowercased()) }) { return t.1 }
    let a = angabe.replacingOccurrences(of: "public.app-category.", with: "").lowercased()
    if a.hasSuffix("-games") { return "spiele" }
    return vonApple.first { a == $0.0 }?.1 ?? "sonstiges"
}
