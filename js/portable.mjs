import { readFileSync } from 'node:fs';
export class Portable {
 constructor(path) {
  const lines=readFileSync(path,'utf8').split('\n');
  if(lines.shift()!=='B27-PORTABLE-1'||lines.pop()!=='')throw Error('Invalid portable snapshot');
  this.rows=new Map(lines.map(l=>{const [k,...v]=l.split('\t');return [k,v];}));
 }
 lookup(key,column){return this.rows.get(key)?.[column]??null;}
 code(code){return typeof code==='string'&&/^[A-Za-z]{1,6}$/.test(code)&&! /[^A-Za-z]/.test(code)?'c:'+code.toLowerCase():'';}
 inspect(code){return this.lookup(this.code(code),0);}
 inspectLinguistics(code){return this.lookup(this.code(code),1);}
 resolvePhone(code,profile='SEA',allowInferred=false){
  if(profile!=='SEA'&&profile!=='vi_N')throw RangeError('Unsupported profile');
  return this.lookup(this.code(code),profile==='vi_N'?4:allowInferred?3:2)??'{"phone":null,"reason":"unknown_code"}';
 }
 encodeDefault(word){return this.lookup('w:'+word,0);}
}
