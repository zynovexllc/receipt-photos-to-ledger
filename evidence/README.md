# Evidence

Times are UTC. `*-result-page` is what the sender saw. `*-sheet.json` holds the cells of the ledger tab. `*-check.txt` compares them with `samples/expected.json`, which was typed from the drawings and not taken from the AI.

## Final version: recorded live AI answers, local stand-in for Google Sheets

| Files | What was done | Result |
|---|---|---|
| `0-recording-b` | 14 photos, answers of live run B | 13 of 14 as expected. The Japanese receipt went to review, so JPY has no total. Nothing booked wrongly. |
| `1-first-upload` | 14 photos, answers of live run A | 14 of 14 as expected, 5 of 5 totals equal the originals |
| `2-same-photos-again` | the same 14 photos | 14 "already recorded", rows unchanged |
| `3-reply-lost` | the row was written, but the reply never arrived | second try found the row: 1 row, not 2 |
| `4-sheet-down`, `5-sheet-back` | every write refused, then the same photo again | "not saved", then booked once |
| `6-ai-down`, `7-ai-back` | AI switched off, then the same photo again | "send again", then the same row was filled in |

`stand-in-calls.txt` lists the calls to the stand-in. `INJECTED_503` and `WRITTEN_BUT_REPLY_DROPPED` are the failures made on purpose.

## `live/`: real services

- `google-sheet-values.json`: 14 rows read back from a real Google Sheet, written by an earlier version with live AI. 6 booked, all with the correct date, merchant, amount and currency, and each total equals its booked rows. 8 went to review. One of those, the expense form, should have been booked; the question to the AI was made clearer afterwards. `google-sheet-check.txt` therefore shows 5 differences: that form, the USD total without it, and 3 review reasons that are worded differently in the final version.
- `google-sheet-same-photos-again.json`: the same 14 photos sent again to the real sheet. 14 rows before every photo, 14 reported as already recorded.
- `service-calls.csv`: the calls that reached Google Sheets and Azure OpenAI, counted per run, including refused ones. Runs 14 and 15 are live AI runs A and B. In run 11 the test account reached its limit for Google Sheets.
- The AI answers of live runs A and B are in `samples/recorded-ai-answers/`.
