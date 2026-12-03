import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clean } from '../data.js';
import { summarize, health } from '../stats.js';

const row = (extra) => ({ date: '2026-10-01', service: 'search', requests: 100, errors: 1, p95_ms: 50, cost_usd: 5, ...extra });

test('removes duplicate rows', () => {
  const { rows } = clean([row(), row()]);
  assert.equal(rows.length, 1);
});

test('negative cost is not counted in spend', () => {
  const { rows } = clean([row({ cost_usd: -100 }), row({ service: 'ledger', cost_usd: 10 })]);
  assert.equal(summarize(rows).cost, 10);
});

test('missing p95 stays empty, not 0', () => {
  const { rows } = clean([row({ p95_ms: null }), row({ service: 'ledger', p95_ms: 80 })]);
  assert.equal(rows[1].p95_ms, null);
  assert.equal(summarize(rows).p95, 80);
});

test('real data: 240 rows, and only search is getting worse', () => {
  const raw = JSON.parse(readFileSync('./data/service-usage.json', 'utf8'));
  const { rows } = clean(raw);
  assert.equal(rows.length, 30 * 8);

  // "Payments-API" on Oct 19 must not be merged into payments-api
  const oct19 = rows.filter((r) => r.date === '2026-10-19');
  assert.equal(oct19.find((r) => r.service === 'payments-api').requests, 95398);
  assert.equal(oct19.find((r) => r.service === 'web-gateway').requests, 588035);

  const worse = health(rows).filter((h) => h.alerts.length).map((h) => h.service);
  assert.deepEqual(worse, ['search']);
});
