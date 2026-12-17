import { run } from './exec.js';

/**
 * Parse `netsh wlan show networks mode=bssid` (English locale).
 * Structure: "SSID n : name" blocks, each with one or more "BSSID n : mac" sub-blocks.
 */
export function parseNetsh(stdout) {
  const nets = [];
  let ssid = null;
  let auth = null;
  let cur = null;
  for (const raw of stdout.split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.match(/^([^:]+?)\s*:\s?(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    const val = m[2].trim();
    if (/^SSID \d+$/i.test(key)) { ssid = val; auth = null; cur = null; continue; }
    if (/^Authentication$/i.test(key)) { auth = val; continue; }
    if (/^BSSID \d+$/i.test(key)) {
      cur = { ssid, bssid: val.toLowerCase(), security: auth || 'Unknown' };
      nets.push(cur);
      continue;
    }
    if (!cur) continue;
    if (/^Signal$/i.test(key)) cur.quality = parseInt(val, 10);
    else if (/^Channel$/i.test(key)) cur.channel = parseInt(val, 10);
    else if (/^Band$/i.test(key)) cur.band = val.replace(/\s+/g, '').replace('GHz', 'GHz');
  }
  return nets.map((n) => ({ ...n, band: normaliseBand(n.band) }));
}

function normaliseBand(b) {
  if (!b) return undefined;
  if (b.startsWith('2.4')) return '2.4GHz';
  if (b.startsWith('5')) return '5GHz';
  if (b.startsWith('6')) return '6GHz';
  return undefined;
}

export function parseConnectedBssid(stdout) {
  const m = stdout.match(/^\s*(?:AP )?BSSID\s*:\s*([0-9a-f:]{17})/im);
  return m ? m[1].toLowerCase() : null;
}

export async function scan() {
  const [list, iface] = await Promise.all([
    run('netsh', ['wlan', 'show', 'networks', 'mode=bssid']),
    run('netsh', ['wlan', 'show', 'interfaces']).catch(() => ''),
  ]);
  const connected = parseConnectedBssid(iface);
  return parseNetsh(list).map((n) => ({ ...n, connected: n.bssid === connected }));
}
