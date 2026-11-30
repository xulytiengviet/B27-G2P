import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectLinguistics, resolvePhone, phoneme } from '../js/b27.mjs';
import { spellingFeatures } from '../assets/linguistics.mjs';
const rows = readFileSync(new URL('../data/registry-v1.tsv', import.meta.url),'utf8')
  .trimEnd().split('\n').slice(1);
let conflicts = 0, unresolved = 0, withPeers = 0, lexicalWithPeers = 0;
const checkedFamilies = new Set(), lexicalFamilies = new Set();
for (const line of rows) {
  const code = line.split('\t')[0];
  const r = inspectLinguistics(code);
  assert.equal(r.code, code);
  assert.equal(r.automatic_replacement, null);
  if (r.checked_tone_conflict) {
    conflicts++; checkedFamilies.add(r.family);
    assert.equal(r.reading_status, 'review_tone');
    assert.equal(resolvePhone(code).phone, null);
    if (r.review_peers.length) withPeers++;
    assert.ok(r.review_peers.every(p => ['sac','nang'].includes(p.tone)));
  }
  if (r.reading_status === 'review_word') {
    lexicalFamilies.add(r.family);
    if (r.review_peers.length) lexicalWithPeers++;
  }
  if (!r.phone) { unresolved++; assert.equal(resolvePhone(code).phone, null); }
  for (const p of r.review_peers) {
    assert.notEqual(p.code, code);
    assert.equal(spellingFeatures(p.cqn).family, r.family);
    assert.equal(inspectLinguistics(p.code).phone, p.phone);
  }
  const selected = resolvePhone(code);
  if (selected.phone !== null) {
    assert.equal(selected.phone, phoneme(code));
    assert.equal(r.reading_status, 'sea_dict');
    assert.ok(['exact','alias'].includes(r.codec_status));
  }
}
assert.equal(rows.length,19440);
assert.equal(conflicts,1710);
assert.equal(unresolved,2559);
assert.equal(checkedFamilies.size,459);
assert.equal(lexicalFamilies.size,239);
assert.equal(withPeers,1444);
assert.equal(lexicalWithPeers,114);
assert.equal(spellingFeatures('tấc').family,'tâc');
assert.equal(spellingFeatures('tấc'.normalize('NFD')).tone,'sac');
assert.equal(spellingFeatures('mặt').tone,'nang');
assert.equal(spellingFeatures('mặt').checked_tone_conflict,false);
assert.equal(spellingFeatures('mật').family,'mât');
assert.equal(spellingFeatures('yềp').checked_tone_conflict,true);
assert.deepEqual(inspectLinguistics('ifd').review_peers.map(p=>p.code),['ifb','iff']);
assert.equal(resolvePhone('ifd').reason,'orthographic_conflict');
assert.equal(resolvePhone('iu',{allowInferred:true}).reason,'codec_review_required');
assert.equal(inspectLinguistics('yu').cqn,'uyu');
assert.equal(resolvePhone('hogo').reason,'profile_mismatch');
assert.equal(resolvePhone('hogo',{profile:'vi_N'}).phone,'/hɤŋ˧˧/');
assert.equal(resolvePhone('ja').phone,resolvePhone('jia').phone);
assert.equal(resolvePhone('xyzxyz').reason,'unknown_code');
assert.equal(resolvePhone('afh').reason,'no_reading');
assert.throws(()=>resolvePhone('ja',{profile:'IPA'}),RangeError);
console.log('Linguistic advisory: 19440 codes; 1710 checked-tone conflicts; 1444 with evidence peers; 114 lexical rows with peers.');
