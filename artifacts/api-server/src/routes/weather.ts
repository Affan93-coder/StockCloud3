/**
 * Weather & inventory recommendation routes.
 * Calls OpenWeatherMap directly over HTTPS — no Flask dependency.
 *
 * Recommendation logic covers 10 retail categories across 4 weather modes:
 *   Hot/Summer · Cold/Winter · Rainy/Monsoon · Moderate/Fair
 */

import { Router } from "express";

const OWM_BASE = "https://api.openweathermap.org/data/2.5";

const router = Router();

// ---------------------------------------------------------------------------
// Product catalogue — 10 categories, ~50 SKUs
// ---------------------------------------------------------------------------
const PRODUCTS = [
  // 1. High-Surge Seasonal Specials
  { sku: "HS-001", product: "Water Bottles & Flasks",        category: "High-Surge Seasonal Specials",      base_stock: 120 },
  { sku: "HS-002", product: "Portable Mist Fans",            category: "High-Surge Seasonal Specials",      base_stock: 60  },
  { sku: "HS-003", product: "Instant Noodles",               category: "High-Surge Seasonal Specials",      base_stock: 200 },
  { sku: "HS-004", product: "Room Heaters",                  category: "High-Surge Seasonal Specials",      base_stock: 50  },
  { sku: "HS-005", product: "Raincoats",                     category: "High-Surge Seasonal Specials",      base_stock: 80  },
  { sku: "HS-006", product: "Tarpaulins",                    category: "High-Surge Seasonal Specials",      base_stock: 70  },
  { sku: "HS-007", product: "Festival Decoration Items",     category: "High-Surge Seasonal Specials",      base_stock: 90  },
  { sku: "HS-008", product: "Outdoor Picnic Mats",           category: "High-Surge Seasonal Specials",      base_stock: 60  },
  { sku: "HS-009", product: "Hot Water Bags",                category: "High-Surge Seasonal Specials",      base_stock: 75  },
  { sku: "HS-010", product: "Thermal Flasks",                category: "High-Surge Seasonal Specials",      base_stock: 80  },

  // 2. Food & Snacks
  { sku: "FS-001", product: "Ice Cream & Popsicles",         category: "Food & Snacks",                     base_stock: 150 },
  { sku: "FS-002", product: "Fresh Seasonal Fruits",         category: "Food & Snacks",                     base_stock: 120 },
  { sku: "FS-003", product: "Hot Fried Snacks & Fritters",   category: "Food & Snacks",                     base_stock: 100 },
  { sku: "FS-004", product: "Roasted Peanuts & Corn",        category: "Food & Snacks",                     base_stock: 100 },
  { sku: "FS-005", product: "Soups & Instant Meals",         category: "Food & Snacks",                     base_stock: 120 },
  { sku: "FS-006", product: "Watermelon & Chilled Produce",  category: "Food & Snacks",                     base_stock: 100 },
  { sku: "FS-007", product: "Bakery Items & Sandwiches",     category: "Food & Snacks",                     base_stock: 130 },
  { sku: "FS-008", product: "Dry Fruits & Winter Sweets",    category: "Food & Snacks",                     base_stock: 80  },

  // 3. Beverages
  { sku: "BV-001", product: "Cold Beverages & Juices",       category: "Beverages",                         base_stock: 200 },
  { sku: "BV-002", product: "Coconut Water & Lemonade",      category: "Beverages",                         base_stock: 150 },
  { sku: "BV-003", product: "Hot Tea & Coffee",              category: "Beverages",                         base_stock: 200 },
  { sku: "BV-004", product: "Hot Chocolate & Herbal Brews",  category: "Beverages",                         base_stock: 120 },
  { sku: "BV-005", product: "Electrolyte & ORS Drinks",      category: "Beverages",                         base_stock: 100 },
  { sku: "BV-006", product: "Purified Bottled Water",        category: "Beverages",                         base_stock: 180 },
  { sku: "BV-007", product: "Fresh Juices & Milkshakes",     category: "Beverages",                         base_stock: 120 },

  // 4. Clothing & Apparel
  { sku: "CA-001", product: "Light Cotton & Linen Wear",     category: "Clothing & Apparel",                base_stock: 100 },
  { sku: "CA-002", product: "UV Sleeves & Sun Hats",         category: "Clothing & Apparel",                base_stock: 80  },
  { sku: "CA-003", product: "Woolen Sweaters & Thermals",    category: "Clothing & Apparel",                base_stock: 90  },
  { sku: "CA-004", product: "Heavy Jackets & Mufflers",      category: "Clothing & Apparel",                base_stock: 70  },
  { sku: "CA-005", product: "Quick-Dry Waterproof Jackets",  category: "Clothing & Apparel",                base_stock: 80  },
  { sku: "CA-006", product: "Casual Denim & Light Hoodies",  category: "Clothing & Apparel",                base_stock: 110 },

  // 5. Footwear
  { sku: "FW-001", product: "Sandals & Flip-Flops",          category: "Footwear",                          base_stock: 120 },
  { sku: "FW-002", product: "Insulated Boots & Thick Socks", category: "Footwear",                          base_stock: 80  },
  { sku: "FW-003", product: "Rubber Rain Boots",             category: "Footwear",                          base_stock: 70  },
  { sku: "FW-004", product: "Sneakers & Casual Loafers",     category: "Footwear",                          base_stock: 100 },

  // 6. Health, Wellness & Pharmacy
  { sku: "HW-001", product: "Glucose Powder & ORS Packets",  category: "Health, Wellness & Pharmacy",       base_stock: 100 },
  { sku: "HW-002", product: "Heat Rash & Eye Drop Kits",     category: "Health, Wellness & Pharmacy",       base_stock: 80  },
  { sku: "HW-003", product: "Cough Drops & Throat Lozenges", category: "Health, Wellness & Pharmacy",       base_stock: 120 },
  { sku: "HW-004", product: "Cold & Flu Medication",         category: "Health, Wellness & Pharmacy",       base_stock: 100 },
  { sku: "HW-005", product: "Anti-Fungal & Mosquito Repellent", category: "Health, Wellness & Pharmacy",    base_stock: 90  },
  { sku: "HW-006", product: "Antiseptic & First Aid Basics", category: "Health, Wellness & Pharmacy",       base_stock: 80  },
  { sku: "HW-007", product: "Daily Multivitamins",           category: "Health, Wellness & Pharmacy",       base_stock: 100 },
  { sku: "HW-008", product: "Vapor Rubs & Immune Supplements", category: "Health, Wellness & Pharmacy",     base_stock: 80  },

  // 7. Personal Care & Skincare
  { sku: "PC-001", product: "Sunscreen & Aloe Vera Gel",     category: "Personal Care & Skincare",          base_stock: 120 },
  { sku: "PC-002", product: "Face Mist & Wet Wipes",         category: "Personal Care & Skincare",          base_stock: 100 },
  { sku: "PC-003", product: "Cold Creams & Petroleum Jelly", category: "Personal Care & Skincare",          base_stock: 90  },
  { sku: "PC-004", product: "Waterproof Sunscreen & Sanitizers", category: "Personal Care & Skincare",      base_stock: 100 },
  { sku: "PC-005", product: "Light Daily Moisturizer",       category: "Personal Care & Skincare",          base_stock: 110 },
  { sku: "PC-006", product: "Body Butter & Moisturizing Lotion", category: "Personal Care & Skincare",      base_stock: 90  },

  // 8. Household & Comfort Essentials
  { sku: "HC-001", product: "Table Fans & Air Cooler Pads",  category: "Household & Comfort Essentials",    base_stock: 60  },
  { sku: "HC-002", product: "Bamboo Mats & Blackout Curtains", category: "Household & Comfort Essentials",  base_stock: 50  },
  { sku: "HC-003", product: "Electric Blankets & Heavy Quilts", category: "Household & Comfort Essentials", base_stock: 60  },
  { sku: "HC-004", product: "Dehumidifier & Moisture Absorbers", category: "Household & Comfort Essentials", base_stock: 50 },
  { sku: "HC-005", product: "Drying Racks & Mosquito Swatters", category: "Household & Comfort Essentials", base_stock: 70  },
  { sku: "HC-006", product: "Indoor Plants & Home Decor",    category: "Household & Comfort Essentials",    base_stock: 80  },

  // 9. Weather Protection & Travel Gear
  { sku: "WP-001", product: "UV Umbrellas & Polarized Sunglasses", category: "Weather Protection & Travel Gear", base_stock: 100 },
  { sku: "WP-002", product: "Cooling Neck Towels",           category: "Weather Protection & Travel Gear",  base_stock: 80  },
  { sku: "WP-003", product: "Ear Muffs & Thermal Gloves",    category: "Weather Protection & Travel Gear",  base_stock: 70  },
  { sku: "WP-004", product: "Heavy-Duty Umbrellas & Rain Covers", category: "Weather Protection & Travel Gear", base_stock: 90 },
  { sku: "WP-005", product: "Waterproof Backpack Covers",    category: "Weather Protection & Travel Gear",  base_stock: 70  },
  { sku: "WP-006", product: "Light Sunglasses & Casual Caps", category: "Weather Protection & Travel Gear", base_stock: 90  },

  // 10. Commercial Vendor Supplies
  { sku: "VS-001", product: "Large Stall Awnings & Ice Boxes", category: "Commercial Vendor Supplies",      base_stock: 40  },
  { sku: "VS-002", product: "Misting Units & Battery Fans",  category: "Commercial Vendor Supplies",        base_stock: 35  },
  { sku: "VS-003", product: "Canvas Stall Covers & Portable Heaters", category: "Commercial Vendor Supplies", base_stock: 40 },
  { sku: "VS-004", product: "Insulated Tea & Coffee Dispensers", category: "Commercial Vendor Supplies",    base_stock: 30  },
  { sku: "VS-005", product: "Waterproof Tarps & Plastic Roll Sheets", category: "Commercial Vendor Supplies", base_stock: 60 },
  { sku: "VS-006", product: "Floor Pallets & Plastic Carry Bags", category: "Commercial Vendor Supplies",   base_stock: 80  },
  { sku: "VS-007", product: "Display Racks & Promotional Banners", category: "Commercial Vendor Supplies",  base_stock: 50  },
] as const;

