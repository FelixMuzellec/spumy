#!/usr/bin/env python3
"""Photos d'ambiance, phase 10 (T-PERF-07, PT9-16) : tailles 1 200 px et AVIF, dérivées des fichiers publiés.

Usage : python3 scripts/photos-derives.py [--verifier]
Les originaux de Félix ne sont pas dans le dépôt : chaque dérivé part du plus grand fichier publié (<id>-1600.webp),
réduit au filtre de Lanczos, jamais agrandi. Écrit assets/photos/<id>-1200.webp (si l'image dépasse 1 200 px) et
<id>-<taille>.avif pour chaque taille publiée. Chaque dérivé est comparé à la référence (le 1 600 px réduit à la même
taille, sans compression) par l'indice de similarité structurelle (SSIM, luminance, fenêtres de 8 px) : un dérivé sous le
seuil n'est pas écrit, la qualité ne se négocie pas contre le poids ; un AVIF plus lourd que le WebP de même taille n'est
pas gardé (il n'apporte rien). data/photos/derives.json garde, pour chaque fichier,
sa largeur, sa hauteur, son poids et son SSIM ; les pages lisent les largeurs réelles (srcset exact).
Quand les originaux seront fournis, scripts/photos.py produira les mêmes tailles depuis eux (meilleure source).
"""
import io, json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PH = os.path.join(ROOT, "assets/photos")
OUT = os.path.join(ROOT, "data/photos/derives.json")
SEUIL_SSIM = 0.97          # écart non perceptible (à la taille servie) ; vérifié par tests/bord-v3.mjs (T-PERF-07)
WEBP_Q, AVIF_Q = 84, 72    # réglages essayés du plus léger au plus lourd ; le plus léger au-dessus du seuil est gardé


def ssim(a, b):
    """SSIM moyen sur la luminance, fenêtres de 8 × 8 sans recouvrement (Wang et al., 2004, constantes usuelles)."""
    x = np.asarray(a.convert("L"), dtype=np.float64); y = np.asarray(b.convert("L"), dtype=np.float64)
    h, w = (x.shape[0] // 8) * 8, (x.shape[1] // 8) * 8
    x = x[:h, :w].reshape(h // 8, 8, w // 8, 8).swapaxes(1, 2); y = y[:h, :w].reshape(h // 8, 8, w // 8, 8).swapaxes(1, 2)
    mx, my = x.mean(axis=(2, 3)), y.mean(axis=(2, 3))
    vx, vy = x.var(axis=(2, 3)), y.var(axis=(2, 3)); cxy = ((x - mx[..., None, None]) * (y - my[..., None, None])).mean(axis=(2, 3))
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    return float((((2 * mx * my + c1) * (2 * cxy + c2)) / ((mx ** 2 + my ** 2 + c1) * (vx + vy + c2))).mean())


def encoder(im, fmt, qualites):
    """Encode au plus léger des réglages dont le SSIM tient le seuil ; None si aucun ne le tient."""
    for q in qualites:
        buf = io.BytesIO()
        im.save(buf, fmt, quality=q, **({"method": 6} if fmt == "WEBP" else {"speed": 4}))
        s = ssim(im, Image.open(io.BytesIO(buf.getvalue())).convert("RGB"))
        if s >= SEUIL_SSIM:
            return buf.getvalue(), round(s, 4), q
    return None, None, None


def main(verifier=False):
    ids = sorted(f[:-len("-1600.webp")] for f in os.listdir(PH) if f.endswith("-1600.webp"))
    res = {}
    for pid in ids:
        base = Image.open(os.path.join(PH, f"{pid}-1600.webp")).convert("RGB")
        res[pid] = {}
        for taille in (720, 1200, 1600):
            if taille == 1200 and max(base.size) <= 1200:
                continue                                   # jamais agrandie : la taille 1 200 n'existe pas pour cette photo
            ref = base.copy(); ref.thumbnail((taille, taille), Image.LANCZOS)
            sorties = []
            if taille == 1200:
                sorties.append(("webp", "WEBP", (WEBP_Q, 88, 92)))
            sorties.append(("avif", "AVIF", (AVIF_Q, 78, 84, 90)))
            for ext, fmt, qs in sorties:
                chemin = os.path.join(PH, f"{pid}-{taille}.{ext}")
                if verifier:
                    if not os.path.exists(chemin):
                        sys.exit(f"manquant : {chemin}")
                    continue
                data, s, q = encoder(ref, fmt, qs)
                if data is None:
                    print(f"{pid}-{taille}.{ext} : aucun réglage au-dessus du seuil, non écrit"); continue
                with open(chemin, "wb") as fh:
                    fh.write(data)
                res[pid][f"{taille}.{ext}"] = {"w": ref.width, "h": ref.height, "ko": round(len(data) / 1024, 1), "ssim": s, "qualite": q}
            for ext in ("webp",) if taille != 1200 else ():
                f = os.path.join(PH, f"{pid}-{taille}.{ext}")
                if os.path.exists(f):
                    im = Image.open(f)
                    res[pid][f"{taille}.{ext}"] = {"w": im.width, "h": im.height, "ko": round(os.path.getsize(f) / 1024, 1), "ssim": None, "qualite": None}
        # AVIF gardé seulement s'il est plus léger que le WebP de même taille, à qualité tenue ; sinon le WebP sert seul.
        for taille in (720, 1200, 1600):
            a, w = res[pid].get(f"{taille}.avif"), res[pid].get(f"{taille}.webp")
            if a and w and a["ko"] >= w["ko"]:
                del res[pid][f"{taille}.avif"]
                chemin = os.path.join(PH, f"{pid}-{taille}.avif")
                if os.path.exists(chemin): os.remove(chemin)
    if verifier:
        print(f"[photos] {len(ids)} photos : dérivés présents"); return
    doc = {"description": "Dérivés des photos publiées (T-PERF-07) : largeur, hauteur, poids, SSIM face à la référence 1 600 px réduite (seuil écrit d'avance).",
           "seuilSsim": SEUIL_SSIM, "photos": res}
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1, sort_keys=True); fh.write("\n")
    n = sum(1 for p in res.values() for k in p if p[k]["ssim"] is not None)
    print(f"{n} dérivés écrits pour {len(ids)} photos")


if __name__ == "__main__":
    main("--verifier" in sys.argv[1:])
