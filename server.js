import express from 'express';
import { readFileSync } from 'node:fs';
import { clean, SERVICES } from './data.js';
import { filter, summarize, health } from './stats.js';

const raw = JSON.parse(readFileSync('./data/service-usage.json', 'utf8'));
const { rows, issues } = clean(raw);

export const app = express();
app.use(express.static('public'));

app.get('/api/services', (req, res) => res.json(SERVICES));

app.get('/api/issues', (req, res) => res.json(issues));

app.get('/api/dashboard', (req, res) => {
  const { service, from, to } = req.query;
  if (service && !SERVICES.includes(service)) {
    return res.status(400).json({ error: 'Unknown service' });
  }
  const selected = filter(rows, { service, from, to });
  res.json({
    summary: summarize(selected),
    health: health(selected),
    rows: selected,
  });
});

if (process.argv[1].endsWith('server.js')) {
  app.listen(3000, () => console.log('Open http://localhost:3000'));
}
