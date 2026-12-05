#!/usr/bin/env python3
"""猫の動画をサイトに足す道具（2026-12-05）

使い方（このフォルダの 1 つ上＝リポジトリの直下で）:
  python3 tools/add_cat_video.py <YouTube の動画 ID> [--short] [--date 2026-12-05]
  python3 tools/add_cat_video.py --rebuild        # 一覧だけ作り直す

やること: YouTube から題名とサムネイルを取り、tools/catvideos.json に足して、
works/cat-video.html の一覧・トップの「最近の動画」・本数の表示を書き直す。
公開（git の commit と push）はしない。非公開・限定公開の動画は題名が取れないので止まる。
"""
import html, json, re, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "tools" / "catvideos.json"
THUMBS = ROOT / "assets" / "catvideos"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read()


def add(vid, short, date):
    items = json.loads(DATA.read_text(encoding="utf-8")) if DATA.exists() else []
    if any(v["id"] == vid for v in items):
        print("もう載っています:", vid)
        return items
    meta = json.loads(fetch(f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json"))
    title = re.sub(r"\s*#shorts\s*$", "", meta["title"], flags=re.I).strip()
    THUMBS.mkdir(parents=True, exist_ok=True)
    out = THUMBS / f"{vid}.jpg"
    names = ["oar2", "maxresdefault", "hqdefault"] if short else ["maxresdefault", "hqdefault"]
    for n in names:
        try:
            out.write_bytes(fetch(f"https://i.ytimg.com/vi/{vid}/{n}.jpg"))
            break
        except Exception:
            continue
    else:
        sys.exit("サムネイルが取れませんでした: " + vid)
    # 一覧に出す大きさまで縮める（横長は幅 640・縦長は幅 360）
    subprocess.run(["sips", "--resampleWidth", "360" if short else "640", "-s", "formatOptions", "78", str(out)],
                   check=True, capture_output=True)
    items.append({"id": vid, "title": title, "short": bool(short), "date": date or ""})
    DATA.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("足しました:", title)
    return items


def card(v, prefix):
    t = html.escape(v["title"], quote=True)
    url = f"https://youtube.com/shorts/{v['id']}" if v["short"] else f"https://youtu.be/{v['id']}"
    date = f'<span class="vdate">{v["date"].replace("-", ".")}</span>' if v.get("date") and not v["short"] else ""
    cls = "vcard vshort" if v["short"] else "vcard"
    return (f'<a class="{cls}" href="{url}" target="_blank" rel="noopener noreferrer">'
            f'<img src="{prefix}assets/catvideos/{v["id"]}.jpg" alt="" loading="lazy">'
            f'<span class="vbody">{date}<span class="vtitle">{t}</span></span></a>')


def put(text, name, body):
    a, b = f"<!-- {name}:start -->", f"<!-- {name}:end -->"
    if a not in text:
        sys.exit(f"目印 {a} がありません")
    i, j = text.index(a) + len(a), text.index(b)
    return text[:i] + "\n" + body + "\n      " + text[j:]


def rebuild(items):
    key = lambda v: v.get("date") or v.get("order") or ""
    longs = sorted([v for v in items if not v["short"]], key=key, reverse=True)
    shorts = sorted([v for v in items if v["short"]], key=key, reverse=True)
    n = str(len(items))

    p = ROOT / "works" / "cat-video.html"
    t = p.read_text(encoding="utf-8")
    t = put(t, "catvideos-long", "\n".join("      " + card(v, "../") for v in longs))
    t = put(t, "catvideos-short", "\n".join("      " + card(v, "../") for v in shorts))
    t = re.sub(r'(<span data-catvideo-count>)\d+(</span>)', lambda m: m.group(1) + n + m.group(2), t)
    p.write_text(t, encoding="utf-8")

    p = ROOT / "index.html"
    t = p.read_text(encoding="utf-8")
    t = put(t, "catvideos-top", "\n".join("      " + card(v, "") for v in longs[:3]))
    t = re.sub(r'(<span data-catvideo-count>)\d+(</span>)', lambda m: m.group(1) + n + m.group(2), t)
    p.write_text(t, encoding="utf-8")
    print(f"一覧を書き直しました（長い動画 {len(longs)} 本・ショート {len(shorts)} 本）")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    if args[0] == "--rebuild":
        rebuild(json.loads(DATA.read_text(encoding="utf-8")))
    else:
        date = args[args.index("--date") + 1] if "--date" in args else ""
        rebuild(add(args[0], "--short" in args, date))
