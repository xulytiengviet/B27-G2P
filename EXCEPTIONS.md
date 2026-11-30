# Sử dụng mã cá biệt trong B27-G2P

Tra theo **code**, vì nhiều mã có thể cùng một chữ Quốc ngữ mặc định. [Registry v1](data/registry-v1.tsv) là bảng UTF-8 cho mọi ngôn ngữ. Mỗi dòng chứa mã, Quốc ngữ mặc định, kết quả mã hóa lại thực tế, trạng thái codec, trạng thái âm vị và cách đọc. Cột âm vị trống tương ứng với null trong API. JS và trang tra cứu dùng chung trình đọc. Các API phoneme hiện có của sáu ngôn ngữ phục vụ bảng SEA.

~~~js
import { inspect, phoneme } from './js/b27.mjs';
const r = inspect('HOGO');  // cqn = hơng, reading_status = vi_N
phoneme('hogo');            // null trong hệ SEA
inspect('ifd').phone;       // null, cần duyệt cả chữ và âm
inspect('xyzxyz');          // null, ngoài tập cấu trúc
~~~

## Đọc trạng thái codec

| codec_status | Số mã | Ví dụ | Quyết định khi tích hợp |
|---|---:|---|---|
| exact | 19.222 | add → uầt → add | Có thể dùng chiều về mặc định cho mã này. Trạng thái âm vị vẫn được xét riêng. |
| alias | 135 | jemb → giếm → jivb | Bảo toàn mã đầu vào bằng pack/unpack v1. Khi nhập văn bản thông thường dùng mã mặc định. |
| alias_outside | 24 | quc → quc → qc | Giữ nguyên code gốc; duyệt cả tách âm đầu–vần lẫn nhóm mã cùng chính tả. Tránh dùng reencoded làm khóa. |
| outside | 58 | ic → ýc → ýc | Kiểm tra chính tả mặc định với chuyên gia. Nếu được chấp nhận, thử ánh xạ chiều về trong phiên bản codec mới. |
| cross | 1 | iu → yu → yu | So sánh cả hai nhóm iu và yu; thêm vector hai chiều trước khi sửa quy tắc i/y. |

Giá trị dự phòng alias_cross dành cho tương lai khi kết quả của một nhóm đồng dạng đi sang một nhóm khác trong tập. Phiên bản hiện tại có 0 trường hợp. Trường reencoded giữ nguyên kết quả codec, kể cả chữ có dấu hoặc mã ngoài tập. Để bảo toàn mã trong mọi trường hợp, dùng gói v1 theo README.

## Chọn cách đọc cho ASR/TTS

| reading_status | Số mã | Quy tắc sử dụng |
|---|---:|---|
| sea_dict | 16.623 | Cách đọc trong từ điển SEA-G2P đã khóa phiên bản, trả nguyên chuỗi SEA. |
| sea_rule | 255 | Cách đọc SEA suy từ vần. Giữ nhãn suy ra trong corpus và khi đánh giá. |
| vi_N | 3 | hogo, sic, toez có IPA miền Bắc từ ipa-dict. Chỉ gửi cho bộ tiêu thụ hỗ trợ hệ này hoặc có bộ ánh xạ đã kiểm thử. |
| review_tone | 1.710 | Chữ mặc định có âm cuối p/t/c/ch và thiếu dấu sắc hoặc nặng. Duyệt chữ, thanh, âm cuối và các ứng viên. Đây là bộ lọc chính tả. |
| review_word | 849 | Tìm chứng cứ từ vựng, phương ngữ, rồi mới xét quy tắc G2P. Ví dụ afh → oặp. |

Khi cách đọc trống, cho ứng dụng lựa chọn trả trạng thái chưa có âm vị hoặc chuyển cho người duyệt. Nếu có engine dự phòng, ghi riêng tên engine, phiên bản, phương ngữ và kết quả. Chỉ đưa mục đó vào bảng được phát hành sau khi thẩm định. Hai trạng thái SEA dùng hệ ký hiệu upstream; phương ngữ của từng mục chưa được gán riêng.

## Thứ tự duyệt và phát hành

1. Mở [37 mã ưu tiên](data/priority-review.tsv) có đồng thời hai vấn đề. Trong đó 30 mã cần xét thanh–âm cuối và 7 mã cần xác minh từ. Ví dụ ifd → yềp có cả kết quả ngoài tập và nghi vấn thanh. Duyệt chữ Quốc ngữ trước khi tra phiên âm.
2. Với đề xuất sửa codec, lưu mã đầu vào, dạng Quốc ngữ hiện tại, dạng đề nghị, nguồn chứng cứ, kết quả chiều về và ảnh hưởng lên mọi mã cùng chính tả. Giữ bảng biến thể v1 ổn định cho bên nhận gói cũ.
3. Với một cách đọc mới, ghi rõ nguồn và revision, hệ ký hiệu, phương ngữ nếu biết, phương pháp và người duyệt. Cập nhật đầu vào của trình sinh bảng tương ứng, chạy build.py, standardize.py và registry.py theo workflow. Đối chiếu diff các bảng và ca hồi quy trên ba nền tảng.
4. Khi phát hành, tính riêng tỷ lệ vòng về, độ phủ SEA, độ phủ hợp nhất và bảo toàn gói. Mỗi tỷ lệ dùng đúng 19.440 mã cấu trúc cho phiên bản này. Registry có trạng thái cho toàn bộ mã; cách đọc được công nhận theo từng hồ sơ.

[Danh sách đối chiếu nguồn và lệnh tái tạo](STANDARDIZATION.md)

## Lớp thẩm định bổ sung

[Quy trình ngữ âm v1](LINGUISTIC-REVIEW.md) mô tả `inspectLinguistics()` và `resolvePhone()` (JavaScript). Các mã cùng họ bỏ dấu thanh chỉ phục vụ người duyệt, không dùng để tự động thay mã hoặc sao chép cách đọc. API cũ và gói v1 không đổi.