type Sku = (typeof PRODUCTS)[number]["sku"];

// ---------------------------------------------------------------------------
// Weather mode classification
// ---------------------------------------------------------------------------
type WeatherMode = "hot" | "cold" | "rainy" | "moderate";

function classifyWeather(weatherId: number, tempC: number): WeatherMode {
  // Thunderstorm (2xx), Drizzle (3xx), Rain (5xx) → Rainy / Monsoon
  if (
    (weatherId >= 200 && weatherId < 300) ||
    (weatherId >= 300 && weatherId < 400) ||
    (weatherId >= 500 && weatherId < 600)
  ) return "rainy";

  // Snow / Ice (6xx) → Cold / Winter
  if (weatherId >= 600 && weatherId < 700) return "cold";

  // Atmosphere (fog, mist, haze — 7xx): temp-driven
  // Clear sky (800) + Clouds (801-804): temp-driven
  if (tempC >= 28) return "hot";
  if (tempC < 12)  return "cold";
  return "moderate";
}

// ---------------------------------------------------------------------------
// Adjustment tables — one entry per weather mode
// Format: { sku: percentageChange }  (positive = stock up, negative = stock down)
// ---------------------------------------------------------------------------
const HOT_ADJ: Partial<Record<Sku, number>> = {
  // High-Surge Seasonal Specials
  "HS-001": +60, "HS-002": +70, "HS-003": -30, "HS-004": -60,
  "HS-005": -40, "HS-006": -50, "HS-007":  +5, "HS-008": +35,
  "HS-009": -55, "HS-010": -40,
  // Food & Snacks
  "FS-001": +65, "FS-002": +35, "FS-003": -20, "FS-004": -25,
  "FS-005": -30, "FS-006": +55, "FS-007": +20, "FS-008": -40,
  // Beverages
  "BV-001": +65, "BV-002": +70, "BV-003": -30, "BV-004": -40,
  "BV-005": +55, "BV-006": +30, "BV-007": +40,
  // Clothing & Apparel
  "CA-001": +55, "CA-002": +60, "CA-003": -50, "CA-004": -55,
  "CA-005": -40, "CA-006": -10,
  // Footwear
  "FW-001": +60, "FW-002": -50, "FW-003": -35, "FW-004": +15,
  // Health, Wellness & Pharmacy
  "HW-001": +55, "HW-002": +45, "HW-003": -25, "HW-004": -30,
  "HW-005": +20, "HW-006": +10, "HW-007": +10, "HW-008": -20,
  // Personal Care & Skincare
  "PC-001": +65, "PC-002": +55, "PC-003": -40, "PC-004": +20,
  "PC-005": +15, "PC-006": -30,
  // Household & Comfort Essentials
  "HC-001": +70, "HC-002": +45, "HC-003": -55, "HC-004": -30,
  "HC-005": -20, "HC-006": +10,
  // Weather Protection & Travel Gear
  "WP-001": +65, "WP-002": +55, "WP-003": -50, "WP-004": -35,
  "WP-005": -25, "WP-006": +40,
  // Commercial Vendor Supplies
  "VS-001": +65, "VS-002": +70, "VS-003": -55, "VS-004": -45,
  "VS-005": -40, "VS-006": +10, "VS-007": +20,
};

