// Registry-derived reverse lookup. Does not modify the original CVNSS converter.
import { parseRegistry } from './registry.mjs';
export function makeCanonicalEncoder(tsv) {
  const groups = new Map();
  for (const row of parseRegistry(tsv).values()) {
    const group = groups.get(row.cqn) ?? [];
    group.push(row);
    groups.set(row.cqn,group);
  }
  for (const [word,group] of groups) {
    // Match wire v1: exact forward key first, then ASCII code order.
    group.sort((a,b) => Number(b.codec_status === 'exact') - Number(a.codec_status === 'exact') ||
      (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
    groups.set(word,Object.freeze({cqn:word,code:group[0].code,
      codes:Object.freeze(group.map(r=>r.code)),ambiguous:group.length>1}));
  }
  return cqn => typeof cqn === 'string' && cqn.length <= 32
    ? groups.get(cqn.normalize('NFC')) ?? null : null;
}
