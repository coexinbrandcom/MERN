// Simulated environment for demos / machines without a WiFi adapter.
const BASE = [
  { ssid: 'HomeNet', bssid: 'a4:2b:b0:11:22:33', channel: 6, frequency: 2437, dbm: -38, security: 'WPA2', connected: true },
  { ssid: 'HomeNet_5G', bssid: 'a4:2b:b0:11:22:34', channel: 44, frequency: 5220, dbm: -45, security: 'WPA2' },
  { ssid: 'Neighbor-2F', bssid: '3c:84:6a:aa:bb:01', channel: 1, frequency: 2412, dbm: -62, security: 'WPA2' },
  { ssid: 'CoffeeShop Guest', bssid: 'f0:9f:c2:10:20:30', channel: 11, frequency: 2462, dbm: -78, security: 'Open' },
  { ssid: 'DIRECT-7F-Printer', bssid: 'de:ad:be:ef:00:7f', channel: 6, frequency: 2437, dbm: -70, security: 'WPA2' },
  { ssid: '', bssid: '12:34:56:78:9a:bc', channel: 149, frequency: 5745, dbm: -81, security: 'WPA2' },
  { ssid: 'Office-Mesh', bssid: '88:66:5a:01:02:03', channel: 36, frequency: 5180, dbm: -67, security: 'WPA3' },
  { ssid: 'Office-Mesh', bssid: '88:66:5a:01:02:04', channel: 5, frequency: 5975, dbm: -74, security: 'WPA3', band: '6GHz' },
  { ssid: 'iPhone (Sam)', bssid: '6a:1c:3e:9d:44:12', channel: 6, frequency: 2437, dbm: -55, security: 'WPA2' },
  { ssid: 'Linksys00421', bssid: 'c0:56:27:42:10:99', channel: 11, frequency: 2462, dbm: -86, security: 'WEP' },
];

export async function scan() {
  const t = Date.now() / 1000;
  return BASE
    .map((n, i) => ({ ...n, dbm: Math.round(n.dbm + Math.sin(t / 7 + i) * 4 + (Math.random() - 0.5) * 3) }))
    .filter((n, i) => i < 7 || Math.sin(t / 20 + i) > -0.6); // some networks come and go
}
