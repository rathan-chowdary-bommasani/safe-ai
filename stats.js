const sum = (rows, field) => rows.reduce((t, r) => t + (r[field] ?? 0), 0);

function median(values) {
  const v = values.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function filter(rows, { service, from, to }) {
  return rows.filter((r) =>
    (!service || r.service === service) && (!from || r.date >= from) && (!to || r.date <= to));
}

export function summarize(rows) {
  const requests = sum(rows, 'requests');
  return {
    requests,
    errorRate: requests ? sum(rows, 'errors') / requests : 0,
    p95: median(rows.map((r) => r.p95_ms)),
    cost: Math.round(sum(rows, 'cost_usd') * 100) / 100,
  };
}

// Compare each service's last 7 days with the 7 days before.
// Same weekdays in both, so the weekend dip doesn't cause false alarms.
export function health(rows) {
  if (!rows.length) return [];
  const end = rows.at(-1).date;
  const lastWeek = filter(rows, { from: addDays(end, -6), to: end });
  const prevWeek = filter(rows, { from: addDays(end, -13), to: addDays(end, -7) });

  const services = [...new Set(rows.map((r) => r.service))];
  return services.map((service) => {
    const now = summarize(lastWeek.filter((r) => r.service === service));
    const before = summarize(prevWeek.filter((r) => r.service === service));
    const alerts = [];
    if (before.errorRate && now.errorRate > before.errorRate * 1.5) {
      alerts.push(`error rate ${pct(before.errorRate)} → ${pct(now.errorRate)}`);
    }
    if (before.p95 && now.p95 > before.p95 * 1.5) {
      alerts.push(`p95 ${before.p95} ms → ${now.p95} ms`);
    }
    return { service, now, before, alerts };
  }).sort((a, b) => b.alerts.length - a.alerts.length || b.now.errorRate - a.now.errorRate);
}

const pct = (x) => `${(x * 100).toFixed(2)}%`;
