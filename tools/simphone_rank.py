"""Optional review tool: rank *explicitly supplied* valid repair candidates against a reviewer reference."""
import argparse,json
from g2p_hamster.core.vi_syllable import parse
from simphone import PhoneticIndex
p=argparse.ArgumentParser()
p.add_argument("reference")
p.add_argument("candidates",nargs="+")
a=p.parse_args()
words=sorted(set(a.candidates))
if len(words)>100:raise ValueError("At most 100 candidates")
for word in [a.reference,*words]:parse(word)
idx=PhoneticIndex.build(words,lang="vi",tone_weight=0.5)
hits=idx.search(a.reference,topk=len(words),prefilter=max(len(words),1),sim_min=0)
# Include exact match separately because some index versions omit self.
print(json.dumps({"reference":a.reference,"exact_candidate":a.reference in words,"hits":hits,
 "decision":None,"policy":"ranking_only_no_automatic_replacement"},ensure_ascii=False,default=str))
