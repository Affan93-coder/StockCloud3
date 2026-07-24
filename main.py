import os
import logging
import requests
from flask import Flask, jsonify, request, render_template
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException

# -----------------------------------
# Logging Configuration
# -----------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

# -----------------------------------
# App Setup & Environment Variables
# -----------------------------------
app = Flask(__name__)

OWM_API_KEY = os.getenv("OWM_API_KEY")
TWILIO_SID = os.getenv("TWILIO_SID")
TWILIO_TOKEN = os.getenv("TWILIO_TOKEN")
TWILIO_FROM_NUMBER = os.getenv("TWILIO_PHONE_NUMBER")

# -----------------------------------
# Safe Twilio Initialization
# -----------------------------------
twilio_client = None

if TWILIO_SID and TWILIO_TOKEN:
    try:
        twilio_client = Client(TWILIO_SID, TWILIO_TOKEN)
        logger.info("Twilio client initialized successfully.")
    except Exception as e:
        logger.error("Failed to initialize Twilio client: %s", e)
else:
    logger.warning("Twilio credentials not fully provided. SMS functionality will be disabled.")

# -----------------------------------
# Business Rules Configuration
# -----------------------------------
CATEGORY_RULES = {
    "warm_beverages": {
        "display_name": "Warm Beverages",
        "cold_boost_pct": 1.5,       # +1.5% per degree below 22°C
        "heat_penalty_pct": -2.0,    # -2.0% per degree above 30°C
        "rain_craving": 30.0,        # High craving during rain
        "rain_mobility_penalties": {"light": 0.0, "moderate": 5.0, "heavy": 20.0}
    },
    "hot_snacks": {
        "display_name": "Hot Snacks",
        "cold_boost_pct": 2.0,       # +2.0% per degree below 24°C
        "heat_penalty_pct": -2.5,    # -2.5% per degree above 32°C
        "rain_craving": 25.0,        
        "rain_mobility_penalties": {"light": 5.0, "moderate": 20.0, "heavy": 55.0}
    },
    "cold_beverages": {
        "display_name": "Cold Beverages",
        "cold_boost_pct": -3.0,      
        "heat_penalty_pct": 3.5,     # Large surge when heat > 32°C
        "rain_craving": -15.0,
        "rain_mobility_penalties": {"light": 10.0, "moderate": 30.0, "heavy": 60.0}
    },
    "dairy_chaas_lassi": {
        "display_name": "Dairy (Chaas / Lassi)",
        "cold_boost_pct": -1.5,
        "heat_penalty_pct": 2.5,     
        "rain_craving": 0.0,
        "rain_mobility_penalties": {"light": 5.0, "moderate": 15.0, "heavy": 35.0}
    },
    "general_staples": {
        "display_name": "General Staples",
        "cold_boost_pct": 0.0,
        "heat_penalty_pct": 0.0,
        "rain_craving": 10.0,        # Stockpiling factor
        "rain_mobility_penalties": {"light": 0.0, "moderate": 10.0, "heavy": 30.0}
    }
}

ENTERPRISE_CONFIGS = {
    "standard_vendor": {"label": "Standard Vendor", "buffer_pct": 0, "range_spread": 8},
    "retail_chain": {"label": "Retail Chain", "buffer_pct": 5, "range_spread": 4},
}

# -----------------------------------
# Helper Services
# -----------------------------------
def send_alert(to_number: str, message: str):
    if twilio_client is None or not TWILIO_FROM_NUMBER:
        logger.error("SMS trigger failed: Twilio credentials/client missing.")
        return None

    try:
        sms = twilio_client.messages.create(
            body=message.strip(),
            from_=TWILIO_FROM_NUMBER,
            to=to_number.strip(),
        )
        logger.info("SMS sent successfully to %s. SID: %s", to_number, sms.sid)
        return sms
    except Exception as e:
        logger.exception("Unexpected error while sending SMS: %s", e)
        return None


def get_forecast(city: str):
    """
    Fetches weather forecast from OpenWeatherMap or provides a safe
    fallback mock if OWM_API_KEY is not configured.
    """
    if not OWM_API_KEY:
        logger.warning("OWM_API_KEY environment variable is not set. Using fallback mock data.")
        # Safe fallback mock data for testing
        return 32.0, 10.0, "none"

    url = "https://api.openweathermap.org/data/2.5/forecast"
    params = {"q": city, "appid": OWM_API_KEY, "units": "metric"}

    try:
        response = requests.get(url, params=params, timeout=10)

        if response.status_code == 404:
            raise ValueError(f"City '{city}' was not found.")

        response.raise_for_status()
        data = response.json()

        if "list" not in data or not data["list"]:
            raise ValueError(f"Could not retrieve forecast list for city: '{city}'.")

        first = data["list"][0]
        temp = float(first["main"]["temp"])

        raw_pop = first.get("pop")
        rain_prob = float(raw_pop) * 100 if raw_pop is not None else 0.0

        rain_mm = 0.0
        if "rain" in first:
            rain_mm = float(first["rain"].get("3h", first["rain"].get("1h", 0.0)))

        # AUTOMATIC RAIN INTENSITY PREDICTION
        if rain_prob < 25:
            rain_intensity = "none"
        elif rain_mm > 8.0 or rain_prob > 85:
            rain_intensity = "heavy"
        elif rain_mm > 2.0 or rain_prob > 55:
            rain_intensity = "moderate"
        else:
            rain_intensity = "light"

        return temp, rain_prob, rain_intensity

    except requests.exceptions.RequestException as e:
        raise ConnectionError(f"Failed to connect to OpenWeatherMap API: {e}")


