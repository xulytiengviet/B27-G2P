#include "../include/b27.h"
#include <string.h>

struct entry { const char *code, *phone; };
static const struct entry dictionary[] = {
#include "phones.inc"
};

const char *b27_phoneme(const char *code, size_t length) {
    char key[7];
    if (!code || !length || length >= sizeof key) return NULL;
    for (size_t i = 0; i < length; ++i) {
        char ch = code[i];
        if (ch >= 'A' && ch <= 'Z') ch = (char)(ch + ('a' - 'A'));
        if (ch < 'a' || ch > 'z') return NULL;
        key[i] = ch;
    }
    key[length] = 0;
    size_t lo = 0, hi = sizeof dictionary / sizeof dictionary[0];
    while (lo < hi) {
        size_t mid = lo + (hi - lo) / 2;
        int cmp = strcmp(key, dictionary[mid].code);
        if (!cmp) return dictionary[mid].phone;
        if (cmp < 0) hi = mid;
        else lo = mid + 1;
    }
    return NULL;
}
