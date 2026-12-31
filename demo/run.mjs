// The whole demo: sends the sample photos to real n8n, checks the sheet, and writes reports/demo-report.md.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { checkLedger, expected } from '../scripts/check-ledger.mjs';
import { brokenVersions } from './broken-versions.mjs';
import { writeReport } from './report.mjs';
import { ai, sheet, upload } from './services.mjs';

const started = Date.now();
const ALL = readdirSync(new URL('../samples/photos/', import.meta.url)).sort();
const pick = (...numbers) => ALL.filter((f) => numbers.includes(f.slice(0, 2)));
const only = (files, changes = {}) => Object.fromEntries(files.map((f) => [f, changes[f.slice(0, 2)] ?? expected[f]]));
const steps = [];
const step = (name, page, results, values) => {
  const ok = results.every((r) => r.ok);
  steps.push({ name, page, results, values, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${page ? `: "${page}"` : ''}`);
  for (const r of results.filter((x) => !x.ok)) console.log(`        ${r.text}`);
};
const is = (text, got, want) => ({ ok: got === want, text: got === want ? `${text}: ${got}` : `${text}: got "${got}", expected "${want}"` });
const rowsOf = (values) => values.slice(values.findIndex((r) => r[0] === 'Status') + 1);

async function unitTests() {
  const t = spawnSync('node', ['--test', '--test-reporter=tap', 'test/workflow.test.mjs'], { encoding: 'utf8' });
  const passed = /# pass (\d+)/.exec(t.stdout)?.[1];
  execFileSync('node', ['scripts/build-workflow.mjs', '/tmp/built.json']);
  const same = readFileSync('/tmp/built.json', 'utf8') === readFileSync('workflows/receipt-photos-to-ledger.json', 'utf8');
  if (t.status) console.log(t.stdout);
  step('Tests of the rules, without n8n', '', [{ ok: t.status === 0, text: `${passed} tests of the rules passed` }, { ok: same, text: 'The workflow file is exactly what src/ builds' }]);
}

async function customerChecks() {
  await sheet.reset(); await ai.use('live-run-a');
  const page = await upload(ALL);
  const first = await sheet.values();
  step('14 photos, recorded AI answers A', page, [is('Result page', page, '7 booked, 7 need review'), ...checkLedger(first)], first);

  const again = await upload(ALL);
  const second = await sheet.values();
  step('The same 14 photos again', again, [is('Result page', again, '14 already recorded'), is('Rows added', rowsOf(second).length - rowsOf(first).length, 0),
    { ok: JSON.stringify(rowsOf(first)) === JSON.stringify(rowsOf(second)), text: 'Every row is unchanged' }, ...checkLedger(second)]);

  await sheet.reset(); await ai.use('live-run-b');
  const pageB = await upload(ALL);
  const valuesB = await sheet.values();
  const wantB = only(ALL, { '06': { status: 'NEEDS REVIEW', review: ['Two readings of the merchant disagree'] } });
  step('14 photos, recorded AI answers B (the Japanese shop name was read in two languages, so it must go to review)', pageB,
    [is('Result page', pageB, '6 booked, 8 need review'), ...checkLedger(valuesB, wantB)]);
  await ai.use('live-run-a');
}

async function outages() {
  const count = async (word) => (await sheet.log()).filter((l) => l === word).length;
  await sheet.reset(); await sheet.fail('lost_reply', 1);
  let files = pick('01'); let page = await upload(files);
  step('Google Sheets saved the row, but its reply was lost', page, [is('Result page', page, '1 booked'), is('Replies dropped on purpose', await count('WRITTEN_BUT_REPLY_DROPPED'), 1), ...checkLedger(await sheet.values(), only(files))]);

  await sheet.reset(); await sheet.fail('reject', 99);
  files = pick('03'); page = await upload(files);
  step('Google Sheets is down', page, [is('Result page', page, '1 not saved'), { ok: await count('INJECTED_503') > 0, text: 'Writes were refused on purpose' }, is('Rows in the sheet', rowsOf(await sheet.values()).length, 0)]);
  await sheet.fail('reject', 0);
  page = await upload(files);
  step('Google Sheets is back, same photo again', page, [is('Result page', page, '1 booked'), ...checkLedger(await sheet.values(), only(files))]);

  await sheet.reset(); await ai.down(true);
  files = pick('07'); page = await upload(files);
  const rows = rowsOf(await sheet.values());
  step('The AI is down', page, [is('Result page', page, '1 send again'), is('Rows in the sheet', rows.length, 1), is('Status', rows[0]?.[0], 'SEND AGAIN'), is('Amount', rows[0]?.[3], '')]);
  await ai.down(false);
  page = await upload(files);
  step('The AI is back, same photo again', page, [is('Result page', page, '1 booked'), ...checkLedger(await sheet.values(), only(files))]);
}

// Each of these runs twice: on the shipped workflow, where it must pass, and on a copy without the protection, where it must fail.
const disagree = { status: 'NEEDS REVIEW', review: ['Two readings of the'] };
const protectionTests = {
  'same-photo-twice': { name: 'Three photos, each sent twice', files: pick('01', '02', '03'), uploads: 2 },
  'one-reading-wrong': { name: 'Two photos, one of the two readings is wrong (made-up mistake)', files: pick('01', '07'), changes: { '01': disagree, '07': disagree }, misread: true },
  'sum-is-wrong': { name: 'One photo whose numbers do not add up', files: pick('10') },
};
async function runTest({ files, uploads = 1, changes, misread = false }, form) {
  await sheet.reset(); await ai.misread(misread);
  let page = '';
  for (let i = 0; i < uploads; i += 1) page = await upload(files, form);
  await ai.misread(false);
  return { page, results: checkLedger(await sheet.values(), only(files, changes)) };
}
const broken = [];
async function protections() {
  for (const t of Object.values(protectionTests)) { const { page, results } = await runTest(t); step(t.name, page, results); }
  console.log('\nNow the same tests on copies with a protection taken out. The tests must report errors:');
  for (const b of brokenVersions) {
    const { results } = await runTest(protectionTests[b.test], b.path);
    const errors = results.filter((r) => !r.ok).map((r) => r.text);
    const caught = b.mustReport.every((want) => errors.some((e) => want.test(e)));
    broken.push({ ...b, testName: protectionTests[b.test].name, errors, caught });
    console.log(`${caught ? 'PASS' : 'FAIL'}  ${b.path}: the test reported ${errors.length} error(s)${caught ? '' : ', but not the expected ones'}`);
    for (const e of errors) console.log(`        ${e}`);
  }
}

let crash = '';
try {
  for (const part of [unitTests, customerChecks, outages, protections]) await part();
} catch (e) { crash = String(e.stack ?? e); console.log(crash); }
const passed = !crash && steps.every((s) => s.ok) && broken.length === brokenVersions.length && broken.every((b) => b.caught);
writeReport({ steps, broken, crash, passed, seconds: Math.round((Date.now() - started) / 1000) });
console.log(`\n${passed ? 'PASSED' : 'NOT PASSED'}. Details: reports/demo-report.md`);
process.exit(passed ? 0 : 1);
