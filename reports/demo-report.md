# Demo report

Written by `demo/run.mjs`. Do not edit: the next run of `sh demo.sh` replaces it.

**PASSED** on 2026-12-31 19:20 UTC, in 106 seconds after n8n was ready.

- 98 of 98 checks passed on the shipped workflow.
- 4 of 4 broken copies were caught by the tests.
- Real: n8n (`docker.n8n.io/n8nio/n8n:3.7.9`) and the shipped workflow file.
- Not real: Google Sheets is a local stand-in. The AI answers are played back; they were recorded from `gpt-5.4-mini` in live runs, except the made-up mistake in the test "one of the two readings is wrong".
- All receipts are made up.

## Steps

| Step | Result page said | Checks | Result |
|---|---|---|---|
| Tests of the rules, without n8n |  | 2 of 2 | pass |
| 14 photos, recorded AI answers A | 7 booked, 7 need review | 21 of 21 | pass |
| The same 14 photos again | 14 already recorded | 23 of 23 | pass |
| 14 photos, recorded AI answers B (the Japanese shop name was read in two languages, so it must go to review) | 6 booked, 8 need review | 20 of 20 | pass |
| Google Sheets saved the row, but its reply was lost | 1 booked | 5 of 5 | pass |
| Google Sheets is down | 1 not saved | 3 of 3 | pass |
| Google Sheets is back, same photo again | 1 booked | 4 of 4 | pass |
| The AI is down | 1 send again | 4 of 4 | pass |
| The AI is back, same photo again | 1 booked | 4 of 4 | pass |
| Three photos, each sent twice | 3 already recorded | 7 of 7 | pass |
| Two photos, one of the two readings is wrong (made-up mistake) | 2 need review | 3 of 3 | pass |
| One photo whose numbers do not add up | 1 needs review | 2 of 2 | pass |

## Totals: sheet against originals

| Compared | Result |
|---|---|
| Total USD: sheet 148.35 from 3 receipts, originals 148.35 from 3 | pass |
| Total EUR: sheet 37.3 from 1 receipts, originals 37.3 from 1 | pass |
| Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1 | pass |
| Total CAD: sheet 61.89 from 1 receipts, originals 61.89 from 1 | pass |
| Total JPY: sheet 2420 from 1 receipts, originals 2420 from 1 | pass |

## The sheet after the first 14 photos

| Status | Date | Merchant | Amount | Currency | Why it needs review | File |
|---|---|---|---|---|---|---|
| BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 | USD |  | 01-coffee-shop-usd.jpg |
| BOOKED | 2026-12-19 | Café Morgenrot | 37.3 | EUR |  | 02-berlin-cafe-eur.jpg |
| BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 | GBP |  | 03-uk-invoice-gbp.jpg |
| BOOKED | 2026-12-11 | MAPLE & NAIL HARDWARE | 61.89 | CAD |  | 04-toronto-hardware-cad-sideways.jpg |
| BOOKED | 2026-12-09 | Summit Parking Garage | 35.75 | USD |  | 05-expense-form-usd.jpg |
| BOOKED | 2026-12-21 | Midori Stationery | 2420 | JPY |  | 06-tokyo-stationery-jpy.jpg |
| BOOKED | 2026-12-20 | The Copper Ladle | 80.4 | USD |  | 07-restaurant-tip-usd.jpg |
| NEEDS REVIEW |  |  |  |  | The date is missing or cannot be read. The merchant name is missing or cannot be read. The currency is missing or cannot be read. The total is missing or cannot be read | 08-too-blurry.jpg |
| NEEDS REVIEW | 2026-12-15 | Greenleaf Market |  |  | The currency is missing or cannot be read. The total is missing or cannot be read | 09-total-torn-off.jpg |
| NEEDS REVIEW | 2026-12-13 | Riverbend Garden Center |  | USD | The numbers do not add up: items, tax and extras come to 127.15, but the printed total is 172.15. Total as read: 172.15 | 10-numbers-do-not-add-up.jpg |
| NEEDS REVIEW |  | Bright Lane Dry Cleaning |  | USD | The date is missing or cannot be read. Total as read: 48.50 | 11-date-missing.jpg |
| NEEDS REVIEW |  | SUNNY SNACKS |  |  | The date "03/04/2026 11:15" could be day/month or month/day. "$" is used by more than one country, and the photo does not say which. Total as read: 12.50 | 12-which-dollar-which-date.jpg |
| NEEDS REVIEW |  |  |  |  | This does not look like a receipt, invoice or expense form | 13-not-a-receipt.jpg |
| NEEDS REVIEW | 2026-12-18 | Blue Finch Coffee |  | USD | This looks like a receipt that is already booked (P-edf360cba1687bb8, file 01-coffee-shop-usd.jpg). Total as read: 32.20 | 14-coffee-shop-photographed-again.jpg |

