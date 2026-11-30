# B27-G2P — Long-term compatibility contract (v1)

This is an engineering compatibility contract, not a claim of 100% linguistic accuracy or an independently certified release.

## Immutable inputs

The provided CVNSS4.0 Converter 5.0.0-audit-safe (73,091 bytes) has SHA-256 8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708. It is byte-identical to tools/vendor/converter.cjs. Keep the pinned file and v1 wire variant ordering unchanged. A new mapping requires a new schema/wire version and migration test vectors. See NOTICE for mixed-license data; redistribution rights for the supplied converter require explicit confirmation from its rights holder.

## Reverse encoding and safety

encodeDefault(cqn) in JavaScript returns {cqn,code,codes,ambiguous} or null. It looks up the registry default spelling after NFC normalization only; no case folding, tone substitution, spelling correction or lexical claim. For each of 19,287 distinct spellings, use the v1 wire default key (exact legacy roundtrip when present, otherwise ASCII-first structural key). All 19,440 codes remain accessible through codes or pack/unpack. The original converter and phoneme API are unchanged. The 65 additional canonical representatives improve a registry-specific reverse lookup, not the legacy forward codec. For example, encodeDefault('yu') gives iu while encodeDefault('uyu') gives yu; this does not validate either spelling. Do not use this as a general Vietnamese encoder.

Strict shared registry parser rejects incomplete data, wrong header or row count, duplicate/nonascending keys, non-NFC fields, invalid states and inconsistent codec status. This is structural validation, not a cryptographic integrity check in the browser. The LTS regression test prints SHA-256 of the registry and validates all rows against the pinned converter inventory. CI must pass on all three OSs, deterministic reproduction and Pages before calling a commit technically stable.

## Independent metrics

- Structural classification and v1 wire roundtrip: 19,440/19,440.
- Legacy default-spelling roundtrip: 19,222/19,440.
- Registry-derived default representative: 19,287/19,440, all distinct default spellings (19,287/19,287).
- Any existing reading profile: 16,881/19,440; no new phonemes are invented.
- 1,710 checked-tone conflicts and 849 lexical review items remain explicit; 37 need both codec and reading review.
- Independent linguistic accuracy, dialect coverage and license confirmation remain open. Do not announce 100% linguistic accuracy or certified LTS on CI alone.

Use inspectLinguistics and resolvePhone for conservative review; do not substitute peer readings. New pronunciation entries must carry provenance, license, profile, dialect and documented human review. See LINGUISTIC-REVIEW.md and STANDARDIZATION.md.

## Maintenance

Run node tests/conformance.mjs (includes tests/lts.mjs); run the full conformance matrix and reproduce pinned data using the existing workflow. Any count change requires a reviewed versioned migration rather than weakening tests. Pages publication must run the same Node checks before copying data.
