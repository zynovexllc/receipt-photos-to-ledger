// Decides: BOOKED, or NEEDS REVIEW with the reasons. Nothing is filled in by guessing.
const photo = $('Seen before?').first().json;
const settings = $('Settings').first().json;
const { ledger } = photo;

const parse = (node) => {
  try { return JSON.parse($(node).first().json.choices[0].message.content); } catch { return null; }
};
const a = parse('AI reads the photo');
const b = parse('AI reads it a second time');

const reasons = [];
const cents = (n) => Math.round(n * 100);
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const same = (x, y) => Math.abs(cents(x) - cents(y)) <= 1;
const money = (n) => n.toFixed(2);
const plain = (s) => String(s ?? '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

function readDate(r, country) {
  if (!r.date_printed) return { value: null };
  const m = /^\s*(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4}|\d{2})\b/.exec(r.date_printed);
  let iso = r.date_iso;
  if (m) {
    const [x, y] = [Number(m[1]), Number(m[2])];
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    let order = null;
    if (x > 12) order = 'DMY';
    else if (y > 12) order = 'MDY';
    else if (x === y) order = 'DMY';
    else if (settings.date_order === 'DMY' || settings.date_order === 'MDY') order = settings.date_order;
    else if (country === 'US') order = 'MDY';
    else if (country && country !== 'CA') order = 'DMY';
    if (!order) return { value: null, unclear: `The date "${r.date_printed}" could be day/month or month/day` };
    const [day, month] = order === 'DMY' ? [x, y] : [y, x];
    iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const t = new Date(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== iso) return { value: null };
  return { value: iso };
}

const DOLLAR = { US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', SG: 'SGD', HK: 'HKD', MX: 'MXN' };
const YEN = { JP: 'JPY', CN: 'CNY' };
const CODES = 'USD EUR GBP CAD AUD NZD SGD HKD MXN JPY CNY CHF SEK NOK DKK PLN CZK INR BRL ZAR AED KRW THB'.split(' ');
function readCurrency(r, country) {
  const p = String(r.currency_printed ?? '').toUpperCase().trim();
  if (!p) return { value: null };
  const code = CODES.find((c) => new RegExp(`\\b${c}\\b`).test(p));
  if (code) return { value: code };
  if (/^CA?\$|\$CA?$/.test(p)) return { value: 'CAD' };
  if (/^US\$/.test(p)) return { value: 'USD' };
  if (/^AU?\$/.test(p)) return { value: 'AUD' };
  if (p.includes('€') || p === 'EURO') return { value: 'EUR' };
  if (p.includes('£')) return { value: 'GBP' };
  if (p.includes('₹')) return { value: 'INR' };
  if (p.includes('₩')) return { value: 'KRW' };
  if (p.includes('$') && DOLLAR[country]) return { value: DOLLAR[country] };
  if (/[¥￥円元]/.test(p) && YEN[country]) return { value: YEN[country] };
  return { value: null, unclear: `"${r.currency_printed}" is used by more than one country, and the photo does not say which` };
}

const row = { date: null, merchant: null, total: null, currency: null, tax: null, number: null, type: '', names: [] };

if (!a || !b) {
  reasons.push('The AI gave no usable answer for this photo');
} else if (!a.is_financial_document) {
  reasons.push('This does not look like a receipt, invoice or expense form');
} else {
  row.type = a.document_type;
  if (a.documents_in_photo > 1) reasons.push('There is more than one receipt in the photo');

  const country = String(a.country ?? '').toUpperCase();
  const unclear = (field) => a.hard_to_read.includes(field) || b.hard_to_read.includes(field);

  const [da, db] = [readDate(a, country), readDate(b, country)];
  if (da.unclear) reasons.push(da.unclear);
  else if (!da.value || !db.value) reasons.push('The date is missing or cannot be read');
  else if (unclear('date')) reasons.push('The date is hard to read');
  else if (da.value !== db.value) reasons.push(`Two readings of the date disagree (${da.value} and ${db.value})`);
  else if (Date.parse(da.value) > Date.now() + 86400000) reasons.push(`The date ${da.value} is in the future`);
  else row.date = da.value;

  // A name may be printed in two scripts, and each reading may pick another one first.
  const namesOf = (r) => [r.merchant, r.merchant_other_name].map(plain).filter(Boolean);
  const [na, nb] = [namesOf(a), namesOf(b)];
  row.names = [...na, ...nb];
  if (!plain(a.merchant) || !plain(b.merchant)) reasons.push('The merchant name is missing or cannot be read');
  else if (unclear('merchant')) reasons.push('The merchant name is hard to read');
  else if (!na.some((x) => nb.some((y) => x.includes(y) || y.includes(x)))) reasons.push(`Two readings of the merchant disagree ("${a.merchant}" and "${b.merchant}")`);
  else row.merchant = a.merchant.trim();

  const [ca, cb] = [readCurrency(a, country), readCurrency(b, country)];
  if (!a.currency_printed && !b.currency_printed) reasons.push('The currency is missing or cannot be read');
  else if (unclear('currency')) reasons.push('The currency is hard to read');
  else if (a.currency_printed && !ca.value) reasons.push(ca.unclear);
  else if (b.currency_printed && !cb.value) reasons.push(cb.unclear);
  else if (ca.value && cb.value && ca.value !== cb.value) reasons.push(`Two readings of the currency disagree (${ca.value} and ${cb.value})`);
  else row.currency = ca.value ?? cb.value;

  if (!isNum(a.total) || !isNum(b.total)) reasons.push('The total is missing or cannot be read');
  else if (unclear('total')) reasons.push('The total is hard to read');
  else if (!same(a.total, b.total)) reasons.push(`Two readings of the total disagree (${money(a.total)} and ${money(b.total)})`);
  else if (a.total <= 0) reasons.push('The total is zero or negative, which may be a refund');
  else row.total = a.total;

  // The printed numbers have to add up to the printed total.
  if (row.total !== null) {
    if (a.hard_to_read.includes('items')) reasons.push('Some of the item prices are hard to read, so the total could not be checked');
    const items = a.items.length && a.items.every((i) => isNum(i.amount)) ? a.items.reduce((s, i) => s + i.amount, 0) : null;
    const charges = (a.tip ?? 0) + (a.other_charges ?? 0) - Math.abs(a.discount ?? 0);
    // No subtotal, and the items alone make the total: the printed tax is already inside the prices.
    const taxInside = a.prices_include_tax || (!isNum(a.subtotal) && items !== null && same(items + charges, row.total));
    const extra = charges + (taxInside ? 0 : a.tax ?? 0);
    if (a.items.length && items === null) reasons.push('An item has no readable price');
    if (items !== null && !same(items + extra, row.total)) {
      reasons.push(`The numbers do not add up: items, tax and extras come to ${money(items + extra)}, but the printed total is ${money(row.total)}`);
    } else if (isNum(a.subtotal) && !same(a.subtotal + extra, row.total) && !same(a.subtotal + extra + Math.abs(a.discount ?? 0), row.total)
      && !(a.prices_include_tax && same(a.subtotal + (a.tax ?? 0) + extra, row.total))) {
      reasons.push(`The numbers do not add up: subtotal, tax and extras come to ${money(a.subtotal + extra)}, but the printed total is ${money(row.total)}`);
    }
  }
  if (isNum(a.tax) && !unclear('tax')) row.tax = a.tax;
  if (a.receipt_number && plain(a.receipt_number) === plain(b.receipt_number)) row.number = String(a.receipt_number).trim();

  // A second photo of the same receipt has another fingerprint, so compare the contents too.
  if (row.date && row.total !== null) {
    const twin = ledger.find((r) => {
      if (r.Status !== 'BOOKED' || (row.currency && r.Currency !== row.currency) || !same(Number(r.Amount), row.total)) return false;
      if (String(r.Date).slice(0, 10) !== row.date) return false;
      const other = plain(r['Receipt no.']);
      if (other && row.number) return other === plain(row.number);
      return row.names.includes(plain(r.Merchant));
    });
    if (twin) reasons.push(`This looks like a receipt that is already booked (${twin['Photo ID']}, file ${twin.File})`);
  }
}

const booked = reasons.length === 0;
const seen = [];
if (!booked && a && isNum(a.total)) seen.push(`Total as read: ${money(a.total)}`);
return [{ json: {
  Status: booked ? 'BOOKED' : 'NEEDS REVIEW',
  Date: row.date ?? '',
  Merchant: row.merchant ?? '',
  // Empty while in review, so an unchecked amount can never slip into a total.
  Amount: booked ? row.total : '',
  Currency: row.currency ?? '',
  Tax: booked ? row.tax ?? '' : '',
  Type: row.type,
  'Receipt no.': row.number ?? '',
  'Why it needs review': booked ? '' : [reasons.join('. '), ...seen].join('. '),
  File: photo.file_name,
  Added: new Date().toISOString().slice(0, 16).replace('T', ' '),
  'Photo ID': photo.photo_id,
} }];
