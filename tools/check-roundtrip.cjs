// Measure the public wire functions after actual JSON serialization.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {pack, unpack} = require('../js/roundtrip.cjs');
const rows = fs.readFileSync(0, 'utf8').trimEnd().split('\n').map(line => JSON.parse(line));
let exact = 0, tagged = 0;
for (const [code, canonical] of rows) {
  const packet = pack(code);
  assert.equal(packet.cqn, canonical);
  assert.equal(unpack(JSON.parse(JSON.stringify(packet))), code);
  exact++;
  if ('variant' in packet) tagged++;
}
assert.equal(exact, 19440);
assert.equal(tagged, 153);
assert.deepEqual(pack('ja'), {v: 1, cqn: 'gia'});
assert.deepEqual(pack('jia'), {v: 1, cqn: 'gia', variant: 1});
assert.throws(() => unpack({v: 2, cqn: 'gia'}));
assert.throws(() => unpack({v: 1, cqn: 'gia', variant: 999}));
assert.throws(() => pack('xyzxyz'));
console.log(JSON.stringify({wire_roundtrip: exact, wire_tagged: tagged}));
