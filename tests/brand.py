#!/usr/bin/env python3
"""Test de la zone protégée du logo BRAND (poisson et aplat orange), § 6.1.1 et § 6.2.1.

1. Le médaillon en taille native est identique, pixel pour pixel, à la source dans la zone protégée.
2. Chaque export redimensionné garde l'orange de l'aplat (#C76A31, ±2 par canal) et la silhouette du
   poisson (recouvrement des pixels sombres ≥ 97 % avec la source réduite de la même façon).
3. Aucun export ne recolore la zone protégée (pas de pixel crème là où la source est sombre).
4. Les exports V2 restent listés : la variante sombre V2 est signalée comme non conforme (défaut A01).
Usage : python3 tests/brand.py   (Pillow et NumPy requis)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import importlib.util  # noqa: E402

spec = importlib.util.spec_from_file_location("logos_v3", ROOT / "scripts/logos-v3.py")
L = importlib.util.module_from_spec(spec); spec.loader.exec_module(L)

ok = fail = 0
def t(name, cond, info=""):
    global ok, fail
    if cond: ok += 1
    else:
        fail += 1; print(f"   ÉCHEC · {name}" + (f" — {info}" if info else ""))

src = np.asarray(Image.open(L.SRC).convert("RGB")).astype(int)
x0, y0 = int(round(L.CX - L.MEDAL_R)), int(round(L.CY - L.MEDAL_R))
size = 2 * L.MEDAL_R
win = src[y0:y0 + size, x0:x0 + size]
yy, xx = np.mgrid[0:size, 0:size]
d = np.hypot(xx + 0.5 - (L.CX - x0), yy + 0.5 - (L.CY - y0))
protected = (d <= L.PROTECTED_R) & ((yy + y0) < L.WORD_TOP)

# Géométrie : la zone protégée contient toute l'encre du symbole.
bg = np.array([233, 226, 210]); ink = (np.abs(win - bg).max(axis=2) > 28) & ((yy + y0) < L.WORD_TOP)
t("géométrie : toute l'encre du symbole est dans la zone protégée", not (ink & ~protected).any(), str(int((ink & ~protected).sum())))

# 1. Taille native : identité stricte.
med = np.asarray(Image.open(L.OUT / "spumy-medaillon-744.png").convert("RGBA")).astype(int)
t("médaillon natif : 744 × 744", med.shape[:2] == (size, size))
t("médaillon natif : zone protégée identique à la source, pixel pour pixel", np.array_equal(med[..., :3][protected], win[protected]))
t("médaillon natif : zone protégée entièrement opaque", (med[..., 3][protected] == 255).all())

# Mesure de l'orange sur la source (aplat) et sur les exports.
def orange_of(rgb):
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    m = (R > 150) & (R - B > 90) & (G > 70) & (G < 150)
    px = rgb[m]; med_ = np.median(px, axis=0)
    core = px[np.abs(px - med_).max(axis=1) <= 12]
    return core.mean(axis=0).round().astype(int), int(m.sum())

o_src, _ = orange_of(win)
t("source : orange de l'aplat = #C76A31", tuple(o_src) == (0xC7, 0x6A, 0x31), "#%02X%02X%02X" % tuple(o_src))

# 2 et 3. Exports réduits.
for s in (512, 256, 128, 64):
    e = np.asarray(Image.open(L.OUT / f"spumy-medaillon-{s}.png").convert("RGBA")).astype(int)
    ref = np.asarray(Image.fromarray(win.astype(np.uint8)).resize((s, s), Image.LANCZOS)).astype(int)
    k = s / size
    ys, xs = np.mgrid[0:s, 0:s]
    dd = np.hypot(xs + 0.5 - (L.CX - x0) * k, ys + 0.5 - (L.CY - y0) * k)
    inner = (dd <= L.DISC_R * k * 0.9)
    o, n = orange_of(e[..., :3][inner])
    t(f"export {s} : orange de l'aplat conservé (±2)", n > 0 and np.abs(o - o_src).max() <= 2, "#%02X%02X%02X" % tuple(o))
    prot = (dd <= (L.PROTECTED_R - 4) * k) & ((ys / k + y0) < L.WORD_TOP - 8)
    dark_ref = ref[..., :3].mean(axis=2) < 110; dark_e = e[..., :3].mean(axis=2) < 110
    inter = (dark_ref & dark_e & prot).sum(); union = ((dark_ref | dark_e) & prot).sum()
    t(f"export {s} : silhouette du poisson conservée (≥ 97 %)", union == 0 or inter / union >= 0.97, f"{inter / max(union, 1):.3f}")
    recolor = (dark_ref & prot & (e[..., :3].mean(axis=2) > 180)).sum()
    t(f"export {s} : aucun pixel sombre du poisson devenu clair", recolor == 0, str(int(recolor)))

# Icônes : le médaillon y est entier (proportionnel) et l'orange intact.
for name in ("icon-512.png", "icon-192.png", "icon-maskable-512.png", "apple-touch-icon-180.png"):
    e = np.asarray(Image.open(L.OUT / name).convert("RGB")).astype(int)
    o, n = orange_of(e)
    t(f"{name} : orange de l'aplat conservé (±3)", n > 0 and np.abs(o - o_src).max() <= 3, "#%02X%02X%02X" % tuple(o))

# Icônes de l'application (Félix, 11 déc. 2026, 10 h 24 : « symbole sur marine », critère 11 de la phase 10) : le symbole
# sans anneau crème sur un fond plein #172B3A ; poisson et disque identiques au symbole réduit (orange ±2).
NAVY = np.array([0x17, 0x2B, 0x3A])
def icone_conforme(e, size, part):
    """Liste des défauts d'une icône (RGB, entiers) au regard de la décision du 11 déc."""
    d_ = []
    yy_, xx_ = np.mgrid[0:size, 0:size]
    r_ = np.hypot(xx_ + 0.5 - size / 2, yy_ + 0.5 - size / 2)
    ink_r = part * size / 2
    fond = r_ > ink_r + max(2, size * 0.01)
    if not (np.abs(e[fond] - NAVY).max(axis=1) <= 3).all(): d_.append("fond hors du symbole différent de #172B3A (anneau ou fond crème)")
    if (e[fond].mean(axis=1) > 120).any(): d_.append("pixel clair autour du symbole (anneau crème)")
    sym_ = Image.open(L.OUT / "spumy-symbole-744.png").convert("RGBA")
    m_ = int(round(size * part / (L.INK_R / L.MEDAL_R)))
    ref_ = Image.new("RGBA", (size, size), (23, 43, 58, 255)); ref_.alpha_composite(sym_.resize((m_, m_), Image.LANCZOS), ((size - m_) // 2, (size - m_) // 2))
    ref_ = np.asarray(ref_.convert("RGB")).astype(int)
    if np.abs(ref_ - e).max() > 2: d_.append(f"poisson ou disque différent du symbole réduit (écart {int(np.abs(ref_ - e).max())})")
    o_, n_ = orange_of(e)
    if not (n_ > 0 and np.abs(o_ - o_src).max() <= 2): d_.append("orange de l'aplat changé")
    return d_
for name, size, part in (("icon-512.png", 512, 0.84), ("icon-192.png", 192, 0.84), ("icon-maskable-512.png", 512, 0.78), ("apple-touch-icon-180.png", 180, 0.84), ("favicon-32.png", 32, 0.90)):
    im = Image.open(L.OUT / name)
    e = np.asarray(im.convert("RGB")).astype(int)
    t(f"{name} : {size} × {size}, opaque (iOS remplit le transparent en noir)", im.size == (size, size) and im.mode == "RGB")
    if size >= 180:
        dd_ = icone_conforme(e, size, part)
        t(f"{name} : symbole sans anneau crème sur #172B3A, poisson et disque intacts (Félix, 11 déc. 2026)", not dd_, " ; ".join(dd_))
    else:
        t(f"{name} : coins sur #172B3A", all((np.abs(e[y, x] - NAVY) <= 3).all() for y, x in ((0, 0), (0, size - 1), (size - 1, 0), (size - 1, size - 1))))
mk_ = np.asarray(Image.open(L.OUT / "icon-maskable-512.png").convert("RGB")).astype(int); yy_, xx_ = np.mgrid[0:512, 0:512]
rmax_ = np.hypot(xx_ + 0.5 - 256, yy_ + 0.5 - 256)[np.abs(mk_ - NAVY).max(axis=2) > 8].max()
t("icône à masque : encre entière dans la zone sûre d'Android (cercle de 80 %)", rmax_ <= 0.40 * 512, f"{rmax_:.1f} px")
# Contrôle négatif : l'ancienne icône (médaillon sur fond crème, carré de 880 px de la source) est refusée.
old_ = np.asarray(L.square(880).resize((512, 512), Image.LANCZOS)).astype(int)
t("contrôle négatif : l'ancienne icône sur fond crème est refusée", len(icone_conforme(old_, 512, 0.84)) > 0)
mut_ = np.asarray(Image.open(L.OUT / "icon-512.png").convert("RGB")).astype(int).copy()
yy_, xx_ = np.mgrid[0:512, 0:512]; ring_ = np.abs(np.hypot(xx_ + 0.5 - 256, yy_ + 0.5 - 256) - 230) < 4
mut_[ring_] = [233, 226, 210]
t("contrôle négatif : un anneau crème ajouté est refusé", len(icone_conforme(mut_, 512, 0.84)) > 0)

# Logo complet : recadrage et réduction de la source, orange et silhouette conservés.
srcfull = np.asarray(Image.open(L.SRC).convert("RGB").crop(L.LOCKUP_BOX))
for name, w in (("spumy-logo-960.webp", 960), ("spumy-logo-480.png", 480)):
    e = np.asarray(Image.open(L.OUT / name).convert("RGB")).astype(int)
    ref = np.asarray(Image.fromarray(srcfull.astype(np.uint8)).resize((e.shape[1], e.shape[0]), Image.LANCZOS)).astype(int)
    o, n = orange_of(e)
    t(f"{name} : orange de l'aplat conservé (±3)", n > 0 and np.abs(o - o_src).max() <= 3, "#%02X%02X%02X" % tuple(o))
    de, dr = e.mean(axis=2) < 110, ref.mean(axis=2) < 110
    iou = (de & dr).sum() / max((de | dr).sum(), 1)
    t(f"{name} : poisson et mot conservés (≥ 97 %)", iou >= 0.97, f"{iou:.3f}")
    t(f"{name} : largeur {w} px, proportions de la source", e.shape[1] == w and abs(e.shape[0] / e.shape[1] - srcfull.shape[0] / srcfull.shape[1]) < 0.01)

# Contrôle négatif : une recoloration de type V2 (marine → crème hors du disque) est bien détectée.
mut = med[..., :3].copy()
outside_disc = d > L.DISC_R - 2
dark_px = mut.mean(axis=2) < 110
mut[outside_disc & dark_px & protected] = [239, 231, 216]
t("contrôle négatif : une recoloration du poisson est détectée", not np.array_equal(mut[protected], win[protected]) and int((outside_disc & dark_px & protected).sum()) > 0)

# 5. Symbole détouré (prototype V6) : seule l'opacité du fond crème change ; aucune valeur de couleur n'est modifiée.
import importlib.util as _iu
_spec = _iu.spec_from_file_location("logos_sym", ROOT / "scripts/logos-symbole-v6.py"); S = _iu.module_from_spec(_spec); _spec.loader.exec_module(S)
sym = np.asarray(Image.open(L.OUT / "spumy-symbole-744.png").convert("RGBA")).astype(int)
_, (sx0, sy0), back = S.symbol()
src_crop = np.asarray(Image.open(L.SRC).convert("RGB"))[sy0:sy0 + sym.shape[0], sx0:sx0 + sym.shape[1]].astype(int)
t("symbole : couleurs identiques à la source, pixel pour pixel (seule l'opacité change)", np.array_equal(sym[..., :3], src_crop))
syy, sxx = np.mgrid[0:sym.shape[0], 0:sym.shape[1]]
sd = np.hypot(sxx + 0.5 - (L.CX - sx0), syy + 0.5 - (L.CY - sy0))
for k_ in (128, 256):
    t(f"symbole {k_} px en WebP : mêmes pixels que le PNG, transparence comprise", np.array_equal(np.asarray(Image.open(L.OUT / f"spumy-symbole-{k_}.webp").convert("RGBA")), np.asarray(Image.open(L.OUT / f"spumy-symbole-{k_}.png").convert("RGBA"))))
t("symbole : disque orange entièrement opaque (hors bord lissé de 2 px)", (sym[..., 3][sd <= L.DISC_R - 2] == 255).all())
bgc = np.median(np.asarray(Image.open(L.SRC).convert("RGB"))[20:120, 20:120].reshape(-1, 3), axis=0)
far = np.sqrt(((src_crop - bgc) ** 2).sum(-1)) >= S.CREAM_GAP
sprot = (sd <= L.PROTECTED_R) & ((syy + sy0) < L.WORD_TOP - 5)
t("symbole : toute l'encre du poisson (écart au crème ≥ 40) reste opaque", (sym[..., 3][far & sprot] == 255).all())
t("symbole : seul le fond crème relié au bord devient transparent", ((sym[..., 3] < 255) <= (back | ~sprot | ~far)).all())
for s_ in (256, 128):
    e = np.asarray(Image.open(L.OUT / f"spumy-symbole-{s_}.png").convert("RGBA")).astype(int)
    op = e[..., 3] == 255
    o, n = orange_of(e[..., :3] * op[..., None])
    t(f"spumy-symbole-{s_}.png : orange de l'aplat conservé (±2)", n > 0 and np.abs(o - o_src).max() <= 2, "#%02X%02X%02X" % tuple(o))

# 4. Signalement de l'export V2 non conforme (il reste en place jusqu'à son remplacement dans l'application).
v2 = ROOT / "assets/brand/spumy-marque-sombre.png"
t("export V2 sombre toujours présent (remplacement prévu en Phase 10–12, défaut A01)", v2.exists())

# 5. P12-L01 : trois fichiers maîtres conservés (empreintes du manifeste), tailles réellement utilisées dans l'application V3, icônes.
import hashlib, re, json  # noqa: E402
man = (ROOT / "docs/design/BRAND-MANIFEST.md").read_text(encoding="utf8")
for f_, role in (("spumy.jpg", "BRAND"), ("inshore.jpg", "INSHORE"), ("offshore.jpg", "OFFSHORE")):
    h = hashlib.sha256((ROOT / "assets/brand/sources" / f_).read_bytes()).hexdigest()[:16]
    t(f"P12-L01 : fichier maître {role} ({f_}) conservé, empreinte du manifeste", re.search(rf"\| `{re.escape(f_)}` \| \*\*{role}\*\*[^\n]*\| {h} \|", man) is not None, h)
# Chaque logo affiché par l'application V3 : fichier présent et au moins deux fois plus grand que sa taille d'affichage (écrans à haute densité).
usages = []
for jsx in sorted((ROOT / "src/app/v3").glob("*.jsx")):
    for m in re.finditer(r'<img src=\{brandSrc\("([^"]+)"\)\}(?:[^>]*?srcSet=\{`([^`]*)`\})?[^>]*?width="(\d+)"', jsx.read_text(encoding="utf8")):
        fichiers = [m.group(1)] + re.findall(r'brandSrc\("([^"]+)"\)', m.group(2) or "")
        usages.append((jsx.name, int(m.group(3)), fichiers))
t("P12-L01 : logos affichés par l'application V3 relevés (BRAND, INSHORE, OFFSHORE)", len(usages) >= 6 and {"inshore-256.webp", "offshore-256.webp", "spumy-symbole-256.webp"} <= {f for _, _, l in usages for f in l}, str(len(usages)))
# Logo complet (« À propos ») : ses attributs donnent la taille du fichier ; il est affiché à 260 px au plus (.about-logo img, styles du prototype).
apropos = int(re.search(r"\.about-logo img \{ width: min\(100%, (\d+)px\)", (ROOT / "src/prototype-v3/styles.css").read_text(encoding="utf8")).group(1))
for nom_, larg, fichiers in usages:
    complet = fichiers[0].startswith("spumy-logo-")
    larg = apropos if complet else larg
    dims = [Image.open(L.OUT / f).size for f in fichiers if (L.OUT / f).exists()]
    t(f"P12-L01 : {nom_}, logo affiché à {larg} px ({', '.join(fichiers)}) : fichier présent{'' if complet else ', carré'}, au moins {2 * larg} px de large", len(dims) == len(fichiers) and max(w for w, _ in dims) >= 2 * larg and (complet or all(w == h for w, h in dims)), str(dims))
# Icônes : tailles déclarées = tailles réelles (onglet 32 px, iPhone 180, application 192 et 512, masque 512) ; toutes dérivées du symbole sur marine.
page = (ROOT / "bord-v3/index.html").read_text(encoding="utf8")
decl = [(int(a), b) for a, b in re.findall(r'<link rel="icon" type="image/png" sizes="(\d+)x\d+" href="\.\./assets/brand/v3/([^"]+)"', page)]
decl += [(180, b) for b in re.findall(r'<link rel="apple-touch-icon" href="\.\./assets/brand/v3/([^"]+)"', page)]
mf = json.loads((ROOT / "bord-v3/manifest.webmanifest").read_text(encoding="utf8"))
decl += [(int(i["sizes"].split("x")[0]), i["src"].split("/")[-1]) for i in mf["icons"]]
t("P12-L01 : icônes déclarées (onglet, iPhone, application, masque)", {32, 180, 192, 512} <= {n for n, _ in decl}, str(decl))
for n_, f_ in decl:
    t(f"P12-L01 : icône {f_} déclarée à {n_} px : fichier de {n_} × {n_} px", (L.OUT / f_).exists() and Image.open(L.OUT / f_).size == (n_, n_))

print(f"[marque] zone protégée du logo BRAND : {ok}/{ok + fail}")
sys.exit(1 if fail else 0)
