// Advisory linguistic layer. Never changes a codec key, canonical spelling or phone.
import { makeInspector } from './registry.mjs';

const TONES = Object.freeze({ '\u0300':'huyen', '\u0301':'sac', '\u0303':'nga', '\u0309':'hoi', '\u0323':'nang' });
const toneMarks = /[\u0300\u0301\u0303\u0309\u0323]/g;
export function spellingFeatures(word) {
  const nfd = word.normalize('NFD');
  const marks = [...nfd.matchAll(toneMarks)].map(m => m[0]);
  const family = nfd.replace(toneMarks, '').normalize('NFC');
  const coda = family.match(/(?:ch|nh|ng|[cptmn])$/u)?.[0] ?? null;
  const tone = marks.length === 0 ? 'ngang' : marks.length === 1 ? TONES[marks[0]] : 'ambiguous';
  const checked = ['p','t','c','ch'].includes(coda);
  return Object.freeze({ family, written_coda: coda, tone, checked,
    checked_tone_conflict: checked && !['sac','nang'].includes(tone) });
}

export function makeLinguisticInspector(tsv) {
  const inspect = makeInspector(tsv);
  const families = new Map();
  for (const line of tsv.trimEnd().split('\n').slice(1)) {
    const row = inspect(line.split('\t')[0]);
    if (!row) throw Error('Invalid registry code');
    const features = spellingFeatures(row.cqn);
    const entry = Object.freeze({ ...row, ...features });
    const family = families.get(features.family) ?? [];
    family.push(entry);
    families.set(features.family, family);
  }
  return code => {
    const row = inspect(code);
    if (!row) return null;
    const f = spellingFeatures(row.cqn);
    const reasons = [];
    if (f.checked_tone_conflict) reasons.push('checked_tone_conflict');
    if (f.tone === 'ambiguous') reasons.push('multiple_tone_marks');
    if (row.codec_status !== 'exact') reasons.push('codec_' + row.codec_status);
    if (row.reading_status === 'review_word') reasons.push('lexical_evidence_missing');
    if (row.reading_status === 'sea_rule') reasons.push('inferred_reading');
    const profile = row.reading_status.startsWith('sea_') ? 'SEA' :
      row.reading_status === 'vi_N' ? 'vi_N' : null;
    // Peers are evidence for review only, not replacement codes or pronunciations.
    const peers = (families.get(f.family) ?? []).filter(p =>
      p.code !== row.code && p.phone !== null && !p.checked_tone_conflict &&
      p.tone !== 'ambiguous' && (!f.checked_tone_conflict || ['sac','nang'].includes(p.tone))
    ).map(p => Object.freeze({code:p.code, cqn:p.cqn, tone:p.tone,
      codec_status:p.codec_status, reading_status:p.reading_status, phone:p.phone}));
    return Object.freeze({ ...row, ...f, profile, reasons:Object.freeze(reasons),
      review_peers:Object.freeze(peers), automatic_replacement:null });
  };
}

// Opt-in conservative consumer policy; legacy phoneme() is unchanged.
// Exact/alias means codec agreement only, not independent linguistic validation.
export function selectReading(row, {profile='SEA', allowInferred=false} = {}) {
  if (!['SEA','vi_N'].includes(profile)) throw RangeError('Unsupported pronunciation profile');
  if (!row) return Object.freeze({phone:null, reason:'unknown_code'});
  let reason = null;
  if (row.checked_tone_conflict || row.tone === 'ambiguous') reason = 'orthographic_conflict';
  else if (!['exact','alias'].includes(row.codec_status)) reason = 'codec_review_required';
  else if (!row.phone) reason = 'no_reading';
  else if (row.profile !== profile) reason = 'profile_mismatch';
  else if (row.reading_status === 'sea_rule' && !allowInferred) reason = 'inferred_requires_opt_in';
  return Object.freeze({phone:reason ? null : row.phone, reason});
}
