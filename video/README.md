# Trailer und Short

Beide Videos richten sich an Bauherren: Sie zeigen, wie aus einer Blaupause ein Haus in 3D wird, und danach die wichtigsten Funktionen (Grundriss, Dachformen, Einrichten, Begehen, Grundstück und Licht, Blaupausen-Export). Beide entstehen direkt aus der echten App. Ein kleines Regie-Skript steuert sie: Es zeichnet Räume, fährt die Kamera, setzt Möbel und läuft durchs Haus. Gerendert wird Bild für Bild in virtueller Zeit. Jedes Bild ist dadurch perfekt flüssig, egal wie schnell der Rechner ist.

```bash
cd video
npm install
node render.mjs trailer      # out/raumplaner-trailer.mp4  (1920×1080, 30 fps)
node render.mjs short        # out/raumplaner-short.mp4    (1080×1920, 30 fps)
./mux.sh trailer             # Sprache aus vo/trailer/*.mp3 (+ musik/trailer.mp3) darunterlegen
```

Benötigt werden Google Chrome, Node.js und ffmpeg. Einen anderen Chrome-Pfad gibst du mit `--chrome /pfad/zu/chrome` an.

| Datei | Inhalt |
|---|---|
| `director.js` | Regie: Szenen, Kamerafahrten, Texte, Übergänge |
| `stage.html` | Bühne mit App-Fenster, Handy-Rahmen, Blaupausen-Bogen, Kinobalken und Texten |
| `demo-state.js` | Das Vorzeige-Haus (Räume, Türen, Fenster, Möbel, Balkon) |
| `shim.js` | Virtuelle Uhr, damit jedes Bild exakt 1/30 s weiterrückt |
| `render.mjs` | Startet Chrome, nimmt Bild für Bild auf und kodiert mit ffmpeg |
| `SPRECHERTEXTE.md` | Texte für ElevenLabs mit Zeitmarken |
| `YOUTUBE.md` | Titel, Beschreibung, Kapitel und Tags für den Upload |
| `cues.json`, `*.srt` | Zeitmarken und Untertitel |

Für eine schnelle Vorschau speichert `node render.mjs trailer --preview 15` nur jedes 15. Bild als JPG in `frames/`.

## Kino-Short (Dezember 2026)

Der Short wird jetzt in vier Schritten gebaut:

1. **3D-Rohbild aus der App.** `node render.mjs short --mblur 8` erzeugt `out/raumplaner-short-roh.mov`. Pro Videobild entstehen 8 Teilbilder, die erste Hälfte davon wird gemittelt. Das ergibt echte Bewegungsunschärfe wie bei einer Kamera mit 180°-Verschluss. Nur fürs Video hängt `director.js` Raumschatten (GTAO) und Tiefenschärfe (Bokeh) in die Nachbearbeitung der App. Außerdem setzt es das Licht der goldenen Stunde.
2. **Finish in Blender.** `blender/finish.py` legt das 3D-Logo für den Abspann (EEVEE) über das Rohbild und ergänzt Bloom, leichte Farbsäume, eine Farbstimmung und eine Vignette. Die Ausgabe ist die Bildfolge `out/finish/`.
3. **Ton.** `audio/score.py` erzeugt Musik und Geräusche synthetisch, braucht numpy und scipy und schreibt `music.wav` und `sfx.wav`.
4. **Mischung.** `./mix-short.sh` legt Sprache (`vo/short/01…07.mp3`), Musik und Geräusche zusammen, gleicht die Lautheit auf YouTube-Niveau an, fügt eine leichte Körnung hinzu und schreibt das Ergebnis nach `~/Downloads/Raumplaner-Export/`.

```bash
node render.mjs short --mblur 8
fonttools varLib.instancer /System/Library/Fonts/SFNS.ttf wght=680 opsz=28 -o blender/fonts/SF-680.ttf
fonttools varLib.instancer /System/Library/Fonts/SFNS.ttf wght=400 opsz=28 -o blender/fonts/SF-400.ttf
Blender -b --factory-startup -P blender/finish.py -- --clip "$PWD/out/raumplaner-short-roh.mov" --out "$PWD/out/finish" --frames 775 --endcard 21.48 --fonts "$PWD/blender/fonts"
python3 audio/score.py audio
./mix-short.sh
```

`./prev.sh 15` erzeugt in Sekunden einen Kontaktbogen (`frames/sheet1.jpg`). Das Vorschaubild entsteht mit `node render.mjs short --thumb --preview 30` und läuft danach ebenfalls durch `finish.py --still 1`.

## Import-Short (Englisch, Blender)

Ein Grundriss auf dem Schreibtisch wird mit „House from pictures…“ zum Haus. Gerendert in Blender (Cycles, 24 B/s, 1080 × 1920), das Haus stammt aus der App. Alles in `import-short/`, Ausgabe in `out/import/`:

```bash
node import-short/capture.mjs                                                        # App-Aufnahmen und Haus als GLB
uv run --with pillow --with numpy python import-short/screen.py                      # Bildschirm des Handys
for s in A BC D E1 E2 F G; do /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P import-short/scene.py -- --shot $s; done
uv run --with numpy --with scipy python import-short/audio.py                        # Musik und Geräusche
uv run --with pillow --with numpy python import-short/edit.py                        # Schnitt, Farbe, Untertitel, Ton
```

- Zeiten stehen in `shots.py`, der Sprechertext in `IMPORT-SHORT-EN.md`. Mit Sprachaufnahme: `edit.py --vo audio/vo/vo-import-en.mp3`.
- Schnelle Vorschau: `--pct 25 --samples 8 --out …`, Einzelbild: `--still 40`. Der volle Render dauert auf einem M2 Pro gut eine Stunde. Bilder werden nur mit `--neu` überschrieben.
- `youtube.toml` ist die fertige Vorlage für `yt.py` (Titel, Beschreibung, Tags).
- Die Schriften in `blender/fonts/` entstehen mit dem Befehl oben.
