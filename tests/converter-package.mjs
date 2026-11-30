import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=mkdtempSync(join(tmpdir(),'b27-converter-'));
try{
 const out=join(root,'local');
 execFileSync(process.execPath,['tools/package-converter.mjs','tools/vendor/converter.cjs',out]);
 assert.deepEqual(readFileSync(join(out,'converter.cjs')),readFileSync('tools/vendor/converter.cjs'));
 const pkg=JSON.parse(readFileSync(join(out,'package.json'),'utf8'));
 assert.equal(pkg.private,true);assert.equal(pkg.license,'SEE LICENSE IN LICENSE-CONVERTER.txt');
 assert.match(readFileSync(join(out,'LICENSE-CONVERTER.txt'),'utf8'),/LicenseRef-LongNgo-Proprietary/);
 assert.match(readFileSync(join(out,'LICENSE-SDK.txt'),'utf8'),/MIT License/);
 const m=await import(pathToFileURL(join(out,'index.mjs')));
 assert.equal(m.selfTest().ok,true);
 assert.equal(m.fromCvss('Toiy iwy tizb Vidf').cqn,'Tôi yêu tiếng Việt');
 const rights=JSON.parse(readFileSync('rights/converter-rights.json','utf8'));
 assert.equal(rights.status,'proprietary_declared');assert.equal(rights.license,'LicenseRef-LongNgo-Proprietary');assert.equal(rights.independent_title_verified,false);assert.equal(rights.public_release,false);
 assert.equal(rights.sha256,JSON.parse(readFileSync(join(out,'audit.json'),'utf8')).sha256);
 const bad=join(root,'bad.cjs');writeFileSync(bad,'module.exports={}');
 assert.throws(()=>execFileSync(process.execPath,['tools/package-converter.mjs',bad,join(root,'bad')],{stdio:'pipe'}));
 assert.throws(()=>execFileSync(process.execPath,['tools/package-converter.mjs','tools/vendor/converter.cjs',out],{stdio:'pipe'}));
 console.log('Local converter packaging, byte identity, ESM, rights sentinel, fail-closed tests PASS');
}finally{rmSync(root,{recursive:true,force:true});}
