#!/usr/bin/env python3
"""Project + simplify world country polygons into compact JS path data."""
import json, math
from pathlib import Path

ROOT = Path(__file__).parent
geo = json.loads((ROOT / "assets/world.geojson").read_text())

COUNTRIES = [
 ("USA","United States","USA","NA"),("CAN","Canada","Canada","NA"),("PRI","Puerto Rico","Puerto Rico","NA"),
 ("MEX","Mexico","Mexico","LATAM"),("BRA","Brazil","Brazil","LATAM"),("COL","Colombia","Colombia","LATAM"),
 ("CHL","Chile","Chile","LATAM"),("PER","Peru","Peru","LATAM"),("ARG","Argentina","Argentina","LATAM"),
 ("ECU","Ecuador","Ecuador","LATAM"),("GTM","Guatemala","Guatemala","LATAM"),("DOM","Dominican Republic","Dominican Republic","LATAM"),
 ("CRI","Costa Rica","Costa Rica","LATAM"),("PAN","Panama","Panama","LATAM"),("URY","Uruguay","Uruguay","LATAM"),
 ("PRY","Paraguay","Paraguay","LATAM"),("BOL","Bolivia","Bolivia","LATAM"),("HND","Honduras","Honduras","LATAM"),
 ("GBR","United Kingdom","England","EUR"),("DEU","Germany","Germany","EUR"),("FRA","France","France","EUR"),
 ("ITA","Italy","Italy","EUR"),("ESP","Spain","Spain","EUR"),("NLD","Netherlands","Netherlands","EUR"),
 ("BEL","Belgium","Belgium","EUR"),("POL","Poland","Poland","EUR"),("SWE","Sweden","Sweden","EUR"),
 ("NOR","Norway","Norway","EUR"),("DNK","Denmark","Denmark","EUR"),("FIN","Finland","Finland","EUR"),
 ("AUT","Austria","Austria","EUR"),("CHE","Switzerland","Switzerland","EUR"),("PRT","Portugal","Portugal","EUR"),
 ("IRL","Ireland","Ireland","EUR"),("CZE","Czech Republic","Czech Republic","EUR"),("GRC","Greece","Greece","EUR"),
 ("ROU","Romania","Romania","EUR"),("HUN","Hungary","Hungary","EUR"),("UKR","Ukraine","Ukraine","EUR"),
 ("BGR","Bulgaria","Bulgaria","EUR"),
 ("JPN","Japan","Japan","APAC"),("KOR","South Korea","South Korea","APAC"),("AUS","Australia","Australia","APAC"),
 ("IND","India","India","APAC"),("IDN","Indonesia","Indonesia","APAC"),("PHL","Philippines","Philippines","APAC"),
 ("THA","Thailand","Thailand","APAC"),("VNM","Vietnam","Vietnam","APAC"),("MYS","Malaysia","Malaysia","APAC"),
 ("SGP","Singapore",None,"APAC"),("NZL","New Zealand","New Zealand","APAC"),("BGD","Bangladesh","Bangladesh","APAC"),
 ("LKA","Sri Lanka","Sri Lanka","APAC"),
 ("CHN","China","China","GC"),("TWN","Taiwan","Taiwan","GC"),("HKG","Hong Kong",None,"GC"),("MAC","Macau",None,"GC"),
 ("ZAF","South Africa","South Africa","AME"),("NGA","Nigeria","Nigeria","AME"),("EGY","Egypt","Egypt","AME"),
 ("SAU","Saudi Arabia","Saudi Arabia","AME"),("ARE","United Arab Emirates","United Arab Emirates","AME"),
 ("TUR","Turkey","Turkey","AME"),("ISR","Israel","Israel","AME"),("MAR","Morocco","Morocco","AME"),
 ("KEN","Kenya","Kenya","AME"),("DZA","Algeria","Algeria","AME"),("GHA","Ghana","Ghana","AME"),
 ("JOR","Jordan","Jordan","AME"),("KWT","Kuwait","Kuwait","AME"),("QAT","Qatar","Qatar","AME"),
 ("OMN","Oman","Oman","AME"),("TUN","Tunisia","Tunisia","AME"),("ETH","Ethiopia","Ethiopia","AME"),
 ("CIV","Ivory Coast","Ivory Coast","AME"),
]

