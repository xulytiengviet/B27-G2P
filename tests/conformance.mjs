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
