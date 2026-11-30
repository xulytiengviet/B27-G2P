"""Compile pinned SEA-G2P pronunciations to native CVNSS4.0 keys, offline."""
from collections import defaultdict, Counter
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DICT_SHA = "4346e690d0711ebc5231e7a42c5c88aaf6e40377e894b4617c018fd81c6f4096"
CODEC_SHA = "8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708"


def vietnamese_entries(data):
    version, _, merged, common, offsets, mpos, cpos = struct.unpack_from("<7I", data, 4)
    if data[:4] != b"SEAP" or version != 2:
        raise ValueError("Expected SEAP v2")

    def string(idx):
        start = 48 + struct.unpack_from("<I", data, offsets + 4 * idx)[0]
        return data[start:data.index(0, start)].decode()

    result = {}
    for key, value in struct.iter_unpack("<II", data[mpos:mpos + merged * 8]):
        phone = string(value)
        if not phone.startswith("<en>"):
            result[string(key)] = phone
    for key, vi, _ in struct.iter_unpack("<III", data[cpos:cpos + common * 12]):
        result[string(key)] = string(vi)
    return result


def write(path, content):
    (ROOT / path).write_bytes(content.encode("utf-8"))


# SEA onset symbols. Only regular onsets participate; q and j have context-specific rules.
INITIAL = dict(zip(
    "- b c ch d f g h k l m n nh r s t th tr v w x z".split(),
    "- b k tʃ ɗ f ɣ h x l m n ɲ ɹ s t̪ t tʃ v ŋ s z".split()))
INITIAL[""] = ""
del INITIAL["-"]


def infer(entries, direct):
    votes = defaultdict(Counter)
    for code, _, _, _, onset, rime, _ in entries:
        if onset not in INITIAL or code not in direct:
            continue
        phone = direct[code]
        prefix = INITIAL[onset]
        tail = phone[len(prefix):]
        if phone.startswith(prefix) and tail.startswith(("ˈ", "ˌ", "wˈ", "wˌ")):
            votes[rime][tail] += 1

    result = {}
    for code, _, _, _, onset, rime, _ in entries:
        if code in direct or onset not in INITIAL or not votes[rime]:
            continue
        tail, count = votes[rime].most_common(1)[0]
        if count >= max(3, 0.8 * sum(votes[rime].values())):
            result[code] = INITIAL[onset] + tail
    return result


def main():
    data = Path(sys.argv[1]).read_bytes()
    codec = (ROOT / "tools/vendor/converter.cjs").read_bytes()
    if hashlib.sha256(data).hexdigest() != DICT_SHA or hashlib.sha256(codec).hexdigest() != CODEC_SHA:
        raise ValueError("Input digest mismatch. Review sources before changing pins.")
    lexicon = vietnamese_entries(data)
    inventory = subprocess.check_output(["node", ROOT / "tools/inventory.cjs"], encoding="utf-8")
    entries = [json.loads(line) for line in inventory.splitlines()]
    direct, ambiguities = {}, []
    for code, canonical, candidates, critical, onset, rime, back in entries:
        phone = lexicon.get(canonical)
        if len(candidates) > 1:
            ambiguities.append([code, canonical, critical, {c: lexicon.get(c) for c in candidates}])
        if phone and not any(ch.isspace() for ch in phone) and '<' not in phone:
            direct[code] = phone

    inferred = infer(entries, direct)
    # Hold back a deterministic subset, train only on the remaining dictionary rows.
    held = {k for k in direct if hashlib.sha256(k.encode()).digest()[0] < 26}
    predictions = infer(entries, {k: v for k, v in direct.items() if k not in held})
    evaluated = held.intersection(predictions)
    rows = sorted((direct | inferred).items())
    write("data/inferred.txt", "".join(k + "\n" for k in sorted(inferred)))
    report = dict(structural=len(entries), dictionary=len(direct), inferred=len(inferred),
                  missing=len(entries)-len(rows), canonical_roundtrip=sum(e[0]==e[-1] for e in entries),
                  held_out=len(held), predicted=len(evaluated),
                  exact=sum(predictions[k]==direct[k] for k in evaluated))
    # Store only spellings whose default forward codec misses an input key.
    # Default key first, then ASCII lexical order. This ordering is wire-versioned.
    groups = defaultdict(list)
    for code, cqn, _, _, _, _, back in entries:
        groups[cqn].append((code != back, code))
    reverse = {cqn: [code for _, code in sorted(group)]
               for cqn, group in sorted(groups.items()) if any(miss for miss, _ in group)}
    write("data/reverse-index.json", json.dumps(reverse, ensure_ascii=False, indent=2) + "\n")
    metrics = subprocess.check_output(["node", ROOT / "tools/check-roundtrip.cjs"],
                                      input=inventory, encoding="utf-8")
    report.update(json.loads(metrics))
    write("data/coverage.json", json.dumps(report, indent=2) + "\n")
    write("data/phones.tsv", "".join(f"{k}\t{v}\n" for k, v in rows))
    write("data/ambiguity.jsonl", "".join(json.dumps(x, ensure_ascii=False) + "\n" for x in ambiguities))
    quoted = [(json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in rows]
    write("c/phones.inc", "".join(f"    {{{k}, {v}}},\n" for k, v in quoted))
    write("src/phones.rs", "&[\n" + "".join(f"    ({k}, {v}),\n" for k, v in quoted) + "]\n")
    print(f"{len(rows)} dictionary and inferred pronunciations / {len(inventory.splitlines())} structural codes")


if __name__ == "__main__":
    main()
