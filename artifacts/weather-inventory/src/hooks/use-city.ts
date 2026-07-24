import { useState, useCallback } from 'react';

const STORAGE_KEY = 'weather-inventory-city';
const DEFAULT_CITY = 'London';

export function useCity() {
  const [city, setCity] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || DEFAULT_CITY;
    } catch {
      return DEFAULT_CITY;
    }
  });

  const updateCity = useCallback((newCity: string) => {
    const trimmed = newCity.trim();
    if (!trimmed) return;
    setCity(trimmed);
    try {
      localStorage.setItem(STORAGE_KEY, trimmed);
      // Also store in search history
      const raw = localStorage.getItem('weather-inventory-history');
      const history: string[] = raw ? JSON.parse(raw) : [];
      const deduped = [trimmed, ...history.filter((c) => c.toLowerCase() !== trimmed.toLowerCase())].slice(0, 10);
      localStorage.setItem('weather-inventory-history', JSON.stringify(deduped));
    } catch {
      // ignore
    }
  }, []);

  return { city, updateCity };
}

export function getCityHistory(): string[] {
  try {
    const raw = localStorage.getItem('weather-inventory-history');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
