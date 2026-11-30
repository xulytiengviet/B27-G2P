import { readFileSync } from 'node:fs';

const table = readFileSync(new URL('../data/phones.tsv', import.meta.url), 'utf8');
const phones = new Map(table.trimEnd().split('\n').map(row => row.split('\t')));

export function phoneme(code) {
  if (typeof code !== 'string' || code.length > 6 || /[^a-zA-Z]/.test(code)) return null;
  return phones.get(code.toLowerCase()) ?? null;
}
