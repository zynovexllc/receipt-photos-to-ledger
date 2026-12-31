// Puts the files in src/ together into the importable workflow.
import { readFileSync, writeFileSync } from 'node:fs';

const src = (f) => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').trimEnd();
const nodes = [];
const connections = {};
let n = 0;
const add = (name, type, typeVersion, x, y, parameters, extra = {}) => {
  nodes.push({ parameters, id: `b7d3c1e0-0000-4000-8000-${String(++n).padStart(12, '0')}`, name, type: `n8n-nodes-base.${type}`, typeVersion, position: [x, y], ...extra });
};
const link = (from, to, output = 0) => {
  const main = ((connections[from] ??= { main: [] }).main);
  while (main.length <= output) main.push([]);
  main[output].push({ node: to, type: 'main', index: 0 });
};
const code = (f) => ({ mode: 'runOnceForAllItems', jsCode: src(f) });
const note = (name, x, y, width, height, content, color) => add(name, 'stickyNote', 1, x, y, { content, width, height, ...(color ? { color } : {}) });
const retry = { retryOnFail: true, maxTries: 4, waitBetweenTries: 5000 };
const sheetsCred = { credentials: { googleSheetsOAuth2Api: { id: '', name: 'Google Sheets' } } };
const aiCred = { credentials: { httpHeaderAuth: { id: '', name: 'AI key' } } };
const bool = (leftValue) => ({ conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'c1', leftValue, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} });
const set = (values, includeOtherFields = false) => ({ assignments: { assignments: Object.entries(values).map(([name, value], i) => ({ id: `v${i}`, name, value, type: 'string' })) }, includeOtherFields, options: {} });
const sheet = {
  documentId: { __rl: true, mode: 'url', value: "={{ $('Settings').first().json.sheet_link }}" },
  sheetName: { __rl: true, mode: 'name', value: "={{ $('Settings').first().json.sheet_tab }}" },
};
const HEADER_ROW = 15;
const CURRENCY_ROWS = 9;
const COLUMNS = ['Status', 'Date', 'Merchant', 'Amount', 'Currency', 'Tax', 'Type', 'Receipt no.', 'Why it needs review', 'File', 'Added', 'Photo ID'];

const readRows = {
  operation: 'read', ...sheet,
  options: { dataLocationOnSheet: { values: { rangeDefinition: 'specifyRange', headerRow: HEADER_ROW, firstDataRow: HEADER_ROW + 1 } } },
};

note('About', -420, -420, 620, 300, `## Receipt photos to Google Sheets
People upload photos. Each photo is read by AI **twice**, checked by fixed rules, and saved as one row.

- **BOOKED**: everything was readable and the numbers add up. It counts in the totals.
- **NEEDS REVIEW**: something is blurry, missing or does not add up. The reason is in the row, and the amount stays empty.
- The same photo is saved only once.

**Before first use:** fill in *Settings*, choose your two credentials, then run *Set up or refresh the sheet*.`, 7);
note('Note: one by one', 480, 600, 700, 150, '### One photo at a time\nPhotos are handled in turn, so a photo that was picked twice in one upload is also caught.');
note('Note: checks', 2380, -180, 620, 150, '### Two readings, then fixed rules\nThe AI only copies what is printed. Plain code decides whether a row may be booked. If the two readings differ, a person looks.');

