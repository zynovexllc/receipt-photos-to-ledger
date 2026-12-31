// Copies of the workflow with one protection taken out. The demo must report errors for each of them.
const DUPLICATE = "return [{ json: { ...photo.json, ledger, seen: Boolean(seen),";
export const brokenVersions = [
  {
    id: 'noDuplicateProtection', path: 'without-duplicate-protection', test: 'same-photo-twice',
    removed: 'All duplicate protection: the photo fingerprint no longer matches, and the contents are not compared with booked rows',
    edits: [
      ['Name the photo', "'P-' + i.json.sha256.slice(0, 16)", "'P-' + i.json.sha256.slice(0, 16) + '-' + Date.now()"],
      ['Check every field', 'const twin = ledger.find(', 'const twin = [].find('],
    ],
    mustReport: [/01-coffee-shop-usd\.jpg: 2 rows, expected 1/, /Total USD: sheet 64\.4 from 2 receipts, originals 32\.2 from 1/],
  },
  {
    id: 'noFingerprintStep', path: 'without-fingerprint-step', test: 'same-photo-twice',
    removed: 'Only the first duplicate check, "is this fingerprint in the sheet already?" (a later check still stops double booking, but it wrongly sends the booked rows to review)',
    edits: [['Seen before?', DUPLICATE, DUPLICATE.replace('Boolean(seen)', 'false')]],
    mustReport: [/01-coffee-shop-usd\.jpg: NEEDS REVIEW .* expected/, /Total USD: sheet none, originals 32\.2/],
  },
  {
    id: 'noSecondReading', path: 'without-two-readings', test: 'one-reading-wrong',
    removed: 'The comparison of the two readings: the first reading is trusted',
    edits: [['Check every field', "const b = parse('AI reads it a second time');", 'const b = a;']],
    mustReport: [/01-coffee-shop-usd\.jpg: BOOKED \| 2026-12-13/, /07-restaurant-tip-usd\.jpg: BOOKED .* 86\.4 USD/],
  },
  {
    id: 'noSumCheck', path: 'without-sum-check', test: 'sum-is-wrong',
    removed: 'The check that items, tax and extras add up to the printed total',
    edits: [['Check every field', 'if (row.total !== null) {', 'if (false) {']],
    mustReport: [/10-numbers-do-not-add-up\.jpg: BOOKED .* 172\.15 USD/, /Total USD: sheet 172\.15/],
  },
];

export function breakWorkflow(workflow, { id, path, edits }, number) {
  // Every copy needs its own web addresses, or it would answer for the original.
  const copy = JSON.parse(JSON.stringify(workflow).replaceAll('b7d3c1e0-0000-4000-8000-00000000f', `b7d3c1e0-0000-4000-800${number}-00000000f`));
  Object.assign(copy, { id, name: `BROKEN ON PURPOSE: ${path}` });
  copy.nodes.find((n) => n.name === 'Upload form').parameters.options.path = path;
  for (const [node, from, to] of edits) {
    const { parameters } = copy.nodes.find((n) => n.name === node);
    if (parameters.jsCode.split(from).length !== 2) throw new Error(`${path}: the line to take out was not found exactly once in "${node}"`);
    parameters.jsCode = parameters.jsCode.replace(from, () => to);
  }
  return copy;
}
