import type { Earthquake, FeedKey, UsgsFeed } from '../types';

export const FEED_URLS: Record<FeedKey, string> = {
  hour: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson',
  day: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  week: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_week.geojson',
};

export const FEED_LABELS: Record<FeedKey, string> = {
  hour: 'Past hour',
  day: 'Past 24 hours',
  week: 'Past 7 days',
};

export function normalizeFeed(feed: UsgsFeed): Earthquake[] {
  if (!Array.isArray(feed.features)) return [];

  return feed.features
    .flatMap((feature): Earthquake[] => {
      const coordinates = feature.geometry?.coordinates;
      if (
        feature.geometry?.type !== 'Point' ||
        !coordinates ||
        coordinates.length < 3 ||
        !feature.id
      ) {
        return [];
      }
      const [longitude, latitude, depth] = coordinates;
      if (![longitude, latitude, depth].every(Number.isFinite)) return [];

      const properties = feature.properties ?? {};
      return [{
        id: feature.id,
        magnitude: typeof properties.mag === 'number' ? properties.mag : null,
        place: properties.place || 'Location not reported',
        time: properties.time || Date.now(),
        updated: properties.updated || properties.time || Date.now(),
        url: properties.url || 'https://earthquake.usgs.gov/earthquakes/',
        latitude,
        longitude,
        depth,
        significance: properties.sig || 0,
        tsunami: properties.tsunami || 0,
        status: properties.status || 'unknown',
        alert: properties.alert || null,
        magType: properties.magType || null,
      }];
    })
    .sort((a, b) => b.time - a.time);
}

export async function fetchEarthquakes(feed: FeedKey, signal?: AbortSignal): Promise<Earthquake[]> {
  const response = await fetch(FEED_URLS[feed], {
    signal,
    cache: 'no-store',
    headers: { Accept: 'application/geo+json, application/json' },
  });
  if (!response.ok) throw new Error(`USGS feed returned ${response.status}`);
  const data = (await response.json()) as UsgsFeed;
  const events = normalizeFeed(data);
  if (!events.length) throw new Error('USGS feed returned no usable events');
  return events;
}
