// One upload can hold many photos. Give each photo its own item.
const out = [];
for (const item of $input.all()) {
  for (const key of Object.keys(item.binary ?? {}).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    out.push({ json: { file_name: item.binary[key].fileName ?? key }, binary: { photo: item.binary[key] } });
  }
}
if (!out.length) throw new Error('No photo was attached.');
return out;
