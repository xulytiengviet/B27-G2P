// Deterministic portable API snapshot. No third-party runtime dependency.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inspect, inspectLinguistics, resolvePhone, encodeDefault } from '../js/b27.mjs';
const codes = readFileSync(new URL('../data/registry-v1.tsv',import.meta.url),'utf8')
 .trimEnd().split('\n').slice(1).map(l=>l.split('\t')[0]);
const records = new Map();
for(const code of codes) {
 const r=inspect(code);
 records.set('c:'+code,[r,inspectLinguistics(code),
   resolvePhone(code),resolvePhone(code,{allowInferred:true}),
   resolvePhone(code,{profile:'vi_N'})]);
 const e=encodeDefault(r.cqn);
 for(const spelling of new Set([r.cqn,r.cqn.normalize('NFD')]))
   records.set('w:'+spelling,[e]);
}
const order=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b));
const rows=[...records].sort(([a],[b])=>order(a,b)).map(([key,vals])=>key+'\t'+vals.map(v=>JSON.stringify(v)).join('\t'));
const out=process.argv[2] ?? 'build/portable-v1.tsv';
mkdirSync(new URL('../build/',import.meta.url),{recursive:true});
writeFileSync(out,'B27-PORTABLE-1\n'+rows.join('\n')+'\n','utf8');
console.log('Portable snapshot:',codes.length,'codes;',records.size,'keys');
