import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { connectDb, isDbConnected } from './db.js';
import { scanNetworks, scannerMode } from './scanner/index.js';
import { Scan } from './models/Scan.js';

const app = express();
app.use(cors());
app.use(express.json());

const HISTORY_MIN_GAP_MS = 10_000;
let lastSavedAt = 0;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: scannerMode(), platform: process.platform, db: isDbConnected() });
});

app.get('/api/scan', async (req, res) => {
  try {
    const result = await scanNetworks({ force: req.query.force === '1' });
    if (isDbConnected() && Date.now() - lastSavedAt > HISTORY_MIN_GAP_MS) {
      lastSavedAt = Date.now();
      Scan.create(result).catch((e) => console.warn('[db] save failed:', e.message));
    }
    res.json({ ...result, db: isDbConnected() });
  } catch (err) {
    res.status(500).json({ error: err.message, mode: scannerMode(), platform: process.platform });
  }
});

// Signal history for one network: [{ t, dbm }]
app.get('/api/history/:id', async (req, res) => {
  if (!isDbConnected()) return res.status(503).json({ error: 'MongoDB not connected' });
  const minutes = Math.min(Number(req.query.minutes) || 60, 7 * 24 * 60);
  const since = new Date(Date.now() - minutes * 60_000);
  const rows = await Scan.aggregate([
    { $match: { scannedAt: { $gte: since }, 'networks.id': req.params.id } },
    { $unwind: '$networks' },
    { $match: { 'networks.id': req.params.id } },
    { $sort: { scannedAt: 1 } },
    { $project: { _id: 0, t: '$scannedAt', dbm: '$networks.dbm' } },
  ]);
  res.json(rows);
});

// Serve the built React client in production
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT) || 5000;
await connectDb(process.env.MONGO_URI);
app.listen(port, () => {
  console.log(`[wifi-radar] scanner: ${scannerMode()} — http://localhost:${port}`);
});
