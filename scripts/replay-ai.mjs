// Plays back AI answers that were recorded in a live run, for tests without an AI account.
// It only knows the pictures in samples/photos.
//   GET /__use/live-run-b   switch to another recording      GET /__down1, /__down0         stop answering, answer again
//   GET /__misread1, /__misread0   put the made-up mistakes of samples/made-up-misreadings.json into the first answers, or stop
// Usage: node scripts/replay-ai.mjs [recording file] [port]
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
let file = process.argv[2] ?? new URL('../samples/recorded-ai-answers/live-run-a.json', import.meta.url);
let photos = JSON.parse(readFileSync(file, 'utf8')).photos;
let down = false;
let misread = {};
http.createServer(async (req, res) => {
  let text = ''; for await (const c of req) text += c;
  const send = (status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
  if (req.url === '/__health') return send(200, {});
  if (req.url.startsWith('/__down')) { down = req.url.endsWith('1'); return send(200, { down }); }
  if (req.url.startsWith('/__use/')) { file = new URL(`../samples/recorded-ai-answers/${req.url.slice(7)}.json`, import.meta.url); photos = JSON.parse(readFileSync(file, 'utf8')).photos; return send(200, { file: String(file) }); }
  if (req.url.startsWith('/__misread')) { misread = req.url.endsWith('1') ? JSON.parse(readFileSync(new URL('../samples/made-up-misreadings.json', import.meta.url), 'utf8')).photos : {}; return send(200, { photos: Object.keys(misread) }); }
  if (down) return send(503, { error: { message: 'Switched off for a test' } });
  const body = JSON.parse(text);
  const image = body.messages[1].content[1].image_url.url.split(',')[1];
  const known = photos[createHash('sha256').update(image).digest('hex')];
  if (!known) return send(404, { error: { message: 'No recorded answer for this picture' } });
  const first = body.response_format.json_schema.name === 'first_reading';
  const answer = first ? known.first : known.second;
  const content = first && misread[known.file] ? JSON.stringify({ ...JSON.parse(answer.content), ...misread[known.file] }) : answer.content;
  return send(200, { model: answer.model, choices: [{ message: { role: 'assistant', content } }], usage: answer.usage });
}).listen(Number(process.argv[3] ?? 8090));