W, H = 1000.0, 470.0
LON0, LON1 = -170.0, 180.0
LAT0, LAT1 = -56.0, 79.0

def miller_y(lat):
    lat = max(min(lat, 85.0), -85.0)
    return 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))

y0, y1 = miller_y(LAT0), miller_y(LAT1)
SX = W / (LON1 - LON0)
SY = H / (y1 - y0)

def project(lon, lat):
    x = (lon - LON0) * SX
    y = (y1 - miller_y(lat)) * SY
    return (x, y)

def ring_area(ring):
    a = 0.0
    for i in range(len(ring) - 1):
        a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(a) / 2

def douglas_peucker(pts, tol):
    if len(pts) < 3:
        return pts
    # iterative DP
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        ax, ay = pts[a]; bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-9
        maxd, idx = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L
            if d > maxd:
                maxd, idx = d, i
        if maxd > tol:
            keep[idx] = True
            stack.append((a, idx)); stack.append((idx, b))
    return [p for p, k in zip(pts, keep) if k]

def ring_to_path(ring):
    if len(ring) < 4:
        return ""
    pts = [project(lon, lat) for lon, lat in ring]
    # drop closing duplicate for open-polyline simplification
    if len(pts) > 1 and abs(pts[0][0] - pts[-1][0]) < 1e-6 and abs(pts[0][1] - pts[-1][1]) < 1e-6:
        pts = pts[:-1]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    if max(xs) < -20 or min(xs) > W + 20:
        return ""
    if (max(xs) - min(xs)) + (max(ys) - min(ys)) < 1.6:
        return ""
    pts = douglas_peucker(pts, 0.38)
    if len(pts) < 3:
        return ""
    return "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z"

def geom_paths(geom):
    paths, biggest = [], None
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    for poly in polys:
        outer = poly[0]
        area = ring_area(outer)
        d = ring_to_path(outer)
        if not d:
            continue
        paths.append(d)
        if biggest is None or area > biggest[0]:
            # centroid via bbox of projected outer ring
            pts = [project(lon, lat) for lon, lat in outer]
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            biggest = (area, cx, cy, pts)
    return paths, biggest

feat_by_name = {}
for f in geo["features"]:
    nm = f["properties"].get("name")
    if nm:
        feat_by_name[nm] = f

out_paths, out_cent, missing = {}, {}, []
for iso, name, gname, region in COUNTRIES:
    f = feat_by_name.get(gname) if gname else None
    if f is None:
        missing.append((iso, name))
        continue
    paths, big = geom_paths(f["geometry"])
    if not paths:
        missing.append((iso, name)); continue
    out_paths[iso] = "".join(paths)
    area, cx, cy, pts = big
    # centroid of largest polygon ring, snapped to its bounding box centre
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    out_cent[iso] = [round((min(xs) + max(xs)) / 2, 1), round((min(ys) + max(ys)) / 2, 1)]

# small states that have no polygon: hand-placed markers
markers = {"SGP": [779.0, 277.0], "HKG": [799.5, 224.5], "MAC": [795.5, 228.5]}
for k, v in markers.items():
    out_cent[k] = v
    out_paths.setdefault(k, "")

total = sum(len(v) for v in out_paths.values())
print(f"countries with geometry: {len([k for k,v in out_paths.items() if v])}/{len(COUNTRIES)}  path bytes: {total}")
print("missing:", missing)

js = "// Auto-generated country geometry (Miller projection, 1000x470).\n"
js += "window.WORLD_GEO=" + json.dumps(out_paths, separators=(",", ":")) + ";\n"
js += "window.WORLD_CENTROID=" + json.dumps(out_cent, separators=(",", ":")) + ";\n"
js += "window.WORLD_VIEW={w:1000,h:470};\n"
(ROOT / "src/world-geo.js").write_text(js)
print("wrote", (ROOT / "src/world-geo.js").stat().st_size, "bytes")
