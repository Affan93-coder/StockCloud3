/**
 * Proxy routes that forward weather/recommendation requests to the Flask
 * service running on localhost:5001.
 */

import { Router } from "express";

const FLASK_BASE = "http://localhost:5001";

const router = Router();

async function proxyToFlask(
  flaskPath: string,
  params: Record<string, string>,
  res: Parameters<Parameters<typeof router.get>[1]>[1],
) {
  const qs = new URLSearchParams(params).toString();
  const url = `${FLASK_BASE}${flaskPath}${qs ? `?${qs}` : ""}`;

  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const body = await upstream.json();
    res.status(upstream.status).json(body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Flask service unavailable";
    res.status(502).json({ error: message });
  }
}

router.get("/weather", async (req, res) => {
  const city = (req.query.city as string | undefined) ?? "London";
  await proxyToFlask("/api/weather", { city }, res);
});

router.get("/recommendations", async (req, res) => {
  const city = (req.query.city as string | undefined) ?? "London";
  await proxyToFlask("/api/recommendations", { city }, res);
});

router.get("/categories", async (_req, res) => {
  await proxyToFlask("/api/categories", {}, res);
});

export default router;