const COLD_ADJ: Partial<Record<Sku, number>> = {
  // High-Surge Seasonal Specials
  "HS-001": +50, "HS-002": -60, "HS-003": +30, "HS-004": +70,
  "HS-005": +30, "HS-006": +20, "HS-007":  +5, "HS-008": -30,
  "HS-009": +65, "HS-010": +60,
  // Food & Snacks
  "FS-001": -50, "FS-002": -20, "FS-003": +40, "FS-004": +55,
  "FS-005": +65, "FS-006": -45, "FS-007": +15, "FS-008": +60,
  // Beverages
  "BV-001": -45, "BV-002": -55, "BV-003": +65, "BV-004": +70,
  "BV-005": -30, "BV-006": +10, "BV-007": -20,
  // Clothing & Apparel
  "CA-001": -45, "CA-002": -50, "CA-003": +65, "CA-004": +70,
  "CA-005": +25, "CA-006": +15,
  // Footwear
  "FW-001": -55, "FW-002": +65, "FW-003": +20, "FW-004": +10,
  // Health, Wellness & Pharmacy
  "HW-001": -20, "HW-002": -25, "HW-003": +60, "HW-004": +65,
  "HW-005": -10, "HW-006": +10, "HW-007": +15, "HW-008": +55,
  // Personal Care & Skincare
  "PC-001": -30, "PC-002": -20, "PC-003": +65, "PC-004": -15,
  "PC-005": +20, "PC-006": +60,
  // Household & Comfort Essentials
  "HC-001": -60, "HC-002": -40, "HC-003": +70, "HC-004": -20,
  "HC-005": -15, "HC-006": +10,
  // Weather Protection & Travel Gear
  "WP-001": -40, "WP-002": -50, "WP-003": +65, "WP-004": +20,
  "WP-005": +15, "WP-006": -30,
  // Commercial Vendor Supplies
  "VS-001": -50, "VS-002": -60, "VS-003": +70, "VS-004": +65,
  "VS-005": +20, "VS-006": +10, "VS-007":  +5,
};

