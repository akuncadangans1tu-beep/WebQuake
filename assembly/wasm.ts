// WebQuake's small, allocation-free geospatial core.
// Keep this module free of JavaScript-only features so asc can emit a portable WASM binary.

const PI: f64 = 3.141592653589793;
const EARTH_RADIUS_KM: f64 = 6371.0088;

/** Great-circle distance between two latitude/longitude pairs, in kilometres. */
export function haversineKm(lat1: f64, lon1: f64, lat2: f64, lon2: f64): f64 {
  const toRadians: f64 = PI / 180.0;
  const phi1: f64 = lat1 * toRadians;
  const phi2: f64 = lat2 * toRadians;
  const deltaPhi: f64 = (lat2 - lat1) * toRadians;
  const deltaLambda: f64 = (lon2 - lon1) * toRadians;

  const sinPhi: f64 = Math.sin(deltaPhi / 2.0);
  const sinLambda: f64 = Math.sin(deltaLambda / 2.0);
  const a: f64 =
    sinPhi * sinPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinLambda * sinLambda;
  return 2.0 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** 0: micro, 1: minor, 2: moderate, 3: strong, 4: major. */
export function magnitudeBand(magnitude: f64): i32 {
  if (magnitude >= 7.0) return 4;
  if (magnitude >= 5.0) return 3;
  if (magnitude >= 4.0) return 2;
  if (magnitude >= 2.0) return 1;
  return 0;
}

/** 0: shallow, 1: intermediate, 2: deep. Boundaries follow common catalog groups. */
export function depthBand(depthKm: f64): i32 {
  if (depthKm >= 300.0) return 2;
  if (depthKm >= 70.0) return 1;
  return 0;
}

/** A bounded 0–1 value useful for visual encodings; it is not a hazard score. */
export function normalizedMagnitude(magnitude: f64): f64 {
  if (magnitude <= 0.0) return 0.0;
  if (magnitude >= 10.0) return 1.0;
  return magnitude / 10.0;
}

/** Whole minutes since an event, clamped at zero for clock skew. */
export function ageMinutes(timestampMs: f64, nowMs: f64): f64 {
  const minutes: f64 = (nowMs - timestampMs) / 60000.0;
  return minutes < 0.0 ? 0.0 : minutes;
}

/** USGS-style significance is supplied by the catalog; this helper defines our display threshold. */
export function isSignificant(significance: i32): i32 {
  return significance >= 600 ? 1 : 0;
}

export function coreVersion(): i32 {
  return 1;
}
