// Draws the made-up receipts and "photographs" them: tilted, on a table, with shadow and noise.
// Needs Playwright with Chrome, and Python with Pillow. Usage: node scripts/make-samples.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(`${execFileSync('npm', ['root', '-g']).toString().trim()}/playwright`); }

const out = process.env.OUT ?? new URL('../samples/', import.meta.url).pathname;
const raw = `${out}.raw/`;
mkdirSync(raw, { recursive: true }); mkdirSync(`${out}photos`, { recursive: true });

const row = (l, r, c = '') => `<div class="r ${c}"><span>${l}</span><span>${r}</span></div>`;
const slip = ({ head, meta = [], items, sums, foot = '', width = 400, css = '' }) => `<div class="paper slip" style="width:${width}px;${css}"><h1>${head[0]}</h1>${head.slice(1).map((h) => `<p class="c">${h}</p>`).join('')}<hr>${meta.map((m) => `<p>${m}</p>`).join('')}${meta.length ? '<hr>' : ''}${items.map(([a, b]) => row(a, b)).join('')}<hr>${sums.map(([a, b, c]) => row(a, b, c)).join('')}<hr><p class="c">${foot}</p></div>`;
const coffee = slip({ head: ['Blue Finch Coffee', '214 Juniper Street', 'Austin, TX 78701', 'Tel (512) 555-0142'], meta: ['Date: 12/18/2026  08:42', 'Receipt #: 004817'], items: [['2 x Flat white', '9.50'], ['1 x Banana bread', '4.25'], ['1 x House beans 12oz', '16.00']], sums: [['Subtotal', '29.75'], ['Sales tax 8.25%', '2.45'], ['TOTAL', '$32.20', 'b'], ['Visa **** 0000', '32.20']], foot: 'Thank you!' });

