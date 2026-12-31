// The page the sender sees after the upload: one line per photo.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const color = { BOOKED: '#137333', 'NEEDS REVIEW': '#b06000', 'ALREADY RECORDED': '#5f6368', 'SEND AGAIN': '#c5221f', 'NOT SAVED': '#c5221f' };
const results = $('Collect the results').first().json.results;
const sums = $('Add up the booked rows').isExecuted ? $('Add up the booked rows').first().json : null;
const count = (o) => results.filter((r) => r.outcome === o).length;
const summary = Object.keys(color).filter(count).map((o) => `${count(o)} ${o === 'NEEDS REVIEW' && count(o) > 1 ? 'need review' : o.toLowerCase()}`).join(', ');
const lines = results.map((r) => `<tr><td>${esc(r.file)}</td><td style="color:${color[r.outcome]};font-weight:bold;white-space:nowrap">${esc(r.outcome)}</td><td>${esc(r.note)}</td></tr>`).join('');
const totals = sums
  ? `<h3>Booked in the sheet so far</h3><p>${sums.totals.map((t) => `<b>${t.total.toLocaleString('en-US', { minimumFractionDigits: 2 })} ${esc(t.currency)}</b> from ${t.receipts} receipt${t.receipts === 1 ? '' : 's'}`).join('<br>') || 'Nothing yet'}</p><p>Waiting for a person: <b>${sums.waiting}</b></p>`
  : '<p>The totals could not be refreshed this time.</p>';
return [{ json: { html: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Result</title>
<style>body{font:16px/1.5 Arial,sans-serif;max-width:960px;margin:32px auto;padding:0 16px;color:#202124}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #dadce0;padding:9px 8px;text-align:left;vertical-align:top}th{color:#5f6368}</style>
<h2>Done: ${summary}</h2><table><tr><th>Photo</th><th>Result</th><th>Details</th></tr>${lines}</table>${totals}` } }];
