# -*- coding: utf-8 -*-
"""
PETA SEBARAN KELAPA SAWIT - KABUPATEN LAMANDAU
================================================

Skrip PyQGIS (QGIS 3.x) yang membuat peta jadi dari:
  1. data sawit (vektor .shp/.gpkg/.geojson ATAU raster .tif), dan
  2. data batas administrasi (kabupaten / kecamatan / desa).

Hasilnya:
  - layer sawit yang sudah dipotong ke Kabupaten Lamandau (.gpkg / .tif)
  - tabel luas sawit per kecamatan (.csv)
  - layout peta A4 siap cetak (.png 300 dpi dan .pdf)
  - layout "Peta Sawit Lamandau" di project QGIS, bisa diedit lebih lanjut

CARA PAKAI
----------
1. Buka QGIS -> menu Plugins -> Python Console.
2. Di Python Console klik ikon "Show Editor", lalu "Open Script..." dan pilih file ini.
3. (Opsional) isi PATH_SAWIT dan PATH_ADMIN di bawah. Kalau dibiarkan kosong,
   QGIS akan memunculkan jendela untuk memilih file.
4. Klik tombol "Run Script" (segitiga hijau).
"""

import os
import csv
import datetime

from qgis.core import (
    Qgis,
    QgsProject,
    QgsVectorLayer,
    QgsRasterLayer,
    QgsMapLayer,
    QgsCoordinateReferenceSystem,
    QgsCoordinateTransform,
    QgsFeatureRequest,
    QgsGeometry,
    QgsExpression,
    QgsProcessingContext,
    QgsProcessingFeedback,
    QgsFillSymbol,
    QgsSymbol,
    QgsRendererCategory,
    QgsCategorizedSymbolRenderer,
    QgsSingleSymbolRenderer,
    QgsPalettedRasterRenderer,
    QgsPalLayerSettings,
    QgsTextFormat,
    QgsTextBufferSettings,
    QgsVectorLayerSimpleLabeling,
    QgsPrintLayout,
    QgsLayoutItemPage,
    QgsLayoutItemMap,
    QgsLayoutItemMapGrid,
    QgsLayoutItemLegend,
    QgsLayoutItemScaleBar,
    QgsLayoutItemPicture,
    QgsLayoutItemLabel,
    QgsLayoutItemShape,
    QgsLayoutPoint,
    QgsLayoutSize,
    QgsLayoutExporter,
    QgsUnitTypes,
    QgsRectangle,
)
from qgis.PyQt.QtCore import Qt
from qgis.PyQt.QtGui import QColor, QFont
from qgis.PyQt.QtWidgets import QFileDialog
import processing

# ============================================================================
# PENGATURAN - ubah bagian ini sesuai data Anda
# ============================================================================

# File data sawit 2026. Boleh vektor (.shp/.gpkg/.geojson) atau raster (.tif).
# Kosongkan ("") supaya dipilih lewat jendela.
PATH_SAWIT = ""

# File batas administrasi (kabupaten, kecamatan, atau desa).
# Kosongkan ("") supaya dipilih lewat jendela.
PATH_ADMIN = ""

# Folder hasil. Kosongkan untuk membuat folder "hasil_peta_lamandau" di samping file sawit.
FOLDER_HASIL = ""

# Nama wilayah yang dicari di data administrasi (tidak peka huruf besar/kecil).
NAMA_KABUPATEN = "Lamandau"

# Kolom nama kabupaten dan kecamatan di data administrasi.
# None = dideteksi otomatis (WADMKK, WADMKC, NAME_2, NAME_3, KECAMATAN, dll).
KOLOM_KABUPATEN = None
KOLOM_KECAMATAN = None

# Khusus data sawit VEKTOR: kolom kelas/jenis sawit (misalnya "Perkebunan Besar"
# dan "Perkebunan Rakyat"). None = semua poligon dianggap satu kelas.
KOLOM_KELAS_SAWIT = None

# Khusus data sawit RASTER: nilai piksel yang berarti sawit, misalnya [1] atau [1, 2].
# None = semua piksel bernilai bukan nol dan bukan NoData dianggap sawit.
NILAI_SAWIT_RASTER = None

