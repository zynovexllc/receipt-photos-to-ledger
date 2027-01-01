// Runs the code that sits inside the workflow file, with made-up AI answers. No accounts needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('../workflows/receipt-photos-to-ledger.json', import.meta.url), 'utf8');
const workflow = JSON.parse(text);
const codeOf = (name) => workflow.nodes.find((n) => n.name === name).parameters.jsCode;
const run = (name, nodes, input = []) => {
  const wrap = (list) => ({ first: () => list[0], all: () => list, isExecuted: true });
  return new Function('$', '$input', codeOf(name))((n) => wrap(nodes[n] ?? []), wrap(input));
};
const reading = {
  is_financial_document: true, documents_in_photo: 1, document_type: 'receipt', merchant: 'Blue Finch Coffee', date_printed: '12/18/2026', date_iso: '2026-12-18',
  currency_printed: '$', receipt_number: '004817', total: 32.2, country: 'US', items: [{ description: 'Flat white', amount: 9.5 }, { description: 'Beans', amount: 20.25 }],
  subtotal: 29.75, discount: null, tax: 2.45, prices_include_tax: false, tip: null, other_charges: null, hard_to_read: [],
};
const check = (a = {}, b = {}, ledger = [], date_order = 'auto') => {
  const one = { ...reading, ...a };
  const two = { ...one, ...b };
  const ai = (r) => [{ json: { choices: [{ message: { content: JSON.stringify(r) } }] } }];
  return run('Check every field', {
    'Seen before?': [{ json: { file_name: 'a.jpg', photo_id: 'P-1', ledger } }], Settings: [{ json: { date_order } }],
    'AI reads the photo': ai(one), 'AI reads it a second time': ai(two),
  })[0].json;
};
const review = (row, words) => { assert.equal(row.Status, 'NEEDS REVIEW'); assert.equal(row.Amount, ''); assert.match(row['Why it needs review'], words); };

test('a clear receipt is booked', () => {
  const r = check();
  assert.deepEqual([r.Status, r.Date, r.Merchant, r.Amount, r.Currency, r['Receipt no.']], ['BOOKED', '2026-12-18', 'Blue Finch Coffee', 32.2, 'USD', '004817']);
});
test('tax inside the prices, tip and discount are added up correctly', () => {
  assert.equal(check({ prices_include_tax: true, tax: 2.1, subtotal: null, total: 29.75 }).Status, 'BOOKED');
  assert.equal(check({ tip: 5, total: 37.2 }).Status, 'BOOKED');
  assert.equal(check({ discount: 3, total: 29.2 }).Status, 'BOOKED');
});
test('tax that is already in the prices is noticed from the numbers, but a subtotal taken for the total is not booked', () => {
  assert.equal(check({ tax: 2.7, subtotal: null, total: 29.75 }).Status, 'BOOKED');
  review(check({ total: 29.75 }), /do not add up/);
});
test('a shop name printed in two scripts counts as one name', () => {
  const two = { merchant: 'みどり文具店', merchant_other_name: 'Midori Stationery' };
  assert.equal(check(two, { merchant: 'Midori Stationery', merchant_other_name: 'みどり文具店' }).Status, 'BOOKED');
  review(check(two, { merchant: 'Aoi Stationery', merchant_other_name: null }), /merchant disagree/);
  const booked = { Status: 'BOOKED', Date: '2026-12-18', Merchant: 'Midori Stationery', Amount: 32.2, Currency: 'USD', 'Receipt no.': '', 'Photo ID': 'P-0', File: 'b.jpg' };
  review(check(two, {}, [booked]), /already booked/);
});
test('numbers that do not add up go to review', () => review(check({ total: 42.2 }), /do not add up.*32\.20.*42\.20/));
test('missing or unreadable fields go to review', () => {
  review(check({ total: null }), /total is missing/);
  review(check({ date_printed: null, date_iso: null }), /date is missing/);
  review(check({ merchant: null }), /merchant name is missing/);
  review(check({ currency_printed: null }), /currency is missing/);
  review(check({}, { hard_to_read: ['total'] }), /total is hard to read/);
});
test('two readings that differ go to review', () => {
  review(check({}, { total: 82.2 }), /disagree/);
  review(check({}, { date_printed: '12/13/2026' }), /disagree/);
});
test('a dollar sign or a date that can mean two things is not guessed', () => {
  review(check({ country: null }), /more than one country/);
  review(check({ country: null, currency_printed: 'USD', date_printed: '03/04/2026', date_iso: '2026-03-04' }), /day\/month or month\/day/);
  assert.equal(check({ country: null, currency_printed: 'USD', date_printed: '03/04/2026' }, {}, [], 'DMY').Date, '2026-04-03');
  assert.equal(check({ country: 'GB', currency_printed: '£', date_printed: '03/04/2026' }).Date, '2026-04-03');
});
test('a new photo of a booked receipt goes to review, another purchase does not', () => {
  const booked = { Status: 'BOOKED', Date: '2026-12-18', Merchant: 'Blue Finch Coffee', Amount: 32.2, Currency: 'USD', 'Receipt no.': '004817', 'Photo ID': 'P-0', File: 'b.jpg' };
  review(check({}, {}, [booked]), /already booked/);
  assert.equal(check({}, {}, [{ ...booked, 'Receipt no.': '004818' }]).Status, 'BOOKED');
});
test('an unusable AI answer goes to review', () => {
  const r = run('Check every field', { 'Seen before?': [{ json: { file_name: 'a.jpg', photo_id: 'P-1', ledger: [] } }], Settings: [{ json: {} }] });
  review(r[0].json, /no usable answer/);
});
test('totals hold booked rows only, one line per currency', () => {
  const rows = [['BOOKED', 0.1, 'USD'], ['BOOKED', 0.2, 'USD'], ['BOOKED', 5, 'EUR'], ['NEEDS REVIEW', '', 'USD'], ['SEND AGAIN', '', ''], ['BOOKED', '', 'USD']];
  const { json } = run('Add up the booked rows', {}, rows.map(([Status, Amount, Currency]) => ({ json: { Status, Amount, Currency } })))[0];
  assert.deepEqual(json.totals, [{ currency: 'EUR', receipts: 1, total: 5 }, { currency: 'USD', receipts: 2, total: 0.3 }]);
  assert.equal(json.waiting, 3);
});
test('the workflow file holds no account, address or key', () => {
  assert.doesNotMatch(text, /azure\.com|docs\.google\.com\/spreadsheets\/d\/\w|sk-[A-Za-z0-9]{10}|api-key/i);
  for (const n of workflow.nodes) for (const c of Object.values(n.credentials ?? {})) assert.equal(c.id, '');
});
