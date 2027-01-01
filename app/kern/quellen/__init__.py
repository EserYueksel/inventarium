"""Jede Quelle ist ein Modul mit NAME, TITEL und scannen().

Neue Quelle hinzufügen: Modul in diesen Ordner legen und unten eintragen.
scannen(bisher) bekommt die schon gefundenen Einträge und gibt eine Liste zurück.
Die Reihenfolge ist wichtig: „eigene“ nimmt nur, was niemand vorher kannte.
"""
from . import apt, flatpak, snap, steam, launcher, wine, appimage, eigene

ALLE = [apt, flatpak, snap, steam, launcher, wine, appimage, eigene]
