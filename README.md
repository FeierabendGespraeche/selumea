# Selumea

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

| Datei | Inhalt |
|---|---|
| `index.html` | Die ganze App: Aussehen, Texte und Programm |
| `orte.csv` | Ortsliste mit Koordinaten |
| `artifact.json` | Berechtigungen, die die App auf claude.ai braucht |
| `tests/test_app.py` | Test mit simulierten Antworten |
| `werkzeuge/orte/` | Skripte, die `orte.csv` erzeugen |

## Starten

Die App läuft als Artifact auf claude.ai. Nur dort stehen Claude, die Websuche und der Speicher für die Listen bereit.

Zum Ansehen am eigenen Computer:

```
python3 -m http.server 8000
```

Danach `http://localhost:8000` öffnen. Dort funktionieren die Beispielprodukte, der Lieferort und die Regler, aber nicht die Suche mit Claude.

## Testen

```
pip install playwright
playwright install chromium
python3 tests/test_app.py
```

## Echte Fotos einsetzen

Fotos in einen Ordner `bilder/` legen und in `index.html` bei `FOTO` eintragen, zum Beispiel `kopf:'bilder/kopf.jpg'`. Nur eigene oder frei lizenzierte Bilder verwenden und die Quelle hier nennen.

## Grenzen

- Die 18 gezeichneten Produkte samt Preisen und Lieferzeiten sind Beispiele.
- Auch die CO₂-Werte sind gerundete Annahmen.
- Preise und Verfügbarkeit aus der Websuche vor dem Kauf auf der Shopseite prüfen.
- Echte Produktfotos kann die App auf claude.ai nicht laden. Claude zeichnet das Produkt stattdessen.
- Feiertage sind nur für Österreich und Deutschland hinterlegt.

## Ortsdaten

`orte.csv` beruht auf [GeoNames](https://www.geonames.org), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), bezogen über [all-the-cities](https://www.npmjs.com/package/all-the-cities) und [postal-codes-json-xml-csv](https://github.com/zauberware/postal-codes-json-xml-csv). Die Daten wurden gekürzt, gerundet und um die Entfernung zur nächsten Stadt ergänzt.
