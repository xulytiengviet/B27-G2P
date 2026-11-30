// Strict registry v1 reader, shared by Node and Pages. Reject corruption, never overwrite keys.
const HEADER = 'code\tcqn\treencoded\tcodec_status\treading_status\tphone';
const CODEC = new Set(['exact','alias','alias_outside','alias_cross','outside','cross']);
const READING = new Set(['sea_dict','sea_rule','vi_N','review_tone','review_word']);
export function parseRegistry(tsv) {
  if (typeof tsv !== 'string' || !tsv.endsWith('\n')) throw Error('Incomplete registry');
  const lines = tsv.slice(0,-1).split('\n');
  if (lines.shift() !== HEADER || lines.length !== 19440) throw Error('Unsupported registry schema or row count');
  const entries = new Map(), groups = new Map();
  let previous = '';
  for (const line of lines) {
    const fields = line.split('\t');
    if (fields.length !== 6) throw Error('Invalid registry row');
    const [code,cqn,reencoded,codec_status,reading_status,phone] = fields;
    if (!/^[a-z]{1,6}$/.test(code) || code <= previous || !cqn || !reencoded ||
        cqn !== cqn.normalize('NFC') || reencoded !== reencoded.normalize('NFC') ||
        /[\s\u0000-\u001f]/u.test(cqn+reencoded) || /[\r\n\u0000]/u.test(phone) ||
        !CODEC.has(codec_status) || !READING.has(reading_status) ||
        (reading_status.startsWith('review_') ? phone !== '' : !phone)) throw Error('Invalid registry row: '+code);
    previous = code;
    const row = Object.freeze({code,cqn,reencoded,codec_status,reading_status,phone:phone || null});
    entries.set(code,row);
    const group = groups.get(cqn) ?? [];
    group.push(row); groups.set(cqn,group);
  }
  for (const row of entries.values()) {
    const {code,cqn,reencoded,codec_status} = row;
    const same = groups.get(cqn).length > 1;
    const back = entries.get(reencoded);
    const expected = code === reencoded ? 'exact' : same ?
      (!back ? 'alias_outside' : back.cqn === cqn ? 'alias' : 'alias_cross') :
      (back ? 'cross' : 'outside');
    if (codec_status !== expected) throw Error('Invalid codec status: '+code);
  }
  return entries;
}
export function makeInspector(tsv) {
  const entries = parseRegistry(tsv);
  return code => typeof code === 'string' && /^[A-Za-z]{1,6}$/.test(code) && !/[^A-Za-z]/.test(code)
    ? entries.get(code.toLowerCase()) ?? null : null;
}
