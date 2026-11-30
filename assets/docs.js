import { makeLinguisticInspector } from './linguistics.mjs';
import { makeRecoveryInspector } from './recovery.mjs';
const el = id => document.getElementById(id);
const examples = {
  Rust: 'let phone = b27_g2p::phoneme("toiy");',
  C: '#include "b27.h"\n// Liên kết c/b27.c\nconst char *phone = b27_phoneme("toiy", 4);',
  'C++': '#include "b27.hpp"\nauto phone = b27::phoneme("toiy");',
  JavaScript: "import { phoneme } from './js/b27.mjs';\nconsole.log(phoneme('toiy'));",
  Go: 'import b27 "github.com/xulytiengviet/B27-G2P"\n// Trong một hàm\nphone, ok := b27.Phoneme("toiy")',
  Python: 'import sys\nsys.path.insert(0, "python")\nfrom b27_g2p import phoneme\nprint(phoneme("toiy"))'
};
el('lang').onchange = () => { el('example').textContent = examples[el('lang').value]; };
el('lang').onchange();
async function read(file) {
  const response = await fetch('./data/' + file);
  if (!response.ok) throw Error(file);
  return response.text();
}
try {
  const [registry, report, targets] = await Promise.all(
    ['registry-v1.tsv', 'coverage.json', 'standardization.json'].map(read));
  const inspect = makeLinguisticInspector(registry);
  const recovery = makeRecoveryInspector(registry);
  const labels = {sea_dict: 'Từ điển SEA', sea_rule: 'SEA · suy ra theo vần', vi_N: 'IPA miền Bắc · vi_N',
    review_tone: 'Đặc biệt · xung đột thanh và âm cuối', review_word: 'Chưa có cách đọc chính thức · xem báo cáo thực nghiệm'};
  const target = JSON.parse(targets);
  const c = JSON.parse(report);
  const n = v => v.toLocaleString('vi-VN');
  el('coverage').textContent = `${n(c.dictionary)} mã từ từ điển SEA và ${n(c.inferred)} mã suy ra theo vần trên ${n(c.structural)} tổ hợp. Còn ${n(c.missing)} tổ hợp chưa có cách đọc theo hệ SEA. Gói máy–máy v1 khôi phục chính xác ${n(c.wire_roundtrip)}/${n(c.structural)} mã (${(c.wire_roundtrip/c.structural*100).toLocaleString('vi-VN')}%). Chỉ ${n(c.wire_tagged)} mã cần chỉ số biến thể. Với codec gốc và Quốc ngữ mặc định, ${n(c.canonical_roundtrip)} mã trở lại đúng giá trị ban đầu.`;
  el('targets').textContent = `Mục tiêu cho mỗi phép thử là ${n(target.target_count)}/${n(target.target_count)}. Codec gốc khôi phục ${n(target.canonical_exact)} mã. Có ${n(target.any_profile)} mã tra được theo ít nhất một hệ ký hiệu, gồm ${n(target.sea)} mã SEA và ${n(target.vi_N_extra)} mã bổ sung IPA miền Bắc. Còn ${n(target.unresolved)} mã cần xác minh.`;
  function render() {
    const box = el('results');
    box.replaceChildren();
    const input = el('codes').value.trim();
    if (!input) { box.textContent = 'Nhập ít nhất một mã để tra.'; return; }
    for (const token of input.split(/\s+/)) {
      const code = /^[a-z]+$/i.test(token) ? token.toLowerCase() : '';
      const card = document.createElement('span');
      card.className = 'token';
      const row = inspect(code);
      card.dataset.source = row?.phone ? (row.reading_status === 'sea_rule' ? 'rule' : 'dictionary') : 'unknown';
      const fields = [['small', row ? token + ' · ' + row.cqn : token], ['b', row?.phone ?? '—'],
        ['i', row ? labels[row.reading_status] : 'Ngoài tập mã']];
      if (row && row.codec_status !== 'exact') {
        fields.push(['small', 'Mã hóa lại → ' + row.reencoded + ' · ' + row.codec_status]);
      }
      if (row?.checked_tone_conflict) {
        fields.push(['small', 'Xung đột thanh–âm cuối: chính tả thông thường cần sắc hoặc nặng. Không tự sửa.']);
      }
      if (row && !row.phone && row.review_peers.length) {
        fields.push(['small', 'Mã cùng họ để thẩm định (không phải thay thế): ' +
          row.review_peers.map(p => p.code + ' · ' + p.cqn + ' [' + p.reading_status + ']').join('; ')]);
      }
      const repair = recovery(code);
      if (repair?.repair_options.length) fields.push(['small', 'Phương án đổi thanh (cần xác nhận, không phải cách đọc gốc): ' + repair.repair_options.map(p=>p.cqn+' ['+p.code+']').join('; ')]);
      for (const [tag, value] of fields) {
        const node = document.createElement(tag);
        node.textContent = value;
        card.append(node);
      }
      box.append(card);
    }
  }
  el('codes').oninput = render;
  render();
} catch {
  el('results').textContent = el('targets').textContent = el('coverage').textContent = 'Chưa tải được dữ liệu. Hãy tải lại trang.';
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click',async()=>{
    const status=el('copy-status');
    try {await navigator.clipboard.writeText(el(button.dataset.copy).textContent);status.textContent='Đã sao chép.';}
    catch {status.textContent='Không thể sao chép tự động; hãy chọn và sao chép văn bản.';}
  });
}
