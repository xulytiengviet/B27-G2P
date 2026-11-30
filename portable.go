package b27

import (
 "os"
 "strings"
 "fmt"
)

type Portable struct { rows map[string][]string }

func OpenPortable(path string) (*Portable,error) {
 raw,err:=os.ReadFile(path); if err!=nil{return nil,err}
 lines:=strings.Split(string(raw),"\n")
 if len(lines)<2||lines[0]!="B27-PORTABLE-1"||lines[len(lines)-1]!="" {return nil,fmt.Errorf("invalid portable snapshot")}
 p:=&Portable{rows:make(map[string][]string)}
 for _,line:=range lines[1:len(lines)-1]{
  fields:=strings.Split(line,"\t")
  if len(fields)<2{return nil,fmt.Errorf("invalid portable row")}
  p.rows[fields[0]]=fields[1:]
 }
 return p,nil
}
func (p *Portable) get(key string,i int)(string,bool){r:=p.rows[key];if i>=len(r){return "",false};return r[i],true}
func portableCode(code string)string{
 if len(code)<1||len(code)>6{return ""}
 for i:=0;i<len(code);i++{b:=code[i];if !(b>='A'&&b<='Z'||b>='a'&&b<='z'){return ""}}
 return "c:"+strings.ToLower(code)
}
func(p *Portable) Inspect(code string)(string,bool){return p.get(portableCode(code),0)}
func(p *Portable) InspectLinguistics(code string)(string,bool){return p.get(portableCode(code),1)}
func(p *Portable) EncodeDefault(word string)(string,bool){return p.get("w:"+word,0)}
func(p *Portable) ResolvePhone(code,profile string,allow bool)(string,error){
 i:=2
 if profile=="vi_N"{i=4}else if profile!="SEA"{return "",fmt.Errorf("unsupported profile")}else if allow{i=3}
 if v,ok:=p.get(portableCode(code),i);ok{return v,nil}
 return "{\"phone\":null,\"reason\":\"unknown_code\"}",nil
}
