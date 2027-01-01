# Receipt photos to Google Sheets

[![test](https://github.com/zynovexllc/receipt-photos-to-ledger/actions/workflows/test.yml/badge.svg)](https://github.com/zynovexllc/receipt-photos-to-ledger/actions/workflows/test.yml)

> **This is an independent demo, not a client project.** All receipts, companies, people and amounts are made up.

Send in photos of receipts, invoices or expense forms. AI reads them, fixed rules check them, and each photo becomes one row in your Google Sheet. If something is blurry, missing or does not add up, the row is marked for a person. The workflow does not fill in guesses.

https://github.com/user-attachments/assets/cfb6bc52-c985-4349-a1a1-49b33b8cddb9

*69-second screen recording with English captions. Real n8n; the AI answers were recorded in a live run and are played back, and the sheet is a local stand-in for Google Sheets. [Video file](docs/receipt-photos-demo.mp4).*

It runs in [n8n](https://n8n.io), a tool for connecting apps. You import one file and fill in a few settings.

![Upload page result](docs/result-page.png)

## Try it with one command

You only need [Docker](https://docs.docker.com/get-started/get-docker/). No accounts and no keys.

```
sh demo.sh
```

It starts real n8n, imports the workflow, sends the 14 sample photos through the upload form, compares the sheet with the originals, and prints **PASSED** or **NOT PASSED**. It also repeats uploads, switches services off, and runs copies of the workflow with a protection taken out, to prove that the tests notice. Then it cleans up. It takes about 3 to 5 minutes. The first run downloads about 0.4 GB. On Windows, run it in WSL or Git Bash.

Google Sheets and the AI are **local stand-ins** here. The stand-in for the AI plays back answers that were recorded from the real AI, so it only knows the sample photos. The results are in [the report](reports/demo-report.md), which every run writes again.

## What you get

| Situation | What happens |
|---|---|
| Clear photo, numbers add up | Row marked **BOOKED** with date, merchant, amount and currency. It counts in the totals. |
| Blurry, torn, missing date, unknown currency, or items and tax do not match the total | Row marked **NEEDS REVIEW** with the reason in plain words. The amount stays empty, so it cannot slip into a total. |
| The same photo is sent again | Nothing is added. The sender is told it is already recorded. |
| A *new* photo of a receipt that is already booked | **NEEDS REVIEW**, with a pointer to the booked row. |
| The AI service is down | Row marked **SEND AGAIN**. Send the same photo later and that row is filled in. |
| Google Sheets is down | The sender sees **NOT SAVED**. Sending the photo again later does not count it twice. |

The top of the sheet shows the booked total for each currency and how many rows wait for a person. Different currencies are never added together.

## How it decides

1. Each photo gets a fingerprint. If that fingerprint is in the sheet already, it stops there.
2. The AI reads the photo **twice**, with two different sets of questions. It is told to copy what is printed and to say when it cannot read something.
3. Plain rules, not the AI, decide whether the row may be booked:
   - both readings agree on date, merchant, total and currency;
   - items + tax + tip and other charges − discount = printed total, when those numbers are on the photo;
   - "$" is only accepted when the photo shows the country. A date such as 03/04/2026 is only accepted when the country, or your setting, says which part is the month.
4. The row is saved and the totals at the top are refreshed.

![The workflow in n8n](docs/workflow.png)

## Set it up (about six steps)

You need n8n, a Google account and an account with an AI provider that offers the OpenAI "chat completions" format with pictures, such as OpenAI or Azure OpenAI. The AI provider charges for use. In our test one photo used about 3,500 tokens for both readings together.

1. **Start n8n.** Use your existing n8n, or run `docker compose up -d` in this folder and open <http://localhost:5678>.
2. **Import the workflow.** In n8n: *Create workflow* → menu **⋯** → *Import from file* → `workflows/receipt-photos-to-ledger.json`.
3. **Make an empty Google Sheet** and name its tab `Ledger`.
4. **Open the node "Settings"** and fill in:
   - `sheet_link`: the link of your sheet, copied from the browser;
   - `sheet_tab`: the name of the tab;
   - `ai_url`: leave it for OpenAI. For Azure OpenAI use `https://YOUR-RESOURCE.openai.azure.com/openai/v1/chat/completions`;
   - `ai_model`: the model name (for Azure, your deployment name);
   - `date_order`: `auto`, or `MDY` (month first) or `DMY` (day first) if all your receipts use the same order.
5. **Choose the two credentials.**
   - Every Google Sheets node, plus *Write the column headings* and *Write the totals*: your Google Sheets account (*Google Sheets OAuth2*).
   - *AI reads the photo* and *AI reads it a second time*: a *Header Auth* credential. For OpenAI: name `Authorization`, value `Bearer YOUR-KEY`. For Azure: name `api-key`, value your key.
6. **Run "Set up or refresh the sheet" once** (*Execute workflow*, choose that trigger). It writes the headings. Then publish the workflow and open the form address shown in *Upload form*. It ends in `/form/receipts` and also works on a phone.

## Everyday use

- **Send photos:** open the form, choose one or more photos (JPG or PNG, one receipt per photo) and wait for the result page. Allow roughly 8 seconds per photo.
- **Handle a review row:** look at the original, type the missing values and the amount into the row, and change the status to `BOOKED`. Delete the row if it is not needed. Keep your original photos: the sheet stores the file name, not the picture.
- **Refresh the totals after editing by hand:** they refresh after every upload and every morning at 6. To do it at once, run "Set up or refresh the sheet".
- Dates are saved as text in the form 2026-12-18, so they sort correctly in every country setting.

## What was tested, and how

The "photos" are computer drawings with tilt, shadow, blur and noise. They are **not** real camera photos.

| Part | How it was tested |
|---|---|
| AI reading | **Live**, with `gpt-5.4-mini` on Azure OpenAI. All 14 sample photos were read twice in two separate live runs with the shipped questions. |
| Google Sheets | **Live** with an earlier version: 14 photos saved, then read back, and 14 photos sent again with nothing added. The final version ran against a **local stand-in** for Google Sheets, because our test account reached its call limit. |
| Final version, all cases | The 14 photos, the same photos again, a lost reply, Google Sheets down and back, AI down and back. Here the AI answers were **played back** from the two live runs and Google Sheets was the local stand-in. `sh demo.sh` repeats all of this. |
| Do the tests notice mistakes? | Four copies of the workflow, each with a protection taken out, get the same tests. The tests have to report errors. For the copy without the two-readings check, two AI answers were [changed by hand](samples/made-up-misreadings.json), because no recorded answer had such a mistake. |
| n8n | 3.7.9 for everything. 2.50.21 for import and a short run. |

Results of the final version. Each number links to the report that the test wrote:

- Live answers A: [14 of 14 as expected](reports/demo-report.md#steps). [7 booked, 7 for review](reports/demo-report.md#the-sheet-after-the-first-14-photos), and [all 5 totals equal the originals](reports/demo-report.md#totals-sheet-against-originals).
- The same 14 photos again: [0 rows added](reports/demo-report.md#the-same-14-photos-again).
- Live answers B: [13 of 14 as expected](reports/demo-report.md#steps). The Japanese receipt went to review because one reading returned the shop name in Japanese and the other in English. Nothing was booked wrongly.
- Broken copies: [4 of 4 were caught](reports/demo-report.md#do-the-tests-notice-a-broken-workflow). Without duplicate protection, three photos sent twice made 6 rows and doubled the totals. Without the two readings, or without the sum check, a wrong amount was booked.

Screenshots and the results of the live runs are in [`evidence/`](evidence/README.md).

**Not tested:** real camera photos, OpenAI's own service (only Azure OpenAI), the final version against live Google Sheets, uploads of more than 14 photos, PDF files (the form does not accept them), and the one-command demo on Windows or on a Mac (it was run on Linux).

## Good to know

- AI can misread. Two readings and the sum check catch many mistakes, not all. A receipt that prints only a total has no sum to check. Spot-check the ledger now and then.
- Some good receipts will go to review. That is on purpose.
- Photos are sent to your AI provider, and n8n keeps them in its execution history until it is cleaned up. Check that this fits your privacy rules.
- Handle one upload at a time. The included `docker-compose.yml` sets this. Without it, two people sending the same photo in the same second could both get a row.
- Anyone who knows the form address can send photos. To restrict it, set *Authentication* in "Upload form".

## For developers

```
workflows/   the workflow to import (built from src/)
src/         the code and questions inside the workflow
samples/     14 made-up photos, the expected results, and recorded AI answers
demo/        the one-command demo and the broken copies
scripts/     build, sample maker, checker, and the two local stand-ins
test/        tests of the rules
reports/     the report of the last demo run, written by the demo
evidence/    screenshots and results of the live and earlier runs
```

`npm test` checks only the rules, in a second, and needs Node.js 20 or newer. GitHub runs `sh demo.sh` on an empty machine after every push. `npm run build` rebuilds the workflow after a change in `src/`. `node scripts/check-ledger.mjs values.json` compares a sheet with `samples/expected.json`.

## License

[MIT](LICENSE)
