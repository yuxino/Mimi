import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Only pinned public fixture text is passed to this experiment. No network fallback.
const [packageDir, modelDir, fixturePath] = process.argv.slice(2);
const {TranslatorBacking, BatchTranslator} = await import(pathToFileURL(join(packageDir, 'translator.js')));
class LocalBacking extends TranslatorBacking {
  async loadModelRegistery() { return [{from: 'en', to: 'zh'}]; }
  async loadTranslationModel() {
    const read = name => {
      const b = readFileSync(join(modelDir, name));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    };
    return {
      model: read('model.enzh.intgemm.alphas.bin'),
      shortlist: read('lex.50.50.enzh.s2t.bin'),
      vocabs: [read('srcvocab.enzh.spm'), read('trgvocab.enzh.spm')],
      config: {},
    };
  }
}
const options = {workers: 1, batchSize: 1, pivotLanguage: null};
const translator = new BatchTranslator(options, new LocalBacking(options));
try {
  const cases = JSON.parse(readFileSync(fixturePath, 'utf8'));
  for (const fixture of cases) {
    const start = performance.now();
    const result = await translator.translate({from:'en', to:'zh', text:fixture.text});
    if (!result.target.text.trim()) throw new Error('Empty translation');
    console.log(JSON.stringify({...fixture, translation:result.target.text, ms:Math.round(performance.now()-start)}));
  }
} finally {
  translator.delete();
}
