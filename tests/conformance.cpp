#include "../include/b27.hpp"
#include <cassert>
#include <fstream>
#include <string>

int main(int argc, char **argv) {
    assert(argc == 2);
    std::ifstream file(argv[1]);
    assert(file);
    std::string line;
    while (std::getline(file, line)) {
        auto sep = line.find('\t');
        assert(sep != std::string::npos);
        auto key = line.substr(0, sep);
        for (auto &ch : key) ch = static_cast<char>(ch - 'a' + 'A');
        assert(b27::phoneme(key) == line.substr(sep + 1));
    }
    assert(!b27::phoneme("toiy!"));
    assert(!b27::phoneme("ſes"));
    assert(!b27::phoneme(""));
    assert(!b27::phoneme(std::string_view("a\0a", 3)));
    assert(!b27_phoneme(nullptr, 1));
}
