import { enrich } from '../lib/signal.js';

const loaders = {
  linux: () => import('./linux.js'),
  win32: () => import('./win32.js'),
  darwin: () => import('./darwin.js'),
};

export function scannerMode() {
  if (process.env.WIFI_MOCK === '1') return 'mock';
  return loaders[process.platform] ? process.platform : 'unsupported';
}

let cache = null;
let inflight = null;

/** Scan, dedupe by id, enrich, sort strongest first. Cached briefly because OS scans are slow. */
export async function scanNetworks({ force = false } = {}) {
  const ttl = Number(process.env.SCAN_CACHE_SECONDS ?? 4) * 1000;
  if (!force && cache && Date.now() - cache.at < ttl) return cache.result;
  if (inflight) return inflight;

  inflight = (async () => {
    const mode = scannerMode();
    if (mode === 'unsupported') throw new Error(`Platform "${process.platform}" is not supported. Set WIFI_MOCK=1 for demo mode.`);
    const mod = mode === 'mock' ? await import('./mock.js') : await loaders[mode]();
    const raw = await mod.scan();

    const byId = new Map();
    for (const n of raw.map(enrich)) {
      const prev = byId.get(n.id);
      if (!prev || n.dbm > prev.dbm || n.connected) byId.set(n.id, { ...n, connected: n.connected || prev?.connected });
    }
    const result = {
      mode,
      platform: process.platform,
      scannedAt: new Date().toISOString(),
      networks: [...byId.values()].sort((a, b) => b.dbm - a.dbm),
    };
    cache = { at: Date.now(), result };
    return result;
  })();

  try { return await inflight; } finally { inflight = null; }
}
