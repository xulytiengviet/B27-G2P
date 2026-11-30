import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { parseRegistry } from '../assets/registry.mjs';
import { encodeDefault, inspect, phoneme } from '../js/b27.mjs';
const require = createRequire(import.meta.url);
const {pack,unpack} = require('../js/roundtrip.cjs');
const converter = require('../tools/vendor/converter.cjs');
const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const raw = read('data/registry-v1.tsv');
const entries = parseRegistry(raw);
const codecDigest = createHash('sha256').update(readFileSync(new URL('../tools/vendor/converter.cjs',import.meta.url))).digest('hex');
assert.equal(codecDigest,'8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708');
assert.equal(converter.selfTest().ok,true);
assert.equal(converter.audit().silentReverseOverwrite,0);
assert.equal(converter.audit().explicitCanonicalPolicies,56);
const inventory = execFileSync(process.execPath,['tools/inventory.cjs'],{encoding:'utf8',maxBuffer:16*1024*1024})
 .trimEnd().split('\n').map(JSON.parse);
assert.equal(inventory.length,entries.size);
const seen = new Set();
let canonical=0, legacy=0, tagged=0;
for (const [code,cqn,,,,,back] of inventory) {
  assert.ok(!seen.has(code)); seen.add(code);
  const r=entries.get(code);
  assert.ok(r,code);
  assert.equal(r.cqn,cqn); assert.equal(r.reencoded,back);
  assert.deepEqual(inspect(code),r);
  const encoded=encodeDefault(cqn);
  assert.ok(encoded.codes.includes(code),code);
  assert.equal(encoded.code,unpack({v:1,cqn}),code);
  assert.equal(encodeDefault(cqn.normalize('NFD')),encoded);
  if(encoded.code===code) canonical++;
  if(back===code) legacy++;
  const packet=pack(code);
  assert.equal(unpack(JSON.parse(JSON.stringify(packet))),code);
  if ('variant' in packet) tagged++;
  assert.equal(phoneme(code),r.reading_status.startsWith('sea_')?r.phone:null);
}
assert.equal(seen.size,19440); assert.equal(canonical,19287); assert.equal(legacy,19222); assert.equal(tagged,153);
assert.equal(encodeDefault('gia').code,'ja');
assert.ok(encodeDefault('gia').codes.includes('jia'));
assert.equal(encodeDefault('yềp').code,'ifd');
assert.equal(encodeDefault('yu').code,'iu');
assert.equal(encodeDefault('uyu').code,'yu');
for(const v of [null,42,'',' gia','GIA','not a syllable']) assert.equal(encodeDefault(v),null);
const lines=raw.split('\n');
const corrupt=(index,field,value)=>{const copy=lines.slice();const fields=copy[index].split('\t');fields[field]=value;copy[index]=fields.join('\t');return copy.join('\n');};
assert.throws(()=>parseRegistry(raw.slice(0,-1)));
assert.throws(()=>parseRegistry(lines.slice(0,-2).join('\n')+'\n'));
assert.throws(()=>parseRegistry(corrupt(2,0,lines[1].split('\t')[0])));
assert.throws(()=>parseRegistry(corrupt(1,3,'not_a_status')));
assert.throws(()=>parseRegistry(corrupt(1,4,'review_word')));
assert.throws(()=>parseRegistry(corrupt(1,1,'e\u0301')));
assert.throws(()=>parseRegistry(corrupt(1,3,'outside')));
console.log(JSON.stringify({schema:1,codec_sha256:codecDigest,structural:seen.size,
 legacy_roundtrip:legacy,registry_canonical:canonical,wire_roundtrip:seen.size,wire_tagged:tagged,
 registry_sha256:createHash('sha256').update(raw).digest('hex')}));
