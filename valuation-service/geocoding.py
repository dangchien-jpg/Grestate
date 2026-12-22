from collections import OrderedDict
import json
from pathlib import Path
import unicodedata
import os
import threading
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from fastapi import HTTPException
from features import BOUNDS, canonical_district, normalize_location

_lock = threading.Lock()
_cache = OrderedDict()
_last_call = 0.0
_TTL = 86400


def key_name(value):
    name = normalize_location(value).casefold().replace("đ", "d")
    return "".join(c for c in unicodedata.normalize("NFD", name) if not unicodedata.combining(c))


def load_wards():
    rows = json.loads(Path(__file__).with_name("wards.json").read_text("utf8"))["wards"]
    for district, ward, polygons in rows:
        points = [point for polygon in polygons for point in polygon[0]]
        if not points:
            continue
        xs, ys = zip(*[point[:2] for point in points])
        yield canonical_district(district), normalize_location(ward), polygons, (min(xs), min(ys), max(xs), max(ys))


WARDS = list(load_wards())


def inside_ring(x, y, ring):
    inside = False
    a, b = ring[-1][:2]
    for point in ring:
        c, d = point[:2]
        if (b > y) != (d > y) and x < a + (y - b) * (c - a) / (d - b):
            inside = not inside
        a, b = c, d
    return inside


def ward_at(x, y):
    for district, ward, polygons, (west, south, east, north) in WARDS:
        if west <= x <= east and south <= y <= north:
            for polygon in polygons:
                if inside_ring(x, y, polygon[0]) and not any(inside_ring(x, y, hole) for hole in polygon[1:]):
                    return district, ward
    return "", ""


def find_street(results, street, ward, district):
    for result in results:
        address = result.get("address", {})
        road = address.get("road") or result.get("name", "")
        if key_name(road) != key_name(street):
            continue
        geometry = result.get("geojson", {})
        lines = geometry.get("coordinates", [])
        if geometry.get("type") == "LineString":
            lines = [lines]
        elif geometry.get("type") != "MultiLineString":
            lines = []
        points = [(float(result["lon"]), float(result["lat"]))]
        for line in lines:
            points.extend(line)
        for point in points:
            x, y = point[:2]
            area, local = ward_at(x, y)
            if key_name(area) == key_name(district) and key_name(local) == key_name(ward):
                return {**result, "lon": x, "lat": y}
        if not ward_at(*points[0])[1] and any(key_name(v) == key_name(ward) for v in address.values()):
            return result
    return None


def local_pin(params):
    x, y = float(params["lon"]), float(params["lat"])
    area, ward = ward_at(x, y)
    if ward:
        return dict(lat=y, lon=x, district=area, ward=ward, street="", label=ward)


def lookup(kind, params):
    global _last_call
    key = (kind, tuple(sorted(params.items())))
    fallback = local_pin(params) if kind == "reverse" else None
    if not _lock.acquire(timeout=6):
        if fallback:
            return fallback
        raise HTTPException(429, "Tra cứu địa chỉ đang bận. Vui lòng thử lại.")
    try:
        now = time.monotonic()
        cached = _cache.get(key)
        if cached and now - cached[0] < _TTL:
            _cache.move_to_end(key)
            return cached[1]
        base = os.getenv("GEOCODER_URL", "https://nominatim.openstreetmap.org").rstrip("/")
        query = {"format": "json", "accept-language": "vi", "addressdetails": "1", **params}
        if kind == "search":
            query.update(limit="8", countrycodes="vn", bounded="1",
                         viewbox=f"{BOUNDS['west']},{BOUNDS['north']},{BOUNDS['east']},{BOUNDS['south']}")
        parts = [part.strip() for part in params.get("q", "").split(",")]
        street = parts[0] if len(parts) == 5 else ""
        searches = [params.get("q")]
        if street:
            query.update(polygon_geojson="1", dedupe="0")
            searches.append(", ".join([street, *parts[3:]]))
            for area, local, _, bounds in WARDS:
                if key_name(area) == key_name(parts[2]) and key_name(local) == key_name(parts[1]):
                    west, south, east, north = bounds
                    query["viewbox"] = f"{west},{north},{east},{south}"
                    query["bounded"] = "0"
                    break
        item = None
        for search in searches:
            if search:
                query["q"] = search
            time.sleep(max(0, 1.1 - (time.monotonic() - _last_call)))
            _last_call = time.monotonic()
            request = Request(f"{base}/{kind}?{urlencode(query)}", headers={"User-Agent": os.getenv("GEOCODER_USER_AGENT", "GrestateValuation/2.0 (property-location lookup)")})
            try:
                with urlopen(request, timeout=8) as response:
                    data = json.load(response)
            except Exception as error:
                if fallback:
                    return fallback
                raise HTTPException(503, "Không tra cứu được địa chỉ. Bạn có thể ghim vị trí trên bản đồ.") from error
            if kind != "search":
                item = data
                break
            if not street:
                item = data[0] if data else None
                break
            item = find_street(data, street, parts[1], parts[2])
            if item:
                break
        result = None
        if item and "lat" in item and "lon" in item:
            lat, lon = float(item["lat"]), float(item["lon"])
            if BOUNDS["south"] <= lat <= BOUNDS["north"] and BOUNDS["west"] <= lon <= BOUNDS["east"]:
                address = item.get("address", {})
                district = next((canonical_district(address.get(key, "")) for key in ["city_district", "county", "suburb"] if canonical_district(address.get(key, ""))), "")
                ward_keys = ("ward", "quarter", "suburb", "village", "city_district", "neighbourhood", "hamlet")
                wards = [normalize_location(address[key]) for key in ward_keys if address.get(key)]
                result = {"wardCandidates": wards, "lat": lat, "lon": lon, "street": normalize_location(address.get("road", "")),
                          "district": district, "label": item.get("display_name", "")}
        if kind == "reverse" or result:
            x = float(params["lon"]) if kind == "reverse" else result["lon"]
            y = float(params["lat"]) if kind == "reverse" else result["lat"]
            area, ward = ward_at(x, y)
            if ward:
                result = result or {"street": "", "label": ""}
                result.update(lat=y, lon=x, district=area, wardCandidates=[ward], ward=ward)
        _cache[key] = (time.monotonic(), result)
        _cache.move_to_end(key)
        while len(_cache) > 2000:
            _cache.popitem(last=False)
        return result
    finally:
        _lock.release()
