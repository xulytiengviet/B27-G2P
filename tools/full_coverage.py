"""Exhaustive coverage accounting. No promotion of experimental pronunciation."""
import csv, json, hashlib, re, subprocess, unicodedata, sys
from pathlib import Path
from collections import Counter
B=Path("build"); A=B/"audit"
def rows(p):
    with p.open(encoding="utf-8",newline="") as f: return list(csv.DictReader(f,delimiter="\t"))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def nfc(s): return unicodedata.normalize("NFC",s)
registry=rows(Path("data/registry-v1.tsv"))
assert len(registry)==19440 and len({r["code"] for r in registry})==19440
by_code={r["code"]:r for r in registry}
old=json.loads((A/"report.json").read_text())
assert old["structural"]==19440
refs={}
meta={}
observed={
 "mfa_hanoi":"e91bb0f9142b366f7c5e1e9edb4fc676deded625c691656fe2c7bd8ca1326c75",
 "mfa_hcm":"6a0d3b583129f25633a0dc4d2096bf94725a16187e5174143f5b32f37e043636",
 "vi_N":"610dfc59d4e7cf3fffeedf0f00cc4dd263a49d6a5eb0c297740be14dbf936a58",
 "vi_C":"82ec688b680cf7f740c2695224b1e1ea6e2f96c1b3620bddffd5a05a764bcdde",
 "vi_S":"1e3b4108e1e748c94965fb567cf6e81602f94056387c1bc7052f8b9acb966dc2",
 "uts":"7b2ccb5474d312a0ed18d0b90f5d9f79ca61a57876ecd6879f33a193e34e1b71"}

for name in ("mfa_hanoi","mfa_hcm","vi_N","vi_C","vi_S"):
    path=B/(name+".txt")
    if digest(path)!=observed[name]: raise ValueError("reference digest changed: "+name)
    entries={}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        fields=line.split("\t")
        if len(fields)>=2:
            word=nfc(fields[0].strip()); phone=fields[-1].strip()
            if word and phone: entries.setdefault(word,set()).add(phone)
    if len(entries)<1000: raise ValueError("unexpected reference format: "+name)
    refs[name]=entries
    meta[name]={"sha256":digest(path),"entries":len(entries),"matched_codes":sum(r["cqn"] in entries for r in registry)}
uts=B/"uts.jsonl"
if digest(uts)!=observed["uts"]: raise ValueError("UTS digest changed")
samples=[json.loads(l) for l in uts.read_text(encoding="utf-8").splitlines()]
assert len(samples)==50
uts_words={nfc(w.lower()) for s in samples for w in s["word"].split()}
meta["uts"]={"sha256":digest(uts),"samples":len(samples),"matched_codes":sum(r["cqn"] in uts_words for r in registry)}
# Preserve engine output exactly; calibrate SEA/Bila tone signature from known contrasts.
gold=["ma","mà","má","mả","mã","mạ","mát","mạt"]
lexical=[r for r in registry if r["reading_status"]=="review_word"]
words=sorted(set(gold+[r["cqn"] for r in lexical]))
(B/"probe-words.json").write_text(json.dumps(words,ensure_ascii=False),encoding="utf-8")
subprocess.run(["node","tools/bila_probe.mjs",str(B/"probe-words.json"),str(B/"bila-probe.json")],check=True)
bila=json.loads((B/"bila-probe.json").read_text(encoding="utf-8"))
def tone(w):
    m=[c for c in unicodedata.normalize("NFD",w) if c in "\u0300\u0301\u0303\u0309\u0323"]
    return m[0] if len(m)==1 else "" if not m else None
def signature(p):
    # SEA Vietnamese uses stress and tone symbols; no multi-token, language switches or punctuation.
    if not isinstance(p,str) or not p or re.search(r"\s|[<>()]",p) or len(re.findall(r"[ˈˌ]",p))!=1: return None
    m=re.findall(r"[1-7ɜ]",p)
    return m[0] if len(m)==1 else 'unmarked' if not m and 'ˈ' in p else None
