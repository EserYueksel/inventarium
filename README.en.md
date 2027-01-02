<p align="center"><img src="docs/bilder/kopf.gif" alt="Inventarium: a city at night, an airship in front of the moon and a glowing crystal on a roof terrace" width="100%"></p>

<p align="center"><b>Scan, browse, tidy up:<br>See what lives on your computer, and say goodbye to what can go.<br>For Linux Mint and the Mac.</b></p>

<p align="center">
<a href="https://github.com/EserYueksel/inventarium/releases/latest"><img src="docs/bilder/knopf-laden-en.png" height="40" alt="Download"></a>
<a href="#practice"><img src="docs/bilder/knopf-ueben-en.png" height="40" alt="Try it safely"></a>
<a href="README.md"><img src="docs/bilder/knopf-sprache-en.png" height="40" alt="Deutsch"></a>
</p>

<p align="center"><sub>“Download” holds both versions: <b>.deb</b> for Linux Mint, <b>.zip</b> for the Mac.</sub></p>

Sooner or later nobody remembers what is on the computer. A game you started once. A program you needed for a single picture. And in between, folders of things that are long gone.

**Inventarium** turns all that into an inventory from an old console role-playing game: blue menu windows, a crystal pointer and the **storage core**, an old machine with a glass tank that shows how full things are. The app itself speaks German only for now.

<table>
<tr>
<td width="25%" align="center" valign="top"><img src="docs/bilder/zeichen-alle.png" width="44" height="44" alt=""><br><b>10 places to look</b><br><sub>from Mint packages to Steam games</sub></td>
<td width="25%" align="center" valign="top"><img src="docs/bilder/zeichen-bildung.png" width="44" height="44" alt=""><br><b>11 categories</b><br><sub>each with its own crystal on the shelf</sub></td>
<td width="25%" align="center" valign="top"><img src="docs/bilder/zeichen-werkzeuge.png" width="44" height="44" alt=""><br><b>3 levels</b><br><sub>program only, thorough or everything</sub></td>
<td width="25%" align="center" valign="top"><img src="docs/bilder/zeichen-terminal.png" width="44" height="44" alt=""><br><b>1 preview</b><br><sub>before every removal, no exceptions</sub></td>
</tr>
</table>

<h2><img src="docs/bilder/kristall-terminal.png" height="24" alt=""> How it works</h2>

<table>
<tr>
<td width="50%" valign="top"><img src="docs/bilder/schritt-scannen.gif" alt="The tank fills while the crystal turns and changes colour" width="100%"><br><b>Scan.</b> One button, and the machine starts up. From then on Inventarium opens straight on your inventory.</td>
<td width="50%" valign="top"><img src="docs/bilder/schritt-stoebern.gif" alt="The crystal cycles through eleven colours" width="100%"><br><b>Browse.</b> Everything is sorted into eleven categories. The crystal takes the colour of the one you are in.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/bilder/schritt-aufraeumen.gif" alt="The level drops and the liquid turns from red to green" width="100%"><br><b>Tidy up.</b> You see exactly what goes and what stays. With every program the level drops.</td>
<td width="50%" valign="top"><img src="docs/bilder/schritt-freuen.gif" alt="The tank rests, glowing green" width="100%"><br><b>Breathe.</b> Green means plenty of room. The space you freed is counted and your tidiness levels up.</td>
</tr>
</table>

The liquid stands as high as your disk is full. It turns yellow at 80 percent and red at 92.

<h2><img src="docs/bilder/kristall-internet.png" height="24" alt=""> Who lives here?</h2>

After the scan everything sits on the **shelf**: twelve tiles, each with its size and largest programs, plus a glance at what stands out, such as large caches or what starts at login.

<p align="center"><img src="docs/bilder/app-regal.png" alt="The shelf on Linux Mint: twelve tiles with crystals, things that stand out, and the storage core" width="100%"></p>

One click leads to the **list** and a program's **card**: program, data and cache separately, origin, version, install date and above all **where** it is. Click a location to open the folder, add a note or change the category.