## Do the tests notice a broken workflow?

Each protection was taken out of a copy of the workflow, and the same test was run on it. The test has to fail there.

### without-duplicate-protection: caught

Taken out: All duplicate protection: the photo fingerprint no longer matches, and the contents are not compared with booked rows.

Test: Three photos, each sent twice. On the shipped workflow: pass. On this copy the test reported:

```
01-coffee-shop-usd.jpg: 2 rows, expected 1
02-berlin-cafe-eur.jpg: 2 rows, expected 1
03-uk-invoice-gbp.jpg: 2 rows, expected 1
6 rows for 3 different photos
Total USD: sheet 64.4 from 2 receipts, originals 32.2 from 1
Total EUR: sheet 74.6 from 2 receipts, originals 37.3 from 1
Total GBP: sheet 904.8 from 2 receipts, originals 452.4 from 1
```

### without-fingerprint-step: caught

Taken out: Only the first duplicate check, "is this fingerprint in the sheet already?" (a later check still stops double booking, but it wrongly sends the booked rows to review).

Test: Three photos, each sent twice. On the shipped workflow: pass. On this copy the test reported:

```
01-coffee-shop-usd.jpg: NEEDS REVIEW | 2026-12-18 | Blue Finch Coffee |  USD | expected {"status":"BOOKED","date":"2026-12-18","merchant":"Blue Finch Coffee","amount":32.2,"currency":"USD"} | This looks like a receipt that is already booked (P-edf360cba1687bb8, file 01-coffee-shop-usd.jpg). Total as read: 32.20
02-berlin-cafe-eur.jpg: NEEDS REVIEW | 2026-12-19 | Café Morgenrot |  EUR | expected {"status":"BOOKED","date":"2026-12-19","merchant":"Café Morgenrot","amount":37.3,"currency":"EUR"} | This looks like a receipt that is already booked (P-62dd007d3cb5a528, file 02-berlin-cafe-eur.jpg). Total as read: 37.30
03-uk-invoice-gbp.jpg: NEEDS REVIEW | 2026-12-14 | Harrow & Pike Print Ltd |  GBP | expected {"status":"BOOKED","date":"2026-12-14","merchant":"Harrow & Pike Print Ltd","amount":452.4,"currency":"GBP"} | This looks like a receipt that is already booked (P-2a74ef18bb1e8068, file 03-uk-invoice-gbp.jpg). Total as read: 452.40
Total USD: sheet none, originals 32.2 from 1
Total EUR: sheet none, originals 37.3 from 1
Total GBP: sheet none, originals 452.4 from 1
```

### without-two-readings: caught

Taken out: The comparison of the two readings: the first reading is trusted.

Test: Two photos, one of the two readings is wrong (made-up mistake). On the shipped workflow: pass. On this copy the test reported:

```
01-coffee-shop-usd.jpg: BOOKED | 2026-12-13 | Blue Finch Coffee | 32.2 USD | expected NEEDS REVIEW with ["Two readings of the"] | 
07-restaurant-tip-usd.jpg: BOOKED | 2026-12-20 | The Copper Ladle | 86.4 USD | expected NEEDS REVIEW with ["Two readings of the"] | 
Total USD: sheet 118.6 from 2 receipts, originals none
```

### without-sum-check: caught

Taken out: The check that items, tax and extras add up to the printed total.

Test: One photo whose numbers do not add up. On the shipped workflow: pass. On this copy the test reported:

```
10-numbers-do-not-add-up.jpg: BOOKED | 2026-12-13 | Riverbend Garden Center | 172.15 USD | expected NEEDS REVIEW with ["do not add up","127.15","172.15"] | 
Total USD: sheet 172.15 from 1 receipts, originals none
```

## Every check

### Tests of the rules, without n8n

```
PASS  10 tests of the rules passed
PASS  The workflow file is exactly what src/ builds
```

### 14 photos, recorded AI answers A

