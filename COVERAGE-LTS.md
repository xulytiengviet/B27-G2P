# B27-G2P: Full coverage / Đặc biệt

100% accounting is not 100% pronunciation. Every one of 19,440 codes has exactly one disposition: existing reading, experimental candidate(s), or special (abstain). The numerator of reading coverage is existing + experimental only. Unknown codes are outside the denominator. No change to registry v1, phoneme(), portable SDK or v1 transport.

The pipeline uses pinned SEA tables, calibrated eSpeak 1.48.15 voices, MFA Hanoi and Ho Chi Minh City v3.0.0 dictionaries (CC BY 4.0, McAuliffe & Sonderegger 2024), ipa-dict vi_N/vi_C/vi_S at 972cd67dd5f96bc5660e28070cde26e3928abcd7 and UTS2025 VietIPA metadata at 049405b810de2c896f71ad378d7d00a1491f5b45. UTS word overlap is not an audio or phone benchmark. Source hashes observed on the initial successful run are now pinned, not independently authenticated. MFA dialect dictionaries are exact-spelling lookups; trained MFA G2P models are not run. No common phoneme inventory is assumed.

Bila-G2P is actually invoked via its pinned JS SDK and loopback middleware at 1de2886ca46782ec6a5c9f29d0a2a4a6ed5479e6 with SEA-G2P 0.10.0. Preserve NFC CQN, use the configured phonemizer, and require one token with calibrated six-tone signature. Reject multisyllabic output and character spelling fallback that fails the gate. Passing this filter does not prove that character fallback was absent or the reading is correct. Bila and SEA are related and not independent votes. See https://github.com/xulytiengviet/bila-g2p/blob/1de2886ca46782ec6a5c9f29d0a2a4a6ed5479e6/MIDDLEWARE.md and https://github.com/xulytiengviet/Tokenizer/blob/636eadc6cbb74d6359ae5061d91d53e74481564b/s2s/FROZEN_ACCEPTANCE.md for frozen dependency, preservation and independent PER gate principles.

Special reasons:
- checked_tone_conflict: p/t/c/ch with incompatible written tone in ordinary Vietnamese. Keep original key, no automatic change. Loanwords and names require separately reviewed profiles.
- no_accepted_single_syllable: no exact reference or machine result passing the narrow gate. May be rare, nonstandard, code artifact, or a backend limitation; not proof of nonexistence.
- codec_status is independent; preserve original code via pack/unpack even with a reading.

Workflow full-coverage.yml writes full-report.json, coverage-all.tsv and special.tsv with 100% disposition. Experimental phone strings are generated locally at build/audit/experimental-local.jsonl, not added to registry or uploaded by this workflow pending rights review. To rerun, provision the same external dependencies and use the workflow commands. The original converter redistribution grant, data lineage, independent human reference corpus and PER remain release blockers. No stable certification.

Bila calibration uses an unmarked primary-stressed token for ngang (ma → mˈaː), unlike eSpeak 1.48.15 (ma → mˈaː7). The gate is mandatory and fails closed if any of the eight calibration contrasts fails. This fixes the initial run where all Bila candidates were withheld.