add('Upload form', 'formTrigger', 2.2, -400, 0, {
  formTitle: 'Send receipt photos',
  formDescription: 'Take or choose photos of receipts, invoices or expense forms. One receipt per photo.',
  formFields: { values: [{ fieldLabel: 'Photos', fieldType: 'file', multipleFiles: true, acceptFileTypes: '.jpg, .jpeg, .png', requiredField: true }] },
  options: { path: 'receipts', appendAttribution: false, buttonLabel: 'Send photos' },
}, { webhookId: 'b7d3c1e0-0000-4000-8000-00000000f001' });
add('Set up or refresh the sheet', 'manualTrigger', 1, -400, 200, {});
add('Every morning', 'scheduleTrigger', 1.2, -400, 400, { rule: { interval: [{ triggerAtHour: 6 }] } });
add('Settings', 'set', 3.4, -160, 0, set({
  sheet_link: 'PASTE THE LINK OF YOUR GOOGLE SHEET HERE',
  sheet_tab: 'Ledger',
  ai_url: 'https://api.openai.com/v1/chat/completions',
  ai_model: 'gpt-5.4-mini',
  date_order: 'auto',
}));
add('Were photos sent?', 'if', 2.2, 60, 0, bool("={{ $('Upload form').isExecuted }}"));
const write = (ranges) => ({
  method: 'POST',
  url: "=https://sheets.googleapis.com/v4/spreadsheets/{{ $('Settings').first().json.sheet_link.match(/\\/d\\/([\\w-]+)/)[1] }}/values:batchUpdate",
  authentication: 'predefinedCredentialType', nodeCredentialType: 'googleSheetsOAuth2Api', sendBody: true, specifyBody: 'json',
  jsonBody: `={{ JSON.stringify({ valueInputOption: 'RAW', data: [ ${ranges.map(([r, v]) => `{ range: "'" + $('Settings').first().json.sheet_tab + "'!${r}", values: ${v} }`).join(', ')} ] }) }}`,
  options: {},
});
add('Write the column headings', 'httpRequest', 4.2, 320, 260, write([[`A${HEADER_ROW}:L${HEADER_ROW}`, JSON.stringify([COLUMNS])]]), { ...sheetsCred, ...retry });
add('List the photos', 'code', 2, 320, 0, { mode: 'runOnceForAllItems', jsCode: src('list-photos').replace('$input.all()', "$('Upload form').all()") });
add('One photo at a time', 'splitInBatches', 3, 540, 0, { options: {} });
add('Fingerprint the photo', 'crypto', 1, 780, 140, { action: 'hash', type: 'SHA256', binaryData: true, binaryPropertyName: 'photo', dataPropertyName: 'sha256', encoding: 'hex' });
add('Name the photo', 'code', 2, 980, 140, { mode: 'runOnceForAllItems', jsCode: "// Short ID made from the photo's SHA-256 fingerprint.\nconst i = $input.first();\nreturn [{ json: { file_name: i.json.file_name, photo_id: 'P-' + i.json.sha256.slice(0, 16) } }];" });
add('Read the ledger', 'googleSheets', 4.5, 1180, 140, readRows, { ...sheetsCred, alwaysOutputData: true, onError: 'continueErrorOutput' });
// With "continue on error" the Google Sheets node reports a failure without retrying, so the second try is a node of its own.
add('Wait before reading again', 'wait', 1.1, 1180, 340, { amount: 40, unit: 'seconds' }, { webhookId: 'b7d3c1e0-0000-4000-8000-00000000f003' });
add('Read the ledger, second try', 'googleSheets', 4.5, 1380, 340, readRows, { ...sheetsCred, alwaysOutputData: true, onError: 'continueErrorOutput' });
add('Seen before?', 'code', 2, 1400, 60, code('seen-before'));
add('Already in the sheet?', 'if', 2.2, 1600, 60, bool('={{ $json.seen }}'));
add('Shrink the photo', 'editImage', 2, 1820, 140, {
  operation: 'resize', dataPropertyName: 'photo', width: 2000, height: 2000, resizeOption: 'onlyIfLarger',
  options: { format: 'jpeg', quality: 85 },
}, { onError: 'continueErrorOutput' });
add('Prepare for the AI', 'extractFromFile', 1, 2020, 140, { operation: 'binaryToPropery', binaryPropertyName: 'photo', destinationKey: 'photo_base64', options: {} });

add('Write the two questions', 'code', 2, 2220, 140, code('questions'));
const ask = (which) => ({
  method: 'POST', url: "={{ $('Settings').first().json.ai_url }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
  sendBody: true, specifyBody: 'json', jsonBody: `={{ JSON.stringify($('Write the two questions').first().json.${which}) }}`,
  options: { timeout: 90000 },
});
add('AI reads the photo', 'httpRequest', 4.2, 2420, 140, ask('first'), { ...aiCred, ...retry, onError: 'continueErrorOutput' });
add('AI reads it a second time', 'httpRequest', 4.2, 2620, 140, ask('second'), { ...aiCred, ...retry, onError: 'continueErrorOutput' });
add('Check every field', 'code', 2, 2840, 60, code('check'));
add('Not a picture', 'code', 2, 2020, 360, code('unreadable'));
add('AI did not answer', 'code', 2, 2840, 280, code('ai-down'));
const saveRow = {
  operation: 'appendOrUpdate', ...sheet,
  columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: ['Photo ID'], schema: [] },
  options: { cellFormat: 'RAW', handlingExtraData: 'error', locationDefine: { values: { headerRow: HEADER_ROW, firstDataRow: HEADER_ROW + 1 } } },
};
add('Row to save', 'noOp', 1, 2960, 140, {});
add('Save the row', 'googleSheets', 4.5, 3160, 140, saveRow, { ...sheetsCred, onError: 'continueErrorOutput' });
add('Wait before saving again', 'wait', 1.1, 3160, 360, { amount: 20, unit: 'seconds' }, { webhookId: 'b7d3c1e0-0000-4000-8000-00000000f004' });
add('Take the row again', 'set', 3.4, 3360, 360, { mode: 'raw', jsonOutput: "={{ $('Row to save').first().json }}", options: { dotNotation: false } });
add('Save the row, second try', 'googleSheets', 4.5, 3560, 360, saveRow, { ...sheetsCred, onError: 'continueErrorOutput' });
const file = "={{ $('Name the photo').first().json.file_name }}";
add('Saved', 'set', 3.4, 3800, 60, set({
  file, outcome: '={{ $json.Status }}',
  note: "={{ $json.Status === 'BOOKED' ? [$json.Merchant, $json.Date, $json.Amount.toFixed(2) + ' ' + $json.Currency].join(', ') : $json['Why it needs review'] }}",
}));
add('Already recorded', 'set', 3.4, 1820, -100, set({ file, outcome: 'ALREADY RECORDED', note: '=This exact photo is already in the sheet ({{ $json.photo_id }}, {{ $json.seen_status }}). Nothing was added.' }));
add('Not saved', 'set', 3.4, 3800, 400, set({ file, outcome: 'NOT SAVED', note: 'The Google Sheet could not be reached. Please send this photo again later. It will not be counted twice.' }));
add('Collect the results', 'aggregate', 1, 780, -120, { aggregate: 'aggregateAllItemData', destinationFieldName: 'results', options: {} });
add('Read every row', 'googleSheets', 4.5, 980, -120, readRows, { ...sheetsCred, alwaysOutputData: true, onError: 'continueErrorOutput' });
add('Add up the booked rows', 'code', 2, 1180, -200, code('totals'));
add('Write the totals', 'httpRequest', 4.2, 1380, -200, write([[`A1:C${HEADER_ROW - 1}`, `[ ['Receipt ledger', '', ''], ['Totals as of', $json.as_of, ''], ['Waiting for a person', $json.waiting, ''], ['Currency', 'Receipts booked', 'Total booked'], ...$json.totals.slice(0, ${CURRENCY_ROWS}).map((t) => [t.currency, t.receipts, t.total]), ...Array(Math.max(0, ${CURRENCY_ROWS} - $json.totals.length)).fill(['', '', '']) ]`]]), { ...sheetsCred, ...retry, onError: 'continueRegularOutput' });
add('Is someone waiting?', 'if', 2.2, 1600, -200, bool("={{ $('Upload form').isExecuted }}"));
add('Build the result page', 'code', 2, 1820, -260, code('result-page'));
add('Show the result', 'form', 1, 2020, -260, { operation: 'completion', respondWith: 'showText', responseText: '={{ $json.html }}' }, { webhookId: 'b7d3c1e0-0000-4000-8000-00000000f002' });