# Teks pada peta
JUDUL = "PETA SEBARAN KELAPA SAWIT\nKABUPATEN LAMANDAU"
SUBJUDUL = "Provinsi Kalimantan Tengah - Tahun 2026"
SUMBER_SAWIT = "Data sawit 2026"
SUMBER_ADMIN = "Batas administrasi"
PEMBUAT = ""  # misalnya nama instansi / pembuat peta

# Tambahkan peta dasar OpenStreetMap di bawah layer (perlu internet).
PAKAI_PETA_DASAR = False

# Warna sawit (R, G, B). Kalau ada beberapa kelas, warna berikutnya dipakai bergantian.
WARNA_SAWIT = [(46, 125, 50), (230, 145, 0), (120, 180, 60), (150, 90, 40), (0, 150, 140)]

# Sistem proyeksi peta dan hitungan luas: UTM Zona 49S (Lamandau ~111 BT).
EPSG_PETA = "EPSG:32749"

# ============================================================================
# Di bawah ini tidak perlu diubah
# ============================================================================

KANDIDAT_KAB = ["WADMKK", "KABUPATEN", "KAB_KOTA", "NAMA_KAB", "NAMAKAB", "KABKOT",
                "NAME_2", "ADM2_EN", "ADM2_ID", "ADM2_NAME", "KAB", "shapeName"]
KANDIDAT_KEC = ["WADMKC", "KECAMATAN", "NAMA_KEC", "NAMAKEC", "KEC", "NAME_3",
                "ADM3_EN", "ADM3_ID", "ADM3_NAME", "NAMOBJ", "shapeName"]

PROJECT = QgsProject.instance()
CRS_PETA = QgsCoordinateReferenceSystem(EPSG_PETA)
CRS_WGS84 = QgsCoordinateReferenceSystem("EPSG:4326")
MM = QgsUnitTypes.LayoutMillimeters


def log(pesan):
    print("[Peta Lamandau] " + pesan)


def _context():
    ctx = QgsProcessingContext()
    ctx.setProject(PROJECT)
    # Data administrasi/sawit sering punya geometri tidak valid; jangan hentikan proses.
    ctx.setInvalidGeometryCheck(QgsFeatureRequest.GeometryNoCheck)
    return ctx


def run_alg(alg, params):
    return processing.run(alg, params, context=_context(), feedback=QgsProcessingFeedback())


def buka_vektor(path, nama):
    # processing.run bisa mengembalikan objek layer atau path file.
    lyr = path if isinstance(path, QgsMapLayer) else QgsVectorLayer(path, nama, "ogr")
    if not lyr.isValid():
        raise RuntimeError("Gagal membuka layer vektor: " + str(path))
    lyr.setName(nama)
    return lyr


def buka_raster(path, nama):
    lyr = path if isinstance(path, QgsMapLayer) else QgsRasterLayer(path, nama)
    if not lyr.isValid():
        raise RuntimeError("Gagal membuka layer raster: " + str(path))
    lyr.setName(nama)
    return lyr


def pilih_file(judul, filter_):
    path, _ = QFileDialog.getOpenFileName(None, judul, "", filter_)
    if not path:
        raise RuntimeError("Dibatalkan: file belum dipilih (" + judul + ").")
    return path


def is_raster(path):
    return os.path.splitext(path)[1].lower() in (".tif", ".tiff", ".img", ".vrt", ".jp2", ".asc", ".nc")


def kolom_teks(layer):
    hasil = []
    for f in layer.fields():
        t = f.typeName().lower()
        if not f.isNumeric() and ("str" in t or "char" in t or "text" in t):
            hasil.append(f.name())
    return hasil


def cari_kolom(layer, kandidat, nama_eksplisit):
    nama_kolom = [f.name() for f in layer.fields()]
    if nama_eksplisit:
        if nama_eksplisit not in nama_kolom:
            raise RuntimeError("Kolom '%s' tidak ada. Kolom yang tersedia: %s"
                               % (nama_eksplisit, ", ".join(nama_kolom)))
        return [nama_eksplisit]
    lower = {n.lower(): n for n in nama_kolom}
    return [lower[k.lower()] for k in kandidat if k.lower() in lower]


def nilai_unik(layer, kolom):
    idx = layer.fields().indexOf(kolom)
    return set(v for v in layer.uniqueValues(idx) if v not in (None, ""))


def pastikan_crs(layer):
    if not layer.crs().isValid():
        log("CRS layer '%s' tidak diketahui, dianggap WGS 84 (EPSG:4326)." % layer.name())
        layer.setCrs(CRS_WGS84)


