// A small stand-in for the Google Sheets service, for tests without a Google account.
// It keeps one tab in memory and answers only the calls this workflow makes.
//   GET  /__values              the cells, as rows
//   GET  /__keep                remember the cells as they are now
//   POST /__reset               go back to the remembered cells (an empty tab if none were remembered)
//   POST /__fault?on=1&mode=reject|lost_reply[&times=1]
//        the on-th write from now fails: "reject" = 503 and nothing written, "lost_reply" = written, but the answer never arrives
import https from 'node:https';
import http from 'node:http';
import { readFileSync } from 'node:fs';

const TAB = process.env.TAB ?? 'Ledger';
let cells = [];
let kept = [];
let fault = null;
let writes = 0;
const log = [];
const trim = () => { cells = cells.map((r) => { const c = [...r]; while (c.length && (c.at(-1) ?? '') === '') c.pop(); return c; }); while (cells.length && !cells.at(-1).length) cells.pop(); };
const col = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const start = (range) => { const a = /^([A-Z]*)(\d*)/.exec(range.split('!')[1] ?? 'A1'); return [a[2] ? Number(a[2]) - 1 : 0, col(a[1] || 'A')]; };
const put = (range, values) => {
  const [r0, c0] = start(range);
  values.forEach((row, i) => { const r = r0 + i; while (cells.length <= r) cells.push([]); row.forEach((v, j) => { if (v !== null && v !== undefined) { while (cells[r].length < c0 + j) cells[r].push(''); cells[r][c0 + j] = v; } }); });
  trim();
  return { updatedRange: range, updatedRows: values.length };
};

const answer = async (req, res) => {
  let text = ''; for await (const c of req) text += c;
  const url = new URL(req.url, 'https://x'); const path = decodeURIComponent(url.pathname); const body = text ? JSON.parse(text) : {};
  const send = (status, data) => { if (!path.startsWith('/__')) log.push(`${req.method} ${path} ${status}`); res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
  if (path === '/__values') return send(200, cells);
  if (path === '/__log') return send(200, log);
  if (path === '/__reset') { cells = structuredClone(kept); fault = null; return send(200, {}); }
  if (path === '/__keep') { kept = structuredClone(cells); return send(200, {}); }
  if (path === '/__fault') { fault = { at: writes + Number(url.searchParams.get('on') ?? 1), mode: url.searchParams.get('mode'), left: Number(url.searchParams.get('times') ?? 1) }; return send(200, fault); }

  const write = req.method === 'PUT' || path.endsWith('/values:batchUpdate');
  let lose = false;
  if (write) {
    writes += 1;
    if (fault && writes >= fault.at && fault.left > 0) {
      fault.left -= 1;
      if (fault.mode === 'reject') { log.push('INJECTED_503'); return send(503, { error: { code: 503, message: 'The service is currently unavailable.', status: 'UNAVAILABLE' } }); }
      lose = true;
    }
  }
  const reply = (data) => { if (lose) { log.push('WRITTEN_BUT_REPLY_DROPPED'); return res.socket.destroy(); } return send(200, data); };
  const at = /^\/v4\/spreadsheets\/[\w-]+(.*)$/.exec(path)?.[1];
  if (at === '' && req.method === 'GET') return reply({ properties: { title: 'Local test' }, sheets: [{ properties: { sheetId: 0, title: TAB, index: 0, gridProperties: { rowCount: 1000, columnCount: 26 } } }] });
  if (at === ':batchUpdate') return reply({ replies: [{}] });
  if (at === '/values:batchUpdate') return reply({ responses: body.data.map((d) => put(d.range, d.values)) });
  if (at?.startsWith('/values/') && req.method === 'PUT') return reply(put(at.slice(8), body.values));
  if (at?.startsWith('/values/') && req.method === 'GET') return reply({ range: at.slice(8), majorDimension: 'ROWS', ...(cells.length ? { values: cells } : {}) });
  return send(501, { error: { code: 501, message: `The stand-in does not know ${req.method} ${path}` } });
};
https.createServer({ key: readFileSync(process.env.TLS_KEY), cert: readFileSync(process.env.TLS_CERT) }, answer).listen(443);
http.createServer(answer).listen(8080);
