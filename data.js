export const SERVICES = [
  'auth-api', 'payments-api', 'search', 'notifications',
  'reports', 'media-resize', 'web-gateway', 'ledger',
];

// Clean the raw rows. Returns the clean rows plus a list of what was fixed.
export function clean(raw) {
  const issues = [];
  const seen = new Map(); // "date|service" -> row
  const key = (r) => `${r.date}|${r.service}`;

  // Exact names first, so a bad name can't take a real row's place.
  const sorted = [...raw].sort((a, b) => SERVICES.includes(b.service) - SERVICES.includes(a.service));

  for (const r of sorted) {
    const row = { ...r };

    // 1. Duplicates
    if (seen.has(key(row))) {
      issues.push(`${row.date} ${row.service}: duplicate row, removed`);
      continue;
    }

    // 2. Bad service name, e.g. "Payments-API"
    if (!SERVICES.includes(row.service)) {
      const name = row.service.trim().toLowerCase();
      const missing = SERVICES.filter((s) => !seen.has(`${row.date}|${s}`));
      const fixed = SERVICES.includes(name) && !seen.has(`${row.date}|${name}`) ? name
        : missing.length === 1 ? missing[0] : null;
      if (!fixed) {
        issues.push(`${row.date} ${row.service}: unknown service, removed`);
        continue;
      }
      issues.push(`${row.date} ${row.service}: renamed to ${fixed}`);
      row.service = fixed;
    }

    // 3. Negative cost -> unknown (not counted in spend)
    if (row.cost_usd < 0) {
      issues.push(`${row.date} ${row.service}: negative cost ${row.cost_usd}, ignored`);
      row.cost_usd = null;
    }

    // 4. Missing p95 stays null (0 would pull averages down)
    if (row.p95_ms == null) issues.push(`${row.date} ${row.service}: p95 missing, left empty`);

    seen.set(key(row), row);
  }

  const rows = [...seen.values()].sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  return { rows, issues };
}
