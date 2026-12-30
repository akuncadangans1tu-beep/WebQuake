import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WasmCore } from '../types';

async function instantiateCore(): Promise<WasmCore> {
  const bytes = readFileSync(new URL('../../public/wasm/webquake.wasm', import.meta.url));
  const { instance } = await WebAssembly.instantiate(bytes, { env: {} });
  return instance.exports as unknown as WasmCore;
}

describe('WebQuake WASM core', () => {
  it('exports the expected version and classifications', async () => {
    const core = await instantiateCore();
    expect(core.coreVersion()).toBe(1);
    expect(core.magnitudeBand(1.2)).toBe(0);
    expect(core.magnitudeBand(5.2)).toBe(3);
    expect(core.depthBand(500)).toBe(2);
    expect(core.isSignificant(600)).toBe(1);
  });

  it('calculates great-circle distance in kilometres', async () => {
    const core = await instantiateCore();
    expect(core.haversineKm(0, 0, 0, 0)).toBe(0);
    expect(core.haversineKm(0, 0, 0, 1)).toBeCloseTo(111.195, 2);
  });
});