# ----------------------------------------------------------------------------
# 1. Batas administrasi Lamandau
# ----------------------------------------------------------------------------

def siapkan_admin(path_admin, folder):
    admin = buka_vektor(path_admin, "Administrasi (semua)")
    pastikan_crs(admin)

    # Cari kolom yang memuat nama kabupaten.
    ekspresi = None
    for kol in cari_kolom(admin, KANDIDAT_KAB, KOLOM_KABUPATEN):
        if any(NAMA_KABUPATEN.lower() in str(v).lower() for v in nilai_unik(admin, kol)):
            ekspresi = "%s ILIKE '%%%s%%'" % (QgsExpression.quotedColumnRef(kol), NAMA_KABUPATEN)
            log("Kolom kabupaten: " + kol)
            break
    if ekspresi is None:
        # Cadangan: cari di semua kolom teks.
        kols = kolom_teks(admin)
        if not kols:
            raise RuntimeError("Data administrasi tidak punya kolom teks untuk mencari '%s'." % NAMA_KABUPATEN)
        ekspresi = " OR ".join("%s ILIKE '%%%s%%'" % (QgsExpression.quotedColumnRef(k), NAMA_KABUPATEN)
                               for k in kols)
        log("Kolom kabupaten tidak terdeteksi, mencari '%s' di semua kolom teks." % NAMA_KABUPATEN)

    lamandau = run_alg("native:extractbyexpression", {
        "INPUT": admin, "EXPRESSION": ekspresi,
        "OUTPUT": os.path.join(folder, "admin_lamandau_asli.gpkg")})["OUTPUT"]
    lamandau = buka_vektor(lamandau, "admin_lamandau_asli")
    if lamandau.featureCount() == 0:
        raise RuntimeError("Tidak ada fitur bernama '%s' di data administrasi. "
                           "Isi KOLOM_KABUPATEN atau periksa ejaan NAMA_KABUPATEN." % NAMA_KABUPATEN)

    fixed = run_alg("native:fixgeometries", {"INPUT": lamandau, "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    utm = run_alg("native:reprojectlayer", {"INPUT": fixed, "TARGET_CRS": CRS_PETA,
                                            "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]

    # Kecamatan: kolom yang punya lebih dari satu nilai di dalam Lamandau.
    kol_kec = None
    for kol in cari_kolom(lamandau, KANDIDAT_KEC, KOLOM_KECAMATAN):
        if len(nilai_unik(lamandau, kol)) > 1 or KOLOM_KECAMATAN:
            kol_kec = kol
            break

    if kol_kec:
        log("Kolom kecamatan: " + kol_kec)
        kec_path = run_alg("native:dissolve", {"INPUT": utm, "FIELD": [kol_kec],
                                               "OUTPUT": os.path.join(folder, "kecamatan_lamandau.gpkg")})["OUTPUT"]
        kec = buka_vektor(kec_path, "Batas Kecamatan")
    else:
        log("Data administrasi hanya sampai kabupaten; peta tanpa batas kecamatan.")
        kec = None

    kab_path = run_alg("native:dissolve", {"INPUT": utm, "FIELD": [],
                                           "OUTPUT": os.path.join(folder, "batas_kab_lamandau.gpkg")})["OUTPUT"]
    kab = buka_vektor(kab_path, "Batas Kabupaten Lamandau")
    return admin, kab, kec, kol_kec


# ----------------------------------------------------------------------------
# 2a. Sawit vektor
# ----------------------------------------------------------------------------

def proses_sawit_vektor(path_sawit, kab, kec, kol_kec, folder):
    sawit = buka_vektor(path_sawit, "Sawit (asli)")
    pastikan_crs(sawit)

    kab_geom = next(kab.getFeatures()).geometry()
    tr = QgsCoordinateTransform(kab.crs(), sawit.crs(), PROJECT)
    bbox = tr.transformBoundingBox(kab_geom.boundingBox())
    bbox.grow(max(bbox.width(), bbox.height()) * 0.02)
    ext = "%f,%f,%f,%f [%s]" % (bbox.xMinimum(), bbox.xMaximum(), bbox.yMinimum(), bbox.yMaximum(),
                                sawit.crs().authid())

    log("Memotong data sawit ke kotak wilayah Lamandau ...")
    step = run_alg("native:extractbyextent", {"INPUT": sawit, "EXTENT": ext, "CLIP": False,
                                              "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    step = run_alg("native:fixgeometries", {"INPUT": step, "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    step = run_alg("native:reprojectlayer", {"INPUT": step, "TARGET_CRS": CRS_PETA,
                                             "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    log("Memotong sawit tepat di batas kabupaten ...")
    clip_path = run_alg("native:clip", {"INPUT": step, "OVERLAY": kab,
                                        "OUTPUT": os.path.join(folder, "sawit_lamandau.gpkg")})["OUTPUT"]
    sawit_lmd = buka_vektor(clip_path, "Kelapa Sawit 2026")

    kelas = KOLOM_KELAS_SAWIT
    if kelas and sawit_lmd.fields().indexOf(kelas) < 0:
        log("Kolom kelas '%s' tidak ada, semua sawit dianggap satu kelas." % kelas)
        kelas = None

    # Dissolve agar poligon yang tumpang tindih tidak terhitung dua kali.
    log("Menghitung luas ...")
    dis = run_alg("native:dissolve", {"INPUT": sawit_lmd, "FIELD": [kelas] if kelas else [],
                                      "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    geom_kelas = {}
    for f in dis.getFeatures():
        nama = str(f[kelas]) if kelas else "Kelapa sawit"
        geom_kelas[nama] = f.geometry()

    zona = zona_hitung(kab, kec, kol_kec)
    luas = {}
    for nama_zona, gz in zona:
        luas[nama_zona] = {}
        for nama_kelas, gs in geom_kelas.items():
            luas[nama_zona][nama_kelas] = gz.intersection(gs).area() / 10000.0

    gaya_sawit_vektor(sawit_lmd, kelas)
    return sawit_lmd, luas, list(geom_kelas.keys())


def gaya_sawit_vektor(layer, kelas):
    def simbol(rgb):
        return QgsFillSymbol.createSimple({"color": "%d,%d,%d,230" % rgb, "outline_style": "no"})

    if kelas:
        kategori = []
        nilai = sorted(nilai_unik(layer, kelas), key=lambda v: str(v))
        for i, v in enumerate(nilai):
            kategori.append(QgsRendererCategory(v, simbol(WARNA_SAWIT[i % len(WARNA_SAWIT)]), str(v)))
        layer.setRenderer(QgsCategorizedSymbolRenderer(kelas, kategori))
    else:
        layer.setRenderer(QgsSingleSymbolRenderer(simbol(WARNA_SAWIT[0])))
    layer.triggerRepaint()


# ----------------------------------------------------------------------------
# 2b. Sawit raster
# ----------------------------------------------------------------------------

def proses_sawit_raster(path_sawit, kab, kec, kol_kec, folder):
    sawit = buka_raster(path_sawit, "Sawit (asli)")
    pastikan_crs(sawit)

    log("Memotong raster sawit ke batas Lamandau ...")
    mask = run_alg("native:reprojectlayer", {"INPUT": kab, "TARGET_CRS": sawit.crs(),
                                             "OUTPUT": "TEMPORARY_OUTPUT"})["OUTPUT"]
    clip = run_alg("gdal:cliprasterbymasklayer", {
        "INPUT": sawit, "MASK": mask, "CROP_TO_CUTLINE": True, "KEEP_RESOLUTION": True,
        "OUTPUT": os.path.join(folder, "sawit_lamandau_crs_asli.tif")})["OUTPUT"]
    log("Mengubah proyeksi raster ke UTM 49S (nearest neighbour) ...")
    utm = run_alg("gdal:warpreproject", {
        "INPUT": clip, "TARGET_CRS": CRS_PETA, "RESAMPLING": 0,
        "OUTPUT": os.path.join(folder, "sawit_lamandau.tif")})["OUTPUT"]
    sawit_lmd = buka_raster(utm, "Kelapa Sawit 2026")

    luas_piksel_ha = abs(sawit_lmd.rasterUnitsPerPixelX() * sawit_lmd.rasterUnitsPerPixelY()) / 10000.0

    # Hitung jumlah piksel per nilai di tiap kecamatan.
    zona_lyr = kec if kec else kab
    hist = buka_vektor(run_alg("native:zonalhistogram", {
        "INPUT_RASTER": sawit_lmd, "RASTER_BAND": 1, "INPUT_VECTOR": zona_lyr,
        "COLUMN_PREFIX": "HISTO_", "OUTPUT": os.path.join(folder, "histogram_sawit.gpkg")})["OUTPUT"],
        "histogram")

    def nilai_kolom(nama):
        s = nama[len("HISTO_"):]
        try:
            return float(s)
        except ValueError:
            return None  # HISTO_NODATA

    kolom_nilai = {}
    for f in hist.fields():
        if f.name().upper().startswith("HISTO_"):
            v = nilai_kolom(f.name())
            if v is None or v == 0:
                continue
            if NILAI_SAWIT_RASTER is not None and v not in [float(x) for x in NILAI_SAWIT_RASTER]:
                continue
            kolom_nilai[f.name()] = v
    if not kolom_nilai:
        raise RuntimeError("Tidak ada piksel sawit di dalam Lamandau. Periksa NILAI_SAWIT_RASTER.")

    def label_nilai(v):
        return "Kelapa sawit" if len(kolom_nilai) == 1 else "Kelas %g" % v

    luas = {}
    for f in hist.getFeatures():
        nama_zona = str(f[kol_kec]) if kec else NAMA_KABUPATEN
        luas.setdefault(nama_zona, {})
        for kol, v in kolom_nilai.items():
            jml = f[kol] or 0
            luas[nama_zona][label_nilai(v)] = luas[nama_zona].get(label_nilai(v), 0) + jml * luas_piksel_ha

    kelas = []
    for i, v in enumerate(sorted(kolom_nilai.values())):
        r, g, b = WARNA_SAWIT[i % len(WARNA_SAWIT)]
        kelas.append(QgsPalettedRasterRenderer.Class(v, QColor(r, g, b), label_nilai(v)))
    sawit_lmd.setRenderer(QgsPalettedRasterRenderer(sawit_lmd.dataProvider(), 1, kelas))
    sawit_lmd.triggerRepaint()
    return sawit_lmd, luas, [label_nilai(v) for v in sorted(kolom_nilai.values())]


def zona_hitung(kab, kec, kol_kec):
    if kec:
        return [(str(f[kol_kec]), f.geometry()) for f in kec.getFeatures()]
    return [(NAMA_KABUPATEN, next(kab.getFeatures()).geometry())]


# ----------------------------------------------------------------------------
# 3. Gaya layer administrasi
# ----------------------------------------------------------------------------

def gaya_admin(admin, kab, kec, kol_kec):
    admin.setRenderer(QgsSingleSymbolRenderer(QgsFillSymbol.createSimple(
        {"color": "238,238,232,255", "outline_color": "180,180,180,255", "outline_width": "0.2"})))
    admin.setName("Wilayah sekitar")

    kab.setRenderer(QgsSingleSymbolRenderer(QgsFillSymbol.createSimple(
        {"style": "no", "outline_color": "20,20,20,255", "outline_width": "0.7"})))

    if kec:
        kec.setRenderer(QgsSingleSymbolRenderer(QgsFillSymbol.createSimple(
            {"color": "255,255,255,255", "outline_color": "110,110,110,255",
             "outline_width": "0.3", "outline_style": "dash"})))
        s = QgsPalLayerSettings()
        s.fieldName = kol_kec
        tf = QgsTextFormat()
        tf.setFont(QFont("Arial"))
        tf.setSize(7)
        tf.setColor(QColor(40, 40, 40))
        buf = QgsTextBufferSettings()
        buf.setEnabled(True)
        buf.setSize(0.8)
        buf.setColor(QColor(255, 255, 255))
        tf.setBuffer(buf)
        s.setFormat(tf)
        kec.setLabeling(QgsVectorLayerSimpleLabeling(s))
        kec.setLabelsEnabled(True)


# ----------------------------------------------------------------------------
# 4. Layout peta
# ----------------------------------------------------------------------------

def angka(x, desimal=0):
    teks = ("{:,.%df}" % desimal).format(x)
    return teks.replace(",", "X").replace(".", ",").replace("X", ".")  # format Indonesia


def nilai_bulat(x):
    if x <= 0:
        return 1
    import math
    e = 10 ** math.floor(math.log10(x))
    for m in (1, 2, 2.5, 5, 10):
        if x <= m * e:
            return m * e
    return 10 * e


def tambah_label(layout, teks, x, y, w, h, ukuran, tebal=False, rata=Qt.AlignLeft):
    lab = QgsLayoutItemLabel(layout)
    lab.setText(teks)
    font = QFont("Arial")
    font.setBold(tebal)
    font.setPointSizeF(ukuran)
    try:
        tf = QgsTextFormat()
        tf.setFont(font)
        tf.setSize(ukuran)
        lab.setTextFormat(tf)
    except AttributeError:  # QGIS < 3.24
        lab.setFont(font)
    lab.setHAlign(rata)
    lab.setVAlign(Qt.AlignTop)
    layout.addLayoutItem(lab)
    lab.attemptMove(QgsLayoutPoint(x, y, MM))
    lab.attemptResize(QgsLayoutSize(w, h, MM))
    return lab


def buat_layout(nama, layer_peta, layer_legenda, kab, luas, kelas_list):
    lm = PROJECT.layoutManager()
    lama = lm.layoutByName(nama)
    if lama:
        lm.removeLayout(lama)

    layout = QgsPrintLayout(PROJECT)
    layout.initializeDefaults()
    layout.setName(nama)
    layout.pageCollection().page(0).setPageSize("A4", QgsLayoutItemPage.Landscape)

    # Peta utama
    peta = QgsLayoutItemMap(layout)
    layout.addLayoutItem(peta)
    peta.attemptMove(QgsLayoutPoint(14, 12, MM))
    peta.attemptResize(QgsLayoutSize(183, 184, MM))
    peta.setCrs(CRS_PETA)
    peta.setLayers(layer_peta)
    peta.setKeepLayerSet(True)
    peta.setFrameEnabled(True)
    peta.setBackgroundColor(QColor(205, 225, 240))
    ext = QgsRectangle(kab.extent())
    ext.grow(max(ext.width(), ext.height()) * 0.04)
    peta.zoomToExtent(ext)

    # Grid koordinat geografis
    lebar_derajat = ext.width() / 111000.0
    interval = 0.25 if lebar_derajat > 0.6 else 0.1
    grid = QgsLayoutItemMapGrid("Grid", peta)
    peta.grids().addGrid(grid)
    grid.setCrs(CRS_WGS84)
    grid.setIntervalX(interval)
    grid.setIntervalY(interval)
    grid.setStyle(QgsLayoutItemMapGrid.Solid)
    grid.setGridLineColor(QColor(150, 150, 150, 120))
    grid.setGridLineWidth(0.1)
    grid.setAnnotationEnabled(True)
    grid.setAnnotationFormat(QgsLayoutItemMapGrid.DegreeMinute)
    grid.setAnnotationPrecision(0)
    grid.setAnnotationDirection(QgsLayoutItemMapGrid.Vertical, QgsLayoutItemMapGrid.Left)
    grid.setAnnotationDirection(QgsLayoutItemMapGrid.Vertical, QgsLayoutItemMapGrid.Right)
    grid.setFrameStyle(QgsLayoutItemMapGrid.Zebra)
    grid.setFrameWidth(1.5)
    try:
        tf = QgsTextFormat()
        tf.setFont(QFont("Arial"))
        tf.setSize(6.5)
        grid.setAnnotationTextFormat(tf)
    except AttributeError:
        grid.setAnnotationFont(QFont("Arial", 6))

    # Panel kanan
    px, pw = 207, 80
    panel = QgsLayoutItemShape(layout)
    panel.setShapeType(QgsLayoutItemShape.Rectangle)
    layout.addLayoutItem(panel)
    panel.attemptMove(QgsLayoutPoint(px, 8, MM))
    panel.attemptResize(QgsLayoutSize(pw, 194, MM))

    tambah_label(layout, JUDUL, px + 2, 11, pw - 4, 16, 12, True, Qt.AlignHCenter)
    tambah_label(layout, SUBJUDUL, px + 2, 27, pw - 4, 6, 8.5, False, Qt.AlignHCenter)

    utara = QgsLayoutItemPicture(layout)
    utara.setPicturePath(":/images/north_arrows/layout_default_north_arrow.svg")
    layout.addLayoutItem(utara)
    utara.attemptMove(QgsLayoutPoint(px + pw / 2.0 - 6, 36, MM))
    utara.attemptResize(QgsLayoutSize(12, 16, MM))
    utara.setLinkedMap(peta)

    # Skala batang: sekitar 55 mm, dibagi 4 segmen
    km_per_mm = peta.extent().width() / 1000.0 / peta.rect().width()
    seg = nilai_bulat(55 * km_per_mm / 4.0)
    skala = QgsLayoutItemScaleBar(layout)
    skala.setStyle("Single Box")
    skala.setLinkedMap(peta)
    skala.applyDefaultSize(QgsUnitTypes.DistanceKilometers)
    skala.setUnitLabel("km")
    skala.setNumberOfSegmentsLeft(0)
    skala.setNumberOfSegments(4)
    skala.setUnitsPerSegment(seg)
    skala.setHeight(2)
    layout.addLayoutItem(skala)
    skala.attemptMove(QgsLayoutPoint(px + 8, 55, MM))
    skala.resizeToMinimumWidth()
    tambah_label(layout, "Skala 1 : %s (pada kertas A4)" % angka(nilai_bulat(peta.scale())),
                 px + 2, 66, pw - 4, 5, 7, False, Qt.AlignHCenter)

    # Legenda
    legenda = QgsLayoutItemLegend(layout)
    legenda.setTitle("Legenda")
    legenda.setLinkedMap(peta)
    legenda.setAutoUpdateModel(False)
    root = legenda.model().rootGroup()
    root.removeAllChildren()
    for lyr in layer_legenda:
        root.addLayer(lyr)
    layout.addLayoutItem(legenda)
    legenda.attemptMove(QgsLayoutPoint(px + 3, 73, MM))

    # Ringkasan luas
    total_kelas = {k: sum(luas[z].get(k, 0) for z in luas) for k in kelas_list}
    total_sawit = sum(total_kelas.values())
    luas_kab = next(kab.getFeatures()).geometry().area() / 10000.0
    baris = ["Luas kabupaten : %s ha" % angka(luas_kab),
             "Luas sawit         : %s ha (%s%%)" % (angka(total_sawit), angka(100 * total_sawit / luas_kab, 1))]
    if len(kelas_list) > 1:
        for k in kelas_list:
            baris.append("  - %s: %s ha" % (k, angka(total_kelas[k])))
    if len(luas) > 1:
        baris.append("")
        baris.append("Sawit per kecamatan (ha):")
        urut = sorted(luas.items(), key=lambda kv: -sum(kv[1].values()))
        for nama_z, per_kelas in urut[:12]:
            baris.append("  %s: %s" % (nama_z, angka(sum(per_kelas.values()))))
    tambah_label(layout, "\n".join(baris), px + 3, 122, pw - 6, 52, 7)

    info = ["Proyeksi: UTM Zona 49S, Datum WGS 84",
            "Sumber: " + SUMBER_SAWIT + "; " + SUMBER_ADMIN,
            "Dibuat: " + datetime.date.today().strftime("%d-%m-%Y") + ("  |  " + PEMBUAT if PEMBUAT else "")]
    tambah_label(layout, "\n".join(info), px + 2, 180, pw - 4, 20, 6.5)

    lm.addLayout(layout)
    return layout


# ----------------------------------------------------------------------------
# 5. Program utama
# ----------------------------------------------------------------------------

def tulis_csv(path, luas, kelas_list):
    with open(path, "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(["Wilayah"] + ["%s (ha)" % k for k in kelas_list] + ["Total sawit (ha)"])
        def d(v):  # desimal koma agar langsung terbaca di Excel berbahasa Indonesia
            return ("%.2f" % v).replace(".", ",")
        for nama_z in sorted(luas):
            nilai = [luas[nama_z].get(k, 0) for k in kelas_list]
            w.writerow([nama_z] + [d(v) for v in nilai] + [d(sum(nilai))])
        tot = [sum(luas[z].get(k, 0) for z in luas) for k in kelas_list]
        w.writerow(["TOTAL"] + [d(v) for v in tot] + [d(sum(tot))])


def main():
    path_sawit = PATH_SAWIT or pilih_file(
        "Pilih data SAWIT 2026",
        "Data GIS (*.shp *.gpkg *.geojson *.json *.kml *.kmz *.tif *.tiff *.img *.vrt);;Semua file (*)")
    path_admin = PATH_ADMIN or pilih_file(
        "Pilih data BATAS ADMINISTRASI",
        "Data vektor (*.shp *.gpkg *.geojson *.json *.kml *.kmz);;Semua file (*)")

    induk = FOLDER_HASIL or os.path.join(os.path.dirname(path_sawit), "hasil_peta_lamandau")
    folder = os.path.join(induk, datetime.datetime.now().strftime("%Y%m%d_%H%M%S"))
    os.makedirs(folder, exist_ok=True)
    log("Folder hasil: " + folder)

    admin, kab, kec, kol_kec = siapkan_admin(path_admin, folder)

    if is_raster(path_sawit):
        sawit, luas, kelas_list = proses_sawit_raster(path_sawit, kab, kec, kol_kec, folder)
    else:
        sawit, luas, kelas_list = proses_sawit_vektor(path_sawit, kab, kec, kol_kec, folder)

    gaya_admin(admin, kab, kec, kol_kec)

    # Masukkan ke project dalam satu grup
    root = PROJECT.layerTreeRoot()
    grup_lama = root.findGroup("Peta Sawit Lamandau")
    if grup_lama:
        root.removeChildNode(grup_lama)
    grup = root.insertGroup(0, "Peta Sawit Lamandau")
    # Urutan gambar: batas kab di atas, lalu sawit di atas kecamatan, lalu wilayah sekitar.
    urutan = [kab, sawit] + ([kec] if kec else []) + [admin]
    peta_dasar = None
    if PAKAI_PETA_DASAR:
        peta_dasar = QgsRasterLayer(
            "type=xyz&url=https://tile.openstreetmap.org/{z}/{x}/{y}.png&zmax=19&zmin=0",
            "OpenStreetMap", "wms")
        if peta_dasar.isValid():
            urutan.append(peta_dasar)
            admin.setOpacity(0.5)
            if kec:
                kec.setOpacity(0.6)
        else:
            log("Peta dasar OpenStreetMap gagal dimuat, dilewati.")
    for lyr in urutan:
        PROJECT.addMapLayer(lyr, False)
        grup.addLayer(lyr)

    if PROJECT.crs() != CRS_PETA:
        PROJECT.setCrs(CRS_PETA)

    # Garis dan nama kecamatan harus di atas sawit: pakai salinan layer kecamatan tanpa isi.
    # Layer kecamatan asli (isi putih) tetap di bawah sawit sebagai latar wilayah Lamandau.
    layer_peta = list(urutan)
    legenda = [sawit, kab]
    if kec:
        label_kec = kec.clone()
        label_kec.setName("Batas kecamatan")
        label_kec.setRenderer(QgsSingleSymbolRenderer(QgsFillSymbol.createSimple(
            {"style": "no", "outline_color": "110,110,110,255", "outline_width": "0.3", "outline_style": "dash"})))
        label_kec.setLabelsEnabled(True)
        PROJECT.addMapLayer(label_kec, False)
        grup.insertLayer(0, label_kec)
        kec.setLabelsEnabled(False)
        kec.setName("Latar kecamatan")
        layer_peta = [label_kec] + layer_peta
        legenda.append(label_kec)

    layout = buat_layout("Peta Sawit Lamandau", layer_peta, legenda, kab, luas, kelas_list)

    tulis_csv(os.path.join(folder, "luas_sawit_per_kecamatan.csv"), luas, kelas_list)

    exp = QgsLayoutExporter(layout)
    img = QgsLayoutExporter.ImageExportSettings()
    img.dpi = 300
    png = os.path.join(folder, "peta_sawit_lamandau_2026.png")
    pdf = os.path.join(folder, "peta_sawit_lamandau_2026.pdf")
    r1 = exp.exportToImage(png, img)
    r2 = exp.exportToPdf(pdf, QgsLayoutExporter.PdfExportSettings())
    if r1 != QgsLayoutExporter.Success or r2 != QgsLayoutExporter.Success:
        log("Peringatan: ekspor PNG/PDF tidak sepenuhnya berhasil (kode %s/%s)." % (r1, r2))

    total = sum(sum(v.values()) for v in luas.values())
    log("SELESAI. Luas sawit di Lamandau: %s ha" % angka(total))
    log("PNG : " + png)
    log("PDF : " + pdf)
    log("CSV : " + os.path.join(folder, "luas_sawit_per_kecamatan.csv"))

    try:
        iface.mapCanvas().setExtent(kab.extent())
        iface.mapCanvas().refresh()
        iface.openLayoutDesigner(layout)
    except NameError:
        pass  # dijalankan di luar QGIS Desktop


main()
