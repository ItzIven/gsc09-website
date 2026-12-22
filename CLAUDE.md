# Website GSC 09 Tischtennis (www.gsc09tischtennis.de)

Statische Seite auf GitHub Pages (Branch `main`, Ordner `/`). Jeder Push auf `main` ist nach 1–2 Minuten live.

## Automatischer Ablauf
- **GitHub Action `click-TT Abgleich`** (täglich ~05:30, `scripts/clicktt_update.py`): holt alle Staffeln von click-TT,
  aktualisiert in `data.js` Ergebnisse, Termine und Tabellenplätze und speichert jeden Spielbericht als
  `clicktt/reports/<meeting>.json`. Spielberichte ohne Artikel auf der Website stehen in `clicktt/pending.json`.
- **Claude (wöchentlich)** schreibt für jeden Eintrag in `pending.json` einen Artikel (siehe unten) und pusht.
- Turniere (Ranglisten, Meisterschaften) stehen nicht in click-TT-Staffeln: nur auf Zuruf mit Unterlagen von Iven.

## Spielbericht-Artikel schreiben
Quelle ist ausschließlich `clicktt/reports/<meeting>.json`. Nichts erfinden, keine Mutmaßungen.
- `home`/`away` = Heim/Gast, `gscIsHome` sagt, auf welcher Seite der GSC steht. `point` und `setsTotal` sind aus Heimsicht.
- Spielverlauf durch Aufsummieren von `point` in Reihenfolge der `games` ermitteln (Zwischenstände nur so angeben).
- Bilanzen je Spieler, Doppel, Fünfsatzspiele, Satz-Verlängerungen (z. B. 14:12), Aufholjagden aus den Sätzen ableiten.
- Spiele ohne `point` wurden nicht mehr ausgetragen. Ergebnis immer in der Form Heim:Gast.
- Stil wie die bestehenden Berichte in `index.html`: sachlich, 3–4 kurze Absätze, vollständige Namen beim ersten Nennen,
  danach Nachnamen. Titel prägnant mit Ergebnis oder Hauptakteur.

### Einbau in index.html
1. Bericht als `<details class="match-report" id="spielbericht-<meeting>" data-source-url="<url>" data-score="<score>">`
   (Aufbau exakt wie die vorhandenen) im Abschnitt `#spielberichte` ganz oben einfügen (neueste zuerst).
   Wochenüberschriften sind nicht nötig: `extras.js` gruppiert die Berichte anhand des Datums in `.report-meta`
   (TT.MM.JJJJ am Anfang!) nach Wochen – nur die neueste Woche ist offen, ältere Wochen lassen sich ausklappen.
   Link am Ende: `Offizielles Spielprotokoll ↗` auf `url`.
2. Karte `<article class="news-item">` mit `report-score-card` vorne in `.news-grid.current-news` einfügen;
   das Raster zeigt immer genau die 6 neuesten Karten (älteste entfernen, Bericht selbst bleibt).
3. `NEUES AUS DEM VEREIN · STAND TT.MM.JJJJ` und `data-published-date` auf das heutige Datum setzen.
4. Die Laufleiste oben auf der Startseite (`ticker.js`) baut sich automatisch aus den ersten 8 Berichten in
   `#spielberichte` – nichts weiter zu tun, solange neue Berichte oben einsortiert werden.

Labels: I `1. MANNSCHAFT · LANDESLIGA WEST` · II `2. MANNSCHAFT · BEZIRKSKLASSE NORDOST 1` ·
III `3. MANNSCHAFT · BEZIRKSKLASSE NORDOST 1` · IV `4. MANNSCHAFT · KREISLIGA ROSTOCK LAND` ·
V `5. MANNSCHAFT · 3. KREISKLASSE` · U19 `NACHWUCHS · LANDESLIGA JUNGEN 19 WEST`

### Vor dem Push prüfen
- `node --check data.js`, HTML-Struktur intakt (öffnende/schließende Tags), jede Zahl im Text gegen das JSON.
- Commit-Nachricht auf Deutsch. Danach `clicktt/pending.json` ist beim nächsten Abgleich automatisch leer.

