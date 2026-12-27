# Selumea

[Website](https://feierabendgespraeche.github.io/selumea/) · [Vorschau](https://feierabendgespraeche.github.io/selumea/app/)

Einkaufsberater als Web-App. Du beschreibst in eigenen Worten, was du brauchst oder vorhast. Selumea versteht den Zusammenhang, macht daraus eine Checkliste oder sucht echte Angebote und vergleicht sie nach Endpreis, Ankunft und CO₂.

## Was die App kann

- **Beschreiben statt Stichwort:** „Eine Liegemöglichkeit, die ich aufspannen kann“ führt zur Hängematte.
- **Checklisten:** „Ich gehe wandern und habe schon Schuhe“ ergibt eine Liste. Im Gespräch hakst du ab, was du schon hast.
- **Angebote:** Websuche in drei Gruppen: Händler ums Eck, Amazon und Onlineshops, AliExpress und Fernost. Filter nach Herkunft, Preis, Marke, Eigenschaften und Bewertung.
- **Marken:** Marken auswählen oder eintippen, dann zählen nur deren Produkte. „Etwas von Bosch“ führt zu einer Auswahl.
- **Rat:** Regler zwischen ökonomisch und ökologisch, dazu der Wert eines früheren Tages und eines Händlers vor Ort. Die App zeigt auch, ab welchem Preisunterschied der Rat kippt.
- **Lieferort weltweit:** Orte aus aller Welt, Postleitzahlen für Österreich und Deutschland.
- **Abgaben:** Zollpauschale und Bearbeitungsgebühr der EU, Paketsteuer in Österreich (Stand Dezember 2026).

## Dateien

| Ordner | Inhalt |
|---|---|
| `docs/app/` | Die App: `index.html`, Aufträge an Claude (`prompts.js`), Ortsliste, Fotos |
| `docs/` | Landingpage, Impressum, Datenschutz. GitHub Pages zeigt diesen Ordner |
| `server/` | Server für Cloudflare Workers: googelt, öffnet die Shopseiten, prüft Preis, Bild und Verfügbarkeit |
| `tests/` | Tests für Server und App |
| `werkzeuge/` | Skripte für Ortsliste und Fotos |
| `artifact.json` | Berechtigungen der Fassung auf claude.ai |

## Zwei Fassungen

| | auf claude.ai | mit eigenem Server |
|---|---|---|
| Versteht Beschreibungen, Checklisten | ja | ja |
| Preis von der Shopseite | nein, nur aus Suchtreffern | ja |
| Bild von der Shopseite | nein | ja |
| Tote Links | möglich | werden aussortiert |
| Listen auf mehreren Geräten | ja | noch nicht |
| Kosten | über das Claude-Abo | Serper und Claude API |

## Server in Betrieb nehmen

1. Konto bei [Cloudflare](https://dash.cloudflare.com/sign-up) anlegen.
2. Dort unter Workers & Pages dieses Repository verbinden. Ab dann geht jede Änderung automatisch online.
3. Schlüssel bei [Serper](https://serper.dev) und in der [Claude Console](https://platform.claude.com) holen und beim Worker als Secrets eintragen: `SERPER_API_KEY` und `ANTHROPIC_API_KEY`. In der Claude Console ein Ausgabenlimit setzen.

Schlüssel gehören nie in dieses Repository, es ist öffentlich. Zum Testen am eigenen Computer stehen sie in `.dev.vars`, diese Datei wird nicht hochgeladen.

```
npm install
npm start
```

## Testen

```
npm test
pip install playwright && playwright install chromium
python3 tests/test_app.py
```

## Grenzen

- Die 18 Beispielprodukte samt Preisen und Lieferzeiten sind erfunden, ihre Fotos sind Symbolbilder.
- Auch die CO₂-Werte sind gerundete Annahmen.
- Shops, die automatische Abrufe sperren, fehlen in der geprüften Suche. Amazon wird nur verlinkt. Preise und Bilder von dort brauchen den offiziellen Zugang (Creators API).
- Bestellen und Bezahlen gibt es in der App noch nicht.
- Feiertage sind nur für Österreich und Deutschland hinterlegt.

## Ortsdaten

`orte.csv` beruht auf [GeoNames](https://www.geonames.org), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), bezogen über [all-the-cities](https://www.npmjs.com/package/all-the-cities) und [postal-codes-json-xml-csv](https://github.com/zauberware/postal-codes-json-xml-csv). Die Daten wurden gekürzt, gerundet und um die Entfernung zur nächsten Stadt ergänzt.

## Fotos

Die Beispielfotos stammen von Wikimedia Commons. Fotografen und Lizenzen stehen in `docs/app/bilder/quellen.json` und in der App unter „So wird gerechnet“.
