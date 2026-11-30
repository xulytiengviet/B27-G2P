import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectRecovery,inspect} from '../js/b27.mjs';
let n=0,repair=0;
for(const line of readFileSync('data/registry-v1.tsv','utf8').trimEnd().split('\n').slice(1)){
 const code=line.split('\t')[0], r=inspectRecovery(code.toUpperCase()),original=inspect(code);
 assert.equal(r.code,code);assert.equal(r.original_phone,original.phone);
 assert.equal(r.automatic_replacement,null);
 if(r.repair_options.length){
  repair++;assert.equal(r.original_phone,null);assert.equal(original.reading_status,'review_tone');
  assert.equal(r.requires_confirmation,true);
  for(const c of r.repair_options){assert.ok(['sac','nang'].includes(c.tone));assert.equal(inspect(c.code).phone,c.phone);assert.notEqual(c.cqn,r.cqn);}
 }
 n++;
}
assert.equal(n,19440);assert.equal(repair,1444);
assert.equal(inspectRecovery('ifd').original_phone,null);
assert.deepEqual(inspectRecovery('ifd').repair_options.map(x=>x.code),['ifb','iff']);
assert.equal(inspectRecovery('xyzxyz'),null);
console.log('Recovery advisory: 19440 codes, 1444 checked-tone records with existing alternatives.');
