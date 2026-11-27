"""Downloads the Quran text (Tanzil Uthmani edition, served by api.alquran.cloud) and
writes a compact copy into the app assets. The text itself is never altered.
The build fails if the data is incomplete."""
import json, sys, urllib.request, hashlib

URL = "https://api.alquran.cloud/v1/quran/quran-uthmani"
out = sys.argv[1]
with urllib.request.urlopen(URL, timeout=120) as r:
    data = json.load(r)["data"]

surahs = []
total = 0
for s in data["surahs"]:
    ayahs = []
    for a in s["ayahs"]:
        sajda = 1 if a.get("sajda") not in (False, None) else 0
        ayahs.append([a["text"], a["juz"], a["page"], a["hizbQuarter"], sajda, a["number"]])
    total += len(ayahs)
    surahs.append({"n": s["number"], "name": s["name"], "en": s["englishName"],
                   "tr": s["englishNameTranslation"], "type": s["revelationType"], "ayahs": ayahs})

assert len(surahs) == 114, "expected 114 surahs"
assert total == 6236, f"expected 6236 ayahs, got {total}"
assert len(surahs[1]["ayahs"]) == 286 and len(surahs[0]["ayahs"]) == 7
assert surahs[113]["ayahs"][-1][5] == 6236
pages = max(a[2] for s in surahs for a in s["ayahs"])
assert pages == 604, f"expected 604 pages, got {pages}"

payload = {"source": "Tanzil Project — Uthmani text (tanzil.net), via api.alquran.cloud edition quran-uthmani",
           "edition": data["edition"]["identifier"], "surahs": surahs}
raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
payload["sha256"] = hashlib.sha256(raw.encode()).hexdigest()
with open(out, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
print(f"OK: 114 surahs, {total} ayahs, {pages} pages -> {out}")
