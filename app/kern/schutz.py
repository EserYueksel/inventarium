"""Was Inventarium niemals entfernt.

Diese Liste nutzen Oberfläche UND Root-Helfer – sie gilt also auch dann,
wenn in der Oberfläche einmal ein Fehler steckt.
"""
import re

_MUSTER = [
    # Grundsystem
    r"apt|apt-utils|dpkg|bash|dash|coreutils|util-linux|base-files|base-passwd|login|passwd",
    r"libc6|libc-bin|libgcc-s1|libstdc\+\+6|systemd.*|libsystemd.*|udev|dbus.*|sudo|sudo-rs",
    r"perl|perl-base|gpg.*|gnupg.*|xauth|x11-.*|ucf|shared-mime-info|locales|p11-kit|lsb-release|session-migration|sgml-base|xml-core|flatpak|snapd",
    r"init|initramfs-tools.*|e2fsprogs|mount|procps|kmod|ca-certificates|openssl",
    # Start, Kernel, Verschlüsselung, Treiber
    r"grub.*|shim.*|efibootmgr|linux-(image|modules|headers|generic|firmware|oem|signed).*",
    r"cryptsetup.*|lvm2|dmsetup|plymouth.*|nvidia-.*|libnvidia-.*|xserver-.*|xorg.*|mesa-.*|libgl1.*",
    # Netzwerk, Ton, Rechte
    r"network-manager.*|wpasupplicant|netplan.*|pulseaudio.*|pipewire.*|wireplumber.*",
    r"bluez|policykit.*|polkit.*|pkexec|libpolkit.*|gnome-keyring|upower|udisks2",
    # Mint und Oberflächen
    r"mint(system|update|sources|drivers|desktop|menu|-common|-mirrors|-translations)",
    r"cinnamon.*|muffin.*|nemo|nemo-data|cjs|lightdm.*|slick-greeter.*|xapp.*|libxapp.*",
    r"mate-(desktop|session-manager|panel|control-center|settings-daemon).*|marco.*|caja",
    r"xfce4-(session|panel|settings)|xfwm4.*|xfdesktop4.*|thunar|ubuntu-system-adjustments",
    r"xdg-.*|desktop-file-utils|gvfs.*|gsettings-.*|dconf-.*",
    # Was Inventarium selbst braucht
    r"inventarium|python3|python3\.\d+(-minimal)?|python3-minimal|python3-gi|gir1\.2-(gtk-3\.0|webkit2-4\.1)|libwebkit2gtk.*|libgtk-3-.*|libglib2.*",
]
_RE = re.compile("^(?:" + "|".join(_MUSTER) + ")$")

PAKETNAME = re.compile(r"^[a-z0-9][a-z0-9+.\-]+(:[a-z0-9]+)?$")
SAMMELPAKET = re.compile(r"^(mint-meta-.*|ubuntu-(desktop|standard|minimal).*|task-.*)$")


def ohne_arch(paket):
    return paket.split(":", 1)[0]


def geschuetzt(paket, essential="", prioritaet=""):
    """Grund als Text, oder '' wenn das Paket entfernt werden darf."""
    if essential == "yes" or prioritaet in ("required", "important"):
        return "Teil des Grundsystems"
    if _RE.match(ohne_arch(paket)):
        return "Wichtig für Start, Oberfläche oder Hardware"
    return ""
