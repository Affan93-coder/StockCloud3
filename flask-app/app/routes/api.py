"""Weather-based inventory recommendation API routes."""

import os
from datetime import datetime

import requests
from flask import Blueprint, jsonify, request

api_bp = Blueprint("api", __name__)

OWM_API_KEY = os.getenv("OWM_API_KEY", "")
OWM_BASE = "https://api.openweathermap.org/data/2.5"

# ---------------------------------------------------------------------------
# Product catalogue — each item has a base stock level and weather triggers
# ---------------------------------------------------------------------------
PRODUCTS = [
    {"sku": "UM-001", "product": "Umbrellas",          "category": "Weather Protection", "base_stock": 100},
    {"sku": "RJ-002", "product": "Rain Jackets",        "category": "Apparel",            "base_stock": 80},
    {"sku": "RB-003", "product": "Waterproof Boots",    "category": "Footwear",           "base_stock": 60},
    {"sku": "SC-004", "product": "Sunscreen SPF 50",    "category": "Health & Beauty",    "base_stock": 120},
    {"sku": "SG-005", "product": "Sunglasses",          "category": "Accessories",        "base_stock": 90},
    {"sku": "EF-006", "product": "Electric Fans",       "category": "Home & Garden",      "base_stock": 50},
    {"sku": "HB-007", "product": "Hot Beverages",       "category": "Beverages",          "base_stock": 200},
    {"sku": "CB-008", "product": "Cold Beverages",      "category": "Beverages",          "base_stock": 180},
    {"sku": "IC-009", "product": "Ice Cream",           "category": "Food",               "base_stock": 150},
    {"sku": "WC-010", "product": "Winter Coats",        "category": "Apparel",            "base_stock": 70},
    {"sku": "SS-011", "product": "Snow Shovels",        "category": "Tools",              "base_stock": 40},
    {"sku": "DI-012", "product": "De-Icing Salt",       "category": "Tools",              "base_stock": 80},
    {"sku": "PH-013", "product": "Portable Heaters",    "category": "Home & Garden",      "base_stock": 45},
    {"sku": "AM-014", "product": "Allergy Medicine",    "category": "Health & Beauty",    "base_stock": 100},
    {"sku": "WG-015", "product": "Gardening Gloves",    "category": "Home & Garden",      "base_stock": 60},
    {"sku": "BB-016", "product": "BBQ Supplies",        "category": "Food",               "base_stock": 80},
]


def _get_adjustments(weather_id: int, temp_c: float, wind_speed: float) -> dict[str, int]:
    """
    Return a mapping of SKU → percent adjustment based on weather conditions.
    Positive = stock up, Negative = stock down.
    """
    adj: dict[str, int] = {}

    # Rain / Drizzle (2xx thunderstorm, 3xx drizzle, 5xx rain)
    if weather_id < 600:
        adj.update({
            "UM-001": +50, "RJ-002": +40, "RB-003": +35,
            "HB-007": +30, "CB-008": -20, "SC-004": -30,
            "SG-005": -25, "EF-006": -15, "IC-009": -20,
            "BB-016": -30,
        })

    # Snow / Ice (6xx)
    if 600 <= weather_id < 700:
        adj.update({
            "SS-011": +70, "DI-012": +60, "WC-010": +50,
            "PH-013": +45, "HB-007": +40, "RB-003": +30,
            "CB-008": -40, "EF-006": -40, "IC-009": -50,
            "SC-004": -20, "BB-016": -40,
        })

    # Fog / Atmosphere (7xx)
    if 700 <= weather_id < 800:
        adj.update({
            "HB-007": +15, "WC-010": +10})

    # Clear sky (800)
    if weather_id == 800:
        if temp_c >= 30:
            adj.update({
                "SC-004": +60, "SG-005": +50, "CB-008": +50,
                "EF-006": +55, "IC-009": +60, "BB-016": +45,
                "WC-010": -30, "PH-013": -40, "HB-007": -20,
                "SS-011": -50, "DI-012": -50,
            })
        elif temp_c >= 20:
            adj.update({
                "SC-004": +35, "SG-005": +30, "CB-008": +30,
                "IC-009": +30, "BB-016": +30, "EF-006": +20,
            })
        else:  # Cool but clear
            adj.update({
                "SC-004": +10, "HB-007": +10, "WC-010": +10,
            })

    # Cloudy (8xx except 800)
    if 801 <= weather_id <= 804:
        if temp_c < 10:
            adj.update({"HB-007": +20, "WC-010": +20})

    # Temperature-only adjustments (supplement weather-based)
    if temp_c < 5:
        adj["PH-013"] = adj.get("PH-013", 0) + 30
        adj["HB-007"] = adj.get("HB-007", 0) + 20
        adj["WC-010"] = adj.get("WC-010", 0) + 20

    elif temp_c >= 35:
        adj["EF-006"] = adj.get("EF-006", 0) + 30
        adj["CB-008"] = adj.get("CB-008", 0) + 20
        adj["SC-004"] = adj.get("SC-004", 0) + 20

    # High wind — allergy medicine
    if wind_speed >= 10:
        adj["AM-014"] = adj.get("AM-014", 0) + 20

    return adj


