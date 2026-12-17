import mongoose from 'mongoose';

const readingSchema = new mongoose.Schema(
  {
    id: String,
    ssid: String,
    bssid: String,
    channel: Number,
    band: String,
    security: String,
    connected: Boolean,
    dbm: Number,
    quality: Number,
    distance: Number,
  },
  { _id: false },
);

const scanSchema = new mongoose.Schema({
  scannedAt: { type: Date, index: true },
  mode: String,
  platform: String,
  networks: [readingSchema],
});

scanSchema.index({ 'networks.id': 1, scannedAt: -1 });
// Keep 7 days of history
scanSchema.index({ scannedAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600, name: 'ttl' });

export const Scan = mongoose.model('Scan', scanSchema);
