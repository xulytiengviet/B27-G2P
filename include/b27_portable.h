#ifndef B27_PORTABLE_H
#define B27_PORTABLE_H
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif
typedef struct b27_portable b27_portable;
b27_portable *b27_portable_open(const char *path);
void b27_portable_close(b27_portable *p);
/* UTF-8 JSON, owned by p until close. NULL = unknown or invalid argument. */
const char *b27_inspect(const b27_portable *p,const char *code,size_t len);
const char *b27_inspect_linguistics(const b27_portable *p,const char *code,size_t len);
const char *b27_encode_default(const b27_portable *p,const char *word,size_t len);
const char *b27_resolve_phone(const b27_portable *p,const char *code,size_t len,const char *profile,int allow_inferred);
#ifdef __cplusplus
}
#endif
#endif
