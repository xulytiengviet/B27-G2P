# Quy trình thẩm định ngữ âm B27-G2P (v1)

Đây là lớp hỗ trợ thẩm định, không phải bản sửa codec hoặc từ điển được chuyên gia ký duyệt. Không thay đổi khóa CVNSS4.0, chính tả mặc định, bảng SEA hoặc giao thức pack/unpack v1.

## Phân loại và quyết định

- 1.710 mã review_tone thuộc 459 họ chữ (bỏ riêng dấu thanh, giữ dấu cấu tạo nguyên âm). Với chính tả tiếng Việt thông thường, vần kết thúc bằng p/t/c/ch chỉ mang sắc hoặc nặng. Đánh dấu xung đột, không tự chuyển dấu: âm tiết ngoại lai, ký hiệu và tên riêng cần chính sách riêng. 1.444 mã có ít nhất một mã cùng họ có cách đọc và thanh sắc/nặng. Đó là bằng chứng để duyệt, không phải cách đọc của mã đang xét.
- 849 mã review_word thuộc 239 họ chữ; 114 mã có ít nhất một biến thể cùng họ có cách đọc. Không suy ra rằng từ tồn tại chỉ vì có biến thể hoặc vì qua được bộ lọc thanh.
- 218 mã lệch vòng về: giữ nguyên dữ liệu codec. Nhóm 135 alias có thể dùng chính tả chung nhưng không hợp nhất ID. Nhóm 24 alias_outside, 58 outside và 1 cross cần đối chiếu đặc tả nguồn trước khi thay đổi.
- iu có chính tả mặc định yu và mã hóa thành yu, nhưng chính tả của chính mã yu là uyu; cách đọc SEA cũng khác nhau. Không chuyển âm vị qua hai khóa. ifd/yềp có hai mã cùng họ ifb/yếp và iff/yệp, cả hai là SEA suy ra và ngoài tập khi mã hóa lại; không tự chọn một trong hai.
- hogo, sic, toez: vi_N là hồ sơ IPA riêng, không trộn ký hiệu SEA. Từ điển SEA không mặc nhiên là tiếng Bắc/Trung/Nam.
- 255 sea_rule là kết quả suy luận, không phải từ điển đã duyệt. Báo cáo holdout hiện tại 1541/1550 dự đoán đúng chuỗi (1702 mẫu giữ lại); đây không phải PER trên âm thanh hay kiểm định độc lập.

## API tương thích

```js
import { inspectLinguistics, resolvePhone, phoneme } from './js/b27.mjs';
const review = inspectLinguistics('ifd');
console.log(review.review_peers); // ifb, iff: tham khảo, không thay thế
console.log(resolvePhone('ifd'));  // {phone:null, reason:'orthographic_conflict'}
console.log(resolvePhone('hogo', {profile:'vi_N'}));
console.log(resolvePhone('iu', {allowInferred:true})); // codec_review_required
```

inspectLinguistics trả nguyên bản ghi registry, họ chữ, thanh, hậu tố chính tả, hồ sơ ký hiệu, lý do và các mã tham khảo; automatic_replacement luôn null. written_coda chỉ nhận diện hậu tố chữ viết p/t/c/ch/m/n/nh/ng, không phải phân tích âm cuối đầy đủ (chưa nhận diện bán nguyên âm). resolvePhone là chính sách bảo thủ tùy chọn: chỉ trả cách đọc cùng hồ sơ, codec exact hoặc alias, không vi phạm bộ lọc thanh; SEA suy ra cần allowInferred=true. Không tuyên bố rằng mọi kết quả qua bộ lọc đã được chuyên gia xác nhận. phoneme() và inspect() cũ giữ nguyên. Các SDK ngoài JavaScript vẫn giữ API SEA.

## Quy trình duyệt nguồn

Ưu tiên 37 mã trong priority-review.tsv. Mỗi quyết định cần lưu ID mã, chữ cũ, chữ đề nghị, âm đầu/đệm/chính/cuối/thanh, nguồn từ vựng có revision và giấy phép, vùng phát âm, hệ ký hiệu, bằng chứng độc lập, người duyệt, ngày duyệt, trạng thái và kiểm thử hồi quy. Không nhập đề xuất vào bảng chính nếu chưa duyệt. Từ vay mượn/tên riêng cần profile riêng. Dùng NFC khi đối chiếu, giữ nguyên thanh và dấu cấu tạo nguyên âm; không đổi i/y, qu/gi, hoặc dấu thanh hàng loạt. Nếu thay codec, phát hành phiên bản mới có migration và giữ khả năng đọc gói v1.

Tham khảo: [Đặc trưng của tiểu loại vần khép tiếng Việt](https://vjol.info.vn/dhcnhn/en/article/view/109793/); [Effects of Word Position on the Acoustic Realization of Vietnamese Final Consonants](https://pmc.ncbi.nlm.nih.gov/articles/PMC6878739/). Nguồn từ điển và giới hạn đánh giá: [STANDARDIZATION.md](STANDARDIZATION.md).

Kiểm thử: node tests/conformance.mjs (gồm tests/linguistics.mjs). Các số đếm trên cố định theo registry v1 hiện tại; nếu nguồn được duyệt thay đổi, cập nhật kỳ vọng có chủ đích và ghi nhật ký.