const RAINY_ADJ: Partial<Record<Sku, number>> = {
  // High-Surge Seasonal Specials
  "HS-001": +30, "HS-002": -40, "HS-003": +65, "HS-004": +30,
  "HS-005": +70, "HS-006": +65, "HS-007": -20, "HS-008": -35,
  "HS-009": +25, "HS-010": +30,
  // Food & Snacks
  "FS-001": -30, "FS-002": -15, "FS-003": +65, "FS-004": +55,
  "FS-005": +50, "FS-006": -25, "FS-007": +10, "FS-008": +20,
  // Beverages
  "BV-001": -25, "BV-002": -35, "BV-003": +60, "BV-004": +50,
  "BV-005": +20, "BV-006": +55, "BV-007": -15,
  // Clothing & Apparel
  "CA-001": -30, "CA-002": -40, "CA-003": +30, "CA-004": +35,
  "CA-005": +70, "CA-006": +10,
  // Footwear
  "FW-001": -40, "FW-002": +20, "FW-003": +70, "FW-004": -15,
  // Health, Wellness & Pharmacy
  "HW-001": -15, "HW-002": -10, "HW-003": +35, "HW-004": +30,
  "HW-005": +65, "HW-006": +60, "HW-007": +10, "HW-008": +25,
  // Personal Care & Skincare
  "PC-001": -20, "PC-002": +40, "PC-003": +20, "PC-004": +65,
  "PC-005": +10, "PC-006": +15,
  // Household & Comfort Essentials
  "HC-001": -30, "HC-002": -20, "HC-003": +15, "HC-004": +65,
  "HC-005": +60, "HC-006": -10,
  // Weather Protection & Travel Gear
  "WP-001": -20, "WP-002": -30, "WP-003": +20, "WP-004": +70,
  "WP-005": +65, "WP-006": -25,
  // Commercial Vendor Supplies
  "VS-001": -20, "VS-002": -30, "VS-003": +35, "VS-004": +30,
  "VS-005": +70, "VS-006": +65, "VS-007": -15,
};