def _priority(pct: int) -> str:
    if abs(pct) >= 40:
        return "high"
    if abs(pct) >= 20:
        return "medium"
    return "low"


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@api_bp.route("/health")
def health():
    return jsonify({"status": "ok"})


@api_bp.route("/weather")
def get_weather():
    city = request.args.get("city", "London")
    if not OWM_API_KEY:
        return jsonify({"error": "OWM_API_KEY not configured"}), 500

    try:
        resp = requests.get(
            f"{OWM_BASE}/weather",
            params={"q": city, "appid": OWM_API_KEY, "units": "metric"},
            timeout=8,
        )
        resp.raise_for_status()
    except requests.RequestException as exc:
        return jsonify({"error": str(exc)}), 502

    d = resp.json()
    return jsonify({
        "city":        d["name"],
        "country":     d["sys"]["country"],
        "temperature": round(d["main"]["temp"], 1),
        "feels_like":  round(d["main"]["feels_like"], 1),
        "humidity":    d["main"]["humidity"],
        "wind_speed":  round(d["wind"]["speed"], 1),
        "condition":   d["weather"][0]["main"],
        "description": d["weather"][0]["description"].capitalize(),
        "icon":        d["weather"][0]["icon"],
        "weather_id":  d["weather"][0]["id"],
        "timestamp":   datetime.utcnow().isoformat() + "Z",
    })


@api_bp.route("/recommendations")
def get_recommendations():
    city = request.args.get("city", "London")
    if not OWM_API_KEY:
        return jsonify({"error": "OWM_API_KEY not configured"}), 500

    try:
        resp = requests.get(
            f"{OWM_BASE}/weather",
            params={"q": city, "appid": OWM_API_KEY, "units": "metric"},
            timeout=8,
        )
        resp.raise_for_status()
    except requests.RequestException as exc:
        return jsonify({"error": str(exc)}), 502

    d = resp.json()
    weather_id = d["weather"][0]["id"]
    temp_c = d["main"]["temp"]
    wind_speed = d["wind"]["speed"]

    adjustments = _get_adjustments(weather_id, temp_c, wind_speed)

    recs = []
    for p in PRODUCTS:
        pct = adjustments.get(p["sku"], 0)
        recommended = max(0, round(p["base_stock"] * (1 + pct / 100)))
        recs.append({
            "sku":              p["sku"],
            "product":          p["product"],
            "category":         p["category"],
            "base_stock":       p["base_stock"],
            "recommended_stock": recommended,
            "adjustment_pct":   pct,
            "priority":         _priority(pct),
        })

    # Sort: highest absolute adjustment first
    recs.sort(key=lambda r: abs(r["adjustment_pct"]), reverse=True)

    weather_summary = {
        "city":        d["name"],
        "country":     d["sys"]["country"],
        "temperature": round(temp_c, 1),
        "condition":   d["weather"][0]["main"],
        "description": d["weather"][0]["description"].capitalize(),
        "icon":        d["weather"][0]["icon"],
        "weather_id":  weather_id,
    }

    return jsonify({
        "city":            d["name"],
        "weather":         weather_summary,
        "recommendations": recs,
        "generated_at":    datetime.utcnow().isoformat() + "Z",
    })


@api_bp.route("/categories")
def get_categories():
    from collections import OrderedDict
    cats: dict[str, list[str]] = {}
    for p in PRODUCTS:
        cats.setdefault(p["category"], []).append(p["product"])

    return jsonify({
        "categories": [
            {"name": cat, "products": prods} for cat, prods in cats.items()
        ]
    })
