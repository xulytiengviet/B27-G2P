"""Compile pinned SEA-G2P pronunciations to native CVNSS4.0 keys, offline."""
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


def main():
    data = Path(sys.argv[1]).read_bytes()
    codec = (ROOT / "tools/vendor/converter.cjs").read_bytes()
    if hashlib.sha256(data).hexdigest() != DICT_SHA or hashlib.sha256(codec).hexdigest() != CODEC_SHA:
        raise ValueError("Input digest mismatch. Review sources before changing pins.")
    lexicon = vietnamese_entries(data)
    inventory = subprocess.check_output(["node", ROOT / "tools/inventory.cjs"], encoding="utf-8")
    rows, ambiguities = [], []
    for line in inventory.splitlines():
        code, canonical, candidates, critical = json.loads(line)
        phone = lexicon.get(canonical)
        if len(candidates) > 1:
            ambiguities.append([code, canonical, critical, {c: lexicon.get(c) for c in candidates}])
        if phone:
            if any(ch.isspace() for ch in phone) or '<' in phone:
                continue  # Omit multiword or tagged dictionary outputs.
            rows.append((code, phone))
    write("data/phones.tsv", "".join(f"{k}\t{v}\n" for k, v in rows))
    write("data/ambiguity.jsonl", "".join(json.dumps(x, ensure_ascii=False) + "\n" for x in ambiguities))
    quoted = [(json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in rows]
    write("c/phones.inc", "".join(f"    {{{k}, {v}}},\n" for k, v in quoted))
    write("src/phones.rs", "&[\n" + "".join(f"    ({k}, {v}),\n" for k, v in quoted) + "]\n")
    print(f"{len(rows)} canonical pronunciations / {len(inventory.splitlines())} structural codes")


if __name__ == "__main__":
    main()