link('Upload form', 'Settings'); link('Set up or refresh the sheet', 'Settings'); link('Settings', 'Were photos sent?');
link('Every morning', 'Settings');
link('Were photos sent?', 'List the photos', 0); link('Were photos sent?', 'Write the column headings', 1); link('Write the column headings', 'Read every row');
link('List the photos', 'One photo at a time');
link('One photo at a time', 'Collect the results', 0); link('Collect the results', 'Read every row');
link('Read every row', 'Add up the booked rows', 0); link('Read every row', 'Is someone waiting?', 1);
link('Add up the booked rows', 'Write the totals'); link('Write the totals', 'Is someone waiting?');
link('Is someone waiting?', 'Build the result page', 0); link('Build the result page', 'Show the result');
link('One photo at a time', 'Fingerprint the photo', 1); link('Fingerprint the photo', 'Name the photo'); link('Name the photo', 'Read the ledger');
link('Read the ledger', 'Seen before?', 0); link('Read the ledger', 'Wait before reading again', 1);
link('Wait before reading again', 'Read the ledger, second try'); link('Read the ledger, second try', 'Seen before?', 0); link('Read the ledger, second try', 'Not saved', 1);
link('Seen before?', 'Already in the sheet?'); link('Already in the sheet?', 'Already recorded', 0); link('Already in the sheet?', 'Shrink the photo', 1);
link('Shrink the photo', 'Prepare for the AI', 0); link('Shrink the photo', 'Not a picture', 1);
link('Prepare for the AI', 'Write the two questions'); link('Write the two questions', 'AI reads the photo');
link('AI reads the photo', 'AI reads it a second time', 0); link('AI reads the photo', 'AI did not answer', 1);
link('AI reads it a second time', 'Check every field', 0); link('AI reads it a second time', 'AI did not answer', 1);
for (const f of ['Check every field', 'Not a picture', 'AI did not answer']) link(f, 'Row to save');
link('Row to save', 'Save the row');
link('Save the row', 'Saved', 0); link('Save the row', 'Wait before saving again', 1);
link('Wait before saving again', 'Take the row again'); link('Take the row again', 'Save the row, second try');
link('Save the row, second try', 'Saved', 0); link('Save the row, second try', 'Not saved', 1);
for (const f of ['Saved', 'Already recorded', 'Not saved']) link(f, 'One photo at a time');

const wf = { id: 'receiptPhotosToLedger', name: 'Receipt photos to Google Sheets', nodes, connections, settings: { executionOrder: 'v1' }, pinData: {}, active: false };
const out = process.argv[2] ?? new URL('../workflows/receipt-photos-to-ledger.json', import.meta.url);
writeFileSync(out, `${JSON.stringify(wf, null, 2)}\n`);
console.log(`Wrote ${nodes.length} nodes`);
