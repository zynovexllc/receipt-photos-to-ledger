// Small helpers to talk to n8n and to the two stand-ins.
import { readFileSync } from 'node:fs';

const N8N = 'http://n8n:5678';
const call = async (url, options) => { const r = await fetch(url, options); if (!r.ok) throw new Error(`${url} answered ${r.status}`); return r.json(); };
export const sheet = {
  reset: () => call('http://google-sheets:8080/__reset', { method: 'POST' }),
  values: () => call('http://google-sheets:8080/__values'),
  log: () => call('http://google-sheets:8080/__log'),
  fail: (mode, times) => call(`http://google-sheets:8080/__fault?on=1&mode=${mode}&times=${times}`, { method: 'POST' }),
};
export const ai = {
  use: (recording) => call(`http://ai:8090/__use/${recording}`),
  down: (yes) => call(`http://ai:8090/__down${yes ? 1 : 0}`),
  misread: (yes) => call(`http://ai:8090/__misread${yes ? 1 : 0}`),
};

// Sends photos through the upload form, as the browser does, and returns the headline of the result page, e.g. "7 booked, 7 need review".
export async function upload(files, form = 'receipts') {
  const body = new FormData();
  for (const f of files) body.append('field-0', new Blob([readFileSync(new URL(`../samples/photos/${f}`, import.meta.url))], { type: 'image/jpeg' }), f);
  const { formWaitingUrl } = await call(`${N8N}/form/${form}`, { method: 'POST', body });
  const page = new URL(formWaitingUrl);
  const address = `${N8N}${page.pathname}${page.search}`;
  const deadline = Date.now() + 4 * 60000;
  let html = '';
  while (Date.now() < deadline) {
    await new Promise((r) => { setTimeout(r, 1000); });
    html = (await (await fetch(address)).text()).replaceAll('&lt;', '<').replaceAll('&gt;', '>');
    const done = /<h2>Done: (.*?)<\/h2>/.exec(html);
    if (done) return done[1];
  }
  throw new Error(`No result page after 4 minutes. Last page: ${html.slice(0, 300)}`);
}
