// Non-destructive review API; never reads a corrected spelling as the original.
import {parseRegistry} from './registry.mjs';
import {spellingFeatures} from './linguistics.mjs';
export function makeRecoveryInspector(tsv) {
  const rows=parseRegistry(tsv), families=new Map();
  for(const row of rows.values()){
    const features=spellingFeatures(row.cqn);
    if(!row.phone || features.checked_tone_conflict || features.tone==='ambiguous')continue;
    const list=families.get(features.family)??[];
    list.push(Object.freeze({code:row.code,cqn:row.cqn,phone:row.phone,
      profile:row.reading_status==='vi_N'?'vi_N':'SEA',reading_status:row.reading_status,
      codec_status:row.codec_status,tone:features.tone}));
    families.set(features.family,list);
  }
  return code=>{
    if(typeof code!=='string'||! /^[a-zA-Z]{1,6}$/.test(code)||/[^a-zA-Z]/.test(code))return null;
    const row=rows.get(code.toLowerCase());if(!row)return null;
    const features=spellingFeatures(row.cqn);
    const candidates=row.reading_status==='review_tone'?
      (families.get(features.family)??[]).filter(x=>x.tone==='sac'||x.tone==='nang'):[];
    return Object.freeze({code:row.code,cqn:row.cqn,original_phone:row.phone,
      status:row.phone?'existing':candidates.length?'special_with_repair_options':'special',
      original_reading_status:row.reading_status,codec_status:row.codec_status,
      repair_options:Object.freeze(candidates),requires_confirmation:candidates.length>0,
      automatic_replacement:null});
  };
}
