// Use the actual pinned Bila middleware SDK, not a substitute mock.
import {readFileSync,writeFileSync} from 'node:fs';
import {BilaG2P,httpPhonemizer} from '../build/bila/docs/sdk/index.js';
const g=new BilaG2P({phonemize:httpPhonemizer('http://127.0.0.1:18765/phonemize')});
const words=JSON.parse(readFileSync(process.argv[2],'utf8'));
const result={};
for(const word of words){
 const r=await g.process(word,{input:'cqn'});
 if(r.cqn!==word||r.schema!=='bila.phoneme.v1')throw Error('Bila IR changed source');
 result[word]=r.phonemes;
}
writeFileSync(process.argv[3],JSON.stringify(result)+'\n','utf8');
