"""Bereitet freigestellte Porträts (PNG mit transparentem Hintergrund, Dateiname = Spielername) für die Website auf:
  python3 scripts/build_portraits.py <Ordner mit PNGs>
Ergebnis: assets/spieler/<name>.webp (Oberkörper), <name>-kopf.webp (rund in Listen) und liste.js.
Nur Personen aufnehmen, die mit der Veröffentlichung einverstanden sind (bei Minderjährigen: die Eltern)."""
import sys, os, glob, json, unicodedata
from PIL import Image

OUT = "assets/spieler"
def slug(n):
    n = n.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")): n = n.replace(a, b)
    return "".join(c if c.isalnum() else "-" for c in unicodedata.normalize("NFKD", n) if not unicodedata.combining(c))

def main(src):
    os.makedirs(OUT, exist_ok=True)
    names = {}
    if os.path.exists(f"{OUT}/liste.js"):
        s = open(f"{OUT}/liste.js", encoding="utf-8").read(); names = json.loads(s[s.index("{"):s.rindex("}") + 1])
    for f in sorted(glob.glob(os.path.join(src, "*.png"))):
        name = unicodedata.normalize("NFC", os.path.splitext(os.path.basename(f))[0]); k = slug(name)
        i = Image.open(f).convert("RGBA")
        i = i.crop(i.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())   # leeren Rand abschneiden
        body = i.crop((0, 0, i.width, min(i.height, round(i.width * 1.28))))            # Kopf bis Hüfte
        if body.height > 900: body = body.resize((round(body.width * 900 / body.height), 900), Image.LANCZOS)
        body.save(f"{OUT}/{k}.webp", quality=82, method=6)
        # Kopfmitte: Schwerpunkt der deckenden Pixel im obersten Bereich
        top = i.crop((0, 0, i.width, max(1, round(i.width * .4)))).getchannel("A").resize((100, 40))
        px = list(top.tobytes()); total = sum(px) or 1; cx = sum(v * (n % 100) for n, v in enumerate(px)) / total / 100 * i.width
        q = round(i.width * .66); x = round(cx - q / 2); pad = round(q * .06)
        head = Image.new("RGBA", (q, q)); head.paste(i.crop((x, -pad, x + q, q - pad)))
        head.resize((132, 132), Image.LANCZOS).save(f"{OUT}/{k}-kopf.webp", quality=82, method=6)
        names[name] = k
    with open(f"{OUT}/liste.js", "w", encoding="utf-8") as fh:
        fh.write("window.GSC_PORTRAITS = " + json.dumps(dict(sorted(names.items())), ensure_ascii=False, indent=1) + ";\n")
    print(len(names), "Porträts")

main(sys.argv[1])
