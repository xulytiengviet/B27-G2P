import { readFileSync } from 'node:fs';

const table = readFileSync(new URL('../data/phones.tsv', import.meta.url), 'utf8');
const phones = new Map(table.trimEnd().split('\n').map(row => row.split('\t')));

export function phoneme(code) {
  if (typeof code !== 'string' || code.length > 6 || /[^a-zA-Z]/.test(code)) return null;
  return phones.get(code.toLowerCase()) ?? null;
}

import { makeInspector } from '../assets/registry.mjs';
let inspectRegistry;
export function inspect(code) {
  inspectRegistry ??= makeInspector(readFileSync(new URL('../data/registry-v1.tsv', import.meta.url), 'utf8'));
  return inspectRegistry(code);
}

import { makeLinguisticInspector, selectReading } from '../assets/linguistics.mjs';
let linguisticInspector;
export function inspectLinguistics(code) {
  linguisticInspector ??= makeLinguisticInspector(readFileSync(new URL('../data/registry-v1.tsv', import.meta.url), 'utf8'));
  return linguisticInspector(code);
}
export function resolvePhone(code, options) {
  return selectReading(inspectLinguistics(code), options);
}

import { makeCanonicalEncoder } from '../assets/canonical.mjs';
let canonicalEncoder;
// Accepts one default spelling; exact NFC lookup, never silently changes case or tone.
export function encodeDefault(cqn) {
  canonicalEncoder ??= makeCanonicalEncoder(readFileSync(new URL('../data/registry-v1.tsv', import.meta.url), 'utf8'));
  return canonicalEncoder(cqn);
}

import {makeRecoveryInspector} from '../assets/recovery.mjs';
let recoveryInspector;
export function inspectRecovery(code) {
  recoveryInspector ??= makeRecoveryInspector(readFileSync(new URL('../data/registry-v1.tsv',import.meta.url),'utf8'));
  return recoveryInspector(code);
}
