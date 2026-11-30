package b27
import("testing";"os";"strings";"path/filepath")
func TestPortable(t *testing.T){
 path:=filepath.Join("build","portable-v1.tsv")
 if _,e:=os.Stat(path);os.IsNotExist(e){t.Skip("generate portable snapshot first")}
 p,e:=OpenPortable(path);if e!=nil{t.Fatal(e)}
 raw,e:=os.ReadFile(path);if e!=nil{t.Fatal(e)}
 for _,l:=range strings.Split(strings.TrimSuffix(string(raw),"\n"),"\n")[1:]{
  v:=strings.Split(l,"\t");k:=v[0][2:]
  if strings.HasPrefix(v[0],"c:"){
   a,_:=p.Inspect(strings.ToUpper(k));b,_:=p.InspectLinguistics(k);c,_:=p.ResolvePhone(k,"SEA",false);d,_:=p.ResolvePhone(k,"SEA",true);f,_:=p.ResolvePhone(k,"vi_N",false)
   for i,x:=range []string{a,b,c,d,f}{if x!=v[i+1]{t.Fatal(k,i)}}
  }else{a,_:=p.EncodeDefault(k);if a!=v[1]{t.Fatal(k)}}
 }
 if _,ok:=p.Inspect("xyzxyz");ok{t.Fatal("unknown")}
}
