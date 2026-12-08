# -*- coding: utf-8 -*-
"""
Gambar peta sebaran kelapa sawit Kabupaten Lamandau tanpa QGIS (Python + geopandas).

Contoh:
  python render_peta_lamandau.py --admin gadm41_IDN_3.json --sawit tiles/*.tif \
      --tahun 2024 --sumber-sawit "Descals dkk. (Zenodo), oil palm extent 2024" \
      --sumber-admin "GADM 4.1" --out hasil

--sawit menerima satu file vektor (.shp/.gpkg/.geojson) ATAU satu/lebih raster (.tif).
Untuk raster, piksel bernilai --nilai-sawit (default: semua nilai > 0) dianggap sawit.

Hasil: PNG (300 dpi), PDF, CSV luas sawit per kecamatan, dan GeoPackage batas
kabupaten/kecamatan Lamandau.
"""

import argparse
import datetime
import glob
import math
import os

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import matplotlib.patches as mpatches  # noqa: E402
import matplotlib.patheffects  # noqa: E402,F401
import matplotlib.ticker  # noqa: E402,F401
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import rasterio  # noqa: E402
import rasterio.crs  # noqa: E402
import rasterio.features  # noqa: E402
import rasterio.mask  # noqa: E402
from shapely.geometry import box, mapping  # noqa: E402

UTM = "EPSG:32749"
KANDIDAT_KAB = ["WADMKK", "KABUPATEN", "KAB_KOTA", "NAMA_KAB", "NAMAKAB", "KABKOT",
                "NAME_2", "ADM2_EN", "ADM2_ID", "ADM2_NAME", "KAB", "shapeName"]
KANDIDAT_KEC = ["WADMKC", "KECAMATAN", "NAMA_KEC", "NAMAKEC", "KEC", "NAME_3",
                "ADM3_EN", "ADM3_ID", "ADM3_NAME", "NAMOBJ", "shapeName"]
WARNA_SAWIT = "#2e7d32"


def angka(x, d=0):
    s = ("{:,.%df}" % d).format(x)
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def nilai_bulat(x):
    e = 10 ** math.floor(math.log10(x))
    for m in (1, 2, 2.5, 5, 10):
        if x <= m * e:
            return m * e
    return 10 * e


def cari_kolom(df, kandidat):
    lower = {c.lower(): c for c in df.columns}
    return [lower[k.lower()] for k in kandidat if k.lower() in lower]


# ---------------------------------------------------------------------------
# Administrasi
# ---------------------------------------------------------------------------

def siapkan_admin(path, nama):
    admin = gpd.read_file(path)
    if admin.crs is None:
        admin = admin.set_crs("EPSG:4326")
    admin = admin[admin.geometry.notna()].copy()
    admin["geometry"] = admin.geometry.make_valid()

    pilih = None
    for kol in cari_kolom(admin, KANDIDAT_KAB):
        m = admin[kol].astype(str).str.contains(nama, case=False, na=False)
        if m.any():
            pilih, kol_kab = m, kol
            break
    if pilih is None:
        teks = [c for c in admin.columns if admin[c].dtype == object and c != "geometry"]
        pilih = np.zeros(len(admin), bool)
        for c in teks:
            pilih |= admin[c].astype(str).str.contains(nama, case=False, na=False).values
        kol_kab = None
    lmd = admin[pilih].copy()
    if lmd.empty:
        raise SystemExit("Tidak ada wilayah bernama %r di %s" % (nama, path))

    kol_kec = None
    for kol in cari_kolom(lmd, KANDIDAT_KEC):
        if kol != kol_kab and lmd[kol].nunique() > 1:
            kol_kec = kol
            break

    lmd_utm = lmd.to_crs(UTM)
    kab = gpd.GeoDataFrame({"nama": [nama]}, geometry=[lmd_utm.union_all()], crs=UTM)
    if kol_kec:
        kec = lmd_utm.dissolve(by=kol_kec).reset_index()[[kol_kec, "geometry"]]
        kec = kec.rename(columns={kol_kec: "kecamatan"})
    else:
        kec = kab.rename(columns={"nama": "kecamatan"})

    # Wilayah sekitar untuk latar
    bb = kab.to_crs(admin.crs).total_bounds
    pad = max(bb[2] - bb[0], bb[3] - bb[1]) * 0.15
    sekitar = admin.cx[bb[0] - pad:bb[2] + pad, bb[1] - pad:bb[3] + pad]
    if kol_kab:
        sekitar = sekitar.dissolve(by=kol_kab).reset_index()
    return kab, kec, sekitar.to_crs(UTM), kol_kab, kol_kec


