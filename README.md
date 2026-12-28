# Raumplaner

Eine kleine Web-App zum Einrichten von Häusern und Wohnungen – direkt im Browser, auch auf dem Handy. Kostenlos, ohne Anmeldung und mit **offenem Quellcode**: jeder kann mitbauen.

Ein Projekt von **OneHumanity Labs** – *One Planet, One Humanity*.

**Live:** https://designstraub.github.io/raumplaner/

## Funktionen

1. **Grundriss** – Vorlage laden oder Räume selbst zeichnen (Rechteck oder Vieleck), Räume benennen, Ecken und Räume verschieben. Mehrere Ebenen (Stockwerke): Eine neue Ebene beginnt wahlweise individuell (leer, nur das Treppenhaus wird übernommen) oder als Kopie. Die Ebene darunter erscheint dabei durchscheinend als Vorlage, im Grundriss wie in 3D. Alles rund um Ebenen geht direkt in der **Ebenen-Leiste** am Grundriss: Ebene antippen = wechseln, ziehen = Reihenfolge ändern (auch auf dem Handy), „+ Ebene“ fragt, ob die neue Ebene **oben drauf** oder als **Keller darunter** kommt – leer oder als Kopie. Das Dach sitzt immer auf der obersten Ebene. Es gibt beliebig viele **Kellergeschosse**. Unter Optionen → Ebenen wird die unterste Ebene über der Erde zum Keller oder der oberste Keller wieder zum normalen Stockwerk. Keller lassen sich untereinander umsortieren, bleiben aber unter dem Erdgeschoss; der Gang zum Gartenhaus liegt immer im obersten Keller und zieht mit um. Räume löscht man über das × in der Raumliste, im Raum-Editor oder in 3D, wenn der Boden ausgewählt ist (auch mit Entf).
2. **Voreinstellungen** – Raumhöhe pro Ebene, Wandstärke sowie Textur und Farbe für alle Wände und Böden.
3. **3D-Einrichtung** – Wandseiten und Böden einzeln texturieren, Türen, Fenster und Möbel (nach Kategorien, mit Suche) und Treppen setzen und per Ziehen verschieben, Wände abschneiden, Innenwände herausnehmen (offene Küche – die Räume bleiben im Grundriss getrennt). Innenwände lassen sich auch in einen **Durchgang** umwandeln, mit einstellbarer Form (eckig, Rundbogen, Flachbogen, abgeschrägt mit Winkel, Spitzbogen), Höhe, Breite und Rahmen (verputzt, weiß, Holz, schwarz). Eine Tür wird mit einem Klick zum Durchgang. **Fenster** gibt es ein-, zwei- und dreiflügelig, festverglast, mit Sprossen oder Oberlicht, mit Rahmen in Weiß, Anthrazit oder Holz und mit **Sonnenschutz**: Rollladen, Raffstore, Jalousie, Plissee oder Vorhänge, jeweils stufenlos geschlossen und in eigener Farbe. Die zuletzt angepasste Tür bzw. das zuletzt angepasste Fenster wird zum **Standard der Ebene**: Neue werden auf dieser Ebene gleich so eingebaut. Lieblingsvarianten lassen sich als **Favoriten** speichern (nur im eigenen Browser) und mit einem Klick auf andere Türen oder Fenster übertragen. Verschiebt man einen Raum, ein Gebäude oder das Gartenhaus, wandern die Möbel darin mit; ein Kellergang zum Gartenhaus wird dabei neu geführt. Im Begehen-Modus rennt man standardmäßig (Umschalt = langsam), springt mit der Leertaste und läuft über Treppen in andere Stockwerke. Türen öffnen sich beim Näherkommen von selbst (vom Gehenden weg) und fallen danach wieder zu. Für Läden gibt es Theke, Kasse, Waren-, Wand- und Kühlregal, Vitrine, Kleiderständer, Schaufensterpuppe und Umkleide sowie Vorlagen für Schaufenster, bodentiefe Fenster und Glas-Ladentüren. Wände gibt es u. a. als Putz, Ziegel, Blockstein, Naturstein, Holzfassade, Sichtbeton, Glasbausteine oder durchsichtiges Glas – jeweils in frei wählbarer Farbe.
4. **Ganzes Haus** – alle Ebenen von außen, oberste Ebene als Dachgeschoss mit Sattel-, Walm-, Pult- oder Flachdach – oder optional nur ein Dachspeicher (Spitzboden) über der obersten Ebene, mit Angabe des Stauraums. Neigung, Kniestock, Dachüberstand, Deckung (Ziegel, Biberschwanz, Schiefer, Blech, Holzschindeln, Reet, Solar, Gründach, Kies) und Farbe sind wählbar; die Dachschrägen erscheinen innen und im Grundriss (Linien bei 1 m und 2 m), die Wohnfläche wird nach WoFlV berechnet. Dazu Fassadentextur, Gartengröße, Umgebung Dorf (Dorfstraße, Nachbarhäuser, Felder) oder belebte Großstadt (Läden, Autos, Fußgänger, Straßenlaternen), Tag oder Nacht, Zugangsweg zum Haus mit wählbarer Seite und Position.
5. **Grundstück & Garten** – Grenze formen, Haus verschieben, Wege, Beete, Hochbeete, Terrasse, Teich, Bäume und Sträucher anlegen. Dazu ein **Gartenhaus** mit Größe, Wandhöhe, Fassade (Holz, Schwedenrot, Putz, Naturstein …), Sattel-, Pult- oder Flachdach, Dachdeckung, Tür, bis zu vier Fenstern und Vordach – im Grundstücksplan oder direkt aus der 3D-Ansicht hinzufügen. Das Gartenhaus lässt sich **innen einrichten** und begehen. Auf Knopfdruck bekommt es einen **Keller mit Treppe und unterirdischem Gang zum Hauskeller**. Beim Bearbeiten des Kellers ist das Gelände rundherum aufgeschnitten, so dass man das Erdreich sieht.

