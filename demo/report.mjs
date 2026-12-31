// Writes reports/demo-report.md from the results of one run. Nothing in it is typed by hand.
import { readFileSync, writeFileSync } from 'node:fs';

const cell = (v) => String(v ?? '').replaceAll('|', '\\|');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
const mark = (ok) => (ok ? 'pass' : '**FAIL**');
const image = (service) => new RegExp(`image: (\\S*${service}\\S*)`).exec(readFileSync(new URL('./compose.yml', import.meta.url), 'utf8'))[1];

export function writeReport({ steps, broken, crash, passed, seconds }) {
  const main = steps.find((s) => s.values);
  const top = main?.values.findIndex((r) => r[0] === 'Status');
  const totals = main?.results.filter((r) => r.text.startsWith('Total ')) ?? [];
  const checks = steps.flatMap((s) => s.results);
  const lines = [
    '# Demo report', '',
    'Written by `demo/run.mjs`. Do not edit: the next run of `sh demo.sh` replaces it.', '',
    `**${passed ? 'PASSED' : 'NOT PASSED'}** on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC, in ${seconds} seconds after n8n was ready.`, '',
    `- ${checks.filter((r) => r.ok).length} of ${checks.length} checks passed on the shipped workflow.`,
    `- ${broken.filter((b) => b.caught).length} of ${broken.length} broken copies were caught by the tests.`,
    `- Real: n8n (\`${image('n8nio')}\`) and the shipped workflow file.`,
    '- Not real: Google Sheets is a local stand-in. The AI answers are played back; they were recorded from `gpt-5.4-mini` in live runs, except the made-up mistake in the test "one of the two readings is wrong".',
    '- All receipts are made up.', '',
    ...(crash ? ['## The run stopped early', '', '```', crash, '```', ''] : []),
    '## Steps', '',
    table(['Step', 'Result page said', 'Checks', 'Result'], steps.map((s) => [s.name, s.page, `${s.results.filter((r) => r.ok).length} of ${s.results.length}`, mark(s.ok)])), '',
    ...(main ? [
      '## Totals: sheet against originals', '',
      table(['Compared', 'Result'], totals.map((r) => [r.text, mark(r.ok)])), '',
      '## The sheet after the first 14 photos', '',
      table(['Status', 'Date', 'Merchant', 'Amount', 'Currency', 'Why it needs review', 'File'], main.values.slice(top + 1).map((r) => [r[0], r[1], r[2], r[3], r[4], r[8], r[9]])), '',
    ] : []),
    '## Do the tests notice a broken workflow?', '',
    'Each protection was taken out of a copy of the workflow, and the same test was run on it. The test has to fail there.', '',
    ...broken.flatMap((b) => [`### ${b.path}: ${b.caught ? 'caught' : '**NOT CAUGHT**'}`, '', `Taken out: ${b.removed}.`, '', `Test: ${b.testName}. On the shipped workflow: ${mark(steps.find((s) => s.name === b.testName)?.ok)}. On this copy the test reported:`, '', '```', ...(b.errors.length ? b.errors : ['no errors']), '```', '']),
    '## Every check', '',
    ...steps.flatMap((s) => [`### ${s.name}`, '', '```', ...s.results.map((r) => `${r.ok ? 'PASS' : 'FAIL'}  ${r.text}`), '```', '']),
  ];
  writeFileSync(new URL('../reports/demo-report.md', import.meta.url), `${lines.join('\n').trimEnd()}\n`);
}
