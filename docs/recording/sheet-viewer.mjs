// A plain page that shows the ledger tab of the real Google Sheet, for the screen recording.
// It only reads. Environment: SHEET_ID, SHEET_TAB, GOOGLE_TOKEN_FILE (a file with an access token), PORT.
import http from 'node:http';
import { readFileSync } from 'node:fs';

const { SHEET_ID, SHEET_TAB, GOOGLE_TOKEN_FILE, PORT = 9000 } = process.env;
const LETTERS = 'ABCDEFGHIJKL';
const HIDDEN = new Set(['Tax', 'Type', 'Receipt no.', 'Added', 'Photo ID']);

async function read() {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(`${SHEET_TAB}!A1:L200`)}?valueRenderOption=UNFORMATTED_VALUE`;
  const r = await fetch(url, { headers: { authorization: `Bearer ${readFileSync(GOOGLE_TOKEN_FILE, 'utf8').trim()}` } });
  if (!r.ok) throw new Error(`Google Sheets answered ${r.status}`);
  return (await r.json()).values ?? [];
}

const esc = (v) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const num = (v) => (typeof v === 'number' ? v.toFixed(2) : esc(v));
function table(values) {
  const top = values.findIndex((r) => r[0] === 'Status');
  const head = values[top] ?? [];
  const cols = head.map((h, i) => i).filter((i) => !HIDDEN.has(head[i]));
  const line = (n, cells, cls = '') => `<tr class="${cls}"><th>${n}</th>${cells}</tr>`;
  const above = values.slice(0, top).map((r, i) => {
    if (!r.some((v) => v !== '')) return '';
    const cls = i === 0 ? 'name' : r[0] === 'Currency' ? 'head' : r.length > 2 ? 'sum' : '';
    return line(i + 1, cols.map((c, k) => `<td class="${c === 2 && cls === 'sum' ? 'n' : ''}">${k > 2 ? '' : c === 2 && cls === 'sum' ? num(r[c]) : esc(r[c])}</td>`).join(''), cls);
  }).join('');
  const rows = values.slice(top + 1).map((r, i) => line(top + 2 + i, cols.map((c) => {
    if (c === 0) return `<td><b class="${r[0] === 'BOOKED' ? 'ok' : 'look'}">${esc(r[0])}</b></td>`;
    return `<td class="${head[c] === 'Amount' ? 'n' : ''}">${head[c] === 'Amount' ? num(r[c]) : esc(r[c])}</td>`;
  }).join(''), r[0] === 'BOOKED' ? '' : 'yellow')).join('');
  const first = top + 2 + values.length - top - 1;
  const empty = Array.from({ length: 4 }, (_, i) => line(first + i, cols.map(() => '<td></td>').join(''))).join('');
  return `<table><colgroup><col style="width:44px">${cols.map((c) => `<col class="c${c}">`).join('')}</colgroup><tr class="abc"><th></th>${cols.map((c) => `<th>${LETTERS[c]}</th>`).join('')}</tr>${above}${line(top + 1, cols.map((c) => `<td>${esc(head[c])}</td>`).join(''), 'head')}${rows}${empty}</table>`;
}

const ICON = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='%23188038'/><path d='M4 5h8M4 8h8M4 11h8M8 5v6' stroke='white'/></svg>`;
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ledger</title><link rel="icon" href="data:image/svg+xml,${ICON}">
<style>
body{margin:0;font:15px Inter,Arial,sans-serif;color:#202124;background:#fff}
header{display:flex;justify-content:space-between;align-items:center;padding:9px 16px;font-size:18px;font-weight:600}
header span{font-size:13px;font-weight:400;color:#5f6368}
table{border-collapse:collapse;width:100%;table-layout:fixed}
td,th{border:1px solid #dadce0;padding:5px 8px;text-align:left;vertical-align:top;height:18px;line-height:1.3;overflow:hidden}
th{background:#f8f9fa;color:#5f6368;font-weight:400;text-align:center;font-size:13px}
.head td{background:#e6f4ea;font-weight:600}.name td{font-weight:700}.sum td{font-weight:600}.yellow td{background:#fff4cc}
td.n{text-align:right;font-variant-numeric:tabular-nums}
b{font-size:12.5px;padding:2px 8px;border-radius:9px;white-space:nowrap}.ok{background:#ceead6;color:#0d652d}.look{background:#fbc96b;color:#5c3a00}
.c0{width:172px}.c1{width:196px}.c2{width:196px}.c3{width:84px}.c4{width:84px}.c9{width:200px}
</style><header>Receipt ledger<span>Read live from Google Sheets (test account). Some columns are hidden.</span></header><main></main>
<script>
const draw = async () => { const r = await fetch('/table'); if (r.ok) { const t = await r.text(); const m = document.querySelector('main'); if (m.innerHTML !== t) m.innerHTML = t; } };
draw(); setInterval(() => { if (!document.hidden) draw(); }, 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
</script></html>`;

http.createServer(async (req, res) => {
  const send = (status, type, body) => { res.writeHead(status, { 'content-type': `${type}; charset=utf-8` }); res.end(body); };
  try {
    if (req.url === '/sheet') return send(200, 'text/html', page);
    if (req.url === '/table') return send(200, 'text/html', table(await read()));
    return send(404, 'text/plain', 'Not found');
  } catch (e) { return send(502, 'text/plain', e.message); }
}).listen(Number(PORT));
