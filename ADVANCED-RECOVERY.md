# Advanced phonetic recovery (research)

Do not use one coverage metric for different semantics. Direct experimental reading preserves original NFC spelling and tone; repair coverage includes codes with explicitly different suggested spellings. All 19,440 retain their original ID. No auto substitution; no generated phone data is promoted or redistributed by this change.

Prior baseline: 16,881 existing + 674 experimental = 17,555 direct (90.3035%). Among 1,710 checked-tone conflicts, 1,444 have existing sắc/nặng same-family alternatives. Baseline assisted coverage 18,999/19,440 (97.7315%), not pronunciation coverage. The advanced audit recomputes both denominators and counts; never counts alternatives as direct readings. Under ordinary Vietnamese checked-tone constraints, direct coverage ceiling is 17,730/19,440 (91.2037%). The ceiling assumes every other code has a reading, not that all are valid words.

## New source policy

- g2p-hamster 0.2.3, Apache-2.0 (original source), PyPI wheel SHA-256 c71ca932eede6e79fe58668b2e74963f3a1a501948ef9cbb672d671cd4b86ba6; published source commit e6e7b4ee5fa00bb73a8bcca6f2b46c53f0eec125. Invoke direct vi_syllable.parse and transform_vi, not whole-text normalization, fold or spell. Check exact input, tone, output inventory and eight calibration cases. Retain master IDs ham/0.2, flags and lossy kokoro178/0.2 mapping report separately. Parser acceptance is experimental, not lexical attestation.
- simphone 0.2.0 MIT, verified wheel checksum in optional workflow. Uses SEA-G2P and articulatory distance plus tone penalty. User/reviewer must supply a valid reference spelling and valid candidates. Never run as auto-correction or count similarity as independent phoneme confirmation. Optional research dependency graph is not yet frozen; do not ship it in SDK. 
- ipa-dict and SEA-G2P retained with existing source pins. Socket package overview is not an independent security or linguistic audit.
- The advanced script uses the preceding full coverage audit from the same workflow; all outputs are local except status-only artifacts. New experimental phone strings and master records stay in advanced-local.jsonl for local review pending redistribution review. Existing registry, six SDK portable contract and wire format remain untouched.

JavaScript inspectRecovery(code) provides only existing-reading repair alternatives; source remains unchanged. Web display uses that same helper. The advanced report adds experimental peer options in status-only artifacts. There is no new portable API on the other five languages yet; use advanced-all.tsv for cross-language review. 
   
## Reproduce

Run the existing full-coverage.yml workflow, then install the hash-pinned hamster wheel using requirements-hamster-audit.txt and run python tools/advanced_recovery.py. See advanced-report.json for separate metrics, advanced-all.tsv for all codes and advanced-special.tsv for all remaining special records including repair options. Simphone optional smoke is separate from the direct reading gate. For use in production, first obtain independent human PER, data provenance and rights clearance.

References: https://pypi.org/project/g2p-hamster/0.2.3/ ; https://pypi.org/project/simphone/0.2.0/ ; https://github.com/open-dict-data/ipa-dict ; https://socket.dev/pypi/package/sea-g2p/overview/0.10.0 .
