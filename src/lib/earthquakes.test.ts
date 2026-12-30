import { describe, expect, it } from 'vitest';
import { normalizeFeed } from './earthquakes';
import type { UsgsFeed } from '../types';

describe('normalizeFeed', () => {
  it('normalizes valid USGS point features and sorts newest first', () => {
    const feed: UsgsFeed = {
      features: [
        {
          id: 'old',
          properties: { mag: 4.2, place: 'Old event', time: 100, updated: 110, sig: 200 },
          geometry: { type: 'Point', coordinates: [103.5, -4.1, 20] },
        },
        {
          id: 'new',
          properties: { mag: 5.1, place: 'New event', time: 200, updated: 210, sig: 700 },
          geometry: { type: 'Point', coordinates: [126.4, 3.3, 73] },
        },
      ],
    };
    const events = normalizeFeed(feed);
    expect(events.map((event) => event.id)).toEqual(['new', 'old']);
    expect(events[0]).toMatchObject({ latitude: 3.3, longitude: 126.4, depth: 73, significance: 700 });
  });

  it('skips malformed and non-point features', () => {
    const events = normalizeFeed({ features: [
      { id: 'no-geometry', properties: { time: 1 } },
      { id: 'bad-coordinates', geometry: { type: 'Point', coordinates: [null as never, 2, 3] } },
      { id: 'line', geometry: { type: 'LineString', coordinates: [1, 2, 3] } },
    ] });
    expect(events).toEqual([]);
  });
});
