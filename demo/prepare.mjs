// Gets the shipped workflow ready for the demo, the way the README asks: fill in Settings, choose the credentials.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brokenVersions, breakWorkflow } from './broken-versions.mjs';

const workflow = JSON.parse(readFileSync(new URL('../workflows/receipt-photos-to-ledger.json', import.meta.url), 'utf8'));
const settings = { sheet_link: 'https://docs.google.com/spreadsheets/d/made-up-id-of-a-sheet-that-does-not-exist-00/edit', ai_url: 'http://ai:8090/v1/chat/completions' };
const credentials = [
  { id: 'demoSheets000001', name: 'Demo: stand-in for Google Sheets', type: 'googleSheetsOAuth2Api', data: { clientId: 'made-up', clientSecret: 'made-up', oauthTokenData: { access_token: 'made-up', refresh_token: 'made-up', token_type: 'Bearer', expires_in: 3600 } } },
  { id: 'demoAi0000000001', name: 'Demo: stand-in for the AI', type: 'httpHeaderAuth', data: { name: 'x-demo', value: 'made-up' } },
];
for (const node of workflow.nodes) {
  if (node.name === 'Settings') for (const a of node.parameters.assignments.assignments) a.value = settings[a.name] ?? a.value;
  for (const type of Object.keys(node.credentials ?? {})) { const c = credentials.find((x) => x.type === type); node.credentials[type] = { id: c.id, name: c.name }; }
}

process.umask(0o022); // n8n reads these files as another user
mkdirSync('/shared/workflows', { recursive: true });
const save = (w) => writeFileSync(`/shared/workflows/${w.id}.json`, JSON.stringify(w));
save(workflow);
brokenVersions.forEach((b, i) => save(breakWorkflow(workflow, b, i + 1)));
writeFileSync('/shared/credentials.json', JSON.stringify(credentials));
writeFileSync('/shared/start-n8n.sh', readFileSync(new URL('./start-n8n.sh', import.meta.url)));
