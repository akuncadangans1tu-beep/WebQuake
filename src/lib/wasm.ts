import type { WasmCore } from '../types';

let corePromise: Promise<WasmCore> | undefined;

/**
 * Load the checked-in WASM artifact. The UI remains JavaScript/TypeScript, while
 * the numerical core is instantiated directly by the browser's WASM engine.
 */
export function loadWasmCore(): Promise<WasmCore> {
  if (corePromise) return corePromise;

  corePromise = (async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}wasm/webquake.wasm`);
    if (!response.ok) throw new Error(`WASM request failed: ${response.status}`);
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, {
      env: {
        abort(message: number, fileName: number, line: number, column: number) {
          throw new Error(`WASM abort at ${line}:${column} (${message}, ${fileName})`);
        },
      },
    });
    const exports = result.instance.exports as unknown as WasmCore;
    if (exports.coreVersion() !== 1) throw new Error('Unsupported WebQuake WASM core');
    return exports;
  })().catch((error) => {
    // Allow a later retry after a transient asset/network error.
    corePromise = undefined;
    throw error;
  });

  return corePromise;
}

// JavaScript equivalents are used only when the WASM asset cannot be loaded.
export const fallbackCore: WasmCore = {
  haversineKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
  },
  magnitudeBand(magnitude) {
    if (magnitude >= 7) return 4;
    if (magnitude >= 5) return 3;
    if (magnitude >= 4) return 2;
    if (magnitude >= 2) return 1;
    return 0;
  },
  depthBand(depth) {
    if (depth >= 300) return 2;
    if (depth >= 70) return 1;
    return 0;
  },
  normalizedMagnitude(magnitude) {
    return Math.max(0, Math.min(1, magnitude / 10));
  },
  ageMinutes(timestamp, now) {
    return Math.max(0, (now - timestamp) / 60000);
  },
  isSignificant(significance) {
    return significance >= 600 ? 1 : 0;
  },
  coreVersion() {
    return 1;
  },
};
