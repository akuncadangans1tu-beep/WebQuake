export type FeedKey = 'hour' | 'day' | 'week';

export interface Earthquake {
  id: string;
  magnitude: number | null;
  place: string;
  time: number;
  updated: number;
  url: string;
  latitude: number;
  longitude: number;
  depth: number;
  significance: number;
  tsunami: number;
  status: string;
  alert: string | null;
  magType: string | null;
}

export interface UsgsFeature {
  id?: string;
  properties?: {
    mag?: number | null;
    place?: string | null;
    time?: number;
    updated?: number;
    url?: string;
    sig?: number;
    tsunami?: number;
    status?: string;
    alert?: string | null;
    magType?: string | null;
  };
  geometry?: {
    type?: string;
    coordinates?: number[];
  } | null;
}

export interface UsgsFeed {
  features?: UsgsFeature[];
  metadata?: {
    count?: number;
    generated?: number;
    title?: string;
  };
}

export type DataMode = 'loading' | 'live' | 'demo';

export interface WasmCore {
  haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number;
  magnitudeBand(magnitude: number): number;
  depthBand(depthKm: number): number;
  normalizedMagnitude(magnitude: number): number;
  ageMinutes(timestampMs: number, nowMs: number): number;
  isSignificant(significance: number): number;
  coreVersion(): number;
}
