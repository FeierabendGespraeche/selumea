"""Holt frei lizenzierte Fotos von Wikimedia Commons.

  python3 fotos.py auswahl   sucht Vorschläge und legt Übersichten in auswahl/ ab
  python3 fotos.py holen     lädt die in wahl.json genannten Dateien nach bilder/
"""
import html, io, json, pathlib, re, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageOps

HIER = pathlib.Path(__file__).resolve().parent
WURZEL = HIER.parent.parent
API = "https://commons.wikimedia.org/w/api.php?"
KENNUNG = {"User-Agent": "SelumeaFotos/1.0 (https://github.com/FeierabendGespraeche/selumea)"}
FREI = re.compile(r"^(cc0|public domain|pd|cc by(-sa)? [1-4]\.\d)", re.I)


def laden(url):
    for versuch in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=KENNUNG), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                raise
            time.sleep(int(e.headers.get("Retry-After") or 5 * (versuch + 1)))
    raise RuntimeError("Zu viele Anfragen: " + url)


def api(breite, **p):
    p = {"action": "query", "format": "json", "formatversion": 2, "prop": "imageinfo",
         "iiprop": "url|extmetadata|size|mime", "iiurlwidth": breite, **p}
    for versuch in range(4):
        a = json.loads(laden(API + urllib.parse.urlencode(p)))
        if "query" in a:
            return a["query"].get("pages", [])
        print("Antwort ohne Treffer:", str(a)[:300])
        time.sleep(6)
    return []


def text(x):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", x or "")).split())


def daten(seite):
    i = seite["imageinfo"][0]
    m = {k: text(str(v.get("value", ""))) for k, v in i.get("extmetadata", {}).items()}
    return {"datei": seite["title"], "seite": i["descriptionurl"], "klein": i.get("thumburl"),
            "groesse": [i["width"], i["height"]], "typ": i["mime"], "lizenz": m.get("LicenseShortName", ""),
            "lizenzlink": m.get("LicenseUrl", ""), "urheber": m.get("Artist", "")[:120], "rechte": m.get("Restrictions", "")}


def auswahl():
    ziel = WURZEL / "auswahl"
    ziel.mkdir(exist_ok=True)
    alles = {}
    for ding, fragen in json.loads((HIER / "suche.json").read_text()).items():
        liste, gesehen = [], set()
        for frage in fragen:
            seiten = api(330, generator="search", gsrnamespace=6, gsrlimit=20, gsrsearch=frage + " filetype:bitmap")
            for s in sorted(seiten, key=lambda s: s.get("index", 99)):
                if s["title"] in gesehen or "imageinfo" not in s:
                    continue
                gesehen.add(s["title"])
                d = daten(s)
                if FREI.match(d["lizenz"]) and d["groesse"][0] >= 800 and d["typ"] in ("image/jpeg", "image/png") and d["klein"]:
                    liste.append(d)
            time.sleep(1)
        liste = liste[:20]
        blatt = Image.new("RGB", (5 * 250, max(1, -(-len(liste) // 5)) * 200), "white")
        for n, d in enumerate(liste):
            try:
                b = ImageOps.contain(Image.open(io.BytesIO(laden(d["klein"]))).convert("RGB"), (244, 194))
            except Exception as e:
                print("übersprungen", d["datei"], e)
                continue
            x, y = n % 5 * 250, n // 5 * 200
            blatt.paste(b, (x + 3, y + 3))
            z = ImageDraw.Draw(blatt)
            z.rectangle((x, y, x + 30, y + 18), fill="black")
            z.text((x + 6, y + 3), str(n), fill="white")
            time.sleep(0.3)
        blatt.save(ziel / f"{ding}.jpg", quality=80)
        alles[ding] = liste
        print(ding, len(liste))
    (ziel / "auswahl.json").write_text(json.dumps(alles, ensure_ascii=False, indent=1))


def holen():
    ziel = WURZEL / "docs" / "app" / "bilder"
    ziel.mkdir(exist_ok=True)
    quellen = {}
    for ding, titel in json.loads((HIER / "wahl.json").read_text()).items():
        d = daten(api(1280, titles=titel)[0])
        if not FREI.match(d["lizenz"]):
            raise SystemExit(f"{titel}: Lizenz {d['lizenz']} ist nicht frei")
        b = ImageOps.exif_transpose(Image.open(io.BytesIO(laden(d["klein"])))).convert("RGB")
        b.thumbnail((1000, 1000))
        b.save(ziel / f"{ding}.jpg", quality=82)
        quellen[ding] = {k: d[k] for k in ("datei", "seite", "urheber", "lizenz", "lizenzlink")}
        print(ding, b.size, d["lizenz"])
        time.sleep(1)
    (ziel / "quellen.json").write_text(json.dumps(quellen, ensure_ascii=False, indent=1))


{"auswahl": auswahl, "holen": holen}[sys.argv[1]]()