<p align="center"><img src="docs/bilder/app-inventar.png" alt="The list: categories on the left, programs in the middle, the card on the right" width="100%"></p>

Inventarium looks at Mint packages, Flatpak, Snap, Steam, Lutris, Heroic, Wine, AppImages, web apps and anything installed by hand. Lutris and Heroic games are listed here but removed in their own launcher.

<h2><img src="docs/bilder/kristall-spiele.png" height="24" alt=""> Gone for good, if you like</h2>

Most programs leave something behind. Inventarium finds caches, settings and shortcuts too, and lays them out one by one.

<p align="center"><img src="docs/bilder/app-vorschau.png" alt="The preview: three levels, and every leftover with its folder and size" width="100%"></p>

| Level | What goes | What stays |
|---|---|---|
| **Nur Programm** (program only) | the program and parts nobody needs afterwards | settings and data |
| **Gründlich** (thorough) | also caches, settings and shortcuts | personal data |
| **Restlos** (everything) | also profiles, saved games and mail | only what another program still uses |

**Mehrere** (several) lets you tick as many programs as you like and remove them after one shared preview, with a single password prompt for all Mint packages.

The **Spurensuche** finds traces of programs that left long ago, and the **Chronik** records everything you removed.

<h2><img src="docs/bilder/kristall-buero.png" height="24" alt=""> What stays untouched</h2>

- **The system:** kernel, drivers, encryption, network and the Mint desktop are locked.
- **Anything you have not seen:** only what the preview showed is removed. If packages changed in the meantime, Inventarium stops.
- **Your privacy:** the app sends nothing about you. It only asks GitHub for updates, and you can switch that off.

On Linux, settings and data go to the **trash**, so you can bring them back. Packages, caches and Steam game files are deleted right away, because you can always get them again. On the Mac everything goes to the Trash, except what Homebrew manages.

<h2><img src="docs/bilder/kristall-medien.png" height="24" alt=""> Five window colours</h2>

<p align="center"><img src="docs/bilder/app-farben.png" alt="Midnight, mint, ruby, amethyst and slate" width="100%"></p>

<h2><img src="docs/bilder/kristall-grafik.png" height="24" alt=""> Install</h2>

Download `inventarium_…_all.deb` from the [latest release](https://github.com/EserYueksel/inventarium/releases/latest), double-click it and install. You need Linux Mint 21 or newer. Later updates take one click in the app.

Inventarium is young: Mint packages, Flatpak and AppImage removal have been tried for real, Steam and Wine only on rebuilt folders so far. Start with something unimportant.

<h3 id="practice">Practise first</h3>

In practice mode every program is invented and nothing is deleted:

```
inventarium --demo
```

<h2 id="mac"><img src="docs/bilder/kristall-system.png" height="24" alt=""> And on a Mac?</h2>

<p align="center"><img src="docs/bilder/speicherkern.gif" alt="The storage core: a glass tank between copper pipes with a crystal that changes colour" width="100%"></p>

The same shelf, list and storage core, plus what only a Mac can tell, such as when you last opened an app.

<p align="center"><img src="docs/bilder/mac-regal.png" alt="The shelf on the Mac: twelve tiles with crystals, the storage core on the right" width="100%"></p>

Apps, App Store, Homebrew and Steam share **one overview**: a shelf of categories, a list you can search and filter, and a card with size, folders, chip and your own notes. You scan once, and from then on the app opens straight on the shelf.

For macOS 13 and later. It lists everything, removes programs after a preview and finds leftovers of apps that are long gone. Everything goes to the Trash; only Homebrew deletes its own programs directly. A history shows what went and where it was, and the app updates itself. Read the preview before you confirm. Get `Inventarium-mac-….zip` from the [latest release](https://github.com/EserYueksel/inventarium/releases/latest). It is not notarised by Apple, so the first start needs System Settings, Privacy & Security, "Open Anyway".

<p align="center"><sub>By Eser Yüksel, built with Claude. MIT licence, fonts Pixelify Sans and Jersey 15 under the SIL Open Font License.<br>Inventarium is an independent project and not part of Linux Mint.</sub></p>