**Blaupause** (Menü „…“ → „Blaupause exportieren“): Der Grundriss wird als Bauplan-Bild im Blaupausen-Look gespeichert – mit Wänden, Türen, Fenstern, Treppen, Raumnamen, Flächen, Maßketten und Plankopf. Wahlweise nur die aktuelle Ebene oder alle Ebenen nebeneinander, mit oder ohne Möbel. Eine Planungsskizze, kein Bauantrag.

**Einkaufen**: Bei jedem ausgewählten Möbelstück gibt es unter „Ähnliches finden“ Links zur Suche bei Amazon, OTTO, home24 und IKEA. Unter Menü „…“ → „Einkaufsliste“ stehen alle Möbel des Plans mit Anzahl und denselben Links. Die Links können Partner-Links (Affiliate) sein; dann sind sie mit * gekennzeichnet. Die Partner-IDs stehen oben im Abschnitt „Produkt-Links zu Shops“ in `index.html` (`SHOPS`, `AWIN_AFF`). Die Planung selbst verlässt nie das Gerät.

**Einstellungen** (Regler-Symbol oben, am Handy im „…“-Menü): Grafikqualität Niedrig, Mittel, Hoch oder Auto. Auto startet passend zum Gerät, senkt die Stufe, wenn es mehrere Sekunden ruckelt, und probiert einmal pro Sitzung wieder hoch, wenn es dauerhaft flüssig läuft. Auf Wunsch zeigt die 3D-Ansicht die Bildrate an. `?lite` in der Adresse erzwingt die niedrige Stufe.

**Sprache / Language**: Die App gibt es auf Deutsch und Englisch. Ohne Einstellung richtet sie sich nach der Browsersprache (Deutsch für `de*`, sonst Englisch). Umschalten im Menü „…“ (Eintrag „English“ bzw. „Deutsch“) oder unter Einstellungen → Sprache; der Plan bleibt dabei erhalten. `?lang=en` bzw. `?lang=de` in der Adresse erzwingt eine Sprache für diesen Aufruf (praktisch fürs Video). Alle Texte stehen in der Tabelle `I18N` am Anfang von `index.html`: Die deutschen Texte im Code sind zugleich die Schlüssel, `I18N.en` übersetzt sie, im Code übersetzt `tr('Text mit {a}', { a })`. Namen, die man selbst vergeben hat, bleiben gespeichert, wie sie sind; Standardnamen wie „Küche“ oder „Erdgeschoss“ erscheinen im Englischen übersetzt. Maße bleiben metrisch, im Englischen mit Dezimalpunkt.