## Statistik (stats-ui.js / stats.css / motion.js)
- `scripts/build_stats.py` berechnet aus `clicktt/reports/*.json` und `clicktt/tables.json` die Datei `clicktt/stats.js`.
  Läuft automatisch beim täglichen Abgleich, nichts von Hand ändern.
- Regeln: Einzelstatistiken nur aus dem Erwachsenen-Spielbetrieb (U19 nur als Mannschaft), kampflose Spiele zählen nicht,
  Gegner nur mit Verein, keine Q-TTR-Werte.
  Alle Bilanzen werden gezeigt, auch negative – aber keine Negativrekorde oder Schlusslicht-Listen. Form = letzte 10 Einzel (mind. 8 gespielt, letzter Einsatz max. 45 Tage her).
- Mannschaftsfenster (Tabelle, Spieler, Ergebnisse, Aufstellung), Spielerprofile, Spielverlaufs-Grafik in jedem Bericht und die
  Farben der Ergebniskarten (Sieg/Remis/Niederlage) entstehen automatisch über die Meeting-ID in `data-source-url`.
- Kalender-Abos: `scripts/build_calendar.py` schreibt täglich `clicktt/kalender/*.ics` aus `data.js`. Dateinamen nie ändern,
  sie stecken in den Kalendern der Abonnenten. Vorschau aufs nächste Spiel (Platz, Form, Hinspiel) entsteht aus `clicktt/tables.json`.
- Ergebnisbild für Instagram (`share.js`): Knopf in jedem Bericht und im Mannschaftsfenster unter „Spiele“. Wird im Browser gezeichnet,
  eigene Fotos werden nicht hochgeladen. U19 ohne Einzelnamen.
- Mini-Spiel „Ball hochhalten“ (`game.js`, Streifen `#spiel` über dem Training): Bestwert nur im Browser des Spielers.
- Porträts: freigestellte PNGs (Dateiname = Spielername) mit `python3 scripts/build_portraits.py <Ordner>` aufbereiten.
  Nur mit Einverständnis der Abgebildeten, bei Minderjährigen der Eltern. Ohne Porträt erscheinen die Initialen.
- Mannschaftsbilder II–V: `node scripts/build_team_images.cjs II III IV V` setzt sie aus den Porträts und der Meldung in `data.js` zusammen
  (nach einer neuen Meldung oder neuen Porträts neu erzeugen, PNG nach .webp und -900.webp wandeln). Zuordnung: `PHOTO` in `stats-ui.js`.
- `motion.js`: Ball im Kopfbereich und Einblendungen, bei „Bewegung reduzieren“ abgeschaltet.

## Weitere Bausteine (extras.js / extras.css)
- **Nächstes Heimspiel** (`#heimspiel`): automatisch aus `data.js` (nächstes Heimspiel ohne Ergebnis, Countdown,
  am Spieltag der 1. Mannschaft Livestream-Link zu YouTube – gestreamt wird nur bei der Ersten). Nichts zu pflegen.
- **Galerie** (`#galerie`): Bilder in der Liste `GALLERY` oben in `extras.js` ergänzen (`album` = Saison oder Thema,
  Breite/Höhe angeben, Bild als .webp nach `assets/`). Neue Alben erscheinen automatisch als Reiter.
  Zu jedem Galeriebild gehört eine kleine Fassung `<name>-900.webp` (900 px breit), sonst bleibt die Vorschau leer.
- **Große News** (`#top-news` unter dem Kopfbild): nur für besondere Meldungen, auf Zuruf von Iven austauschen. Nach `data-bis` blendet sie sich selbst aus.
- **Turniervorschau** (`#lem-2027`, Klasse `event-news`): Ankündigung mit Porträts, Paarungen, Termin und Ort. Jede `<section data-bis="JJJJ-MM-TT">` blendet sich nach diesem Tag selbst aus.
- **App**: `manifest.webmanifest` und `assets/app-*.png` (Symbol auf dem Startbildschirm), Anleitung über „Als App nutzen“ im Fuß.
- **Probetraining** (`#probetraining`): öffnet eine vorausgefüllte E-Mail an Matthias, speichert keine Daten.
- **Impressum**: `<template id="impressum-template">` in `index.html`.
- **Teilen-Vorschau**: `assets/og-image.jpg` (1200×630) und `og:`-Tags im `<head>`.