const MODERATE_ADJ: Partial<Record<Sku, number>> = {
  // High-Surge Seasonal Specials
  "HS-001": +15, "HS-002": +10, "HS-003":  +5, "HS-004": -20,
  "HS-005":  -5, "HS-006":  -5, "HS-007": +40, "HS-008": +45,
  "HS-009": -15, "HS-010": +10,
  // Food & Snacks
  "FS-001": +20, "FS-002": +35, "FS-003": +10, "FS-004": +10,
  "FS-005": +10, "FS-006": +15, "FS-007": +35, "FS-008":  -5,
  // Beverages
  "BV-001": +20, "BV-002": +10, "BV-003": +10, "BV-004":  -5,
  "BV-005":  +5, "BV-006": +15, "BV-007": +30,
  // Clothing & Apparel
  "CA-001": +15, "CA-002": +10, "CA-003": -15, "CA-004": -20,
  "CA-005":  -5, "CA-006": +35,
  // Footwear
  "FW-001": +15, "FW-002": -20, "FW-003": -10, "FW-004": +35,
  // Health, Wellness & Pharmacy
  "HW-001":  +5, "HW-002":  +5, "HW-003":  -5, "HW-004":  -5,
  "HW-005":  +5, "HW-006": +10, "HW-007": +25, "HW-008":  -5,
  // Personal Care & Skincare
  "PC-001": +15, "PC-002": +10, "PC-003": -15, "PC-004": +10,
  "PC-005": +30, "PC-006": -10,
  // Household & Comfort Essentials
  "HC-001": +10, "HC-002": +10, "HC-003": -20, "HC-004": -10,
  "HC-005":  +5, "HC-006": +35,
  // Weather Protection & Travel Gear
  "WP-001": +15, "WP-002": +10, "WP-003": -20, "WP-004": -10,
  "WP-005":  -5, "WP-006": +30,
  // Commercial Vendor Supplies
  "VS-001": +10, "VS-002": +10, "VS-003": -15, "VS-004": -10,
  "VS-005":  -5, "VS-006": +15, "VS-007": +35,
};

const ADJ_BY_MODE: Record<WeatherMode, Partial<Record<Sku, number>>> = {
  hot:      HOT_ADJ,
  cold:     COLD_ADJ,
  rainy:    RAINY_ADJ,
  moderate: MODERATE_ADJ,
};

function toPriority(pct: number): "high" | "medium" | "low" {
  if (Math.abs(pct) >= 50) return "high";
  if (Math.abs(pct) >= 25) return "medium";
  return "low";
}

// ---------------------------------------------------------------------------
// OWM helper
// ---------------------------------------------------------------------------
function getApiKey(): string | null {
  return process.env.OWM_API_KEY ?? process.env.OPENWEATHER_API_KEY ?? null;
}

