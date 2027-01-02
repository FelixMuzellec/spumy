#!/usr/bin/env python3
"""Audit des photos d'interface (phase 12, P12-P02 ; T-PERF-06, T-PERF-07, PF-43) : mesures de chaque photo, par programme.

Usage : python3 scripts/audit-photos.py [--verifier]
Pour chaque photo du catalogue (data/photos/catalogue.json), lue dans son plus grand fichier publié (assets/photos/<id>-1600.webp) :
  - définition servie : largeur et hauteur du plus grand fichier (PT9-16 : au moins deux fois la largeur affichée) ;
  - netteté : variance du laplacien de la luminance, l'image réduite à 720 px de large (même échelle pour toutes) ;
  - empreinte visuelle (dHash de 64 bits, image réduite à 9 × 8 en luminance) : deux photos à 10 bits ou moins l'une de
    l'autre sont presque identiques (Krawetz, « Kind of Like That », 2013 : 10 bits ou moins = très probablement la même image) ;
  - écart de luminance moyenne et de contraste (écart type), pour nommer une image sombre ou terne.
Écrit data/photos/audit-pixels.json. --verifier : recalcule et échoue si le fichier écrit ne correspond plus aux images.
Les décisions (faible, répétitive, générique) sont prises par tests/photos-v3.mjs, qui lit ces mesures et le choix des photos
(src/design/ds/ambiance.js) ; le rapport est docs/design/PHOTOS-AUDIT.md (node scripts/audit-photos.mjs).
"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAT = os.path.join(ROOT, "data/photos/catalogue.json")
PH = os.path.join(ROOT, "assets/photos")
OUT = os.path.join(ROOT, "data/photos/audit-pixels.json")


def dhash(im):
    g = np.asarray(im.convert("L").resize((9, 8), Image.LANCZOS), dtype=np.int16)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    return "".join("1" if b else "0" for b in bits)


def nettete(im):
    g = im.convert("L")
    g = g.resize((720, round(g.height * 720 / g.width)), Image.LANCZOS)
    x = np.asarray(g, dtype=np.float64)
    lap = -4 * x[1:-1, 1:-1] + x[:-2, 1:-1] + x[2:, 1:-1] + x[1:-1, :-2] + x[1:-1, 2:]
    return round(float(lap.var()), 1)


def mesurer():
    cat = json.load(open(CAT, encoding="utf-8"))
    res = {}
    for p in cat["photos"]:
        f = os.path.join(PH, f"{p['id']}-1600.webp")
        im = Image.open(f).convert("RGB")
        l = np.asarray(im.convert("L"), dtype=np.float64)
        res[p["id"]] = {"fichier": f"assets/photos/{p['id']}-1600.webp", "w": im.width, "h": im.height, "nettete": nettete(im),
                        "dhash": dhash(im), "luminance": round(float(l.mean()), 1), "contraste": round(float(l.std()), 1)}
    return {"description": "Mesures des photos d'interface (P12-P02), par scripts/audit-photos.py ; décisions dans tests/photos-v3.mjs.",
            "photos": dict(sorted(res.items()))}


def main():
    m = mesurer()
    if "--verifier" in sys.argv:
        vieux = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else None
        # Tolérance aux versions de Pillow et de libwebp (la CI épingle celles de la marque) : dimensions exactes, mesures à 2 % près,
        # empreinte à 2 bits près ; une image changée dépasse ces écarts.
        def proche(a, b):
            return a["fichier"] == b["fichier"] and a["w"] == b["w"] and a["h"] == b["h"] and abs(a["nettete"] - b["nettete"]) <= 0.02 * max(b["nettete"], 1) \
                and abs(a["luminance"] - b["luminance"]) <= 1 and abs(a["contraste"] - b["contraste"]) <= 1 and sum(x != y for x, y in zip(a["dhash"], b["dhash"])) <= 2
        if not vieux or set(vieux["photos"]) != set(m["photos"]) or not all(proche(m["photos"][k], vieux["photos"][k]) for k in m["photos"]):
            sys.exit("[audit-photos] data/photos/audit-pixels.json ne correspond plus aux images : python3 scripts/audit-photos.py")
        print(f"[audit-photos] {len(m['photos'])} photos mesurées, fichier à jour")
        return
    with open(OUT, "w", encoding="utf-8") as o:
        json.dump(m, o, ensure_ascii=False, indent=2)
        o.write("\n")
    print(f"[audit-photos] {len(m['photos'])} photos mesurées : {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
