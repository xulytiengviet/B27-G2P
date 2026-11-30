"""Join pinned codec inventory and audited pronunciation tables by structural code."""
import csv
import json
import subprocess
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def table(name):
    return (DATA / name).read_text(encoding="utf-8").splitlines()


def codec_status(code, word, back, spellings, codes):
    if back == code:
        return "exact"
    if spellings[word] > 1:
        if back not in codes:
            return "alias_outside"
        return "alias" if codes[back] == word else "alias_cross"
    return "cross" if back in codes else "outside"


def needs_tone_review(word):
    marks = unicodedata.normalize("NFD", word)
    return word.endswith(("c", "ch", "p", "t")) and not any(t in marks for t in ("\u0301", "\u0323"))


def main():
    inventory = subprocess.check_output(["node", ROOT / "tools/inventory.cjs"], encoding="utf-8")
    entries = [json.loads(line) for line in inventory.splitlines()]
    codes = {row[0]: row[1] for row in entries}
    spellings = Counter(codes.values())
    sea = dict(line.split("\t") for line in table("phones.tsv"))
    inferred = set(table("inferred.txt"))
    north = {r["code"]: r["ipa"] for r in csv.DictReader(table("vi-n-supplement.tsv"), delimiter="\t")}
    missing = {r["code"] for r in csv.DictReader(table("unresolved.tsv"), delimiter="\t")}
    mismatches = {r["code"]: (r["cqn"], r["reencoded"]) for r in
                  csv.DictReader(table("canonical-mismatches.tsv"), delimiter="\t")}
    assert set(codes) == sea.keys() | north.keys() | missing
    assert not (sea.keys() & north.keys() or sea.keys() & missing or north.keys() & missing)
    assert inferred <= sea.keys()
    assert mismatches == {r[0]: (r[1], r[-1]) for r in entries if r[0] != r[-1]}
    header = ["code", "cqn", "reencoded", "codec_status", "reading_status", "phone"]
    priority = []
    with (DATA / "registry-v1.tsv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(header)
        for code, word, _, _, _, _, back in entries:
            status = codec_status(code, word, back, spellings, codes)
            if code in sea:
                reading, phone = ("sea_rule" if code in inferred else "sea_dict"), sea[code]
            elif code in north:
                reading, phone = "vi_N", north[code]
            else:
                reading, phone = ("review_tone" if needs_tone_review(word) else "review_word"), ""
            row = [code, word, back, status, reading, phone]
            writer.writerow(row)
            if code in missing and code in mismatches:
                priority.append(row)
    with (DATA / "priority-review.tsv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(header)
        writer.writerows(priority)


if __name__ == "__main__":
    main()
