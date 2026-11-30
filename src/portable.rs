use std::{collections::BTreeMap, fs, io, path::Path};

pub struct Portable { rows: BTreeMap<String,Vec<String>> }
impl Portable {
    pub fn open(path: impl AsRef<Path>) -> io::Result<Self> {
        let raw=fs::read_to_string(path)?;
        let mut lines=raw.lines();
        if lines.next()!=Some("B27-PORTABLE-1") || !raw.ends_with('\n') {
            return Err(io::Error::new(io::ErrorKind::InvalidData,"invalid portable snapshot"));
        }
        let mut rows=BTreeMap::new();
        for line in lines {
            let mut parts=line.split('\t');
            let key=parts.next().unwrap_or("").to_owned();
            let values:Vec<String>=parts.map(str::to_owned).collect();
            if values.is_empty() {return Err(io::Error::new(io::ErrorKind::InvalidData,"invalid portable row"));}
            rows.insert(key,values);
        }
        Ok(Self{rows})
    }
    fn get(&self,key:&str,i:usize)->Option<&str>{self.rows.get(key)?.get(i).map(String::as_str)}
    fn key(code:&str)->String{
        if code.is_empty()||code.len()>6||!code.bytes().all(|b|b.is_ascii_alphabetic()){return String::new();}
        format!("c:{}",code.to_ascii_lowercase())
    }
    pub fn inspect(&self,code:&str)->Option<&str>{self.get(&Self::key(code),0)}
    pub fn inspect_linguistics(&self,code:&str)->Option<&str>{self.get(&Self::key(code),1)}
    pub fn encode_default(&self,word:&str)->Option<&str>{self.get(&format!("w:{word}"),0)}
    pub fn resolve_phone(&self,code:&str,profile:&str,allow:bool)->Result<&str,&'static str>{
        let i=match profile{"SEA"=>if allow{3}else{2},"vi_N"=>4,_=>return Err("unsupported profile")};
        Ok(self.get(&Self::key(code),i).unwrap_or("{\"phone\":null,\"reason\":\"unknown_code\"}"))
    }
}
