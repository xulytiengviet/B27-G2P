// Package b27 looks up pronunciations of CVNSS4.0 syllables.
package b27

import (
	_ "embed"
	"strings"
)

//go:embed data/phones.tsv
var table string

var phones = func() map[string]string {
	entries := make(map[string]string)
	for _, line := range strings.Split(strings.TrimSpace(table), "\n") {
		code, phone, _ := strings.Cut(line, "\t")
		entries[code] = phone
	}
	return entries
}()

func Phoneme(code string) (string, bool) {
	if len(code) > 6 {
		return "", false
	}
	for i := range code {
		if code[i] > 127 {
			return "", false
		}
	}
	phone, ok := phones[strings.ToLower(code)]
	return phone, ok
}