const S = {
  '01-coffee-shop-usd': { html: coffee, tilt: [8, -6, 3] },
  '02-berlin-cafe-eur': { tilt: [10, 7, -4], html: slip({ head: ['Café Morgenrot', 'Lindenallee 27', '10115 Berlin', 'USt-IdNr. DE000000000'], meta: ['Datum: 19.12.2026   13:05', 'Bon-Nr. 20391'], items: [['2 Tagessuppe', '13,80'], ['1 Käsespätzle', '14,50'], ['2 Apfelschorle 0,4', '9,00']], sums: [['SUMME EUR', '37,30', 'b'], ['enth. MwSt 7%', '1,85'], ['enth. MwSt 19%', '1,44'], ['Girocard', '37,30']], foot: 'Vielen Dank für Ihren Besuch' }) },
  '03-uk-invoice-gbp': { tilt: [6, 4, 2], table: 'dark', html: `<div class="paper a4"><h1>Harrow &amp; Pike Print Ltd</h1><p>8 Mill Lane, Leeds LS1 0AA, United Kingdom<br>VAT No. GB 000 0000 00</p><h2>INVOICE</h2><p>Invoice no. HP-2026-1187<br>Invoice date: 14 December 2026<br>Payment due: 13 January 2027</p><p>Bill to: Example Trading Ltd</p><table><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr><tr><td>A5 leaflets, full colour</td><td>1000</td><td>£0.18</td><td>£180.00</td></tr><tr><td>Roller banner 85 x 200 cm</td><td>2</td><td>£62.50</td><td>£125.00</td></tr><tr><td>Artwork changes (hours)</td><td>1.5</td><td>£48.00</td><td>£72.00</td></tr></table><div class="s">${row('Net total', '£377.00')}${row('VAT 20%', '£75.40')}${row('Amount due', '£452.40', 'b')}</div></div>` },
  '04-toronto-hardware-cad-sideways': { tilt: [7, -8, -2], exif: true, html: slip({ head: ['MAPLE &amp; NAIL HARDWARE', '55 Harbour Row', 'Toronto, ON M5V 0A0'], meta: ['2026-12-11 16:20', 'Trans# 77120-3'], items: [['WOOD SCREWS 200PK', '18.49'], ['PAINT ROLLER KIT', '24.99'], ['MASKING TAPE 3PK', '11.29']], sums: [['SUBTOTAL', '54.77'], ['HST 13%', '7.12'], ['TOTAL', '$61.89', 'b'], ['DEBIT', '61.89']], foot: 'Returns within 30 days' }) },
  '05-expense-form-usd': { tilt: [5, 6, 1], html: `<div class="paper a4"><h1>Expense Claim Form</h1><p>Example Trading Inc., Denver, CO, USA</p><table class="f"><tr><td>Form no.</td><td class="h">EX-0352</td></tr><tr><td>Employee</td><td class="h">Sam Example</td></tr><tr><td>Date of expense</td><td class="h">December 9, 2026</td></tr><tr><td>Paid to</td><td class="h">Summit Parking Garage</td></tr><tr><td>Currency</td><td class="h">USD</td></tr></table><table><tr><th>What for</th><th>Amount</th></tr><tr><td class="h">Parking, client visit</td><td class="h">24.00</td></tr><tr><td class="h">EV charging</td><td class="h">11.75</td></tr></table><div class="s">${row('Total claimed', '<span class="h">35.75</span>', 'b')}</div><p>Signature: <span class="h">S. Example</span></p></div>` },
  '06-tokyo-stationery-jpy': { tilt: [9, -5, 4], html: slip({ head: ['みどり文具店', 'Midori Stationery', '東京都千代田区架空町1-2-3', 'TEL 03-0000-0000'], meta: ['2026年12月21日 15:33', 'レシートNo. 5508'], items: [['ノート A5 x2', '¥660'], ['万年筆インク', '¥1,320'], ['付箋セット', '¥440']], sums: [['合計', '¥2,420', 'b'], ['(内消費税10%)', '¥220'], ['お預り', '¥3,000'], ['お釣り', '¥580']], foot: 'ありがとうございました' }) },
  '07-restaurant-tip-usd': { tilt: [8, 5, -5], table: 'dark', html: slip({ head: ['The Copper Ladle', '901 Harbor Ave', 'Portland, OR 97201'], meta: ['Dec 20, 2026  7:48 PM', 'Check 3316   Table 12'], items: [['Mushroom risotto', '22.00'], ['Grilled salmon', '29.00'], ['Sparkling water', '6.00'], ['Lemon tart', '10.00']], sums: [['Subtotal', '67.00'], ['Tip', '<span class="h">13.40</span>'], ['TOTAL', '<span class="h">$80.40</span>', 'b']], foot: 'Customer copy' }) },
  '08-too-blurry': { tilt: [8, 6, 3], blur: 9, html: slip({ head: ['Northgate Office Supply', '77 Cedar Blvd', 'Columbus, OH 43004'], meta: ['Date: 12/16/2026', 'Receipt 99034'], items: [['Copy paper 5 reams', '38.95'], ['Stapler', '14.50'], ['Pens, box of 12', '8.80']], sums: [['Subtotal', '62.25'], ['Tax', '4.67'], ['TOTAL', '$66.92', 'b']], foot: 'Thank you' }) },
  '09-total-torn-off': { tilt: [6, -5, -3], torn: true, html: slip({ head: ['Greenleaf Market', '1420 Oak Street', 'Madison, WI 53703'], meta: ['12/15/2026  18:10', 'Receipt 550271'], items: [['Apples 3 lb', '5.97'], ['Olive oil 1 L', '13.49'], ['Pasta x3', '5.67'], ['Tomatoes', '4.30'], ['Cheddar', '7.25'], ['Bread', '4.99']], sums: [['Subtotal', '41.67'], ['Tax', '0.00'], ['TOTAL', '$41.67', 'b']], foot: 'See you soon' }) },
  '10-numbers-do-not-add-up': { tilt: [7, 5, 2], html: slip({ head: ['Riverbend Garden Center', '300 Ferry Road', 'Boise, ID 83702'], meta: ['Date: 12/13/2026', 'Receipt 8841'], items: [['Potting soil x4', '39.96'], ['Terracotta pots x6', '45.00'], ['Hose 50 ft', '34.99']], sums: [['Subtotal', '119.95'], ['Tax 6%', '7.20'], ['TOTAL', '$172.15', 'b']], foot: 'Happy planting' }) },
  '11-date-missing': { tilt: [9, 4, -2], html: slip({ head: ['Bright Lane Dry Cleaning', '18 Station Plaza', 'Newark, NJ 07102'], meta: ['Ticket 20877'], items: [['2 x Suit', '31.00'], ['5 x Shirt', '17.50']], sums: [['TOTAL', '$48.50', 'b'], ['Cash', '50.00'], ['Change', '1.50']], foot: 'Thank you' }) },
  '12-which-dollar-which-date': { tilt: [8, -7, 5], html: slip({ head: ['SUNNY SNACKS'], meta: ['03/04/2026  11:15', 'No. 1182'], items: [['Sandwich', '8.50'], ['Juice', '4.00']], sums: [['TOTAL', '$12.50', 'b']], foot: 'Enjoy!' }) },
  '13-not-a-receipt': { tilt: [5, 5, 2], html: '<div class="paper a4" style="background:linear-gradient(#7ec8f2 0 55%,#79b356 55%);height:760px;font-size:180px;text-align:center;padding-top:120px">🌳🏡<br>🐄🌻</div>' },
  '14-coffee-shop-photographed-again': { html: coffee, tilt: [14, 12, -9], table: 'dark', dim: 0.72 },
};

