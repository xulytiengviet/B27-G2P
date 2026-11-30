import sys
from pathlib import Path
sys.path.insert(0,"python")
from b27_g2p import Portable
p=Portable("build/portable-v1.tsv")
for line in Path("build/portable-v1.tsv").read_text(encoding="utf-8").splitlines()[1:]:
    k,*v=line.split("\t")
    key=k[2:]
    if k.startswith("c:"):
        assert [p.inspect(key.upper()),p.inspect_linguistics(key),p.resolve_phone(key),p.resolve_phone(key,"SEA",True),p.resolve_phone(key,"vi_N")]==v
    else:
        assert p.encode_default(key)==v[0]
assert p.inspect("xyzxyz") is None
