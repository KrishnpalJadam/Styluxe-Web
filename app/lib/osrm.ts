// OSRM (Open Source Routing Machine) & OpenStreetMap Distance Utility
// Uses public OSRM Table API powered by OpenStreetMap road network data.

export type LatLng = {
  lat: number;
  lng: number;
};

export type DrivingDistanceInfo = {
  distanceKm: number;
  durationMin: number;
  source: "osrm" | "estimate";
};

const geocodeCache = new Map<string, LatLng | null>();
const USER_LOC_KEY = "styluxe_user_coords";

export function getCachedUserCoords(): LatLng | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(USER_LOC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.lat === "number" && typeof parsed?.lng === "number") {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveUserCoords(coords: LatLng) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(USER_LOC_KEY, JSON.stringify(coords));
  } catch {
    // ignore
  }
}

export function requestBrowserLocation(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        saveUserCoords(coords);
        resolve(coords);
      },
      (err) => {
        reject(new Error(err?.message || "Unable to access your location."));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}

export async function geocodeAddressOsm(
  query: string,
  fallbackQueries: string[] = []
): Promise<LatLng | null> {
  const candidates = [query, ...fallbackQueries]
    .map((q) => String(q || "").trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    const key = candidate.toLowerCase();
    if (geocodeCache.has(key)) {
      const cached = geocodeCache.get(key);
      if (cached) return cached;
      continue;
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(candidate)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data[0]) {
          const coords = { lat: Number(data[0].lat), lng: Number(data[0].lon) };
          geocodeCache.set(key, coords);
          return coords;
        }
      }
      geocodeCache.set(key, null);
    } catch {
      geocodeCache.set(key, null);
    }
  }
  return null;
}

function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinDLng *
      sinDLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export async function fetchOsrmDrivingDistances(
  origin: LatLng,
  destinations: Array<{ id: string | number; lat: number; lng: number }>
): Promise<Record<string, DrivingDistanceInfo>> {
  const results: Record<string, DrivingDistanceInfo> = {};
  if (!destinations.length) return results;

  // OSRM expects coordinates as lng,lat separated by semicolons
  const coordList = [
    `${origin.lng},${origin.lat}`,
    ...destinations.map((d) => `${d.lng},${d.lat}`)
  ].join(";");

  const url = `https://router.project-osrm.org/table/v1/driving/${coordList}?sources=0&annotations=distance,duration`;

  try {
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const distances: Array<number | null> = json?.distances?.[0] || [];
      const durations: Array<number | null> = json?.durations?.[0] || [];

      destinations.forEach((dest, idx) => {
        const distMeters = distances[idx + 1];
        const durSeconds = durations[idx + 1];
        if (typeof distMeters === "number" && Number.isFinite(distMeters)) {
          results[String(dest.id)] = {
            distanceKm: Number((distMeters / 1000).toFixed(1)),
            durationMin:
              typeof durSeconds === "number" && Number.isFinite(durSeconds)
                ? Math.max(1, Math.round(durSeconds / 60))
                : Math.max(1, Math.round((distMeters / 1000 / 28) * 60)),
            source: "osrm"
          };
        }
      });

      if (Object.keys(results).length > 0) {
        return results;
      }
    }
  } catch {
    // Fallback below if OSRM public server is temporarily busy
  }

  destinations.forEach((dest) => {
    const km = Number((haversineKm(origin, dest) * 1.25).toFixed(1));
    results[String(dest.id)] = {
      distanceKm: km,
      durationMin: Math.max(2, Math.round((km / 25) * 60)),
      source: "estimate"
    };
  });
  return results;
}

export function formatDrivingLabel(info?: DrivingDistanceInfo | null): string {
  if (!info) return "";
  const dist = info.distanceKm < 1 ? `${Math.round(info.distanceKm * 1000)} m` : `${info.distanceKm} km`;
  if (info.durationMin >= 60) {
    const hrs = Math.floor(info.durationMin / 60);
    const mins = info.durationMin % 60;
    return `${dist} · ${hrs}h ${mins}m drive`;
  }
  return `${dist} · ${info.durationMin} min drive`;
}
