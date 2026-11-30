import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phoneme } from '../js/b27.mjs';
for (const path of ['tests/golden.tsv', 'data/phones.tsv']) {
  for (const line of readFileSync(path, 'utf8').trimEnd().split('\n')) {
    const [code, expected] = line.split('\t');
    assert.equal(phoneme(code.toUpperCase()), expected, code);
  }
}
for (const code of ['', 'mộ', 'toiy!', 'unknown', 'ſes', 'a\0']) assert.equal(phoneme(code), null);

const { inspect } = await import('../js/b27.mjs');
const codecCounts = {}, readingCounts = {};
const priority = new Set(readFileSync('data/priority-review.tsv','utf8').trimEnd().split('\n').slice(1).map(x => x.split('\t')[0]));
let overlap = 0;
for (const line of readFileSync('data/registry-v1.tsv','utf8').trimEnd().split('\n').slice(1)) {
  const key = line.split('\t')[0];
  const r = inspect(key.toUpperCase());
  assert.equal(r.code, key);
  codecCounts[r.codec_status] = (codecCounts[r.codec_status] ?? 0) + 1;
  readingCounts[r.reading_status] = (readingCounts[r.reading_status] ?? 0) + 1;
  assert.equal(phoneme(key), r.reading_status.startsWith('sea_') ? r.phone : null);
  const needsBoth = r.codec_status !== 'exact' && r.phone === null;
  assert.equal(priority.has(key), needsBoth);
  if (needsBoth) overlap++;
}
assert.deepEqual(codecCounts, {exact:19222, alias:135, alias_outside:24, outside:58, cross:1});
assert.deepEqual(readingCounts, {sea_dict:16623, sea_rule:255, vi_N:3, review_tone:1710, review_word:849});
assert.equal(overlap, 37);
assert.deepEqual([inspect('ifd').codec_status, inspect('ifd').reading_status], ['outside','review_tone']);
assert.equal(inspect('iu').codec_status, 'cross');
assert.equal(inspect('hogo').phone, '/hɤŋ˧˧/');
assert.equal(inspect('xyzxyz'), null);

await import('./linguistics.mjs');

await import('./lts.mjs');

await import('./recovery.mjs');

await import('./cdn.mjs');
