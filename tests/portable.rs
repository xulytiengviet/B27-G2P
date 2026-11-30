use b27_g2p::Portable;
#[test]
fn portable_conformance(){
 let path="build/portable-v1.tsv";
 if !std::path::Path::new(path).exists(){return;}
 let p=Portable::open(path).unwrap();
 for line in std::fs::read_to_string(path).unwrap().lines().skip(1){
  let v:Vec<_>=line.split('\t').collect();let k=&v[0][2..];
  if v[0].starts_with("c:"){
   assert_eq!([p.inspect(&k.to_ascii_uppercase()).unwrap(),p.inspect_linguistics(k).unwrap(),p.resolve_phone(k,"SEA",false).unwrap(),p.resolve_phone(k,"SEA",true).unwrap(),p.resolve_phone(k,"vi_N",false).unwrap()],v[1..]);
  }else{assert_eq!(p.encode_default(k),Some(v[1]));}
 }
 assert_eq!(p.inspect("xyzxyz"),None);
}