Türen, Fenster, Möbel und Texturen bleiben erhalten, wenn der Grundriss später geändert wird.

Alles lässt sich benennen. Der Stand wird automatisch im Browser gespeichert und kann als Datei exportiert/importiert werden.

## Lokal starten

```bash
python3 -m http.server 8765
```

Dann http://localhost:8765 öffnen. Es wird nur `index.html` benötigt; [three.js](https://threejs.org) wird vom CDN geladen.

## Haus aus Bildern

Menü „…“ → „Haus aus Bildern…“ macht aus einem Grundriss oder einer Skizze (JPG, PNG, WebP, PDF) ein Projekt, direkt im Browser und ohne Installation. Das Bild bleibt auf dem Gerät. Mehrere Grundrisse werden zu mehreren Stockwerken. Raumnamen und m² lassen sich vor dem Bauen korrigieren, falsch getrennte Räume über dem Originalbild teilen oder verbinden; der Maßstab richtet sich nach den m², sonst nach der eingegebenen Wohnfläche oder üblichen Maßen (Türen, Räume, Wandstärke).

- **So funktioniert es**: Wände, Türen und Fenster werden aus dem Bild gemessen (`import-api/plan.mjs`, im Hintergrund über `plan-worker.mjs`). Bei gefüllten Wänden (`import-api/waende.mjs`) zählen nur dicke Flächen im Wandton, Möbel, Maßlinien und Muster fallen weg; schräge Wände bleiben schräg. Räume ohne gelesenen Namen werden einzeln vergrößert nachgelesen. Texte liest [Tesseract](https://github.com/naptha/tesseract.js), PDFs öffnet [PDF.js](https://github.com/mozilla/pdf.js); beide werden erst bei Bedarf vom CDN geladen (`import-api/browser.mjs`).
- **Grenzen**: Runde Wände werden eckig, Pläne aus Strichen oder Doppellinien nur rechtwinklig gelesen. Ziegelschraffur an Dachgeschossen wird als Dachfläche erkannt und zählt nicht zum Raum; sehr kleine Pläne mit winziger Schrift bleiben ungenau. Offen verbundene Räume können als ein Raum ankommen.

### Zusätzlich: lokaler Dienst für Raumfotos

```bash
node import-api/server.mjs
```

Dann http://localhost:8790 öffnen. Der Dienst liest Texte mit der Texterkennung von macOS (`import-api/sehen.swift`, besser bei Handschrift, auch HEIC) und deutet Raumfotos (`import-api/foto.mjs`): Ein Bildmodell in [Ollama](https://ollama.com) schätzt Raumart, Größe, Boden, Wandfarbe und Möbel, z. B. nach `ollama pull gemma4:e4b`. Ein anderes Modell wählt `IMPORT_MODELL=name`.

- **Voraussetzungen**: macOS, Node 20 oder neuer, Xcode-Befehlszeilenwerkzeuge (`xcode-select --install`). Der erste Start dauert bis zu einer Minute.
- Der Dienst ist nur vom eigenen Rechner erreichbar und speichert keine Bilder. Direkt ansprechen: `curl -H 'content-type: image/png' --data-binary @plan.png http://localhost:8790/api/import` (optional `?wohnflaeche=85`, `?art=plan` oder `?art=foto`).

## Mitbauen

Der Quellcode ist offen und steht unter der [PolyForm Noncommercial License 1.0.0](LICENSE): Privat, zum Lernen, in Schule, Forschung und gemeinnützigen Organisationen darf der Raumplaner frei genutzt, verändert und weitergegeben werden. **Kommerzielle Nutzung** (z. B. im eigenen Shop, für Kunden oder als bezahlter Dienst) braucht eine gesonderte Lizenz – einfach über ein [Issue](https://github.com/DesignStraub/raumplaner/issues) anfragen.

Bis einschließlich Version `7359516` (1. Dezember 2026) stand der Code unter der MIT-Lizenz; diese älteren Stände bleiben MIT-lizenziert.

Fehler melden, Ideen einbringen, Möbel ergänzen oder neue Funktionen bauen – wie das geht, steht in [CONTRIBUTING.md](CONTRIBUTING.md).

## Trailer und Short

Die Videos werden direkt aus der App gerendert, siehe [video/README.md](video/README.md).
