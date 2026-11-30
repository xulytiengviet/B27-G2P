# Hai mục tiêu chuẩn hóa CVNSS4.0

Long Ngo · B27-G2P. Theo cách tách lớp ngữ âm và biểu diễn của [Tokenizer](https://xulytiengviet.github.io/Tokenizer/), mỗi phép đo giữ nguyên tập 19.440 mã, phiên bản codec và nguồn cách đọc.

| Phép đo | Hiện tại | Mục tiêu | Bằng chứng |
|---|---:|---:|---|
| CVNSS4.0 → Quốc ngữ mặc định → codec gốc | 19.222 | 19.440 | [218 phản ví dụ](data/canonical-mismatches.tsv) |
| Có cách đọc với hệ ký hiệu được xác định | 16.881 | 19.440 | [2.559 mã còn thiếu](data/unresolved.tsv) |
| SDK dùng hệ ký hiệu SEA | 16.878 | 19.440 | [Bảng SEA](data/phones.tsv) |
| Khôi phục mã trong gói JSON v1 | 19.440 | 19.440 | [Kiểm thử giao thức](tools/check-roundtrip.cjs) |

## Giới hạn của codec gốc

19.440 mã giải ra 19.287 chuỗi Quốc ngữ mặc định phân biệt. Chẳng hạn, ja và jia đều cho “gia”. Với bộ giải mã này, kể cả bộ mã hóa tối ưu cũng chỉ có thể trả đúng tối đa 19.287 mã nếu đầu vào của nó chỉ có chuỗi Quốc ngữ. Bộ mã hóa gốc trả đúng 19.222 mã. Công bố 100% trên toàn tập đòi hỏi đặc tả mới cho các trường hợp đồng dạng. Nếu chọn tập mã chính tắc nhỏ hơn, phải công bố mẫu số mới riêng. Bản kiểm thử tiếp tục chạy codec gốc đã khóa SHA-256.

## Đối chiếu ngữ âm

- [ipa-dict](https://github.com/open-dict-data/ipa-dict) có ba bảng vi_N, vi_C và vi_S. Bản kiểm tra dùng đúng chính tả mặc định và tra nguyên mục từ trong data/vi_N.txt. Ba mã thiếu trong SEA có cách đọc ở vi_N. [Bảng bổ sung có mã, chính tả và IPA](data/vi-n-supplement.tsv). Trang tra cứu ghi rõ IPA miền Bắc. API phoneme() tiếp tục trả hệ SEA. ipa-dict tạo phiên âm tiếng Việt bằng vPhon.
- [UTS2025 VietIPA](https://huggingface.co/datasets/undertheseanlp/uts2025_vietipa) có 50 mẫu metadata, gồm cả cụm nhiều âm tiết. Bộ thử tách từng mẫu theo khoảng trắng, mã hóa từng âm tiết bằng codec và kiểm tra khả năng tra SEA. Cả 50 mẫu có kết quả cho tất cả âm tiết. Phép đo này chỉ xác nhận độ phủ từ vựng. Đánh giá phát âm cần quy ước ánh xạ âm vị, thanh điệu và phương ngữ trước khi tính PER. Chưa chạy đánh giá trên âm thanh.
- [Vietnamese phonetic transcript](https://github.com/DuckyMomo20012/vietnamese-phonetic-transcript) mô tả âm đầu, đệm, chính, cuối. Dùng làm tài liệu thẩm định cấu trúc. Dữ liệu bảng của dự án có giấy phép CC BY-NC-SA 4.0.
- [Viphoneme / Vi_G2P](https://github.com/v-nhandt21/Viphoneme) là hệ quy tắc tham khảo dựa trên vPhon. Khi dùng làm baseline, cần ghi phương ngữ và phiên bản. Do có chung nguồn vPhon với ipa-dict, hai kết quả trùng nhau chưa đủ làm bằng chứng độc lập.

## Điều kiện nghiệm thu

Mỗi mã bổ sung cần có chuỗi âm vị, nguồn, quy ước ký hiệu và phương ngữ nếu nguồn nêu. Với tổ hợp cấu trúc chưa có bằng chứng là âm tiết được sử dụng, giữ trạng thái chưa xác minh. Khi xét nghiệm thu, cần báo riêng độ phủ và chất lượng phát âm trên corpus do chuyên gia duyệt. Gói máy–máy được kiểm thử bằng phép đo riêng.

## Chạy lại

Workflow [conformance](.github/workflows/conformance.yml) tải hai nguồn theo revision cố định. Script kiểm SHA-256 đầu vào rồi tái tạo báo cáo và các danh sách đối chiếu.

~~~sh
python3 tools/standardize.py /path/to/vi_N.txt /path/to/metadata.jsonl
git diff --exit-code -- data
~~~

[Số liệu dạng JSON](data/standardization.json)

Sau bước đối sánh, chạy `python3 tools/registry.py` để đồng bộ bảng trạng thái và danh sách ưu tiên. [Hướng dẫn xử lý ngoại lệ](EXCEPTIONS.md).

## Tra ngược theo registry (LTS)

`encodeDefault(cqn)` chọn một mã đại diện cho mỗi 19.287 chữ mặc định và trả toàn bộ mã cùng chữ. Đây là API tra cứu riêng, không sửa codec gốc. Xem [LTS.md](LTS.md) và `tests/lts.mjs`.
