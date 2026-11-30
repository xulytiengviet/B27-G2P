import {loadB27} from './b27.mjs';
const el=id=>document.getElementById(id);
try{
 const g=await loadB27({registryURL:new URL('../../data/registry-v1.tsv',import.meta.url)});
 const run=()=>{const c=el('code').value.trim();el('out').textContent=JSON.stringify({reading:g.resolvePhone(c,{profile:el('profile').value,allowInferred:el('inferred').checked}),record:g.inspect(c),recovery:g.inspectRecovery(c)},null,2);};
 el('run').disabled=false;el('run').addEventListener('click',run);run();
}catch(e){el('out').textContent='Không tải được dữ liệu: '+e.message;}
