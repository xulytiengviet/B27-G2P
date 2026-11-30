"""Preserve exact spelling and separate pronunciation candidates from repairs."""
import csv, json, hashlib, unicodedata, re
from pathlib import Path
from collections import Counter, defaultdict
from functools import lru_cache
from importlib.metadata import version
from g2p_hamster.core.vi_syllable import parse, ParseError
from g2p_hamster.core.profiles import transform_vi, check_conformance, load_vocab178
from g2p_hamster.core import inventory
A=Path("build/audit")
def read_tsv(p):
    with open(p,encoding="utf-8",newline="") as f: return list(csv.DictReader(f,delimiter="\t"))
def dump_tsv(p,rows):
    with open(p,"w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter="\t",lineterminator="\n"); w.writeheader();w.writerows(rows)
marks="\u0300\u0301\u0309\u0303\u0323"
tone_names={"":"TONE_NGANG","\u0300":"TONE_HUYEN","\u0301":"TONE_SAC","\u0309":"TONE_HOI","\u0303":"TONE_NGA","\u0323":"TONE_NANG"}
def family(word):return unicodedata.normalize("NFC","".join(c for c in unicodedata.normalize("NFD",word) if c not in marks))
def tone(word):
    m=[c for c in unicodedata.normalize("NFD",word) if c in marks]
    return tone_names.get(m[0] if len(m)==1 else "" if not m else None)
def checked(word):return family(word).endswith(("p","t","c","ch","k"))
by_id={r["id"]:r for r in inventory.load()}
chars,_=load_vocab178()
@lru_cache(maxsize=None)
def hamster(word):
    try: record=parse(word)
    except ParseError: return None
    if record.source_graphemes!=word or record.tone!=tone(word):return None
    if checked(word) and record.tone not in ("TONE_SAC","TONE_NANG"):return None
    result=transform_vi(record,by_id)
    if result.errors or not result.text or re.search(r"\s",result.text) or check_conformance(result.text,chars):return None
    return {"profile":"kokoro178/0.2","phone":result.text,"kind":"rule_candidate",
      "master":{"onset":record.onset,"glide":record.glide,"nucleus":record.nucleus,"coda":record.coda,
      "tone":record.tone,"tone_state":record.tone_state,"flags":sorted(record.flags)},
      "loss":sorted(result.loss)}
for word in ("ma","mà","má","mả","mã","mạ","mát","mạt"):
    assert hamster(word),word
for word in ("mat","màt","mảt","mãt","yềp"):
    assert hamster(word) is None,word
reg=read_tsv("data/registry-v1.tsv")
prior=read_tsv(A/"coverage-all.tsv")
local={r["code"]:r for r in (json.loads(l) for l in (A/"experimental-local.jsonl").read_text(encoding="utf-8").splitlines())}
assert len(reg)==len(prior)==19440 and len({r["code"] for r in reg})==19440
assert all(r["code"]==s["code"] and r["cqn"]==s["cqn"] for r,s in zip(reg,prior))
assert set(local)=={r["code"] for r in prior if r["category"]=="experimental"}
direct={}; new={}; groups=defaultdict(list)
for r,s in zip(reg,prior):
    code,w=r["code"],r["cqn"]
    if s["category"] in ("existing","experimental"):direct[code]=s["category"]
    if r["reading_status"]=="review_word":
        h=hamster(w)
        if h:
            new[code]=h
            if code not in direct: direct[code]="hamster_experimental"
    if code in direct and (not checked(w) or tone(w) in ("TONE_SAC","TONE_NANG")):
        groups[family(w)].append(r)
out=[]; detail=[]; counts=Counter(); repair_existing=0; repair_extended=0
for r,s in zip(reg,prior):
    code,w=r["code"],r["cqn"]
    options=[]
    if code in direct: status=direct[code]; reason="exact_spelling_reading"
    elif r["reading_status"]=="review_tone":
        options=[p for p in groups[family(w)] if p["code"]!=code and tone(p["cqn"]) in ("TONE_SAC","TONE_NANG")]
        status="repair_options" if options else "special"
        reason="checked_tone_conflict"
        if options:
            repair_extended+=1
            if any(p["phone"] for p in options):repair_existing+=1
    else:status="special";reason="no_accepted_single_syllable"
    counts[status]+=1
    # Only IDs, spellings and status are published, never new upstream phone strings.
    out.append({"code":code,"cqn":w,"codec_status":r["codec_status"],"status":status,"reason":reason,
      "hamster_rule_candidate":str(code in new).lower(),"repair_codes":",".join(p["code"] for p in options),
      "repair_spellings":",".join(sorted({p["cqn"] for p in options})),
      "requires_confirmation":str(bool(options)).lower()})
    if code in new or options:
        detail.append({"code":code,"cqn":w,"hamster":new.get(code),"repair_options":[
            {"code":p["code"],"cqn":p["cqn"],"status":direct[p["code"]],
             "original_registry_phone":p["phone"] or None,"experimental":local.get(p["code"]),
             "hamster":new.get(p["code"])} for p in options],
             "automatic_replacement":None})
assert sum(counts.values())==19440
assert counts["existing"]==16881 and repair_existing==1444
assert len(direct)==counts["existing"]+counts["experimental"]+counts["hamster_experimental"]
assert not any(r["status"] in ("existing","experimental","hamster_experimental") and r["reason"]=="checked_tone_conflict" for r in out)
dump_tsv(A/"advanced-all.tsv",out)
dump_tsv(A/"advanced-special.tsv",[r for r in out if r["status"] in ("repair_options","special")])
(A/"advanced-local.jsonl").write_text("".join(json.dumps(r,ensure_ascii=False)+"\n" for r in detail),encoding="utf-8")
report={"structural":19440,"status_counts":dict(counts),"hamster_version":version("g2p-hamster"),
        "hamster_accepted_review_word":len(new),"hamster_unique_additions":counts["hamster_experimental"],
        "direct_readings":len(direct),"repair_options_existing":repair_existing,"repair_options_extended":repair_extended,
        "assisted_codes":len(direct)+repair_extended,"reading_coverage_experimental":len(direct)/19440,
        "assisted_recovery_coverage":(len(direct)+repair_extended)/19440,
        "accounted_coverage":1,"remaining_without_direct_or_repair":counts["special"],
        "registry_sha256":hashlib.sha256(Path("data/registry-v1.tsv").read_bytes()).hexdigest(),
        "human_review":False,"per":None,"automatic_replacement":False}
(A/"advanced-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(report,ensure_ascii=False))
