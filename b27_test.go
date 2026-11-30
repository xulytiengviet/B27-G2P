package b27

import (
	"strings"
	"testing"
)

func TestTable(t *testing.T) {
	for _, row := range strings.Split(strings.TrimSpace(table), "\n") {
		code, want, _ := strings.Cut(row, "\t")
		if got, ok := Phoneme(strings.ToUpper(code)); !ok || got != want {
			t.Fatal(code, got, want)
		}
	}
	for _, bad := range []string{"", "mộ", "toiy!", "unknown", "ſes"} {
		if _, ok := Phoneme(bad); ok {
			t.Fatal(bad)
		}
	}
}
