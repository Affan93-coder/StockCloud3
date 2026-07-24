/**
 * Weather & inventory recommendation routes.
 * Calls OpenWeatherMap directly over HTTPS — no Flask dependency.
 */

import { Router } from "express";

const OWM_BASE = "https://api.openweathermap.org/data/2.5";

const router = Router();

// ---------------------------------------------------------------------------
// Product catalogue
// ---------------------------------------------------------------------------
const PRODUCTS = [
  { sku: "UM-001", product: "Umbrellas",        category: "Weather Protection", base_stock: 100 },
  { sku: "RJ-002", product: "Rain Jackets",      category: "Apparel",            base_stock: 80  },
  { sku: "RB-003", product: "Waterproof Boots",  category: "Footwear",           base_stock: 60  },
  { sku: "SC-004", product: "Sunscreen SPF 50",  category: "Health & Beauty",    base_stock: 120 },
  { sku: "SG-005", product: "Sunglasses",        category: "Accessories",        base_stock: 90  },
  { sku: "EF-006", product: "Electric Fans",     category: "Home & Garden",      base_stock: 50  },
  { sku: "HB-007", product: "Hot Beverages",     category: "Beverages",          base_stock: 200 },
  { sku: "CB-008", product: "Cold Beverages",    category: "Beverages",          base_stock: 180 },
  { sku: "IC-009", product: "Ice Cream",         category: "Food",               base_stock: 150 },
  { sku: "WC-010", product: "Winter Coats",      category: "Apparel",            base_stock: 70  },
  { sku: "SS-011", product: "Snow Shovels",      category: "Tools",              base_stock: 40  },
  { sku: "DI-012", product: "De-Icing Salt",     category: "Tools",              base_stock: 80  },
  { sku: "PH-013", product: "Portable Heaters",  category: "Home & Garden",      base_stock: 45  },
  { sku: "AM-014", product: "Allergy Medicine",  category: "Health & Beauty",    base_stock: 100 },
  { sku: "WG-015", product: "Gardening Gloves",  category: "Home & Garden",      base_stock: 60  },
  { sku: "BB-016", product: "BBQ Supplies",      category: "Food",               base_stock: 80  },
] as const;

type Sku = (typeof PRODUCTS)[number]["sku"];

// ---------------------------------------------------------------------------
// Recommendation logic (ported from Flask)
// ---------------------------------------------------------------------------
function getAdjustments(
  weatherId: number,
  tempC: number,
  windSpeed: number,
): Partial<Record<Sku, number>> {
  const adj: Partial<Record<Sku, number>> = {};

  const bump = (sku: Sku, delta: number) => {
    adj[sku] = (adj[sku] ?? 0) + delta;
  };

  // Rain / Drizzle / Thunderstorm (2xx, 3xx, 5xx)
  if (weatherId < 600) {
    bump("UM-001", +50); bump("RJ-002", +40); bump("RB-003", +35);
    bump("HB-007", +30); bump("CB-008", -20); bump("SC-004", -30);
    bump("SG-005", -25); bump("EF-006", -15); bump("IC-009", -20);
    bump("BB-016", -30);
  }

  // Snow / Ice (6xx)
  if (weatherId >= 600 && weatherId < 700) {
    bump("SS-011", +70); bump("DI-012", +60); bump("WC-010", +50);
    bump("PH-013", +45); bump("HB-007", +40); bump("RB-003", +30);
    bump("CB-008", -40); bump("EF-006", -40); bump("IC-009", -50);
    bump("SC-004", -20); bump("BB-016", -40);
  }

  // Fog / Atmosphere (7xx)
  if (weatherId >= 700 && weatherId < 800) {
    bump("HB-007", +15); bump("WC-010", +10);
  }

  // Clear sky (800)
  if (weatherId === 800) {
    if (tempC >= 30) {
      bump("SC-004", +60); bump("SG-005", +50); bump("CB-008", +50);
      bump("EF-006", +55); bump("IC-009", +60); bump("BB-016", +45);
      bump("WC-010", -30); bump("PH-013", -40); bump("HB-007", -20);
      bump("SS-011", -50); bump("DI-012", -50);
    } else if (tempC >= 20) {
      bump("SC-004", +35); bump("SG-005", +30); bump("CB-008", +30);
      bump("IC-009", +30); bump("BB-016", +30); bump("EF-006", +20);
    } else {
      bump("SC-004", +10); bump("HB-007", +10); bump("WC-010", +10);
    }
  }

  // Partly cloudy (801–804)
  if (weatherId >= 801 && weatherId <= 804 && tempC < 10) {
    bump("HB-007", +20); bump("WC-010", +20);
  }

  // Temperature-only adjustments
  if (tempC < 5) {
    bump("PH-013", +30); bump("HB-007", +20); bump("WC-010", +20);
  } else if (tempC >= 35) {
    bump("EF-006", +30); bump("CB-008", +20); bump("SC-004", +20);
  }

  // High wind
  if (windSpeed >= 10) bump("AM-014", +20);

  return adj;
}

function toPriority(pct: number): "high" | "medium" | "low" {
  if (Math.abs(pct) >= 40) return "high";
  if (Math.abs(pct) >= 20) return "medium";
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

async function fetchOWM(city: string): Promise<{ ok: true; data: OWMResponse } | { ok: false; status: number; message: string }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, status: 500, message: "OWM_API_KEY environment variable is not set on the server." };
  }

  const url = `${OWM_BASE}/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

  let resp: Response;
  try {
    resp = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error reaching OpenWeatherMap";
    return { ok: false, status: 502, message: msg };
  }

  if (!resp.ok) {
    let detail = `OpenWeatherMap returned ${resp.status}`;
    try {
      const body = (await resp.json()) as { message?: string };
      if (body.message) detail = body.message;
    } catch {
      // ignore JSON parse errors
    }
    // 401 = bad key, 404 = city not found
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
    description: d.weather[0].description.charAt(0).toUpperCase() + d.weather[0].description.slice(1),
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

  const adjustments = getAdjustments(weatherId, tempC, windSpeed);

  const recommendations = PRODUCTS.map((p) => {
    const pct = adjustments[p.sku] ?? 0;
    const recommended = Math.max(0, Math.round(p.base_stock * (1 + pct / 100)));
    return {
      sku:              p.sku,
      product:          p.product,
      category:         p.category,
      base_stock:       p.base_stock,
      recommended_stock: recommended,
      adjustment_pct:   pct,
      priority:         toPriority(pct),
    };
  }).sort((a, b) => Math.abs(b.adjustment_pct) - Math.abs(a.adjustment_pct));

  res.json({
    city: d.name,
    weather: {
      city:        d.name,
      country:     d.sys.country,
      temperature: Math.round(tempC * 10) / 10,
      condition:   d.weather[0].main,
      description: d.weather[0].description.charAt(0).toUpperCase() + d.weather[0].description.slice(1),
      icon:        d.weather[0].icon,
      weather_id:  weatherId,
    },
    recommendations,
    generated_at: new Date().toISOString(),
  });
});

router.get("/categories", (_req, res) => {
  const cats: Record<string, string[]> = {};
  for (const p of PRODUCTS) {
    (cats[p.category] ??= []).push(p.product);
  }
  res.json({
    categories: Object.entries(cats).map(([name, products]) => ({ name, products })),
  });
});

export default router;
