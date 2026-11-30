"""Audit the original codec and match pinned external pronunciation references."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]


def read_pinned(path, digest):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Reference digest mismatch: {path}")
    return raw.decode("utf-8").splitlines()


def save(name, rows):
    (ROOT / "data" / name).write_bytes(("\n".join(rows) + "\n").encode())


def main():
    northern = read_pinned(sys.argv[1], "610dfc59d4e7cf3fffeedf0f00cc4dd263a49d6a5eb0c297740be14dbf936a58")
    uts = read_pinned(sys.argv[2], "7b2ccb5474d312a0ed18d0b90f5d9f79ca61a57876ecd6879f33a193e34e1b71")
    dictionary = dict(line.split("\t", 1) for line in northern)
    table = dict(line.split("\t") for line in (ROOT / "data/phones.tsv").read_text(encoding="utf-8").splitlines())
    inventory = subprocess.check_output(["node", ROOT / "tools/inventory.cjs"], encoding="utf-8")
    entries = [json.loads(line) for line in inventory.splitlines()]
    errors, extra, missing, spellings = [], [], [], set()
    for code, word, _, _, _, _, back in entries:
        spellings.add(word)
        if code != back:
            errors.append(f"{code}\t{word}\t{back}")
        if code not in table:
            if word in dictionary:
                extra.append(f"{code}\t{word}\t{dictionary[word]}")
            else:
                missing.append(f"{code}\t{word}")
    save("canonical-mismatches.tsv", ["code\tcqn\treencoded", *errors])
    save("vi-n-supplement.tsv", ["code\tcqn\tipa", *extra])
    save("unresolved.tsv", ["code\tcqn", *missing])

    # Use the codec public forward path on every syllable, including multiword samples.
    samples = [json.loads(line) for line in uts]
    words = [unicodedata.normalize("NFC", s["word"]).lower().split() for s in samples]
    encode = """const codec=require('./tools/vendor/converter.cjs');
    const samples=JSON.parse(require('fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify(samples.map(words=>words.map(w=>codec.fromCqn(w).cvss))));"""
    codes = json.loads(subprocess.check_output(["node", "-e", encode], cwd=ROOT,
                       input=json.dumps(words), encoding="utf-8"))
    covered = sum(all(k in table for k in row) for row in codes)
    report = dict(target_count=19440, structural=len(entries), canonical_exact=len(entries)-len(errors),
                  distinct_default_spellings=len(spellings), sea=len(table), vi_N_extra=len(extra),
                  any_profile=len(table)+len(extra), unresolved=len(missing),
                  uts_samples=len(samples), uts_samples_all_syllables_in_sea=covered)
    assert report["structural"] == report["target_count"]
    assert report["any_profile"] + report["unresolved"] == len(entries)
    save("standardization.json", [json.dumps(report, indent=2)])
    print(json.dumps(report))


if __name__ == "__main__":
    main()
