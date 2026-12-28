"""สร้างเส้นประเทศเพื่อนบ้านและแม่น้ำสำหรับพื้นหลังแผนที่ (บล็อก const LAND ใน index.html)
ข้อมูล Natural Earth (public domain): github.com/nvkelso/natural-earth-vector โฟลเดอร์ geojson
ใช้: python3 tools/map_land.py ne_50m_admin_0_countries.geojson ne_10m_rivers_lake_centerlines.geojson index.html
ต้องมี shapely
"""
import json, re, sys
from shapely.geometry import shape, box, LineString
from shapely.ops import transform, unary_union, linemerge
COUNTRIES, RIVERS, HTML = sys.argv[1:4]
# พิกัดเดียวกับ GEO (tools/geo_web.py): ลองจิจูด/ละติจูด -> หน่วยกระดาน
def proj(lon, lat, z=None): return ((lon - 97.0) * 93.255 + 11.3, (20.8 - lat) * 95.9 + 10.8)
FRAME = box(-30, -30, 895, 1540)

def d(coords, close):
    return "M" + "L".join("%d %d" % (round(x), round(y)) for x, y in (coords[:-1] if close else coords)) + ("Z" if close else "")

lands = []
for f in json.load(open(COUNTRIES, encoding="utf-8"))["features"]:
    if f["properties"]["ADM0_A3"] in ("MMR", "LAO", "KHM", "VNM", "MYS", "CHN", "IDN"):
        lands.append(transform(proj, shape(f["geometry"])).buffer(0).intersection(FRAME))
land = unary_union([g.buffer(1.5) for g in lands]).simplify(1.6)
nb = "".join(d(list(p.exterior.coords), True) for p in getattr(land, "geoms", [land]) if p.area > 60)
borders = []
for i, a in enumerate(lands):
    for b in lands[i + 1:]:
        s = a.buffer(.6).boundary.intersection(b.buffer(.6)).simplify(2)
        borders += [g for g in getattr(s, "geoms", [s]) if isinstance(g, LineString) and g.length > 20]

rivers = {"big": [], "small": []}
for f in json.load(open(RIVERS, encoding="utf-8"))["features"]:
    n = f["properties"].get("name_en")
    k = "big" if n in ("Mekong", "Chao Phraya", "Salween") else "small" if n in ("Ping", "Yom", "Mun", "Chi", "Mae Klong") else None
    if k and f["geometry"]: rivers[k].append(transform(proj, shape(f["geometry"])).intersection(FRAME))
def lines(gs):
    u = unary_union(gs); u = linemerge(u) if u.geom_type == "MultiLineString" else u
    return "".join(d(list(g.simplify(1.2).coords), False) for g in getattr(u, "geoms", [u]) if g.length > 12)
out = {"nb": nb, "nbLines": "".join(d(list(g.coords), False) for g in borders), "big": lines(rivers["big"]), "small": lines(rivers["small"])}
line = "const LAND=" + json.dumps(out, separators=(",", ":")) + ";"
html = open(HTML, encoding="utf-8").read()
if re.search(r"^const LAND=.*$", html, re.M): html = re.sub(r"^const LAND=.*$", lambda m: line, html, flags=re.M)
else: html = re.sub(r"^(const GEO=.*)$", lambda m: m.group(1) + "\n" + line, html, count=1, flags=re.M)
open(HTML, "w", encoding="utf-8").write(html)
print({k: len(v) for k, v in out.items()})
