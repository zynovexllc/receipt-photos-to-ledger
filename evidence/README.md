# Evidence: live runs on 1 January 2027

Real AI (`gpt-5.4-mini` on Azure OpenAI), a real Google Sheet, n8n 3.7.9, and the 14 made-up photos in `samples/photos`. Times are UTC.

`*-result-page` is what the sender saw. `*-sheet.json` holds the cells that were read back from the Google Sheet. `*-check.txt` compares them with `samples/expected.json`, which was typed from the drawings and not taken from the AI.

| Files | What was done | Result |
|---|---|---|
| `0-before-the-fix` | 14 photos, the version before | 13 of 14 as expected. The clear Japanese receipt went to review, so JPY had no total. Nothing was booked wrongly. |
| `1-first-upload` | 14 photos into an empty sheet, final version | 14 of 14 as expected, 5 of 5 totals equal the originals |
| `2-same-photos-again` | the same 14 photos again | 14 "already recorded", rows unchanged, the AI was not called |
| `3-second-full-run` | 14 photos into an empty sheet again | 14 of 14 as expected, 5 of 5 totals equal the originals |
| `4-reply-lost` | the row was saved, but the reply was dropped on purpose | the second try found the row: 1 row, not 2 |
| `5-save-refused-once` | the first save was refused on purpose | the second try saved it: 1 row |
| `6-screen-recording` | the sheet at the end of the screen recording: six photos, sent twice | 6 rows: 3 booked, 3 for review |

`service-calls.csv` counts the calls to Google Sheets and to the AI in runs 0 to 5. `FORWARDED_REPLY_DROPPED` and `INJECTED_503` are the two failures made on purpose. Our test gateway sits between n8n and the real services; it counts the calls and can make one fail.

What was fixed between 0 and 1: the shop name on that receipt is printed in Japanese and in English, and each reading picked another one. The AI also said that the tax comes on top, although it is inside the prices. Now both names count as the same shop, and when no subtotal is printed and the items alone make the total, the tax is not added again. After the fix that photo was also sent alone three times and was booked each time.

Google Sheets or AI switched off for longer was tested only with the local stand-ins: see `reports/demo-report.md`. The AI answers of runs 1 and 3 are in `samples/recorded-ai-answers/`, as live run A and B.
