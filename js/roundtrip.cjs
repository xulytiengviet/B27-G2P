// B27 wire format 1. Input is one lowercase structural CVNSS4.0 syllable.
const codec = require('../tools/vendor/converter.cjs');
const alternatives = new Map(Object.entries(require('../data/reverse-index.json')));

function spelling(key) {
  if (typeof key !== 'string' || !/^[a-z]{1,6}$/.test(key) || /[^a-z]/.test(key)) {
    throw RangeError('Expected lowercase structural CVNSS4.0 code');
  }
  const info = codec.inspectWord(key);
  if (!info.sources.length) throw RangeError('Unknown CVNSS4.0 code');
  return info.selected;
}

function pack(key) {
  const cqn = spelling(key);
  const choices = alternatives.get(cqn);
  const variant = choices ? choices.indexOf(key) : 0;
  if (variant < 0) throw RangeError('Code outside index');
  return variant ? {v: 1, cqn, variant} : {v: 1, cqn};
}

function unpack(packet) {
  if (!packet || packet.v !== 1 || typeof packet.cqn !== 'string' ||
      !packet.cqn || packet.cqn.length > 16) throw TypeError('Invalid packet');
  const variant = packet.variant === undefined ? 0 : packet.variant;
  if (!Number.isSafeInteger(variant) || variant < 0) throw RangeError('Invalid variant');
  const choices = alternatives.get(packet.cqn);
  const key = choices ? choices[variant] : variant === 0 && codec.fromCqn(packet.cqn).cvss;
  if (!key || spelling(key) !== packet.cqn) throw RangeError('Unknown spelling or variant');
  return key;
}

module.exports = {pack, unpack};
