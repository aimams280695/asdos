#!/usr/bin/env python3
"""Hapus password, cookie, dan token dari file HAR sebelum dibagikan.

Pemakaian: python3 bersihkan_har.py masuk.har keluar.har
Nama field dipertahankan; hanya nilainya yang diganti "[DIHAPUS]".
"""
import json
import re
import sys
from urllib.parse import parse_qsl, urlencode

SENSITIF = re.compile(
    r"pass|pwd|sandi|token|csrf|session|sess|auth|cookie|captcha|secret|key|otp",
    re.I,
)
HEADER_SENSITIF = {"cookie", "set-cookie", "authorization", "proxy-authorization"}
MASK = "[DIHAPUS]"


def bersihkan_header(headers):
    for h in headers:
        nama = h.get("name", "")
        if nama.lower() in HEADER_SENSITIF or SENSITIF.search(nama):
            h["value"] = MASK


def bersihkan_params(params):
    for p in params:
        if SENSITIF.search(p.get("name", "")):
            p["value"] = MASK


def bersihkan_teks_form(teks):
    try:
        pasangan = parse_qsl(teks, keep_blank_values=True)
    except ValueError:
        return teks
    if not pasangan:
        return teks
    return urlencode([(k, MASK if SENSITIF.search(k) else v) for k, v in pasangan])


def bersihkan_json_teks(teks):
    try:
        data = json.loads(teks)
    except (ValueError, TypeError):
        return None

    def jalan(o):
        if isinstance(o, dict):
            return {k: (MASK if SENSITIF.search(k) else jalan(v)) for k, v in o.items()}
        if isinstance(o, list):
            return [jalan(v) for v in o]
        return o

    return json.dumps(jalan(data), ensure_ascii=False)


def bersihkan_url(url):
    if "?" not in url:
        return url
    dasar, q = url.split("?", 1)
    return dasar + "?" + bersihkan_teks_form(q)


def bersihkan_html(teks):
    # nilai input tersembunyi bernama token/csrf/dll.
    return re.sub(
        r'(<input[^>]*name=["\'][^"\']*(?:token|csrf|session|captcha|key)[^"\']*["\'][^>]*value=["\'])[^"\']*',
        r"\1" + MASK,
        teks,
        flags=re.I,
    )


def main(masuk, keluar):
    with open(masuk, encoding="utf-8") as f:
        har = json.load(f)
    for e in har.get("log", {}).get("entries", []):
        req, res = e.get("request", {}), e.get("response", {})
        req["url"] = bersihkan_url(req.get("url", ""))
        bersihkan_header(req.get("headers", []))
        bersihkan_header(res.get("headers", []))
        req["cookies"] = []
        res["cookies"] = []
        bersihkan_params(req.get("queryString", []))
        post = req.get("postData")
        if post:
            bersihkan_params(post.get("params", []))
            teks = post.get("text")
            if teks:
                post["text"] = bersihkan_json_teks(teks) or bersihkan_teks_form(teks)
        isi = res.get("content", {})
        teks = isi.get("text")
        if teks and isi.get("encoding") != "base64":
            j = bersihkan_json_teks(teks)
            isi["text"] = j if j is not None else bersihkan_html(teks)
    with open(keluar, "w", encoding="utf-8") as f:
        json.dump(har, f, ensure_ascii=False, indent=1)
    print(f"Selesai: {keluar}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