interface OWMResponse {
  name: string;
  sys: { country: string };
  main: { temp: number; feels_like: number; humidity: number };
  wind: { speed: number };
  weather: Array<{ id: number; main: string; description: string; icon: string }>;
}

async function fetchOWM(
  city: string,
): Promise<
  | { ok: true; data: OWMResponse }
  | { ok: false; status: number; message: string }
> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      message: "OWM_API_KEY environment variable is not set on the server.",
    };
  }

  const url = `${OWM_BASE}/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

  let resp: Response;
  try {
    resp = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Network error reaching OpenWeatherMap";
    return { ok: false, status: 502, message: msg };
  }

  if (!resp.ok) {
    let detail = `OpenWeatherMap returned ${resp.status}`;
    try {
      const body = (await resp.json()) as { message?: string };
      if (body.message) detail = body.message;
    } catch {
      // ignore JSON parse errors on error body
    }
    const status = resp.status === 404 ? 404 : resp.status === 401 ? 401 : 502;
    return { ok: false, status, message: detail };
  }

  const data = (await resp.json()) as OWMResponse;
  return { ok: true, data };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.get("/weather", async (req, res) => {
  const city = ((req.query.city as string | undefined) ?? "London").trim();

  const result = await fetchOWM(city);
  if (!result.ok) {
    res.status(result.status).json({ error: result.message });
    return;
  }

  const d = result.data;
  res.json({
    city:        d.name,
    country:     d.sys.country,
    temperature: Math.round(d.main.temp * 10) / 10,
    feels_like:  Math.round(d.main.feels_like * 10) / 10,
    humidity:    d.main.humidity,
    wind_speed:  Math.round(d.wind.speed * 10) / 10,
    condition:   d.weather[0].main,
    description:
      d.weather[0].description.charAt(0).toUpperCase() +
      d.weather[0].description.slice(1),
    icon:        d.weather[0].icon,
    weather_id:  d.weather[0].id,
    timestamp:   new Date().toISOString(),
  });
});

router.get("/recommendations", async (req, res) => {
  const city = ((req.query.city as string | undefined) ?? "London").trim();

  const result = await fetchOWM(city);
  if (!result.ok) {
    res.status(result.status).json({ error: result.message });
    return;
  }

  const d = result.data;
  const weatherId = d.weather[0].id;
  const tempC     = d.main.temp;
  const windSpeed = d.wind.speed;

  const mode        = classifyWeather(weatherId, tempC);
  const adjustments = ADJ_BY_MODE[mode];

  const recommendations = PRODUCTS.map((p) => {
    const pct        = adjustments[p.sku] ?? 0;
    const recommended = Math.max(0, Math.round(p.base_stock * (1 + pct / 100)));
    return {
      sku:               p.sku,
      product:           p.product,
      category:          p.category,
      base_stock:        p.base_stock,
      recommended_stock: recommended,
      adjustment_pct:    pct,
      priority:          toPriority(pct),
    };
  }).sort((a, b) => Math.abs(b.adjustment_pct) - Math.abs(a.adjustment_pct));

  res.json({
    city: d.name,
    weather: {
      city:        d.name,
      country:     d.sys.country,
      temperature: Math.round(tempC * 10) / 10,
      condition:   d.weather[0].main,
      description:
        d.weather[0].description.charAt(0).toUpperCase() +
        d.weather[0].description.slice(1),
      icon:        d.weather[0].icon,
      weather_id:  weatherId,
    },
    recommendations,
    generated_at:  new Date().toISOString(),
    weather_mode:  mode,           // extra field: useful for debugging
    wind_speed:    Math.round(windSpeed * 10) / 10,
  });
});

router.get("/categories", (_req, res) => {
  const cats: Record<string, string[]> = {};
  for (const p of PRODUCTS) {
    (cats[p.category] ??= []).push(p.product);
  }
  res.json({
    categories: Object.entries(cats).map(([name, products]) => ({
      name,
      products,
    })),
  });
});

export default router;
