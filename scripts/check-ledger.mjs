// Compares the sheet with samples/expected.json, row by row and total by total.
// Usage: node scripts/check-ledger.mjs <values.json>   (the cell values of the ledger tab, as rows of cells)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const expected = JSON.parse(readFileSync(new URL('../samples/expected.json', import.meta.url), 'utf8')).photos;

export function checkLedger(values, photos = expected) {
  const top = values.findIndex((r) => r[0] === 'Status');
  if (top < 0) return [{ ok: false, text: 'The sheet has no column headings' }];
  const rows = values.slice(top + 1).map((r) => Object.fromEntries(values[top].map((h, i) => [h, r[i] ?? ''])));
  const results = [];
  const say = (ok, text) => results.push({ ok, text });

  for (const [file, want] of Object.entries(photos)) {
    const got = rows.filter((r) => r.File === file);
    if (got.length !== 1) { say(false, `${file}: ${got.length} rows, expected 1`); continue; }
    const [r] = got;
    if (want.status === 'BOOKED') {
      const ok = r.Status === 'BOOKED' && r.Date === want.date && [want.merchant, want.merchant_also_printed].some((m) => m && r.Merchant.toLowerCase().includes(m.toLowerCase())) && Number(r.Amount) === want.amount && r.Currency === want.currency;
      say(ok, `${file}: ${r.Status} | ${r.Date} | ${r.Merchant} | ${r.Amount} ${r.Currency}${ok ? '' : ` | expected ${JSON.stringify(want)} | ${r['Why it needs review']}`}`);
    } else {
      const ok = r.Status === 'NEEDS REVIEW' && r.Amount === '' && want.review.every((w) => r['Why it needs review'].includes(w));
      say(ok, `${file}: ${r.Status} | ${ok ? r['Why it needs review'] : `${r.Date} | ${r.Merchant} | ${r.Amount} ${r.Currency} | expected NEEDS REVIEW with ${JSON.stringify(want.review)} | ${r['Why it needs review']}`}`);
    }
  }
  say(rows.length === Object.keys(photos).length, `${rows.length} rows for ${Object.keys(photos).length} different photos`);

  const want = {};
  for (const p of Object.values(photos)) if (p.status === 'BOOKED') { const t = (want[p.currency] ??= [0, 0]); t[0] += 1; t[1] = Math.round((t[1] + p.amount) * 100) / 100; }
  const from = values.findIndex((r) => r[0] === 'Currency') + 1;
  const got = Object.fromEntries(values.slice(from, top).filter((r) => r[0]).map((r) => [r[0], [Number(r[1]), Number(r[2])]]));
  const sum = (t, unit = '') => (t ? `${t[1]} from ${t[0]}${unit}` : 'none');
  for (const c of new Set([...Object.keys(want), ...Object.keys(got)])) say(String(want[c]) === String(got[c]), `Total ${c}: sheet ${sum(got[c], ' receipts')}, originals ${sum(want[c])}`);
  return results;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = checkLedger(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  const bad = results.filter((r) => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.text}`);
  console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
  process.exitCode = bad ? 1 : 0;
}
