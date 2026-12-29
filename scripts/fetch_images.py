"""Download Pexels photos listed in content/images.mjs and convert to WebP.

Usage: python scripts/fetch_images.py
Requires: curl (for download), Pillow (for WebP conversion).
"""
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
TMP = os.path.join(ROOT, ".tmp-images")

from PIL import Image


def load_images():
    src = os.path.join(ROOT, "content", "images.mjs")
    text = open(src, encoding="utf-8").read()
    # 轻量解析：只提取 name 与 pexelsId 字段对
    items = []
    for m in re.finditer(r"\{\s*name:\s*'([^']+)',\s*pexelsId:\s*'([^']+)'", text):
        items.append({"name": m.group(1), "pexelsId": m.group(2)})
    return items


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    items = load_images()
    if not items:
        print("No images parsed")
        sys.exit(1)
    for it in items:
        name, pid = it["name"], it["pexelsId"]
        raw = os.path.join(TMP, f"{name}.jpg")
        url = f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg?auto=compress&cs=tinysrgb&w=1600"
        if not os.path.exists(raw) or os.path.getsize(raw) < 10000:
            ok = False
            for attempt in range(1, 7):
                r = subprocess.run(
                    ["curl", "-sS", "-L", "-m", "120", "-o", raw, url],
                    capture_output=True, text=True
                )
                if r.returncode == 0 and os.path.exists(raw) and os.path.getsize(raw) > 10000:
                    ok = True
                    break
                time.sleep(2)
            if not ok:
                print(f"{name}: download failed, skipped")
                continue
        im = Image.open(raw).convert("RGB")
        # 大图：最长边 1600
        big = im.copy()
        big.thumbnail((1600, 1600), Image.LANCZOS)
        big.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=78, method=5)
        # 小图：最长边 800，用于卡片与列表
        small = im.copy()
        small.thumbnail((800, 800), Image.LANCZOS)
        small.save(os.path.join(OUT, f"{name}-sm.webp"), "WEBP", quality=74, method=5)
        print(f"{name}: {im.size} -> {big.size} (+sm {small.size}), "
              f"{os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024} KB")


if __name__ == "__main__":
    main()
