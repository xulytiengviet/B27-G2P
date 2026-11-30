import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Portable} from '../js/portable.mjs';
const p=new Portable('build/portable-v1.tsv');
for(const line of readFileSync('build/portable-v1.tsv','utf8').trimEnd().split('\n').slice(1)){
 const [k,...v]=line.split('\t');const key=k.slice(2);
 if(k.startsWith('c:'))assert.deepEqual([p.inspect(key.toUpperCase()),p.inspectLinguistics(key),p.resolvePhone(key),p.resolvePhone(key,'SEA',true),p.resolvePhone(key,'vi_N')],v);
 else assert.equal(p.encodeDefault(key),v[0]);
}
assert.equal(p.inspect('xyzxyz'),null);
assert.equal(JSON.parse(p.resolvePhone('xyzxyz')).reason,'unknown_code');
