"""CVNSS4.0 phonemes, using only the Python standard library."""
from pathlib import Path

_TABLE = Path(__file__).resolve().parents[1] / "data" / "phones.tsv"
_PHONES = dict(line.split("\t") for line in _TABLE.read_text(encoding="utf-8").splitlines())


def phoneme(code: str):
    """Return the canonical SEA token, or None for an unknown syllable."""
    if not code.isascii() or len(code) > 6:
        return None
    return _PHONES.get(code.lower())


class Portable:
    """Portable v1: return canonical UTF-8 JSON text, or None for missing keys."""
    def __init__(self, path):
        lines = Path(path).read_text(encoding="utf-8").splitlines()
        if not lines or lines[0] != "B27-PORTABLE-1":
            raise ValueError("Invalid portable snapshot")
        self.rows = {r[0]: r[1:] for r in (line.split("\t") for line in lines[1:])}

    def _get(self, key, column=0):
        row = self.rows.get(key)
        return row[column] if row is not None and column < len(row) else None

    def _code(self, code):
        return "c:" + code.lower() if isinstance(code, str) and 1 <= len(code) <= 6 and code.isascii() and code.isalpha() else ""

    def inspect(self, code):
        return self._get(self._code(code))

    def inspect_linguistics(self, code):
        return self._get(self._code(code), 1)

    def resolve_phone(self, code, profile="SEA", allow_inferred=False):
        if profile not in ("SEA", "vi_N"):
            raise ValueError("Unsupported profile")
        return self._get(self._code(code), 4 if profile == "vi_N" else 3 if allow_inferred else 2) or '{"phone":null,"reason":"unknown_code"}'

    def encode_default(self, word):
        return self._get("w:" + word)
