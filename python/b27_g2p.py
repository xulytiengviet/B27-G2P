"""CVNSS4.0 phonemes, using only the Python standard library."""
from pathlib import Path

_TABLE = Path(__file__).resolve().parents[1] / "data" / "phones.tsv"
_PHONES = dict(line.split("\t") for line in _TABLE.read_text(encoding="utf-8").splitlines())


def phoneme(code: str):
    """Return the canonical SEA token, or None for an unknown syllable."""
    if not code.isascii() or len(code) > 6:
        return None
    return _PHONES.get(code.lower())
