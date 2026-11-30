"""Independent reference overlap and labelled eSpeak candidates; never promote automatically."""
import argparse, csv, hashlib, json, re, subprocess, unicodedata
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("--mfa",type=Path,required=True)
p.add_argument("--out",type=Path,default=Path("build/audit"))
p.add_argument("--espeak",default="espeak")
args=p.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
raw=args.mfa.read_bytes()
expected_mfa_sha="2cc49f7108054fa57c54319110a68d0f8c2f828d3e8e83ea56bcb2b958963778"
if hashlib.sha256(raw).hexdigest()!=expected_mfa_sha:
    raise ValueError("MFA reference changed from first observed audit digest")
lex={}
for line in raw.decode("utf-8-sig").splitlines():
    parts=line.split("\t")
    if len(parts)<2: continue
    word=unicodedata.normalize("NFC",parts[0].strip())
    phone=parts[-1].strip()
    if word and phone: lex.setdefault(word,set()).add(phone)
if len(lex)<1000: raise ValueError("Unexpected MFA dictionary format/size")
with open("data/registry-v1.tsv",encoding="utf-8",newline="") as stream:
    rows=list(csv.DictReader(stream,delimiter="\t"))
assert len(rows)==19440
version=subprocess.check_output([args.espeak,"--version"],text=True).strip()
voices={"vi":"ESPEAK_VI","vi-hue":"ESPEAK_VI_HUE","vi-sgn":"ESPEAK_VI_SGN"}
tone_map={"\u0300":"2","\u0301":"ɜ","\u0309":"4","\u0303":"5","\u0323":"6"}
def output(word,voice):
    return subprocess.check_output([args.espeak,"-q","-v",voice,"--ipa=3",word],encoding="utf-8").strip()
def tone_of(word):
    marks=[tone_map[ch] for ch in unicodedata.normalize("NFD",word) if ch in tone_map]
    return marks[0] if len(marks)==1 else "7" if not marks else None
def accepted(word,phone):
    # eSpeak 1.48.15 uses ɜ for sắc and secondary stress for huyền.
    expected=tone_of(word)
    return (bool(phone) and not re.search(r"\s|[()<>]",phone)
            and len(re.findall(r"[ˈˌ]",phone))==1
            and re.findall(r"[1-7ɜ]",phone)==[expected])
calibration={}
for voice in voices:
    calibration[voice]={word:output(word,voice) for word in ("ma","mà","má","mả","mã","mạ","mát","mạt")}
    if not all(accepted(word,phone) for word,phone in calibration[voice].items()):
        raise ValueError("eSpeak voice/tone convention changed: "+voice)
reference=[]; candidates=[]
for r in rows:
    word=r["cqn"]
    if word in lex:
        reference.append([r["code"],word,r["reading_status"]," | ".join(sorted(lex[word]))])
    # Test only unresolved lexical rows. Never synthesize invalid checked-tone rows.
    if r["reading_status"]!="review_word": continue
    for voice,profile in voices.items():
        phone=output(word,voice)
        if not accepted(word,phone):
            continue
        candidates.append([r["code"],word,profile,phone,"machine_candidate",str(word in lex).lower()])
def write(name,header,items):
    with (args.out/name).open("w",encoding="utf-8",newline="") as s:
        w=csv.writer(s,delimiter="\t",lineterminator="\n");w.writerow(header);w.writerows(items)
write("mfa-overlap.tsv",["code","cqn","reading_status","mfa_phones"],reference)
write("espeak-candidates.tsv",["code","cqn","profile","phone","status","mfa_lexical_overlap"],candidates)
existing=sum(bool(r["phone"]) for r in rows)
mfa_missing={r[0] for r in reference if r[2]=="review_word"}
espeak_codes={r[0] for r in candidates}
report={"structural":len(rows),"existing":existing,"mfa_source":"MontrealCorpusTools/mfa-models dictionary-vietnamese_mfa-v3.0.0","mfa_sha256":hashlib.sha256(raw).hexdigest(),"mfa_entries":len(lex),"mfa_overlap_codes":len(reference),"mfa_unresolved_lexical_codes":len(mfa_missing),"espeak_version":version,"espeak_machine_candidates":len(espeak_codes),"espeak_profile_counts":{profile:len({r[0] for r in candidates if r[2]==profile}) for profile in voices.values()},"espeak_calibration":calibration,"candidate_union":len(mfa_missing|espeak_codes),"experimental_coverage":(existing+len(mfa_missing|espeak_codes))/len(rows),"target_minimum":17497,"target_experimental_met":existing+len(mfa_missing|espeak_codes)>=17497,"approved_coverage":existing/len(rows),"per":None,"human_validation":"not_performed","source_independence":"not_verified_for_all_training_material"}
(args.out/"report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
print(json.dumps(report,ensure_ascii=False))
