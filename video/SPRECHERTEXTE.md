# Raumplaner – Sprechertexte für Trailer und Short

Zielgruppe: Menschen, die ein Haus bauen oder umbauen. Ton: ruhig, warm, filmisch – wie ein Kinotrailer, nicht wie Werbung. Wir sprechen die Zuschauer mit „ihr“ an (meist plant ein Paar oder eine Familie gemeinsam).

Die Videos sind ohne Ton gerendert und exakt auf diese Texte getaktet. Jede Zeile hat eine Startzeit und ein Zeitfenster. Kürzer ist in Ordnung, länger als das Fenster sollte eine Zeile nicht sein.

**So geht's mit ElevenLabs**
1. Modell **Eleven Multilingual v2** wählen. Es versteht die Pausen-Marken `<break time="2s" />`.
2. Den gesammelten Text unten komplett einfügen und als **eine** MP3 erzeugen.
3. Speichern als `video/vo/trailer.mp3` bzw. `video/vo/short.mp3` (die alten Aufnahmen vorher ersetzen).
4. `./mux.sh trailer` (oder `short`) zerlegt die Aufnahme an den Pausen und setzt jeden Satz an die richtige Stelle.

Stimme: tief, ruhig, erzählend (Kinotrailer). Stability ca. 50 %, Similarity ca. 75 %, Style ca. 25 %. Gedankenstriche (–) und Auslassungspunkte (…) erzeugen gewollte kleine Pausen. Musik: ein ruhiger, filmischer Track (Klavier und Streicher, langsam steigend) als `video/musik/trailer.mp3` bzw. `short.mp3`.

### Trailer – gesammelt

```text
Ein Haus baut man meist nur einmal.
<break time="2s" />
Also plant es, bevor der erste Stein gesetzt wird.
<break time="2s" />
Vom ersten Strich … bis zum fertigen Haus.
<break time="2s" />
Ein Klick – und aus Linien werden Wände.
<break time="2s" />
Raumplaner. Euer Haus in 3D – bevor es gebaut wird.
<break time="2s" />
Zeichnet euren Grundriss Raum für Raum – mit Türen, Fenstern und Treppen.
<break time="2s" />
Plant jedes Stockwerk, vom Keller bis zum Dach. Sattel, Walm oder Pult?
<break time="2s" />
Richtet ein, wählt Böden und Farben – und seht sofort, ob das Sofa passt.
<break time="2s" />
Dann geht hinein. Erlebt euer Zuhause, bevor es steht.
<break time="2s" />
Seht Grundstück und Garten – bei Tag und am Abend.
<break time="2s" />
Und nehmt den Plan als Blaupause mit zum Architekten.
<break time="2s" />
Kostenlos, ohne Anmeldung – am Rechner und am Handy.
<break time="2s" />
Raumplaner. Erst planen. Dann bauen.
```

### Short – gesammelt

```text
Ihr baut? Plant erst hier.
<break time="2s" />
Vom Plan … zu 3D – mit einem Klick.
<break time="2s" />
Jede Dachform.
<break time="2s" />
Einrichten, Böden, Farben.
<break time="2s" />
Und durchlaufen – bevor es steht.
<break time="2s" />
Als Blaupause für den Architekten.
<break time="2s" />
Raumplaner. Kostenlos. Link in der Beschreibung.
```

---

## Trailer (16:9, Kinoformat, 1:26)

| Datei | Start | Fenster | Bild | Text |
|---|---|---|---|---|
| 01.mp3 | 0:00,9 | 2,6 s | Schwarz, Text | Ein Haus baut man meist nur einmal. |
| 02.mp3 | 0:03,7 | 2,8 s | Schwarz, Text | Also plant es, bevor der erste Stein gesetzt wird. |
| 03.mp3 | 0:09,2 | 3,8 s | Blaupause zeichnet sich | Vom ersten Strich … bis zum fertigen Haus. |
| 04.mp3 | 0:15,0 | 3,6 s | Wände wachsen in 3D | Ein Klick – und aus Linien werden Wände. |
| 05.mp3 | 0:20,4 | 4,0 s | Titel über dem Haus mit Satteldach | Raumplaner. Euer Haus in 3D – bevor es gebaut wird. |
| 06.mp3 | 0:25,6 | 8,0 s | Grundriss wird gezeichnet | Zeichnet euren Grundriss Raum für Raum – mit Türen, Fenstern und Treppen. |
| 07.mp3 | 0:34,6 | 7,2 s | Dachformen wechseln | Plant jedes Stockwerk, vom Keller bis zum Dach. Sattel, Walm oder Pult? |
| 08.mp3 | 0:42,6 | 7,6 s | Möbel erscheinen, Böden wechseln | Richtet ein, wählt Böden und Farben – und seht sofort, ob das Sofa passt. |
| 09.mp3 | 0:51,2 | 7,5 s | Ich-Perspektive, Treppe hoch | Dann geht hinein. Erlebt euer Zuhause, bevor es steht. |
| 10.mp3 | 0:59,6 | 5,8 s | Garten bei Tag, dann Abend | Seht Grundstück und Garten – bei Tag und am Abend. |
| 11.mp3 | 1:06,4 | 5,6 s | Blaupause schwebt herein | Und nehmt den Plan als Blaupause mit zum Architekten. |
| 12.mp3 | 1:12,9 | 5,2 s | Laptop und Handy | Kostenlos, ohne Anmeldung – am Rechner und am Handy. |
| 13.mp3 | 1:19,3 | 5,5 s | Abspann | Raumplaner. Erst planen. Dann bauen. |

Der Schnitt von der Blaupause zu 3D (weißer Blitz bei 0:13,2) ist der beste Moment für einen tiefen „Boom“ oder den Musik-Einsatz.

---

## Short (9:16, 0:31)

Der Short zeigt die App selbst im Hochformat: Grundriss mit dem Finger zeichnen, ein Tipp auf 3D, Blaupause über das Menü exportieren. Die Sätze sitzen dicht hintereinander, damit keine langen Pausen entstehen.

| Datei | Start | Fenster | Bild | Text |
|---|---|---|---|---|
| 01.mp3 | 0:00,25 | 2,6 s | Haus am Abend, „Ihr baut?“ | Ihr baut? Plant erst hier. |
| 02.mp3 | 0:04,4 | 3,3 s | Grundriss am Handy zeichnen, Tipp auf 3D | Vom Plan … zu 3D – mit einem Klick. |
| 03.mp3 | 0:10,45 | 2,4 s | Dachformen wechseln | Jede Dachform. |
| 04.mp3 | 0:13,5 | 3,6 s | Möbel, Böden, Farben | Einrichten, Böden, Farben. |
| 05.mp3 | 0:17,7 | 3,4 s | Treppe hoch | Und durchlaufen – bevor es steht. |
| 06.mp3 | 0:21,75 | 2,4 s | Menü → Blaupause exportieren | Als Blaupause für den Architekten. |
| 07.mp3 | 0:26,7 | 4,4 s | Abspann | Raumplaner. Kostenlos. Link in der Beschreibung. |

---

## YouTube

Titel, Beschreibung mit Kapiteln, Tags und angepinnte Kommentare stehen in [YOUTUBE.md](YOUTUBE.md).
