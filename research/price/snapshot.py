"""경쟁사 상품·가격 스냅숏 (청월당 · 타이트사주).

공개 상품 API를 한 번 읽어 research/price/data/YYYY-MM-DD.json 으로 저장하고,
직전 스냅숏과 비교한 변화(새 상품 · 사라진 상품 · 가격 변경)를 출력한다.
사용: python3 research/price/snapshot.py
"""
import datetime as dt
import glob
import json
import os
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
UA = {"User-Agent": "Mozilla/5.0"}


def get(url):
    for attempt in range(3):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read())
        except Exception:
            time.sleep(3)
    return None


def cheongwoldang():
    lst = get("https://api.cheongwoldang.com/products/list?sort=latest&limit=100") or {}
    out = {}
    for p in lst.get("products", []):
        slug = p["slug"]
        d = (get("https://api.cheongwoldang.com/products/getProduct?slug=" + urllib.parse.quote(slug)) or {}).get("product") or {}
        out[slug] = {
            "name": p.get("name"),
            "kind": p.get("kind"),
            "tags": p.get("tag"),
            "adult": p.get("isAdult"),
            "price": d.get("price"),
            "original_price": d.get("originalPrice"),
            "category": d.get("category"),
            "status": d.get("status"),
        }
        time.sleep(0.2)
    return out


def tightsaju():
    lst = get("https://www.sajutight.me/api/products") or {}
    out = {}
    for p in lst.get("products", []):
        key = p.get("country_code", "") + ":" + p.get("product_code", "")
        out[key] = {
            "name": p.get("title"),
            "country": p.get("country_code"),
            "price": p.get("fixed_price"),
            "original_price": p.get("original_price"),
            "views": p.get("view_count"),
            "rating": p.get("average_rating"),
            "launched_at": (p.get("launched_at") or "")[:10],
        }
    return out


def diff(old, new):
    lines = []
    for brand in ("cheongwoldang", "tightsaju"):
        o, n = old.get(brand, {}), new.get(brand, {})
        for k in sorted(set(n) - set(o)):
            lines.append(f"[{brand}] 새 상품: {n[k]['name']} ({k}) {n[k]['price']}원")
        for k in sorted(set(o) - set(n)):
            lines.append(f"[{brand}] 사라짐: {o[k]['name']} ({k})")
        for k in sorted(set(o) & set(n)):
            if o[k].get("price") != n[k].get("price") or o[k].get("original_price") != n[k].get("original_price"):
                lines.append(f"[{brand}] 가격 변경: {n[k]['name']} {o[k].get('original_price')}→{o[k].get('price')} ⇒ {n[k].get('original_price')}→{n[k].get('price')}")
    return lines


def main():
    os.makedirs(DATA, exist_ok=True)
    today = dt.date.today().isoformat()
    snap = {"date": today, "cheongwoldang": cheongwoldang(), "tightsaju": tightsaju()}
    prev = sorted(f for f in glob.glob(os.path.join(DATA, "*.json")) if not f.endswith(today + ".json"))
    with open(os.path.join(DATA, today + ".json"), "w", encoding="utf-8") as f:
        json.dump(snap, f, ensure_ascii=False, indent=1, sort_keys=True)
    print(f"{today}: 청월당 {len(snap['cheongwoldang'])}개 · 타이트사주 {len(snap['tightsaju'])}개 저장")
    if prev:
        old = json.load(open(prev[-1], encoding="utf-8"))
        changes = diff(old, snap)
        print(f"직전 스냅숏({old['date']}) 대비 변화 {len(changes)}건")
        for line in changes:
            print(" ", line)


if __name__ == "__main__":
    main()