const css = `*{box-sizing:border-box}body{margin:0;width:1500px;height:1900px;display:flex;align-items:center;justify-content:center;perspective:2200px;overflow:hidden}
body.light{background:repeating-linear-gradient(92deg,#b98d5e 0 38px,#b08355 38px 41px,#c39767 41px 96px,#a97c4e 96px 99px)}
body.dark{background:repeating-linear-gradient(88deg,#4c4642 0 60px,#443e3a 60px 64px,#534c47 64px 150px)}
.paper{background:linear-gradient(100deg,#fbfaf6,#efede6 60%,#f8f7f2);color:#23211f;box-shadow:14px 22px 40px rgba(0,0,0,.5)}
.slip{font:21px/1.55 'Liberation Mono','Noto Sans Mono CJK JP',monospace;padding:34px 26px;zoom:1.65}.slip h1{font-size:25px;text-align:center;margin:0 0 6px}
.slip p{margin:0;white-space:pre-wrap}.c{text-align:center}.r{display:flex;justify-content:space-between;gap:14px}.b{font-weight:bold;font-size:1.25em}hr{border:0;border-top:2px dashed #666;margin:12px 0}
.a4{width:800px;min-height:1080px;font:19px/1.5 'Liberation Sans',Arial,sans-serif;padding:60px;zoom:1.45}.a4 table{width:100%;border-collapse:collapse;margin:22px 0}.a4 td,.a4 th{border-bottom:1px solid #999;padding:9px 6px;text-align:left}.a4 th:last-child,.a4 td:last-child{text-align:right}.f td:last-child{text-align:left!important}
.s{margin-left:auto;width:330px}.h{font-family:Z003,cursive;font-size:1.5em;line-height:1;color:#1d3a8a}
.torn{clip-path:polygon(0 0,100% 0,100% 74%,88% 72%,76% 75%,61% 71%,47% 74%,33% 70%,18% 73%,0 69%)}`;

const only = process.argv.slice(2);
const browser = await pw.chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1500, height: 1900 } });
const jobs = [];
for (const [name, s] of Object.entries(S)) {
  if (only.length && !only.some((o) => name.startsWith(o))) continue;
  const [x, y, z] = s.tilt;
  await page.setContent(`<style>${css}</style><body class="${s.table ?? 'light'}"><div style="transform:rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg);filter:drop-shadow(10px 18px 22px rgba(0,0,0,.45))"><div class="${s.torn ? 'torn' : ''}">${s.html}</div></div></body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${raw}${name}.png` });
  jobs.push({ name, blur: Number(process.env.BLUR ?? s.blur ?? 0.7), exif: Boolean(s.exif), dim: s.dim ?? 0.95 });
}
await browser.close();
execFileSync('python3', [new URL('photo-effects.py', import.meta.url).pathname, raw, `${out}photos/`], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'] });
rmSync(raw, { recursive: true });
