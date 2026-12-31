// Adds up the booked rows per currency. Rows that wait for a person are never part of a total.
const rows = $input.all().map((i) => i.json).filter((r) => r.Status);
const isNum = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));
const complete = (r) => r.Status === 'BOOKED' && isNum(r.Amount) && r.Currency;
const totals = {};
for (const r of rows.filter(complete)) {
  const t = (totals[r.Currency] ??= { currency: r.Currency, receipts: 0, cents: 0 });
  t.receipts += 1;
  t.cents += Math.round(Number(r.Amount) * 100);
}
const list = Object.values(totals).sort((a, b) => a.currency.localeCompare(b.currency)).map((t) => ({ currency: t.currency, receipts: t.receipts, total: t.cents / 100 }));
return [{ json: { waiting: rows.filter((r) => !complete(r)).length, totals: list, as_of: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC' } }];
