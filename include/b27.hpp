#pragma once
#include "b27.h"
#include <optional>
#include <string_view>
namespace b27 {
inline std::optional<std::string_view> phoneme(std::string_view code) noexcept {
    const char *phone = b27_phoneme(code.data(), code.size());
    if (!phone) return std::nullopt;
    return std::string_view(phone);
}
}
