import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {createB27,loadB27,REGISTRY_SHA256,VERSION} from '../cdn/v1.0.0/b27.mjs';
import * as nodeSDK from '../js/b27.mjs';
execFileSync(process.execPath,['tools/build-cdn.mjs','--check']);
const bytes=readFileSync('data/registry-v1.tsv');
const g=await createB27(bytes);
assert.equal(g.version,VERSION);assert.equal(g.registrySHA256,REGISTRY_SHA256);
for(const line of bytes.toString('utf8').trimEnd().split('\n').slice(1)){
 const [code,cqn]=line.split('\t');
 for(const method of ['phoneme','inspect','inspectLinguistics','inspectRecovery']){
  assert.deepEqual(g[method](code.toUpperCase()),nodeSDK[method](code),method+' '+code);
 }
 for(const options of [{},{profile:'SEA',allowInferred:true},{profile:'vi_N'}])
  assert.deepEqual(g.resolvePhone(code,options),nodeSDK.resolvePhone(code,options));
 assert.deepEqual(g.encodeDefault(cqn.normalize('NFD')),nodeSDK.encodeDefault(cqn));
}
for(const bad of ['','xyzxyz','ſes','toiy!','toiy\n',null,123]){
 assert.equal(g.inspect(bad),null);assert.equal(g.phoneme(bad),null);assert.equal(g.inspectRecovery(bad),null);
 assert.equal(g.resolvePhone(bad).reason,'unknown_code');
}
assert.equal(g.inspectRecovery('ifd').original_phone,null);
assert.equal(g.inspectRecovery('ifd').automatic_replacement,null);
assert.throws(()=>g.resolvePhone('toiy',{profile:'IPA'}));
const changed=Buffer.from(bytes);changed[100]^=1;
await assert.rejects(createB27(changed),/SHA-256/);
await assert.rejects(createB27(bytes.subarray(1)),/length/);
const server=createServer((req,res)=>{
 if(req.url==='/missing'){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':'text/tab-separated-values'});
 res.end(req.url==='/large'?Buffer.concat([bytes,Buffer.from('x')]):req.url==='/bad'?changed:req.url==='/short'?bytes.subarray(1):bytes);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const root='http://127.0.0.1:'+server.address().port;
try{
 assert.deepEqual((await loadB27({registryURL:root+'/ok'})).inspect('toiy'),g.inspect('toiy'));
 for(const [p,e] of [['missing',/HTTP 404/],['large',/too large/],['bad',/SHA-256/],['short',/Incomplete/]])
  await assert.rejects(loadB27({registryURL:root+'/'+p}),e);
}finally{server.close();}
console.log('CDN v1.0.0: 19,440 codes, six API methods, HTTP and integrity rejection PASS');
