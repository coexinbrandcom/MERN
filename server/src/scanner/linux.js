import { run } from './exec.js';

const FIELDS = 'IN-USE,BSSID,SSID,CHAN,FREQ,SIGNAL,SECURITY';

/** Split an nmcli terse line on ':' while honouring '\:' escapes. */
export function splitTerse(line) {
  const out = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && i + 1 < line.length) { cur += line[++i]; continue; }
    if (ch === ':') { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseNmcli(stdout) {
  return stdout
    .split('\n')
    .map((l) => l.trimEnd())
    .filter(Boolean)
    .map((line) => {
      const [inUse, bssid, ssid, chan, freq, signal, security] = splitTerse(line);
      return {
        connected: inUse.trim() === '*',
        bssid: bssid.toLowerCase(),
        ssid,
        channel: Number(chan),
        frequency: parseInt(freq, 10) || null,
        quality: Number(signal),
        security: security && security !== '--' ? security : 'Open',
      };
    });
}

export async function scan() {
  const stdout = await run('nmcli', ['-t', '-f', FIELDS, 'device', 'wifi', 'list', '--rescan', 'auto']);
  return parseNmcli(stdout);
}
