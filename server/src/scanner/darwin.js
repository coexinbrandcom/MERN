import { run } from './exec.js';

// `airport -s` was removed in macOS 14.4, so use system_profiler's JSON output.
// Note: recent macOS hides BSSIDs unless the terminal has Location Services access.

function parseChannel(str = '') {
  // e.g. "36 (5GHz, 80MHz)" or 6
  const s = String(str);
  const channel = parseInt(s, 10) || null;
  const bm = s.match(/(2|5|6)\s?GHz/i);
  const band = bm ? (bm[1] === '2' ? '2.4GHz' : `${bm[1]}GHz`) : undefined;
  return { channel, band };
}

function parseSecurity(mode = '') {
  return String(mode)
    .replace(/^spairport_security_mode_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Unknown';
}

function toNet(n, connected) {
  const { channel, band } = parseChannel(n.spairport_network_channel);
  const sig = String(n.spairport_signal_noise || '').match(/(-?\d+)\s*dBm/);
  return {
    ssid: n._name,
    bssid: n.spairport_network_bssid ? n.spairport_network_bssid.toLowerCase() : null,
    channel,
    band,
    dbm: sig ? Number(sig[1]) : -90,
    security: parseSecurity(n.spairport_security_mode),
    connected,
  };
}

export function parseSystemProfiler(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const nets = [];
  for (const entry of data.SPAirPortDataType || []) {
    for (const iface of entry.spairport_airport_interfaces || []) {
      if (iface.spairport_current_network_information) {
        nets.push(toNet(iface.spairport_current_network_information, true));
      }
      for (const n of iface.spairport_airport_other_local_wireless_networks || []) {
        nets.push(toNet(n, false));
      }
    }
  }
  return nets;
}

export async function scan() {
  const stdout = await run('system_profiler', ['SPAirPortDataType', '-json'], 30000);
  return parseSystemProfiler(stdout);
}
