import type { Earthquake } from '../types';

// A clearly labelled offline preview, not a substitute for the live USGS feed.
const samples: Array<Omit<Earthquake, 'time' | 'updated'>> = [
  { id: 'demo-tobelo', magnitude: 4.4, place: '248 km NW of Tobelo, Indonesia', url: 'https://earthquake.usgs.gov/', latitude: 3.34, longitude: 126.45, depth: 73.4, significance: 298, tsunami: 0, status: 'reviewed', alert: null, magType: 'mb' },
  { id: 'demo-sandwich', magnitude: 4.9, place: 'South Sandwich Islands region', url: 'https://earthquake.usgs.gov/', latitude: -60.72, longitude: -25.93, depth: 10, significance: 369, tsunami: 0, status: 'reviewed', alert: null, magType: 'mb' },
  { id: 'demo-pagars', magnitude: 3.2, place: '12 km SE of Pagar Alam, Indonesia', url: 'https://earthquake.usgs.gov/', latitude: -4.12, longitude: 103.55, depth: 18.2, significance: 184, tsunami: 0, status: 'automatic', alert: null, magType: 'ml' },
  { id: 'demo-japan', magnitude: 5.1, place: '38 km ESE of Namie, Japan', url: 'https://earthquake.usgs.gov/', latitude: 37.42, longitude: 141.18, depth: 42.6, significance: 512, tsunami: 0, status: 'reviewed', alert: null, magType: 'mw' },
  { id: 'demo-alaska', magnitude: 2.2, place: '57 km NNW of Petersville, Alaska', url: 'https://earthquake.usgs.gov/', latitude: 62.96, longitude: -151.28, depth: 112.7, significance: 74, tsunami: 0, status: 'automatic', alert: null, magType: 'ml' },
  { id: 'demo-chile', magnitude: 5.8, place: '72 km W of Antofagasta, Chile', url: 'https://earthquake.usgs.gov/', latitude: -23.91, longitude: -70.42, depth: 34.1, significance: 641, tsunami: 0, status: 'reviewed', alert: null, magType: 'mw' },
  { id: 'demo-newzealand', magnitude: 4.1, place: '18 km NE of Gisborne, New Zealand', url: 'https://earthquake.usgs.gov/', latitude: -37.62, longitude: 178.84, depth: 22.8, significance: 223, tsunami: 0, status: 'automatic', alert: null, magType: 'mb' },
  { id: 'demo-california', magnitude: 2.8, place: '8 km WSW of Ridgecrest, California', url: 'https://earthquake.usgs.gov/', latitude: 35.72, longitude: -117.71, depth: 8.4, significance: 112, tsunami: 0, status: 'automatic', alert: null, magType: 'md' },
  { id: 'demo-iceland', magnitude: 3.7, place: '14 km N of Reykjavík, Iceland', url: 'https://earthquake.usgs.gov/', latitude: 64.26, longitude: -22.18, depth: 5.7, significance: 156, tsunami: 0, status: 'automatic', alert: null, magType: 'ml' },
  { id: 'demo-sumatra', magnitude: 4.7, place: '96 km SW of Bengkulu, Indonesia', url: 'https://earthquake.usgs.gov/', latitude: -5.42, longitude: 99.18, depth: 28.3, significance: 387, tsunami: 0, status: 'reviewed', alert: null, magType: 'mb' },
  { id: 'demo-peru', magnitude: 3.9, place: '31 km N of Iquique, Chile', url: 'https://earthquake.usgs.gov/', latitude: -19.72, longitude: -70.18, depth: 112.4, significance: 201, tsunami: 0, status: 'automatic', alert: null, magType: 'mb' },
  { id: 'demo-fiji', magnitude: 5.4, place: '182 km SW of Labasa, Fiji', url: 'https://earthquake.usgs.gov/', latitude: -18.42, longitude: 178.12, depth: 574.2, significance: 578, tsunami: 0, status: 'reviewed', alert: null, magType: 'mw' },
];

export function getFallbackEarthquakes(now = Date.now()): Earthquake[] {
  return samples.map((sample, index) => ({
    ...sample,
    // Stagger the demo events so relative times and the activity list are useful.
    time: now - (index * 17 + 4) * 60_000,
    updated: now - (index * 17 + 4) * 60_000,
  }));
}
