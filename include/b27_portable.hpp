#pragma once
#include "b27_portable.h"
#include <memory>
#include <string_view>
namespace b27 {
class Portable {
 std::unique_ptr<b27_portable,decltype(&b27_portable_close)> p_;
public:
 explicit Portable(const char *path):p_(b27_portable_open(path),b27_portable_close){}
 explicit operator bool()const noexcept{return bool(p_);}
 const char *inspect(std::string_view s)const{return b27_inspect(p_.get(),s.data(),s.size());}
 const char *inspect_linguistics(std::string_view s)const{return b27_inspect_linguistics(p_.get(),s.data(),s.size());}
 const char *encode_default(std::string_view s)const{return b27_encode_default(p_.get(),s.data(),s.size());}
 const char *resolve_phone(std::string_view s,const char *profile="SEA",bool allow=false)const{return b27_resolve_phone(p_.get(),s.data(),s.size(),profile,allow);}
};
}
