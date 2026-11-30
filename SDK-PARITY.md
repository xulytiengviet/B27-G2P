# Portable API v1 (six SDKs)

Generate once, offline: node tools/portable.mjs. Distribute build/portable-v1.tsv with its SHA-256 and source commit. It contains derived JSON records from the same versioned registry, not a new phoneme lexicon. Existing phoneme APIs remain unchanged, no new runtime dependency for them.

Portable API supports inspect, inspectLinguistics / inspect_linguistics, resolvePhone / resolve_phone and encodeDefault / encode_default, with language-appropriate names. All return **UTF-8 JSON text** (decode JSON if native objects are needed); null/None/empty optional indicates missing key, not a pronunciation. Input code accepts ASCII case-insensitive letters 1–6. Reverse lookup accepts exact NFC spelling and its full NFD representation; other mixed normalization forms are outside this portable snapshot contract (normalize to NFC in caller). The existing JS object API continues full NFC normalization. Portable profiles SEA and vi_N are unchanged.

JS: import {Portable} from './js/portable.mjs'; new Portable(path).
Python: from b27_g2p import Portable; Portable(path).
Rust: b27_g2p::Portable::open(path).
Go: b27.OpenPortable(path).
C: include b27_portable.h; link c/portable.c; b27_portable_open(path), b27_portable_close(p).
C++: include b27_portable.hpp; link c/portable.c; b27::Portable p(path).

The snapshot is a trusted build artifact, not an untrusted input parser. Verify its SHA-256 before deployment. C strings borrowed from the handle are valid until close. Unsupported profiles produce an error (NULL in C/C++). Unknown code resolves to a JSON null-phone result. No source codec required at runtime.

CI generates the snapshot and checks all records (19,440 structural codes and all NFC/NFD reverse keys) on Windows, Linux and macOS. This is byte-level parity of the portable contract; it does not independently validate pronunciation. Machine candidates from independent audit are NOT part of the snapshot until reviewed.
