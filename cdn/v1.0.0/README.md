# B27-G2P browser ESM v1.0.0

MIT SDK code only. No converter, model, experimental phone dataset or registry is embedded. The registry is loaded separately from the existing project Pages by default. Its SHA-256 is pinned in the loader. Existing data and upstream attribution remain governed by NOTICE and licenses; converter and derived-data rights review is not resolved. Do not redistribute the registry without appropriate clearance.

```js
import {loadB27} from 'https://xulytiengviet.github.io/B27-G2P/cdn/v1.0.0/b27.mjs';
const g = await loadB27();
console.log(g.resolvePhone('toiy'));
console.log(g.inspectRecovery('ifd'));
```

For immutable delivery use jsDelivr with the **full Git commit SHA** containing this file: https://cdn.jsdelivr.net/gh/xulytiengviet/B27-G2P@COMMIT_SHA/cdn/v1.0.0/b27.mjs . Do not use @main in production. The Pages version path is a convenience URL; the file is not to be modified in place. Version changes require a new path, a new hash if registry changes, and conformance checks. The loader verifies data integrity, not code authenticity or linguistic accuracy.

Six methods: phoneme (legacy SEA only), inspect, inspectLinguistics, resolvePhone (conservative SEA or vi_N, inferred opt-in), encodeDefault (exact NFC lookup, not general encoder), inspectRecovery (existing reading repair options only). Unknown input gives null or an explicit reason. No pack/unpack, general text normalization, ASR or TTS. Offline: download authorized data and code, call createB27(await file.arrayBuffer()) in a secure context, no remote request required. Loading via CDN fetches code and registry only; query strings are processed locally. No telemetry. Cross-origin hosting must allow CORS. 