```
PASS  Result page: 7 booked, 7 need review
PASS  01-coffee-shop-usd.jpg: BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 USD
PASS  02-berlin-cafe-eur.jpg: BOOKED | 2026-12-19 | Café Morgenrot | 37.3 EUR
PASS  03-uk-invoice-gbp.jpg: BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 GBP
PASS  04-toronto-hardware-cad-sideways.jpg: BOOKED | 2026-12-11 | MAPLE & NAIL HARDWARE | 61.89 CAD
PASS  05-expense-form-usd.jpg: BOOKED | 2026-12-09 | Summit Parking Garage | 35.75 USD
PASS  06-tokyo-stationery-jpy.jpg: BOOKED | 2026-12-21 | Midori Stationery | 2420 JPY
PASS  07-restaurant-tip-usd.jpg: BOOKED | 2026-12-20 | The Copper Ladle | 80.4 USD
PASS  08-too-blurry.jpg: NEEDS REVIEW | The date is missing or cannot be read. The merchant name is missing or cannot be read. The currency is missing or cannot be read. The total is missing or cannot be read
PASS  09-total-torn-off.jpg: NEEDS REVIEW | The currency is missing or cannot be read. The total is missing or cannot be read
PASS  10-numbers-do-not-add-up.jpg: NEEDS REVIEW | The numbers do not add up: items, tax and extras come to 127.15, but the printed total is 172.15. Total as read: 172.15
PASS  11-date-missing.jpg: NEEDS REVIEW | The date is missing or cannot be read. Total as read: 48.50
PASS  12-which-dollar-which-date.jpg: NEEDS REVIEW | The date "03/04/2026 11:15" could be day/month or month/day. "$" is used by more than one country, and the photo does not say which. Total as read: 12.50
PASS  13-not-a-receipt.jpg: NEEDS REVIEW | This does not look like a receipt, invoice or expense form
PASS  14-coffee-shop-photographed-again.jpg: NEEDS REVIEW | This looks like a receipt that is already booked (P-edf360cba1687bb8, file 01-coffee-shop-usd.jpg). Total as read: 32.20
PASS  14 rows for 14 different photos
PASS  Total USD: sheet 148.35 from 3 receipts, originals 148.35 from 3
PASS  Total EUR: sheet 37.3 from 1 receipts, originals 37.3 from 1
PASS  Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1
PASS  Total CAD: sheet 61.89 from 1 receipts, originals 61.89 from 1
PASS  Total JPY: sheet 2420 from 1 receipts, originals 2420 from 1
```

### The same 14 photos again

```
PASS  Result page: 14 already recorded
PASS  Rows added: 0
PASS  Every row is unchanged
PASS  01-coffee-shop-usd.jpg: BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 USD
PASS  02-berlin-cafe-eur.jpg: BOOKED | 2026-12-19 | Café Morgenrot | 37.3 EUR
PASS  03-uk-invoice-gbp.jpg: BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 GBP
PASS  04-toronto-hardware-cad-sideways.jpg: BOOKED | 2026-12-11 | MAPLE & NAIL HARDWARE | 61.89 CAD
PASS  05-expense-form-usd.jpg: BOOKED | 2026-12-09 | Summit Parking Garage | 35.75 USD
PASS  06-tokyo-stationery-jpy.jpg: BOOKED | 2026-12-21 | Midori Stationery | 2420 JPY
PASS  07-restaurant-tip-usd.jpg: BOOKED | 2026-12-20 | The Copper Ladle | 80.4 USD
PASS  08-too-blurry.jpg: NEEDS REVIEW | The date is missing or cannot be read. The merchant name is missing or cannot be read. The currency is missing or cannot be read. The total is missing or cannot be read
PASS  09-total-torn-off.jpg: NEEDS REVIEW | The currency is missing or cannot be read. The total is missing or cannot be read
PASS  10-numbers-do-not-add-up.jpg: NEEDS REVIEW | The numbers do not add up: items, tax and extras come to 127.15, but the printed total is 172.15. Total as read: 172.15
PASS  11-date-missing.jpg: NEEDS REVIEW | The date is missing or cannot be read. Total as read: 48.50
PASS  12-which-dollar-which-date.jpg: NEEDS REVIEW | The date "03/04/2026 11:15" could be day/month or month/day. "$" is used by more than one country, and the photo does not say which. Total as read: 12.50
PASS  13-not-a-receipt.jpg: NEEDS REVIEW | This does not look like a receipt, invoice or expense form
PASS  14-coffee-shop-photographed-again.jpg: NEEDS REVIEW | This looks like a receipt that is already booked (P-edf360cba1687bb8, file 01-coffee-shop-usd.jpg). Total as read: 32.20
PASS  14 rows for 14 different photos
PASS  Total USD: sheet 148.35 from 3 receipts, originals 148.35 from 3
PASS  Total EUR: sheet 37.3 from 1 receipts, originals 37.3 from 1
PASS  Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1
PASS  Total CAD: sheet 61.89 from 1 receipts, originals 61.89 from 1
PASS  Total JPY: sheet 2420 from 1 receipts, originals 2420 from 1
```

### 14 photos, recorded AI answers B (the Japanese shop name was read in two languages, so it must go to review)

