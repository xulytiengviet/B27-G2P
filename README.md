# B27-G2P 0.2.0

[Tài liệu và tra cứu trực tuyến](https://xulytiengviet.github.io/B27-G2P/) · Long Ngo phát triển · SDK MIT.

Biên dịch mã âm tiết CVNSS4.0 trực tiếp thành chuỗi âm vị theo quy ước SEA-G2P. Sáu giao diện dùng cùng bảng dữ liệu. Bản phát hành chạy ngoại tuyến và các SDK chỉ dùng thư viện chuẩn.

~~~console
$ cargo run --quiet --locked --offline -- Toiy iwy tizb Vidf
t̪ˈoj ˈiɛw t̪ˈiɛɜŋ vˈiɛ6t̪
~~~

## Giao diện

Hàm nhận **một âm tiết** ASCII, chấp nhận chữ hoa hoặc thường. Với câu đã tách âm tiết, gọi hàm cho từng mã. CLI Rust nhận mỗi mã qua một đối số, trả mã thoát 2 nếu gặp mã lạ và chỉ xuất câu khi tất cả mã hợp lệ. Dấu câu, số, chữ Quốc ngữ có dấu và mã ngoài bảng được báo thiếu.

| Ngôn ngữ | Điểm vào từ bản checkout | Giá trị khi thiếu |
|---|---|---|
| Rust | `b27_g2p::phoneme("toiy")` | `None` |
| C11 | `#include "b27.h"`, gọi `b27_phoneme("toiy", 4)`, liên kết `c/b27.c` | `NULL` |
| C++17 | `#include "b27.hpp"`, gọi `b27::phoneme("toiy")`, liên kết đối tượng C | `std::nullopt` |
| JavaScript (Node ESM) | `import { phoneme } from './js/b27.mjs'` | `null` |
| Go | import `github.com/xulytiengviet/B27-G2P`, gọi `b27.Phoneme("toiy")` | `("", false)` |
| Python | Thêm thư mục `python/` vào đường dẫn import rồi `from b27_g2p import phoneme` | `None` |

C/C++ trả con trỏ/view UTF-8 bất biến, tồn tại suốt tiến trình. Dùng tùy chọn `/utf-8` khi biên dịch bằng MSVC. Python và Node đọc `data/phones.tsv` tương đối với module, nên cần giữ cấu trúc thư mục khi triển khai. Rust, C và Go nhúng bảng lúc biên dịch.

## Phạm vi âm vị

Bản 0.2.0 có **16.878 cách đọc / 19.440 mã cấu trúc** (86,82%), gồm 16.623 mục từ điển và 255 cách đọc suy ra theo vần. Còn 2.562 tổ hợp chưa có cách đọc. Trong phép thử CVNSS4.0 → Quốc ngữ mặc định → CVNSS4.0, 19.222 mã trở lại chính nó. Các số đếm dùng tập mã do bản codec này sinh ra. Mẫu số bao gồm cả tổ hợp không phải từ tiếng Việt thông dụng. Đây là số mục từ, không phải tỉ lệ chính xác phát âm. Các ký hiệu như `ɜ`, `2`, `6` và dấu trọng âm trong đầu ra được giữ nguyên theo từ điển SEA. Mô hình ASR/TTS cần dùng cùng bảng ký hiệu hoặc ánh xạ sang vocabulary riêng.

Khi xây dựng bảng, công cụ lấy cách đọc mặc định của codec cho từng mã rồi chọn trường tiếng Việt trong từ điển. Với mã thiếu, trình sinh thử ghép âm đầu với vần có cùng mã và thanh, cần ít nhất ba mục từ điển đồng thuận và đạt 80% phiếu. Các âm đầu đặc biệt q và j được loại khỏi bước suy ra. Danh sách kết quả suy ra ở `data/inferred.txt`. Trên 1.702 mã từ điển giữ lại để thử, quy tắc dự đoán 1.550 mã, khớp nguyên chuỗi 1.541 mã. Tập này cùng nguồn SEA, chưa kiểm định phương ngữ. Khi chạy, các SDK chỉ so khớp mã CVNSS4.0 với bảng âm vị. 56 nhóm vần mơ hồ của codec có chính sách chọn tường minh, gồm 5 va chạm ngắn ed/es/od/of/os. Tệp `data/ambiguity.jsonl` ghi từng mã còn nhiều ứng viên sau khi ghép âm đầu, dưới dạng [mã, dạng mặc định, cờ va chạm nghiêm trọng, bảng ứng viên → âm vị nguồn hoặc null]. Có thể dùng tệp này khi xây dựng bộ chọn theo ngữ cảnh. Bản hiện tại dùng cách đọc mặc định cho mọi ngữ cảnh.

## Khả nghịch 100% cho trao đổi mã giữa hai máy

Trên 19.440 mã cấu trúc viết thường, vòng CVNSS4.0 → gói JSON v1 → CVNSS4.0 khôi phục đúng **19.440/19.440**. Trường `cqn` chứa chính tả mặc định; chỉ 153 mã cần thêm `variant`. Bộ nhận dùng chỉ mục ngoại lệ đi kèm và codec đã khóa phiên bản. Ví dụ:

~~~js
const {pack, unpack} = require('./js/roundtrip.cjs');
const packet = pack('jia'); // {v: 1, cqn: 'gia', variant: 1}
unpack(JSON.parse(JSON.stringify(packet))); // 'jia'
pack('ja'); // {v: 1, cqn: 'gia'}
~~~

Phạm vi bảo đảm là một mã CVNSS4.0 cấu trúc viết thường. Gói không chứa âm vị, chữ hoa hay chính tả tự do của người nhập. Với Quốc ngữ thuần qua codec gốc, phép thử tương ứng vẫn là 19.222/19.440. Độ phủ âm vị là 16.878/19.440. Hai đầu cần dùng cùng phiên bản giao thức. Thay đổi thứ tự biến thể hoặc cách đọc gói đã phát hành đòi hỏi phiên bản giao thức mới.

## Tái tạo và kiểm tra

Công cụ sinh bảng cần Python 3 và Node. Tệp tham chiếu anh cung cấp nằm trong `tools/vendor/`. Commit SEA-G2P và SHA-256 của hai nguồn được cố định trong dự án. Tại thư mục gốc:

~~~sh
git clone https://github.com/pnnbao97/sea-g2p ../sea-g2p
git -C ../sea-g2p checkout --detach b98ca19a1365662d70b06bf4e85dd97256629f65
python3 tools/build.py ../sea-g2p/python/sea_g2p/sea_g2p.bin
git diff --exit-code -- data src/phones.rs c/phones.inc

cargo test --locked --offline
go test ./...
python3 tests/conformance.py
node tests/conformance.mjs
cc -std=c11 -c c/b27.c -o b27.o
c++ -std=c++17 tests/conformance.cpp b27.o -o verify-native
./verify-native data/phones.tsv
~~~

Để cập nhật từ điển, sửa phiên bản và digest sau khi xem thay đổi nguồn, chạy trình sinh, duyệt diff bảng âm vị và hồ sơ va chạm, rồi chạy bộ kiểm thử. Các vector cố định trong `tests/golden.tsv` theo dõi các thanh, câu ví dụ và va chạm. CI có ma trận Linux, Windows, macOS và job tái tạo dữ liệu. Kiểm thử đối chiếu SDK xác nhận tính nhất quán phần mềm. Độ chính xác theo phương ngữ và trên bản ghi âm thực tế cần đánh giá bằng bộ ngữ liệu độc lập.

Nguồn tham chiếu và ghi công tại [NOTICE](NOTICE). SDK và trang tài liệu dùng [MIT](LICENSE). Dữ liệu dẫn xuất SEA giữ [Apache-2.0](licenses/Apache-2.0.txt).

## Mục tiêu chuẩn hóa

Mục tiêu là đạt 19.440/19.440 cho cả vòng về qua Quốc ngữ mặc định và độ phủ cách đọc. Trang tra cứu có thêm hồ sơ IPA miền Bắc cho ba mã ngoài bảng SEA. [Phương pháp, phản ví dụ và các nguồn đối chiếu](STANDARDIZATION.md).

## Ngoại lệ dành cho lập trình viên

Dùng `inspect(code)` trong Node hoặc đọc `data/registry-v1.tsv` từ các ngôn ngữ khác để lấy đồng thời trạng thái codec và âm vị. [Ví dụ, cách xử lý từng nhóm và danh sách duyệt ưu tiên](EXCEPTIONS.md).

## Thẩm định ngữ âm (JavaScript)

Xem [LINGUISTIC-REVIEW.md](LINGUISTIC-REVIEW.md) để sử dụng `inspectLinguistics(code)` và `resolvePhone(code, options)` với kiểm tra thanh–âm cuối, hồ sơ ký hiệu và gợi ý thẩm định. API cũ giữ nguyên.

## Hợp đồng tương thích dài hạn

[LTS.md](LTS.md) quy định khóa nguồn, điều kiện nghiệm thu và API `encodeDefault(cqn)` tra ngược theo registry. Không thay thế codec gốc; dùng `pack/unpack` để bảo toàn mọi mã. Kiểm định kỹ thuật không đồng nghĩa với chứng nhận ngữ âm.

## Portable SDK và kiểm định độc lập

[Xem API portable trên sáu SDK](SDK-PARITY.md), [kiểm định ngữ âm độc lập](INDEPENDENT-AUDIT.md) và [trạng thái quyền phân phối](RIGHTS-REVIEW.md). Các cách đọc máy sinh chưa được thẩm định không được đưa vào registry v1.

## 100% phân loại cách đọc / Đặc biệt

[COVERAGE-LTS.md](COVERAGE-LTS.md): đối chứng SEA, Bila-G2P, eSpeak, MFA Hanoi/HCM, ipa-dict ba vùng và UTS metadata. Độ phủ thực nghiệm tách khỏi 100% quản lý mã; không tự sửa thanh hoặc gán cách đọc thiếu căn cứ. Xem [workflow](https://github.com/xulytiengviet/B27-G2P/actions/workflows/full-coverage.yml).

## Advanced Phonetic Recovery

[ADVANCED-RECOVERY.md](ADVANCED-RECOVERY.md) — Hamster parser, optional simphone ranking, separate exact reading and assisted repair coverage. `inspectRecovery(code)` (JS/Pages) returns alternatives with confirmation required; never substitutes an original code.

## Browser CDN và hướng dẫn ứng dụng

[CDN v1.0.0](cdn/v1.0.0/README.md) · [Cách dùng](https://xulytiengviet.github.io/B27-G2P/#cach-dung) · [Ứng dụng](https://xulytiengviet.github.io/B27-G2P/#ung-dung) · [Ưu/nhược điểm](https://xulytiengviet.github.io/B27-G2P/#uu-nhuoc). ESM code-only, kiểm tra SHA-256 registry hiện có, không nhúng converter hoặc cách đọc thực nghiệm mới. `node tests/cdn.mjs` kiểm định tương thích toàn bộ mã.

## Converter offline package

[Hướng dẫn đóng gói nội bộ](CONVERTER-PACKAGING.md) · [Tình trạng quyền](rights/converter-rights.json) · [Mẫu xác nhận chưa ký](rights/GRANT-TEMPLATE.md). Không phát hành converter lên CDN/npm trước khi xác minh quyền.

## Giấy phép — phạm vi rõ ràng

**Converter 5.0 Audit-Safe (Long Ngo): độc quyền, LicenseRef-LongNgo-Proprietary. Toàn bộ mã nguồn nguyên bản còn lại: MIT trong phạm vi quyền của tác giả.** Giữ nguyên giấy phép thành phần bên thứ ba; không cấp phép lại dữ liệu ngoài quyền. [Phạm vi](LICENSE-SCOPE.md) · [Thông báo độc quyền](licenses/LicenseRef-LongNgo-Proprietary.txt). CDN không chứa converter. Quyền sở hữu độc lập chưa được kiểm chứng; không cấp quyền phân phối converter công khai.