cal={tone(w):signature(bila[w]) for w in gold[:6]}
cal_ok=len(set(cal.values()))==6 and None not in cal.values() and all(signature(bila[w])==cal[tone(w)] for w in gold[6:])
if not cal_ok: raise ValueError("Bila tone calibration failed")
meta["bila"]={"revision":"1de2886ca46782ec6a5c9f29d0a2a4a6ed5479e6","sea_version":"0.10.0","calibration":{w:bila[w] for w in gold},"tone_gate":cal_ok,"related_to_sea":True}
es={}
for r in rows(A/"espeak-candidates.tsv"):
    code=r["code"]
    assert code in by_code and by_code[code]["reading_status"]=="review_word" and r["cqn"]==by_code[code]["cqn"]
    es.setdefault(code,[]).append({"profile":r["profile"],"phone":r["phone"],"kind":"machine_candidate"})
assert len(es)==old["espeak_machine_candidates"]
status=[]; experimental=[]; counts=Counter(); added=Counter(); overlaps=Counter()
for r in registry:
    code,w=r["code"],r["cqn"]; state=r["reading_status"]
    matched=[name for name,d in refs.items() if w in d]
    if w in uts_words: matched.append("UTS2025_word")
    opts=[]
    if r["phone"]:
        category="existing"; reason="registry_reading"
    elif state=="review_tone":
        category="special"; reason="checked_tone_conflict"
    else:
        opts.extend(es.get(code,[]))
        # A lexical lookup is evidence of a word, not independent verification of phone quality.
        for name in matched:
            if name in refs:
                for phone in sorted(refs[name][w]):
                    opts.append({"profile":name,"phone":phone,"kind":"reference_candidate"})
        p=bila[w]
        if cal_ok and signature(p)==cal.get(tone(w)) and signature(p) is not None:
            opts.append({"profile":"BILA_SEA_0.10.0","phone":p,"kind":"machine_candidate"})
        if opts:
            category="experimental"; reason="candidate_not_reviewed"
        else:
            category="special"; reason="no_accepted_single_syllable"
    counts[category]+=1
    if category=="experimental":
        for profile in {x["profile"] for x in opts}: added[profile]+=1
        experimental.append({"code":code,"cqn":w,"readings":opts})
    for name in matched: overlaps[name]+=1
    status.append({"code":code,"cqn":w,"codec_status":r["codec_status"],"category":category,"reason":reason,
        "reference_matches":",".join(matched),"candidate_profiles":",".join(sorted({x["profile"] for x in opts}))})
assert sum(counts.values())==19440 and counts["existing"]==16881
assert len(experimental)==counts["experimental"]
assert counts["special"]>=1710
def save_tsv(path,items,keys):
    with path.open("w",encoding="utf-8",newline="") as f:
        writer=csv.DictWriter(f,fieldnames=keys,delimiter="\t",lineterminator="\n")
        writer.writeheader();writer.writerows(items)
keys=list(status[0])
save_tsv(A/"coverage-all.tsv",status,keys)
save_tsv(A/"special.tsv",[r for r in status if r["category"]=="special"],keys)
# Only local research output; don't upload new phone tables until their rights are reviewed.
(A/"experimental-local.jsonl").write_text("".join(json.dumps(r,ensure_ascii=False)+"\n" for r in experimental),encoding="utf-8")
report={"structural":19440,"existing":counts["existing"],"experimental_additional":counts["experimental"],"special":counts["special"],
        "special_checked_tone":sum(r["reason"]=="checked_tone_conflict" for r in status),
        "special_no_accepted_reading":sum(r["reason"]=="no_accepted_single_syllable" for r in status),
        "reading_coverage_experimental":(counts["existing"]+counts["experimental"])/19440,
        "existing_coverage":counts["existing"]/19440,"accounted_coverage":1.0,
        "profiles_added":dict(added),"source_matches":dict(overlaps),"sources":meta,
        "registry_sha256":digest(Path("data/registry-v1.tsv")),"human_review":False,"per":None}
(A/"full-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(report,ensure_ascii=False))
