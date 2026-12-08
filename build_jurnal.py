#!/usr/bin/env python3

"""Membangun dist/jurnal.html (satu file) dari src/.
Pakai: python3 build_jurnal.py [-o hasil.html]
Urutan modul JS ditentukan JS_ORDER di bawah. Semua modul digabung ke satu
<script> berlingkup global, jadi urutan penting (ui.js paling akhir)."""
import argparse, pathlib, sys
ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
JS_ORDER = ["util.js", "akun.js", "mesin.js", "rekap.js", "laporan.js", "tutup.js", "ui.js"]
CSS_ORDER = ["style.css"]

def baca(p): return p.read_text(encoding="utf-8")

def bangun():
    js = "\n\n".join(baca(SRC / "js" / f).rstrip() for f in JS_ORDER)
    css = "\n".join(baca(SRC / "css" / f).rstrip() for f in CSS_ORDER)
    if "</script" in js.lower():
        sys.exit("Modul JS mengandung '</script', ganti dengan '<\\/script'.")
    html = baca(SRC / "template.html")
    for k, v in (("{{CSS}}", css), ("{{JS}}", js)):
        if k not in html: sys.exit(f"Template tidak punya {k}")
        html = html.replace(k, v)
    return html

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default=str(ROOT / "dist" / "jurnal.html"))
    a = ap.parse_args()
    out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    h = bangun(); out.write_text(h, encoding="utf-8")
    print(f"OK {out} ({len(h.encode())/1024:.1f} KB)")