def calculate_recommendation(category: str, baseline_units: float, temp: float, rain_prob: float, rain_intensity: str, tier: str = "standard_vendor"):
    rule = CATEGORY_RULES.get(category, CATEGORY_RULES["general_staples"])
    config = ENTERPRISE_CONFIGS.get(tier, ENTERPRISE_CONFIGS["standard_vendor"])

    net_multiplier = 1.0

    # 1. Temperature Multiplier
    cold_boost = rule.get("cold_boost_pct", 0.0)
    heat_penalty = rule.get("heat_penalty_pct", 0.0)

    if temp < 22 and cold_boost != 0:
        boost = ((22 - temp) * cold_boost) / 100.0
        net_multiplier += boost
    elif temp > 30 and heat_penalty != 0:
        # Properly applies heat effect whether heat_penalty_pct is passed positive or negative
        penalty = ((temp - 30) * heat_penalty) / 100.0
        net_multiplier += penalty

    # 2. Rain Multiplier (Craving Factor vs Foot-Traffic Mobility Drop)
    if rain_prob >= 25 and rain_intensity != "none":
        craving = rule.get("rain_craving", 0.0)
        mobility_penalties = rule.get("rain_mobility_penalties", {})
        mobility_penalty = mobility_penalties.get(rain_intensity, 10.0)

        prob_scale = rain_prob / 100.0
        effective_rain_impact = ((craving - mobility_penalty) / 100.0) * prob_scale
        net_multiplier += effective_rain_impact

    net_multiplier = max(0.2, net_multiplier)

    # 3. Buffer & Spread Calculation
    adjusted_baseline = baseline_units * (1 + (config["buffer_pct"] / 100.0))
    center_units = adjusted_baseline * net_multiplier

    spread = config["range_spread"]
    low_calc = max(0, round(center_units * (1 - (spread / 100.0))))
    high_calc = max(0, round(center_units * (1 + (spread / 100.0))))

    return min(low_calc, high_calc), max(low_calc, high_calc)


# -----------------------------------
# Web & API Endpoints
# -----------------------------------
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/recommend", methods=["GET"])
def api_recommend():
    try:
        city = request.args.get("city", "Ahmedabad").strip()

        # Robust normalization: handles space (" "), dash ("-"), and snake_case
        category_raw = request.args.get("category", "hot_snacks").strip()
        category = category_raw.lower().replace(" ", "_").replace("-", "_")

        tier_raw = request.args.get("tier", "standard_vendor").strip()
        tier = tier_raw.lower().replace(" ", "_").replace("-", "_")

        should_send_sms = request.args.get("send_sms", "false").lower() in ["true", "1", "yes"]
        to_phone = request.args.get("phone", "").strip()

        # Check category existence safely
        if category not in CATEGORY_RULES:
            logger.warning("Category '%s' (raw: '%s') not found in CATEGORY_RULES", category, category_raw)
            return jsonify({
                "error": f"Invalid category '{category_raw}'. Valid categories: {list(CATEGORY_RULES.keys())}"
            }), 400

        if tier not in ENTERPRISE_CONFIGS:
            return jsonify({
                "error": f"Invalid tier '{tier_raw}'. Valid tiers: {list(ENTERPRISE_CONFIGS.keys())}"
            }), 400

        try:
            baseline = float(request.args.get("baseline", 150))
            if baseline < 0:
                raise ValueError
        except (ValueError, TypeError):
            return jsonify({"error": "Baseline units must be a valid non-negative number."}), 400

        # Predict weather & rain intensity automatically
        temp, rain_prob, predicted_rain_intensity = get_forecast(city)

        low, high = calculate_recommendation(
            category, baseline, temp, rain_prob, rain_intensity=predicted_rain_intensity, tier=tier
        )

        response_payload = {
            "city": city,
            "category": category,
            "tier": tier,
            "temp": temp,
            "rain_prob": rain_prob,
            "rain_intensity": predicted_rain_intensity,
            "suggested_range": [low, high],
            "sms_sent": False
        }

        if should_send_sms and to_phone:
            sms_text = f"StockAlert for {city}: Suggested {category} inventory is {low}-{high} units."
            sms_result = send_alert(to_phone, sms_text)
            response_payload["sms_sent"] = bool(sms_result)

        return jsonify(response_payload), 200

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except ConnectionError as e:
        return jsonify({"error": str(e)}), 502
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 500
    except Exception as e:
        logger.exception("Unexpected error in /api/recommend: %s", e)
        return jsonify({"error": f"An unexpected server error occurred: {str(e)}"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=81, debug=False)