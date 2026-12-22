import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [packageDir, cache, fixturePath, asrPath] = process.argv.slice(2);
const {TranslatorBacking, BatchTranslator} = await import(pathToFileURL(join(packageDir,'translator.js')));
const cases = JSON.parse(readFileSync(fixturePath,'utf8'));
const audio = JSON.parse(readFileSync(asrPath,'utf8')).details;
function sourceRows(lang) {
  const refs=audio.filter(r=>r.language===lang&&r.pack==='asr-tiny');
  return [
    ...cases.filter(r=>r.from===lang).map(r=>({...r,input:'typed-fixture'})),
    ...refs.map(r=>({id:String(r.id),from:lang,text:r.reference,input:'gold-audio-reference'})),
    ...audio.filter(r=>r.language===lang).map(r=>({id:String(r.id),from:lang,text:r.hypothesis,input:r.pack}))
  ];
}
async function translateRows(from,to,modelDir,rows) {
  class Local extends TranslatorBacking {
    async loadModelRegistery(){return [{from,to}];}
    async loadTranslationModel(){
      const read=name=>{const b=readFileSync(join(modelDir,name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
      const pair=from+to;
      const vocabs=from==='en'&&to==='zh'?[read('srcvocab.enzh.spm'),read('trgvocab.enzh.spm')]:[read('vocab.'+pair+'.spm')];
      return {model:read('model.'+pair+'.intgemm.alphas.bin'),shortlist:read('lex.50.50.'+pair+'.s2t.bin'),vocabs,config:{}};
    }
  }
  const options={workers:1,batchSize:1,pivotLanguage:null};
  const translator=new BatchTranslator(options,new Local(options));
  try {
    const out=[];
    for(const row of rows){
      const start=performance.now();
      const r=await translator.translate({from,to,text:row.text});
      if(!r.target.text.trim()) throw new Error('Empty translation for '+row.id);
      out.push({...row,translation:r.target.text,ms:Math.round(performance.now()-start)});
    }
    return out;
  } finally { translator.delete(); }
}
// Separate and measure both stages instead of hiding errors behind a pivot.
const routes=[['ja','mt-ja-en-base-memory'],['ja','mt-ja-en-tiny'],['ko','mt-ko-en-base-memory']];
const intermediates=[];
for(const [lang,route] of routes){
  const first=await translateRows(lang,'en',join(cache,route),sourceRows(lang));
  intermediates.push(...first.map(({translation,ms,text,...r})=>({...r,route,source:text,text:translation,english_ms:ms})));
}
// Alternative: Whisper performs speech -> English directly, avoiding another model.
// It still requires a separate pass for bilingual source captions.
for(const row of audio.filter(r=>r.language==='ja')){
  intermediates.push({id:String(row.id),from:'ja',route:'whisper-speech-to-en',input:row.pack,
    source:row.reference,text:row.speech_to_english,english_ms:Math.round(row.speech_to_english_s*1000)});
}
const second=await translateRows('en','zh',join(cache,'mt-en-zh'),intermediates);
for(const {translation,ms,text,...row} of second){
  console.log(JSON.stringify({...row,english:text,chinese:translation,chinese_ms:ms}));
}
