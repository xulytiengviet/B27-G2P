// Public browser entry; no converter or phoneme data embedded.
export const VERSION = '1.0.0';
export const REGISTRY_SHA256 = 'ef9b4539bcb4a669a5a7c530757f45d6adc064b15ac659761e99aa4f737f1ae4';
export const REGISTRY_URL = 'https://xulytiengviet.github.io/B27-G2P/data/registry-v1.tsv';
const SIZE = 776269;
export async function createB27(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) :
    input instanceof Uint8Array ? new Uint8Array(input) :
    input instanceof ArrayBuffer ? new Uint8Array(input.slice(0)) : null;
  if (!bytes || bytes.byteLength !== SIZE) throw Error('Invalid registry byte length');
  if (!globalThis.crypto?.subtle) throw Error('Web Crypto required (HTTPS or localhost)');
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), x=>x.toString(16).padStart(2,'0')).join('');
  if (hash !== REGISTRY_SHA256) throw Error('Registry SHA-256 mismatch');
  const tsv = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const inspect = makeInspector(tsv);
  let linguistic, recovery, canonical;
  const inspectLinguistics = code => (linguistic ??= makeLinguisticInspector(tsv))(code);
  const inspectRecovery = code => (recovery ??= makeRecoveryInspector(tsv))(code);
  const encodeDefault = word => (canonical ??= makeCanonicalEncoder(tsv))(word);
  return Object.freeze({version:VERSION, registrySHA256:hash, inspect, inspectLinguistics, inspectRecovery, encodeDefault,
    phoneme(code) { const r=inspect(code); return r?.reading_status.startsWith('sea_') ? r.phone : null; },
    resolvePhone(code,options) { return selectReading(inspectLinguistics(code),options); }});
}
export async function loadB27({registryURL=REGISTRY_URL,signal}={}) {
  const response=await fetch(registryURL,{signal,credentials:'omit'});
  if(!response.ok) throw Error('Registry HTTP '+response.status);
  // Bound decoded response size while streaming; never accept a partial table.
  if(!response.body) throw Error('Registry response missing body');
  const reader=response.body.getReader(), bytes=new Uint8Array(SIZE);
  let offset=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done)break;
      if(offset+value.byteLength>SIZE) throw Error('Registry too large');
      bytes.set(value,offset);offset+=value.byteLength;
    }
    if(offset!==SIZE) throw Error('Incomplete registry');
  } catch(e) { await reader.cancel().catch(()=>{});throw e; }
  finally {reader.releaseLock();}
  return createB27(bytes);
}
