// Build-time inventory only. Read array literals as JSON, never evaluate source text.
const fs = require('node:fs');
const codec = require('./vendor/converter.cjs');
const source = fs.readFileSync(require.resolve('./vendor/converter.cjs'), 'utf8');
function rows(name) {
  const prefix = 'const ' + name + ' = Object.freeze(';
  const start = source.indexOf(prefix);
  if (start < 0) throw Error('Missing table ' + name);
  return JSON.parse(source.slice(start + prefix.length, source.indexOf(');', start)));
}
if (!codec.selfTest().ok) throw Error('Converter self-test failed');
const rimes = new Set([...rows('BASE_ROWS').map(r => r[2]),
  ...rows('PATCH_54').map(r => r[1]), ...rows('PATCH_56').map(r => r[1])]);
const onsets = new Set(['', ...rows('INITIAL_PAIRS').map(r => r[1])]);
const words = new Set();
for (const onset of onsets) for (const rime of rimes) words.add(onset + rime);
for (const word of [...words].sort()) {
  const {selected, candidates, critical, initial, codeVowel} = codec.inspectWord(word);
  console.log(JSON.stringify([word, selected, candidates, critical, initial, codeVowel, codec.fromCqn(selected).cvss]));
}
