#include "../include/b27_portable.hpp"
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <cassert>
#include <algorithm>
#include <cctype>
int main(){
 const char* path="build/portable-v1.tsv";
 b27::Portable p(path);assert(p);
 b27_portable *c=b27_portable_open(path);assert(c);
 std::ifstream f(path,std::ios::binary);std::string l;std::getline(f,l);
 assert(l=="B27-PORTABLE-1");size_t count=0;
 while(std::getline(f,l)){
  std::istringstream s(l);std::vector<std::string> v;std::string a;
  while(std::getline(s,a,'\t'))v.push_back(a);
  std::string k=v[0].substr(2);
  if(v[0][0]=='c'){
   std::string upper=k;std::transform(upper.begin(),upper.end(),upper.begin(),[](unsigned char x){return std::toupper(x);});
   const char *cpp[]={p.inspect(upper),p.inspect_linguistics(k),p.resolve_phone(k),p.resolve_phone(k,"SEA",true),p.resolve_phone(k,"vi_N")};
   const char *cc[]={b27_inspect(c,upper.data(),upper.size()),b27_inspect_linguistics(c,k.data(),k.size()),b27_resolve_phone(c,k.data(),k.size(),"SEA",0),b27_resolve_phone(c,k.data(),k.size(),"SEA",1),b27_resolve_phone(c,k.data(),k.size(),"vi_N",0)};
   for(size_t i=0;i<5;i++){assert(cpp[i]&&cc[i]&&v[i+1]==cpp[i]&&v[i+1]==cc[i]);}
   count++;
  }else{assert(p.encode_default(k)&&v[1]==p.encode_default(k));assert(v[1]==b27_encode_default(c,k.data(),k.size()));}
 }
 assert(count==19440);assert(!p.inspect("xyzxyz"));b27_portable_close(c);
}
