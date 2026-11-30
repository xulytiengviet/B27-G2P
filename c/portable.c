#include "../include/b27_portable.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct row { char *key; char *value[5]; };
struct b27_portable {char *buf; struct row *rows; size_t count;};
void b27_portable_close(b27_portable *p){if(p){free(p->rows);free(p->buf);free(p);}}
b27_portable *b27_portable_open(const char *path){
 FILE *fp=path?fopen(path,"rb"):NULL;
 if(!fp)return NULL;
 b27_portable *p=calloc(1,sizeof *p);if(!p){fclose(fp);return NULL;}
 if(fseek(fp,0,SEEK_END))goto fail;
 long size=ftell(fp);if(size<15||size>100000000||fseek(fp,0,SEEK_SET))goto fail;
 p->buf=malloc((size_t)size+1);if(!p->buf)goto fail;
 if(fread(p->buf,1,(size_t)size,fp)!=(size_t)size)goto fail;
 fclose(fp);fp=NULL;p->buf[size]=0;
 const char *header="B27-PORTABLE-1\n";
 size_t h=strlen(header);if(strncmp(p->buf,header,h)||p->buf[size-1]!='\n')goto fail;
 size_t n=0;for(char *s=p->buf+h;*s;s++)if(*s=='\n')n++;
 p->rows=calloc(n,sizeof *p->rows);if(!p->rows)goto fail;
 char *s=p->buf+h;
 for(size_t i=0;i<n;i++){
  struct row *r=&p->rows[i];r->key=s;
  char *end=strchr(s,'\n');if(!end)goto fail;*end=0;
  char *tab=strchr(s,'\t');if(!tab)goto fail;*tab=0;
  char *v=tab+1;size_t cols=0;
  for(;cols<5;cols++){r->value[cols]=v;tab=strchr(v,'\t');if(!tab){cols++;break;}*tab=0;v=tab+1;}
  if((r->key[0]=='c'&&cols!=5)||(r->key[0]=='w'&&cols!=1)||(r->key[0]!='c'&&r->key[0]!='w')||r->key[1]!=':')goto fail;
  if(i&&strcmp(p->rows[i-1].key,r->key)>=0)goto fail;
  s=end+1;
 }
 p->count=n;return p;
 fail:if(fp)fclose(fp);b27_portable_close(p);return NULL;
}
static const char *get(const b27_portable *p,const char *key,size_t col){
 if(!p)return NULL;
 size_t lo=0,hi=p->count;
 while(lo<hi){size_t m=lo+(hi-lo)/2;int cmp=strcmp(key,p->rows[m].key);if(!cmp)return p->rows[m].value[col];if(cmp<0)hi=m;else lo=m+1;}return NULL;
}
static const char *codeget(const b27_portable *p,const char *code,size_t len,size_t col){
 char key[9]={'c',':'};if(!code||len<1||len>6)return NULL;
 for(size_t i=0;i<len;i++){char c=code[i];if(c>='A'&&c<='Z')c=(char)(c-'A'+'a');if(c<'a'||c>'z')return NULL;key[i+2]=c;}key[len+2]=0;return get(p,key,col);
}
const char *b27_inspect(const b27_portable *p,const char *c,size_t n){return codeget(p,c,n,0);}
const char *b27_inspect_linguistics(const b27_portable *p,const char *c,size_t n){return codeget(p,c,n,1);}
const char *b27_encode_default(const b27_portable *p,const char *w,size_t n){
 char key[130]={'w',':'};if(!w||!n||n>127||memchr(w,0,n))return NULL;memcpy(key+2,w,n);key[n+2]=0;return get(p,key,0);
}
const char *b27_resolve_phone(const b27_portable *p,const char *c,size_t n,const char *profile,int allow){
 if(!p||!profile)return NULL;
 size_t i;if(!strcmp(profile,"vi_N"))i=4;else if(!strcmp(profile,"SEA"))i=allow?3:2;else return NULL;
 const char *v=codeget(p,c,n,i);return v?v:"{\"phone\":null,\"reason\":\"unknown_code\"}";
}