# ---------------------------------------------------------------------------
# Sawit
# ---------------------------------------------------------------------------

def sawit_vektor(path, kab, kec):
    meta = gpd.read_file(path, rows=1)
    crs = meta.crs or "EPSG:4326"
    bbox = tuple(kab.to_crs(crs).total_bounds)
    s = gpd.read_file(path, bbox=bbox)
    if s.crs is None:
        s = s.set_crs(crs)
    s = s[s.geometry.notna()].to_crs(UTM)
    s["geometry"] = s.geometry.make_valid()
    s = gpd.clip(s, kab)
    satu = s.union_all()
    luas = {r.kecamatan: r.geometry.intersection(satu).area / 1e4 for r in kec.itertuples()}
    return {"jenis": "vektor", "gdf": s}, luas


def sawit_raster(paths, kab, kec, nilai):
    luas = {k: 0.0 for k in kec["kecamatan"]}
    potongan = []
    for p in paths:
        with rasterio.open(p) as src:
            crs = src.crs or rasterio.crs.CRS.from_epsg(4326)
            kab_r = kab.to_crs(crs)
            if not box(*src.bounds).intersects(kab_r.geometry.iloc[0]):
                continue
            geom = [mapping(kab_r.geometry.iloc[0])]
            data, tr = rasterio.mask.mask(src, geom, crop=True, filled=True, nodata=0, indexes=1)
            mask = np.isin(data, nilai) if nilai else (data > 0)
            if src.nodata is not None and not nilai:
                mask &= data != src.nodata
            if not mask.any():
                continue
            # Luas piksel
            if crs.is_geographic:
                rows = np.arange(mask.shape[0])
                lat = tr.f + (rows + 0.5) * tr.e
                px = abs(tr.a) * 111320.0 * np.cos(np.radians(lat))
                py = abs(tr.e) * 110574.0
                area_row = (px * py)[:, None]  # m2 per piksel per baris
            else:
                area_row = np.full((mask.shape[0], 1), abs(tr.a * tr.e))
            kec_r = kec.to_crs(crs).reset_index(drop=True)
            zona = rasterio.features.rasterize(
                [(g, i + 1) for i, g in enumerate(kec_r.geometry)],
                out_shape=mask.shape, transform=tr, fill=0, dtype="int32")
            luas_pix = np.where(mask, area_row, 0.0)
            for i, nm in enumerate(kec_r["kecamatan"]):
                luas[nm] += luas_pix[zona == i + 1].sum() / 1e4
            potongan.append((mask, tr, crs))
    if not potongan:
        raise SystemExit("Tidak ada piksel sawit di dalam wilayah. Periksa file raster / --nilai-sawit.")
    return {"jenis": "raster", "potongan": potongan}, luas


# ---------------------------------------------------------------------------
# Gambar
# ---------------------------------------------------------------------------