```
PASS  Result page: 6 booked, 8 need review
PASS  01-coffee-shop-usd.jpg: BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 USD
PASS  02-berlin-cafe-eur.jpg: BOOKED | 2026-12-19 | Café Morgenrot | 37.3 EUR
PASS  03-uk-invoice-gbp.jpg: BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 GBP
PASS  04-toronto-hardware-cad-sideways.jpg: BOOKED | 2026-12-11 | MAPLE & NAIL HARDWARE | 61.89 CAD
PASS  05-expense-form-usd.jpg: BOOKED | 2026-12-09 | Summit Parking Garage | 35.75 USD
PASS  06-tokyo-stationery-jpy.jpg: NEEDS REVIEW | Two readings of the merchant disagree ("Midori Stationery" and "みどり文具店"). Total as read: 2420.00
PASS  07-restaurant-tip-usd.jpg: BOOKED | 2026-12-20 | The Copper Ladle | 80.4 USD
PASS  08-too-blurry.jpg: NEEDS REVIEW | The date is missing or cannot be read. The merchant name is missing or cannot be read. The currency is missing or cannot be read. The total is missing or cannot be read
PASS  09-total-torn-off.jpg: NEEDS REVIEW | The currency is missing or cannot be read. The total is missing or cannot be read
PASS  10-numbers-do-not-add-up.jpg: NEEDS REVIEW | The numbers do not add up: items, tax and extras come to 127.15, but the printed total is 172.15. Total as read: 172.15
PASS  11-date-missing.jpg: NEEDS REVIEW | The date is missing or cannot be read. Total as read: 48.50
PASS  12-which-dollar-which-date.jpg: NEEDS REVIEW | The date "03/04/2026 11:15" could be day/month or month/day. "$" is used by more than one country, and the photo does not say which. Total as read: 12.50
PASS  13-not-a-receipt.jpg: NEEDS REVIEW | This does not look like a receipt, invoice or expense form
PASS  14-coffee-shop-photographed-again.jpg: NEEDS REVIEW | This looks like a receipt that is already booked (P-edf360cba1687bb8, file 01-coffee-shop-usd.jpg). Total as read: 32.20
PASS  14 rows for 14 different photos
PASS  Total USD: sheet 148.35 from 3 receipts, originals 148.35 from 3
PASS  Total EUR: sheet 37.3 from 1 receipts, originals 37.3 from 1
PASS  Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1
PASS  Total CAD: sheet 61.89 from 1 receipts, originals 61.89 from 1
```

### Google Sheets saved the row, but its reply was lost

```
PASS  Result page: 1 booked
PASS  Replies dropped on purpose: 1
PASS  01-coffee-shop-usd.jpg: BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 USD
PASS  1 rows for 1 different photos
PASS  Total USD: sheet 32.2 from 1 receipts, originals 32.2 from 1
```

### Google Sheets is down

```
PASS  Result page: 1 not saved
PASS  Writes were refused on purpose
PASS  Rows in the sheet: 0
```

### Google Sheets is back, same photo again

```
PASS  Result page: 1 booked
PASS  03-uk-invoice-gbp.jpg: BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 GBP
PASS  1 rows for 1 different photos
PASS  Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1
```

### The AI is down

```
PASS  Result page: 1 send again
PASS  Rows in the sheet: 1
PASS  Status: SEND AGAIN
PASS  Amount: 
```

### The AI is back, same photo again

```
PASS  Result page: 1 booked
PASS  07-restaurant-tip-usd.jpg: BOOKED | 2026-12-20 | The Copper Ladle | 80.4 USD
PASS  1 rows for 1 different photos
PASS  Total USD: sheet 80.4 from 1 receipts, originals 80.4 from 1
```

### Three photos, each sent twice

```
PASS  01-coffee-shop-usd.jpg: BOOKED | 2026-12-18 | Blue Finch Coffee | 32.2 USD
PASS  02-berlin-cafe-eur.jpg: BOOKED | 2026-12-19 | Café Morgenrot | 37.3 EUR
PASS  03-uk-invoice-gbp.jpg: BOOKED | 2026-12-14 | Harrow & Pike Print Ltd | 452.4 GBP
PASS  3 rows for 3 different photos
PASS  Total USD: sheet 32.2 from 1 receipts, originals 32.2 from 1
PASS  Total EUR: sheet 37.3 from 1 receipts, originals 37.3 from 1
PASS  Total GBP: sheet 452.4 from 1 receipts, originals 452.4 from 1
```

### Two photos, one of the two readings is wrong (made-up mistake)

```
PASS  01-coffee-shop-usd.jpg: NEEDS REVIEW | Two readings of the date disagree (2026-12-13 and 2026-12-18). Total as read: 32.20
PASS  07-restaurant-tip-usd.jpg: NEEDS REVIEW | Two readings of the total disagree (86.40 and 80.40). Total as read: 86.40
PASS  2 rows for 2 different photos
```

### One photo whose numbers do not add up

```
PASS  10-numbers-do-not-add-up.jpg: NEEDS REVIEW | The numbers do not add up: items, tax and extras come to 127.15, but the printed total is 172.15. Total as read: 172.15
PASS  1 rows for 1 different photos
```
