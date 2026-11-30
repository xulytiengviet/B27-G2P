from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "python"))
from b27_g2p import phoneme

for filename in ["tests/golden.tsv", "data/phones.tsv"]:
    for row in (root / filename).read_text(encoding="utf-8").splitlines():
        code, expected = row.split("\t")
        assert phoneme(code.upper()) == expected, code
for bad in ["", "mộ", "toiy!", "unknown", "ſes", "a\x00"]:
    assert phoneme(bad) is None, bad

import json
import hashlib

coverage = json.loads((root / "data/coverage.json").read_text())
inferred = set((root / "data/inferred.txt").read_text().splitlines())
table = (root / "data/phones.tsv").read_bytes().splitlines(keepends=True)
dictionary = b"".join(row for row in table if row.split(b"\t")[0].decode() not in inferred)
assert hashlib.sha256(dictionary).hexdigest() == "ff0710853981f6ce127a41ae51d35c8baca80599a2126de323a618834faad33d"
assert len(inferred) == coverage["inferred"] and all(phoneme(k) for k in inferred)
assert len(table) == coverage["dictionary"] + coverage["inferred"]
assert len(table) + coverage["missing"] == coverage["structural"]
