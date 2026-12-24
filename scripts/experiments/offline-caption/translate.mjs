import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {Worker} from 'node:worker_threads';

const dir = process.argv[2];
const pair = {from: 'en', to: 'zh'};
const max = 4096;
// Pinned internal worker ABI of 0.4.9. A single caller awaits each response.
// Transfer ownership once. Do not keep the model cache in the parent thread.
const worker = new Worker(new URL('./target/mt/package/worker/translator-worker.js', import.meta.url));
let serial = 0;
async function call(name, args, transfer = []) {
  const id = ++serial;
  const message = once(worker, 'message');
  worker.postMessage({id, name, args}, transfer);
  const [answer] = await message;
  if (answer.id !== id || answer.error) throw Error();
  return answer.result;
}

function read(name) {
  const b = readFileSync(join(dir, name));
  return b.byteOffset === 0 && b.byteLength === b.buffer.byteLength
    ? b.buffer : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

async function load() {
  await call('initialize', [{cacheSize: 0}]);
  const model = read('model.enzh.intgemm.alphas.bin');
  const shortlist = read('lex.50.50.enzh.s2t.bin');
  const vocabs = [read('srcvocab.enzh.spm'), read('trgvocab.enzh.spm')];
  await call('loadTranslationModel', [pair, {model, shortlist, vocabs}],
    [model, shortlist, ...vocabs]);
}

async function reply(text) {
  const data = Buffer.from(text);
  if (data.length > max) throw Error();
  const header = Buffer.alloc(4);
  header.writeUInt32LE(data.length);
  if (!process.stdout.write(Buffer.concat([header, data]))) await once(process.stdout, 'drain');
}

async function translate(text) {
  const texts = [{text, html: false, qualityScores: false}];
  const [answer] = await call('translate', [{models: [pair], texts}]);
  return answer.target.text.trim();
}

try {
  await load();
  if (!/\p{Script=Han}/u.test(await translate('Good morning.'))) throw Error();
  await reply('READY');
  const decoder = new TextDecoder('utf8', {fatal: true});
  let pending = Buffer.alloc(0);
  for await (const chunk of process.stdin) {
    pending = Buffer.concat([pending, chunk]);
    while (pending.length >= 5) {
      const len = pending.readUInt32LE(1);
      if (pending[0] !== 84 || !len || len > max) throw Error();
      if (pending.length < len + 5) break;
      const text = decoder.decode(pending.subarray(5, len + 5));
      pending = pending.subarray(len + 5);
      await reply(await translate(text));
    }
  }
  if (pending.length) throw Error();
} catch {
  process.exitCode = 1;
} finally {
  await worker.terminate();
}
