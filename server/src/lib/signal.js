// Signal helpers: convert between quality %, dBm, and an estimated distance.

/** Windows/nmcli-style quality (0-100%) -> approximate dBm. */
export function percentToDbm(pct) {
  const p = Math.max(0, Math.min(100, Number(pct)));
  return Math.round(p / 2 - 100);
}

/** dBm -> quality (0-100%). */
export function dbmToPercent(dbm) {
  return Math.max(0, Math.min(100, Math.round(2 * (Number(dbm) + 100))));
}

export function freqToBand(freqMhz) {
  const f = Number(freqMhz);
  if (!f) return 'unknown';
  if (f < 3000) return '2.4GHz';
  if (f < 5925) return '5GHz';
  return '6GHz';
}

export function channelToBand(channel) {
  const c = Number(channel);
  if (!c) return 'unknown';
  return c <= 14 ? '2.4GHz' : '5GHz';
}

/**
 * Log-distance path-loss model: d = 10 ^ ((P1m - RSSI) / (10 * n))
 * P1m = expected RSSI at 1 m, n = environment exponent (~2.7-3.5 indoors).
 * Result is a rough estimate — walls, antennas and AP power all skew it.
 */
export function estimateDistance(dbm, band = '2.4GHz', n = 3.0) {
  const p1m = band === '2.4GHz' ? -40 : band === '6GHz' ? -50 : -46;
  const d = Math.pow(10, (p1m - Number(dbm)) / (10 * n));
  return Math.round(Math.min(Math.max(d, 0.5), 150) * 10) / 10;
}

/** Stable 0-359° bearing from an id. WiFi scans carry no direction, so this is cosmetic. */
export function stableAngle(id) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 360;
}

/** Fill derived fields every scanner result should have. */
export function enrich(net) {
  const dbm = net.dbm ?? percentToDbm(net.quality ?? 0);
  const quality = net.quality ?? dbmToPercent(dbm);
  const band = net.band && net.band !== 'unknown'
    ? net.band
    : net.frequency ? freqToBand(net.frequency) : channelToBand(net.channel);
  const id = net.bssid || `${net.ssid}|${net.channel}`;
  return {
    id,
    ssid: net.ssid || '',
    hidden: !net.ssid,
    bssid: net.bssid || null,
    channel: net.channel ? Number(net.channel) : null,
    frequency: net.frequency ? Number(net.frequency) : null,
    band,
    security: net.security || 'Unknown',
    connected: Boolean(net.connected),
    dbm,
    quality,
    distance: estimateDistance(dbm, band),
    angle: stableAngle(id),
  };
}
