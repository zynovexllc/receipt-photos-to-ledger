// Sends photos through the real upload form, like a person would.
// Usage: node scripts/upload.mjs <form address> <photo> [more photos]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(`${execFileSync('npm', ['root', '-g']).toString().trim()}/playwright`); }

const [url, ...files] = process.argv.slice(2);
const browser = await pw.chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
await page.goto(url);
await page.setInputFiles('input[type=file]', files);
await page.click('button[type=submit]');
const deadline = Date.now() + 15 * 60000;
let text = '';
while (Date.now() < deadline) {
  await page.waitForTimeout(1000);
  text = (await Promise.all(page.frames().map((f) => f.locator('body').innerText().catch(() => '')))).join('\n');
  if (/Done: |Problem|error/i.test(text)) break;
}
console.log(text.trim());
if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT, fullPage: true });
await browser.close();
if (!/Done: /.test(text)) process.exit(1);
