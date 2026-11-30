#ifndef B27_H
#define B27_H
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif
/* UTF-8 static storage; NULL means invalid/unknown. Input is length-delimited. */
const char *b27_phoneme(const char *code, size_t length);
#ifdef __cplusplus
}
#endif
#endif