def gambar(kab, kec, sekitar, sawit, luas, a, out_png, out_pdf):
    to = "EPSG:4326"
    kab4, kec4, sek4 = kab.to_crs(to), kec.to_crs(to), sekitar.to_crs(to)
    x0, y0, x1, y1 = kab4.total_bounds
    pad = max(x1 - x0, y1 - y0) * 0.05
    x0, x1, y0, y1 = x0 - pad, x1 + pad, y0 - pad, y1 + pad

    fig = plt.figure(figsize=(11.69, 8.27))  # A4 lanskap
    ax = fig.add_axes([0.05, 0.07, 0.62, 0.88])
    ax.set_facecolor("#f4f4f2")
    sek4.plot(ax=ax, color="#eeeee8", edgecolor="#b4b4b4", linewidth=0.4)
    kab4.plot(ax=ax, color="white", edgecolor="none")

    if sawit["jenis"] == "vektor":
        sawit["gdf"].to_crs(to).plot(ax=ax, color=WARNA_SAWIT, edgecolor="none")
    else:
        for mask, tr, crs in sawit["potongan"]:
            if str(crs).upper() not in ("EPSG:4326", "OGC:CRS84"):
                from rasterio.warp import reproject, calculate_default_transform, Resampling
                h, w = mask.shape
                bounds = rasterio.transform.array_bounds(h, w, tr)
                t2, w2, h2 = calculate_default_transform(crs, to, w, h, *bounds)
                dst = np.zeros((h2, w2), np.uint8)
                reproject(mask.astype(np.uint8), dst, src_transform=tr, src_crs=crs,
                          dst_transform=t2, dst_crs=to, resampling=Resampling.nearest)
                mask, tr = dst.astype(bool), t2
            h, w = mask.shape
            ext = (tr.c, tr.c + w * tr.a, tr.f + h * tr.e, tr.f)
            rgba = np.zeros((h, w, 4), np.float32)
            rgba[mask] = matplotlib.colors.to_rgba(WARNA_SAWIT)
            ax.imshow(rgba, extent=ext, interpolation="nearest", zorder=3)

    kec4.boundary.plot(ax=ax, color="#6e6e6e", linewidth=0.6, linestyle="--", zorder=4)
    kab4.boundary.plot(ax=ax, color="#141414", linewidth=1.4, zorder=5)
    if kec4["kecamatan"].nunique() > 1:
        for r in kec4.itertuples():
            p = r.geometry.representative_point()
            ax.text(p.x, p.y, str(r.kecamatan), fontsize=7, ha="center", va="center", zorder=6,
                    path_effects=[matplotlib.patheffects.withStroke(linewidth=2, foreground="white")])

    ax.set_xlabel("")
    ax.set_ylabel("")
    ax.set_xlim(x0, x1)
    ax.set_ylim(y0, y1)
    ax.set_aspect(1 / math.cos(math.radians((y0 + y1) / 2)))
    ax.tick_params(labelsize=7, direction="in", top=True, right=True)
    ax.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(
        lambda v, _: "%.2f° BT" % v))
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(
        lambda v, _: "%.2f° %s" % (abs(v), "LS" if v < 0 else "LU")))
    for lbl in ax.get_yticklabels():
        lbl.set_rotation(90)
        lbl.set_va("center")
    ax.grid(color="#999999", linewidth=0.3, alpha=0.6)

    # Skala batang (pojok kiri bawah)
    km_per_deg = 111.32 * math.cos(math.radians((y0 + y1) / 2))
    seg = nilai_bulat((x1 - x0) * km_per_deg / 4 / 4)
    sx, sy = x0 + (x1 - x0) * 0.04, y0 + (y1 - y0) * 0.035
    hgt = (y1 - y0) * 0.008
    ax.add_patch(mpatches.Rectangle((sx - (x1 - x0) * 0.02, sy - hgt * 1.5), 4 * seg / km_per_deg + (x1 - x0) * 0.07,
                                    hgt * 5.2, facecolor="white", edgecolor="none", alpha=0.85, zorder=6.5))
    for i in range(4):
        ax.add_patch(mpatches.Rectangle((sx + i * seg / km_per_deg, sy), seg / km_per_deg, hgt,
                                        facecolor="black" if i % 2 == 0 else "white",
                                        edgecolor="black", linewidth=0.6, zorder=7))
        ax.text(sx + i * seg / km_per_deg, sy + hgt * 1.8, angka(i * seg, 0 if seg >= 1 else 1),
                fontsize=6.5, ha="center", zorder=7)
    ax.text(sx + 4 * seg / km_per_deg, sy + hgt * 1.8, "%s km" % angka(4 * seg, 0 if seg >= 1 else 1),
            fontsize=6.5, ha="center", zorder=7)

    # Panel kanan
    pn = fig.add_axes([0.70, 0.04, 0.28, 0.92])
    pn.set_xlim(0, 1)
    pn.set_ylim(0, 1)
    pn.set_xticks([])
    pn.set_yticks([])
    for s in pn.spines.values():
        s.set_linewidth(1)
    pn.text(0.5, 0.975, "PETA SEBARAN KELAPA SAWIT\nKABUPATEN LAMANDAU", ha="center", va="top",
            fontsize=12, fontweight="bold")
    pn.text(0.5, 0.895, "Provinsi Kalimantan Tengah - Tahun %s" % a.tahun, ha="center", va="top", fontsize=8.5)

    # Panah utara
    pn.annotate("", xy=(0.5, 0.82), xytext=(0.5, 0.765),
                arrowprops=dict(facecolor="black", width=3, headwidth=10, headlength=10))
    pn.text(0.5, 0.825, "U", ha="center", va="bottom", fontsize=10, fontweight="bold")

    # Legenda
    pn.text(0.06, 0.73, "Legenda", fontsize=9, fontweight="bold", va="top")
    items = [(mpatches.Patch(facecolor=WARNA_SAWIT), "Kelapa sawit %s" % a.tahun),
             (mpatches.Patch(facecolor="white", edgecolor="#141414", linewidth=1.4), "Batas kabupaten"),
             (mpatches.Patch(facecolor="white", edgecolor="#6e6e6e", linestyle="--"), "Batas kecamatan"),
             (mpatches.Patch(facecolor="#eeeee8", edgecolor="#b4b4b4"), "Kabupaten sekitar")]
    pn.legend([i[0] for i in items], [i[1] for i in items], loc="upper left",
              bbox_to_anchor=(0.04, 0.705), frameon=False, fontsize=7.5)

    total = sum(luas.values())
    luas_kab = kab.geometry.area.sum() / 1e4
    baris = ["Luas kabupaten : %s ha" % angka(luas_kab),
             "Luas sawit         : %s ha (%s%%)" % (angka(total), angka(100 * total / luas_kab, 1))]
    if len(luas) > 1:
        baris += ["", "Luas sawit per kecamatan (ha):"]
        for k, v in sorted(luas.items(), key=lambda kv: -kv[1]):
            baris.append("  %s: %s" % (k, angka(v)))
    pn.text(0.06, 0.53, "\n".join(baris), fontsize=7.3, va="top", linespacing=1.45)

    info = ["Proyeksi tampilan: Geografis (WGS 84)",
            "Luas dihitung pada UTM Zona 49S",
            "Sumber sawit: " + a.sumber_sawit,
            "Batas administrasi: " + a.sumber_admin,
            "Dibuat: " + datetime.date.today().strftime("%d-%m-%Y")]
    pn.text(0.06, 0.02, "\n".join(info), fontsize=6.3, va="bottom", linespacing=1.4, wrap=True)

    fig.savefig(out_png, dpi=300)
    fig.savefig(out_pdf)
    plt.close(fig)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--admin", required=True)
    ap.add_argument("--sawit", required=True, nargs="+")
    ap.add_argument("--kabupaten", default="Lamandau")
    ap.add_argument("--nilai-sawit", type=float, nargs="*", default=None)
    ap.add_argument("--tahun", default="2026")
    ap.add_argument("--sumber-sawit", default="-")
    ap.add_argument("--sumber-admin", default="-")
    ap.add_argument("--out", default="hasil_peta_lamandau")
    a = ap.parse_args()

    os.makedirs(a.out, exist_ok=True)
    kab, kec, sekitar, kol_kab, kol_kec = siapkan_admin(a.admin, a.kabupaten)
    print("Kolom kabupaten: %s | kolom kecamatan: %s | %d kecamatan" % (kol_kab, kol_kec, len(kec)))

    paths = sorted(p for s in a.sawit for p in (glob.glob(s) or [s]))
    if all(os.path.splitext(p)[1].lower() in (".tif", ".tiff", ".vrt", ".img") for p in paths):
        sawit, luas = sawit_raster(paths, kab, kec, a.nilai_sawit)
    else:
        sawit, luas = sawit_vektor(paths[0], kab, kec)

    tahun = a.tahun
    png = os.path.join(a.out, "peta_sawit_lamandau_%s.png" % tahun)
    pdf = os.path.join(a.out, "peta_sawit_lamandau_%s.pdf" % tahun)
    gambar(kab, kec, sekitar, sawit, luas, a, png, pdf)

    df = pd.DataFrame(sorted(luas.items()), columns=["Kecamatan", "Luas sawit (ha)"])
    df.loc[len(df)] = ["TOTAL", df["Luas sawit (ha)"].sum()]
    df["Luas sawit (ha)"] = df["Luas sawit (ha)"].round(2)
    df.to_csv(os.path.join(a.out, "luas_sawit_per_kecamatan_%s.csv" % tahun), sep=";", decimal=",",
              index=False, encoding="utf-8-sig")
    gpkg = os.path.join(a.out, "batas_lamandau.gpkg")
    kab.to_file(gpkg, layer="kabupaten", driver="GPKG")
    kec.to_file(gpkg, layer="kecamatan", driver="GPKG")
    print("Total sawit: %s ha" % angka(sum(luas.values())))
    print("Hasil:", png, pdf, sep="\n  ")


if __name__ == "__main__":
    main()
