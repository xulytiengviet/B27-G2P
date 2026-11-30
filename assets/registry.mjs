// Browser and Node consume the same versioned UTF-8 table.
export function makeInspector(tsv) {
  const lines = tsv.replace(/\n$/, '').split('\n');
  if (lines.shift() !== 'code\tcqn\treencoded\tcodec_status\treading_status\tphone') {
    throw Error('Unsupported registry schema');
  }
  const entries = new Map();
  for (const line of lines) {
    const [code, cqn, reencoded, codec_status, reading_status, phone] = line.split('\t');
    entries.set(code, Object.freeze({code, cqn, reencoded, codec_status, reading_status, phone: phone || null}));
  }
  return code => typeof code === 'string' && code.length <= 6 && !/[^A-Za-z]/.test(code)
    ? entries.get(code.toLowerCase()) ?? null : null;
}
