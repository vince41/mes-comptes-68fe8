(function(){
'use strict';
// V0.5.43 - Identité d'échéance indépendante du montant.
const api=(function factory(){
  const str=v=>String(v??'').trim();
  const norm=v=>str(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
  const month=t=>str(t?.month||t?.debitMonth||t?.date).slice(0,7);
  const index=t=>Number(t?.installmentIndex||t?.seriesIndex)||Number((str(t?.note).match(/\b(\d+)\s*(?:\/|sur|sr)\s*\d+/i)||[])[1])||0;
  const total=t=>Number(t?.installmentCount||t?.seriesCount)||Number((str(t?.note).match(/\b\d+\s*(?:\/|sur|sr)\s*(\d+)/i)||[])[1])||0;
  const credit=t=>str(t?.creditId)||((str(t?.id).match(/^auto-credit-(.+)-\d{4}-\d{2}$/)||[])[1]||'');
  const group=t=>t?.installmentGroup?'installment:'+t.installmentGroup:t?.seriesId?'series:'+t.seriesId:'';
  const base=t=>{const r=(str(t?.id).match(/^auto-base-\d{4}-\d{2}-(.+)-(?:expense|income)$/)||[])[1];return /^\d+$/.test(r||'')&&Number(r)>0?r:'';};
  const sourceRow=t=>base(t)||(Number(t?.sourceRow)>0?str(t.sourceRow):'');
  const creditLike=t=>!!(credit(t)||t?.creditProjection||/^credits?$/.test(norm(t?.category)));
  const generated=t=>!!(t?.projected||credit(t)||str(t?.id).startsWith('auto-base-')||/^prevision (?:automatique|enregistree)$/.test(norm(t?.source)));
  const paid=t=>Number(t?.debitedAmount||0)>0||!!t?.bankParts?.some?.(p=>p?.passed)||t?.type==='income'&&t?.incomeStatus==='received';
  const owner=t=>t?.paymentMethod==='direct_debit'?'Compte':str(t?.cardOwner||t?.owner);
  function same(a,b){
    if(!a||!b||a.type!==b.type||!month(a)||month(a)!==month(b))return false;
    const ca=credit(a),cb=credit(b),ga=group(a),gb=group(b),ia=index(a),ib=index(b);
    if((a.cardBatchGroup||b.cardBatchGroup)&&(a.cardBatchGroup!==b.cardBatchGroup||Number(a.cardBatchIndex)!==Number(b.cardBatchIndex)))return false;
    const id=str(a.id);
    // Materialisation conserve l'ID. Les anciennes projections de carburant
    // sans sourceRow peuvent partager un ID générique.
    if(id&&id===str(b.id)&&(!id.startsWith('auto-base-')||base(a)||norm(a.label)===norm(b.label)))return true;
    if(ca&&cb&&ca!==cb||ga&&gb&&ga!==gb)return false;
    if(ca&&cb&&ca===cb)return !ia||!ib||ia===ib;
    if(ga&&gb&&ga===gb)return ia===ib;
    const ra=sourceRow(a),rb=sourceRow(b);
    if(ra&&rb&&ra===rb&&norm(a.label)===norm(b.label))return true;
    // Rapprochement prudent des anciens crédits sans identifiant de série.
    if((generated(a)||generated(b))&&creditLike(a)&&creditLike(b)&&norm(a.label)&&norm(a.label)===norm(b.label)&&ia>0&&ia===ib&&(!total(a)||!total(b)||total(a)===total(b)))return true;
    if((generated(a)||generated(b))&&(a.recurring||b.recurring)&&!ga&&!gb&&!ca&&!cb&&ia>0&&ia===ib&&total(a)>0&&total(a)===total(b)&&norm(a.label)&&norm(a.label)===norm(b.label)&&owner(a)===owner(b)&&str(a.paymentMethod)===str(b.paymentMethod))return true;
    return false;
  }
  function cleanRows(rows){
    if(!Array.isArray(rows))return [];
    const buckets=new Map(),keep=[];
    for(const t of rows){
      const k=month(t)+'|'+str(t?.type),bucket=buckets.get(k)||[];
      let dropped=false;
      for(const entry of bucket){
        if(!same(entry.row,t))continue;
        const old=entry.row,sameId=!!str(old.id)&&str(old.id)===str(t.id);
        const explicit=!!(credit(old)&&credit(old)===credit(t)||group(old)&&group(old)===group(t));
        // Deux débits avec IDs distincts : conserver les deux.
        if(!sameId&&paid(old)&&paid(t))continue;
        if(!sameId&&!explicit&&!generated(old)&&!generated(t))continue;
        if(!sameId&&paid(old)!==paid(t)&&!explicit&&!generated(paid(old)?t:old))continue;
        if(paid(t)&&!paid(old)||paid(t)===paid(old)&&(old.projected&&!t.projected||!!old.projected===!!t.projected&&(sameId||str(t.id)<str(old.id))))entry.row=t;
        dropped=true;break;
      }
      if(!dropped){const entry={row:t};bucket.push(entry);buckets.set(k,bucket);keep.push(entry);}
    }
    return keep.map(e=>e.row);
  }
  function filterProjections(projections,stored){
    const real=(stored||[]).filter(t=>!t?.projected),out=[];
    for(const p of projections||[]){if(!real.some(t=>same(p,t))&&!out.some(t=>same(p,t)))out.push(p);}
    return out;
  }
  return {same,cleanRows,filterProjections,paid,index,total};
})();
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
const oldProjected=projectedTransactions;
projectedTransactions=function(m){return api.filterProjections(oldProjected(m),(state.transactions||[]).filter(t=>t.month===m));};
function repairState(){
  const before=state.transactions||[],after=api.cleanRows(before);
  if(after.length===before.length)return false;
  try{const backup='mes-comptes-backup-before-occurrence-repair-v0543';if(!localStorage.getItem(backup))localStorage.setItem(backup,JSON.stringify({at:new Date().toISOString(),state}));}catch(e){}
  state.transactions=after;
  try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}
  return true;
}
window.MesComptesOccurrences={...api,repairState};
const oldSave=save;
save=function(){repairState();return oldSave.apply(this,arguments);};
const oldRender=render;
render=function(){repairState();return oldRender.apply(this,arguments);};
repairState();
})();
