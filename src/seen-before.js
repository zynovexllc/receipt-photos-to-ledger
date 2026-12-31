// A photo counts as seen when its fingerprint is already in the sheet.
// Rows marked SEND AGAIN were never read, so the photo may come in again.
const photo = $('Name the photo').first();
const rows = $input.all().map((i) => i.json);
const seen = rows.find((r) => r['Photo ID'] === photo.json.photo_id && r.Status !== 'SEND AGAIN');
const ledger = rows.filter((r) => r.Status === 'BOOKED');
return [{ json: { ...photo.json, ledger, seen: Boolean(seen), seen_status: seen?.Status ?? '' }, binary: $('One photo at a time').first().binary }];
