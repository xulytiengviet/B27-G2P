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
