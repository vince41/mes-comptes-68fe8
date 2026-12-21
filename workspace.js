(function(){
'use strict';
const VERSION='0.5.69', PREF='mes-comptes-express-preferences-v1', ROW=58;
const el=id=>document.getElementById(id);
const make=(tag,attrs={},txt='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(txt)n.textContent=txt;return n};
function pageConfirm(message){return new Promise(resolve=>{let d=document.getElementById('mcPageConfirm');if(!d){d=make('dialog',{id:'mcPageConfirm'});d.innerHTML='<form method="dialog" class="mc-form"><strong id="mcConfirmText"></strong><div class="mc-actions"><button value="cancel" class="mc-btn">Annuler</button><button value="ok" class="mc-btn primary">Confirmer</button></div></form>';document.body.append(d)}el('mcConfirmText').textContent=message;d.returnValue='cancel';d.onclose=()=>resolve(d.returnValue==='ok');d.showModal()})}
document.querySelectorAll('style').forEach(node=>{const txt=node.textContent||'';if(txt.includes('#mcList')||txt.includes('.mc-row')||txt.includes('bankRecStyle')||txt.includes('LIST_TOP_OFFSET'))node.remove()});const oldPanel=document.getElementById('mcList');if(oldPanel)oldPanel.remove();const style=document.createElement('style');style.id='mes-comptes-operations-style-v069';style.textContent=`#mcList{overflow:hidden;margin-top:12px}.mc-tools{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.mc-row{position:relative;left:auto;right:auto;min-height:96px;padding:8px;display:grid;grid-template-columns:24px minmax(0,1fr) auto;grid-template-areas:'check text money' 'check actions actions';gap:5px 7px;align-items:start;border-bottom:1px solid #185579;overflow:visible}.mc-row input[type=checkbox]{grid-area:check;margin-top:4px}.mc-text{grid-area:text;min-width:0;overflow:visible;white-space:normal;overflow-wrap:anywhere}.mc-text b,.mc-text small{display:block;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.25}.mc-text b{font-size:.9rem}.mc-text small{font-size:.7rem;color:#acd0e5}.mc-money{grid-area:money;text-align:right;font-weight:900;white-space:nowrap}.mc-actions-row{grid-area:actions;display:flex;flex-wrap:wrap;gap:5px;min-width:0;width:100%;justify-content:flex-end}.mc-actions-row .mc-btn{font-size:.68rem;padding:5px 6px;white-space:normal;line-height:1.15;min-height:28px;max-width:100%}.mc-actions-row .bank-seen{background:#176b3a!important}.mc-actions-row .bank-not-seen{background:#6b7280!important}@media(max-width:430px){.mc-row{min-height:112px;padding:7px;grid-template-columns:22px minmax(0,1fr) auto}.mc-text b{font-size:.82rem}.mc-text small{font-size:.66rem}.mc-actions-row{justify-content:flex-start}.mc-actions-row .mc-btn{font-size:.6rem;padding:4px 5px}}`;document.head.append(style);const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const num=v=>Number(String(v??'').replace(/\s/g,'').replace(',','.'));
const readPref=()=>{try{return JSON.parse(localStorage.getItem(PREF)||'{}')}catch{return {}}};
let pref=readPref(), keepNext=false;
if(!pref.source){
 const last=[...(state.transactions||[])].filter(t=>t.type==='expense'&&!t.projected).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
 if(last)pref={source:last.paymentMethod==='card_deferred'?((last.cardOwner||last.owner)==='Lili'?'card_lili':'card_vincent'):'account_direct',category:last.category||autoCategory(last)};
}
function writePref(){try{localStorage.setItem(PREF,JSON.stringify(pref))}catch{}}
function monthFor(date,source){const m=date.slice(0,7);if(source==='account_direct')return m;const who=source==='card_lili'?'Lili':'Vincent',cfg=state.settings[who]||{};return addMonths(m,Number(date.slice(8,10))<=Number(cfg.closeDay||25)?1:2)}
function debitDate(m,source){if(source==='account_direct')return '';const who=source==='card_lili'?'Lili':'Vincent',day=Number(state.settings[who]?.debitDay||4),[y,mo]=m.split('-').map(Number);return m+'-'+String(Math.min(day,new Date(y,mo,0).getDate())).padStart(2,'0')}
document.title='Mes Comptes · V'+VERSION;
document.querySelector('.top-brand h1 small').textContent='V'+VERSION;
const fab=make('button',{id:'mcFab',type:'button','aria-label':'Ajouter une dépense'},'+');document.body.append(fab);
const quick=make('dialog',{id:'mcQuick'});
quick.innerHTML=`<form class="mc-form" id="mcQuickForm">
<div class="mc-head"><strong>Nouvelle dépense</strong><button class="mc-btn" type="button" id="mcQuickClose">✕</button></div>
<label>Montant (€)<input id="mcAmount" inputmode="decimal" autocomplete="off" placeholder="0,00" required></label>
<div id="mcMerchants" class="mc-chips"></div>
<label>Commerçant / libellé<input id="mcLabel" autocomplete="off" required></label>
<div id="mcCats" class="mc-chips"></div>
<label>Catégorie<select id="mcCategory"></select></label>
<label>Source<select id="mcSource"><option value="card_vincent">Carte différée Vincent</option><option value="card_lili">Carte différée Lili</option><option value="account_direct">Prélèvement compte</option></select></label>
<div id="mcDates" class="mc-muted"></div>
<details><summary>Plus d’options</summary><label>Date de l’achat<input id="mcDate" type="date" required></label><label>Mois prélevé<input id="mcMonth" type="month"></label><label>Note<input id="mcNote"></label><label>Date prévue de débit<input id="mcBankDate" type="date"></label></details>
<div class="mc-actions"><button class="mc-btn primary" type="submit" value="close">Enregistrer</button><button class="mc-btn" type="submit" value="next">Enregistrer + suivante</button></div>
</form>`;
document.body.append(quick);
const cat=el('mcCategory');[...new Set([...CATEGORY_ORDER,...(state.transactions||[]).map(t=>t.category).filter(Boolean)])].forEach(c=>cat.append(make('option',{value:c},c)));
function sourceOf(t){return t.paymentMethod==='card_deferred'?((t.cardOwner||t.owner)==='Lili'?'card_lili':'card_vincent'):'account_direct'}
function popular(){
 const tx=state.transactions.filter(t=>t.type==='expense'&&!t.projected&&t.label);
 const groups=new Map(),cats=new Map();
 for(const t of tx){const k=normText(t.label);const g=groups.get(k)||{t,n:0,latest:''};g.n++;if((t.date||'')>=g.latest){g.t=t;g.latest=t.date||''}groups.set(k,g);const c=t.category||autoCategory(t);cats.set(c,(cats.get(c)||0)+1)}
 const recent=[...groups.values()].sort((a,b)=>b.n-a.n||b.latest.localeCompare(a.latest)).slice(0,6);
 const mb=el('mcMerchants');mb.replaceChildren();
 recent.forEach(({t})=>{const b=make('button',{type:'button',class:'mc-chip'},t.label);b.onclick=()=>{el('mcLabel').value=t.label;cat.value=t.category||autoCategory(t);paintCats()};mb.append(b)});
 const cb=el('mcCats');cb.replaceChildren();
 [...new Set([...[...cats].sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]),'Courses','Autres'])].forEach(c=>{const b=make('button',{type:'button',class:'mc-chip','data-cat':c},c);b.onclick=()=>{cat.value=c;paintCats()};cb.append(b)});
}
function paintCats(){el('mcCats').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.cat===cat.value))}
let monthManual=false,bankManual=false,categoryManual=false;
function dates(){const date=el('mcDate').value,source=el('mcSource').value;if(!date)return;if(!monthManual)el('mcMonth').value=monthFor(date,source);const m=el('mcMonth').value;if(!bankManual)el('mcBankDate').value=m?debitDate(m,source):'';el('mcDates').textContent='Mois prélevé : '+(m?monthLabel(m):'—')+(el('mcBankDate').value?' · Débit prévu le '+el('mcBankDate').value.split('-').reverse().join('/'):'')}
function openQuick(){el('mcQuickForm').reset();el('mcDate').value=today();el('mcSource').value=pref.source||'card_vincent';cat.value=pref.category||'Courses';monthManual=bankManual=categoryManual=false;popular();paintCats();dates();if(!quick.open)quick.showModal();el('mcAmount').focus()}
fab.onclick=openQuick;el('addExpense').onclick=openQuick;el('mcQuickClose').onclick=()=>quick.close();
el('mcDate').onchange=dates;el('mcSource').onchange=()=>{monthManual=bankManual=false;dates()};
el('mcMonth').onchange=()=>{monthManual=true;bankManual=false;dates()};
el('mcBankDate').onchange=()=>{bankManual=true;dates()};
cat.onchange=()=>{categoryManual=true;paintCats()};
el('mcCats').addEventListener('click',()=>{categoryManual=true});
el('mcLabel').oninput=()=>{if(!categoryManual){const label=el('mcLabel').value;const match=state.transactions.find(t=>t.type==='expense'&&normText(t.label)===normText(label));if(label){const c=match?.category||autoCategory({label});if([...cat.options].some(o=>o.value===c))cat.value=c;paintCats()}}};
el('mcQuickForm').onsubmit=e=>{
 e.preventDefault();const amount=num(el('mcAmount').value),label=el('mcLabel').value.trim(),date=el('mcDate').value,source=el('mcSource').value,month=el('mcMonth').value;
 if(!Number.isFinite(amount)||amount<=0||!label||!date||!month){alert('Vérifie le montant, le libellé et la date.');return}
 const owner=source==='card_vincent'?'Vincent':source==='card_lili'?'Lili':'Compte';
 const t={id:uid(),type:'expense',label,amount:round(amount),date,month,category:cat.value,paymentMethod:source==='account_direct'?'direct_debit':'card_deferred',debitSource:source,owner,splitVincent:owner==='Vincent'?round(amount):0,splitLili:owner==='Lili'?round(amount):0,debitedAmount:0,note:el('mcNote').value.trim()};
 if(owner!=='Compte')t.cardOwner=owner;
 if(el('mcBankDate').value){t.plannedBankDate=el('mcBankDate').value;t.autoValidate=false}
 state.transactions.push(t);pref={source,category:cat.value};writePref();
 keepNext=e.submitter?.value==='next';quick.close();save();if(keepNext)openQuick();
};
const panel=make('section',{id:'mcList'});
panel.innerHTML=`<div class="mc-tools"><input id="mcSearch" type="search" placeholder="Libellé, catégorie, montant"><button class="mc-btn" id="mcClear">Effacer</button>
<label><input id="mcAll" type="checkbox"> Tous les mois</label><label><input id="mcPending" type="checkbox"> À pointer</label>
<select id="mcOwner" aria-label="Source"><option value="">Toutes les sources</option><option value="card_vincent">Vincent</option><option value="card_lili">Lili</option><option value="account_direct">Compte</option></select>
<select id="mcFilterCat" aria-label="Catégorie"><option value="">Toutes catégories</option></select>
<button class="mc-btn" id="mcBulk">Pointer la sélection</button></div>
<div class="mc-head"><strong>Opérations</strong><span id="mcCount" class="mc-muted"></span></div>
<div id="mcEmpty" class="mc-muted" hidden>Aucune opération ne correspond aux filtres. Efface les filtres pour tout afficher.</div>
<div id="mcViewport"><div id="mcSpace"></div></div>`;
document.querySelector('#accountsView .grid').before(panel);
const v=el('mcViewport'),space=el('mcSpace'), selected=new Set();let pageSize=60;const more=make('button',{class:'mc-btn',type:'button',id:'mcMore'},'Voir plus');more.hidden=true;panel.append(more);more.onclick=()=>{pageSize+=60;draw();updateMore()};function updateMore(){more.hidden=rows.length<=pageSize;more.textContent=more.hidden?'Voir plus':`Voir plus (${Math.min(60,rows.length-pageSize)} restantes)`}
let rows=[],frame=0,lastSignature='';function updateBankBulkLabel(){if(typeof bankBulk==='undefined')return;const eligible=[...selected].map(id=>rows.find(t=>t.id===id)).filter(t=>t&&!isPaid(t)&&!t.bankSeen);if(!eligible.length){bankBulk.textContent='Coche des lignes puis marque affichées banque';bankBulk.disabled=true}else{bankBulk.textContent=`Marquer affichées banque (${eligible.length}) · ${euro.format(eligible.reduce((s,t)=>s+Number(t.amount||0),0))}`;bankBulk.disabled=false}}
const bankBulk=make('button',{class:'mc-btn',type:'button',id:'mcBankBulk'},'Marquer affichées banque (0)');el('mcBulk').after(bankBulk);
[...cat.options].map(o=>o.value).forEach(c=>el('mcFilterCat').append(make('option',{value:c},c)));
function isPaid(t){return t.type==='income'?t.incomeStatus==='received':expenseRemaining(t)<=0}
function matches(t,q){
 if(!q)return true;
 const n=q.replace(',','.');
 if(/^\d+(?:\.\d{0,2})?$/.test(n)&&Math.round(Number(n)*100)===Math.round(Number(t.amount)*100))return true;
 return normText([t.label,t.category,t.note,t.owner,t.month,t.date].join(' ')).includes(normText(q));
}
function refresh(reset=false){
 const q=el('mcSearch').value.trim(),all=el('mcAll').checked, pending=el('mcPending').checked,owner=el('mcOwner').value,c=el('mcFilterCat').value;
 const base=all?state.transactions:effectiveTransactions(state.currentMonth);
 rows=base.filter(t=>(t.type==='expense'||t.type==='income')&&(!pending||!isPaid(t))&&(!owner||(t.type==='expense'&&sourceOf(t)===owner))&&(!c||t.category===c)&&matches(t,q))
 .sort((a,b)=>(b.month||'').localeCompare(a.month||'')||(b.date||'').localeCompare(a.date||'')||String(a.label).localeCompare(String(b.label)));
 const valid=new Set(rows.map(t=>t.id));for(const id of selected)if(!valid.has(id))selected.delete(id);
 el('mcCount').textContent=rows.length+' résultat(s) · '+selected.size+' sélectionné(s)';if(typeof bankBulk!=='undefined')updateBankBulkLabel();
 el('mcEmpty').hidden=!!rows.length;v.hidden=!rows.length;space.style.height='auto';
 if(reset){v.scrollTop=0;pageSize=60}draw();updateMore();
}
function draw(){
 const start=0,end=Math.min(rows.length,pageSize);
 const frag=document.createDocumentFragment();
 for(let i=start;i<end;i++){
  const t=rows[i],paid=isPaid(t),r=make('div',{class:'mc-row'+(paid?' paid':'')});r.style.top='';
  const check=make('input',{type:'checkbox','aria-label':'Sélectionner '+t.label});check.checked=selected.has(t.id);check.disabled=!!t.projected;
  check.onchange=()=>{check.checked?selected.add(t.id):selected.delete(t.id);el('mcCount').textContent=rows.length+' résultat(s) · '+selected.size+' sélectionné(s)';updateBankBulkLabel()};
  const text=make('div',{class:'mc-text'});const sourceLabel=t.type==='expense'?(sourceOf(t)==='card_lili'?'Carte Lili':sourceOf(t)==='card_vincent'?'Carte Vincent':'Compte courant'):'Revenu';text.append(make('b',{},t.label||'Sans libellé'),make('small',{},[t.date||t.month,sourceLabel,t.category||'Revenu',t.projected?'Prévision':paid?'Pointé':'À pointer'].filter(Boolean).join(' · ')));
  const money=make('span',{class:'mc-money'},euro.format(Number(t.amount)||0));
  const point=make('button',{class:'mc-btn',type:'button','aria-label':paid?'Annuler le pointage':'Pointer'},paid?'Pointé ✓':'Pointer');point.disabled=!!t.projected;
  point.onclick=()=>{if(toggle(t))changed()};
  const bankVisible=isPaid(t)||t.bankSeen===true;const bank=make('button',{class:'mc-btn '+(bankVisible?'bank-seen':'bank-not-seen'),type:'button','aria-label':bankVisible?'Annuler l’affichage banque':'Marquer affiché à la banque'},bankVisible?'Affiché banque ✓':'Pas encore affiché banque');bank.style.cssText=bankVisible?'background:#176b3a;color:#fff;border-color:#42b878;font-weight:800':'background:#6b7280;color:#fff;border-color:#aeb4bd;font-weight:700';bank.disabled=!!t.projected||isPaid(t);
  bank.onclick=()=>{if(isPaid(t))return;if(t.bankSeen){t.bankSeen=false;delete t.bankAmount;t.bankSeenAt='';t.bankSeenUpdatedAt=Date.now();changed();return}const n=Number(t.amount||0);if(!Number.isFinite(n)||n<0)return;t.bankSeen=true;t.bankAmount=round(n);t.bankSeenAt=new Date().toISOString();t.bankSeenUpdatedAt=Date.now();changed()};
  const edit=make('button',{class:'mc-btn',type:'button','aria-label':'Modifier'},'✎');edit.onclick=()=>quickEdit(t); const remove=make('button',{class:'mc-btn danger',type:'button','aria-label':'Supprimer'},'Supprimer');remove.onclick=()=>removeTransaction(t);
  const actions=make('div',{class:'mc-actions-row'});actions.append(bank,point,edit,remove);r.append(check,text,money,actions);frag.append(r);
 }
 space.replaceChildren(frag);
}
function toggle(t){
 if(t.projected)return false;
 if(t.type==='income'){t.incomeStatus=isPaid(t)?'expected':'received';return true}
 if(Number(t.debitPartCount||1)>1||Array.isArray(t.debitParts)&&t.debitParts.length){
  alert('Cette opération a plusieurs passages. Ouvre la fiche détaillée pour les pointer.');
  openTx(t.type,t);return false;
 }
 t.debitedAmount=isPaid(t)?0:Number(t.amount);t.pointedUpdatedAt=Date.now();return true;
}
async function removeTransaction(t){if(!t||!(await pageConfirm(`Supprimer définitivement « ${t.label||'cette opération'} » ?`)))return;state.transactions=(state.transactions||[]).filter(x=>x.id!==t.id);state.deletedTransactionIds=Array.isArray(state.deletedTransactionIds)?state.deletedTransactionIds:[];if(!state.deletedTransactionIds.includes(t.id))state.deletedTransactionIds.push(t.id);state.operationTombstones=Array.isArray(state.operationTombstones)?state.operationTombstones:[];if(!state.operationTombstones.some(x=>String(x.id)===String(t.id)))state.operationTombstones.push({id:String(t.id),signature:String(t.id),at:new Date().toISOString()});try{localStorage.setItem('mes-comptes-deletion-journal-v1',JSON.stringify(state.operationTombstones))}catch{};save();refresh();document.dispatchEvent(new CustomEvent('mc:changed'));}
function changed(){const y=v.scrollTop,outer=window.scrollY;save();refresh();document.dispatchEvent(new CustomEvent('mc:changed'));v.scrollTop=y;window.scrollTo(0,outer)}
bankBulk.onclick=async()=>{const eligible=[...selected].map(id=>rows.find(t=>t.id===id)).filter(t=>t&&!isPaid(t)&&!t.bankSeen);if(!eligible.length){alert('Sélectionne des opérations non pointées et non affichées banque.');return}const total=eligible.reduce((s,t)=>s+Number(t.amount||0),0);if(!(await pageConfirm(`Marquer ${eligible.length} opération(s) comme affichées banque pour ${euro.format(total)} ?`)))return;for(const t of eligible){t.bankSeen=true;t.bankAmount=round(Number(t.amount||0));t.bankSeenAt=new Date().toISOString();t.bankSeenUpdatedAt=Date.now()}selected.clear();changed()};
el('mcBulk').onclick=()=>{if(!selected.size){alert('Sélectionne les opérations à pointer.');return}
 if(!confirm('Pointer les opérations sélectionnées ? Les opérations à plusieurs passages seront ignorées.'))return;
 let n=0,skip=0;for(const t of state.transactions){if(!selected.has(t.id)||isPaid(t))continue;if(Number(t.debitPartCount||1)>1||Array.isArray(t.debitParts)&&t.debitParts.length){skip++;continue}if(toggle(t))n++}
 selected.clear();changed();if(skip)alert(skip+' opération(s) à plusieurs passages à pointer en détail.');
};
for(const id of ['mcSearch','mcAll','mcPending','mcOwner','mcFilterCat'])el(id).addEventListener(id==='mcSearch'?'input':'change',()=>refresh(true));
el('mcClear').onclick=()=>{el('mcSearch').value='';el('mcAll').checked=el('mcPending').checked=false;el('mcOwner').value=el('mcFilterCat').value='';refresh(true)};
v.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})},{passive:true});
const edit=make('dialog',{id:'mcEdit'});edit.innerHTML=`<form class="mc-form" id="mcEditForm"><div class="mc-head"><strong id="mcEditTitle">Modification rapide</strong><button type="button" class="mc-btn" id="mcEditClose">✕</button></div>
<label>Montant (€)<input id="mcEditAmount" inputmode="decimal" required></label><label>Catégorie<select id="mcEditCat"></select></label>
<div class="mc-actions"><button type="button" class="mc-btn danger" id="mcDelete">Supprimer</button><button type="button" class="mc-btn" id="mcDetail">Fiche complète</button><button class="mc-btn primary">Enregistrer</button></div></form>`;document.body.append(edit);
[...cat.options].forEach(o=>el('mcEditCat').append(make('option',{value:o.value},o.value)));
let editTarget=null;
function quickEdit(t){if(t.projected){const b=make('button',{'data-action':'projectEdit','data-id':t.id});document.body.append(b);b.click();b.remove();return}
 editTarget=t;el('mcEditTitle').textContent=t.label;el('mcEditAmount').value=String(t.amount).replace('.',',');el('mcEditCat').value=t.category||autoCategory(t);edit.showModal()}
el('mcEditClose').onclick=()=>edit.close();
el('mcDelete').onclick=()=>{const t=editTarget;edit.close();if(t)removeTransaction(t)};
el('mcDetail').onclick=()=>{edit.close();if(editTarget)openTx(editTarget.type,editTarget)};
el('mcEditForm').onsubmit=e=>{e.preventDefault();const t=editTarget,n=num(el('mcEditAmount').value);if(!t||!Number.isFinite(n)||n<=0)return;
 if(t.type==='expense'&&n<expenseDebited(t)){alert('Le montant ne peut pas être inférieur au montant déjà pointé.');return}
 const old=Number(t.amount)||0,ratio=old?n/old:1;
 if(t.type==='expense'){if(Number(t.splitVincent))t.splitVincent=round(Number(t.splitVincent)*ratio);if(Number(t.splitLili))t.splitLili=round(Number(t.splitLili)*ratio);t.category=el('mcEditCat').value}
 t.amount=round(n);edit.close();changed();
};
const menu=make('dialog',{id:'mcMenu'});menu.innerHTML=`<div class="mc-menu-buttons"><div class="mc-head"><strong>Plus</strong><button class="mc-btn" id="mcMenuClose">✕</button></div>
<button class="mc-btn" id="mcSettings">Réglages cartes différées</button><button class="mc-btn" id="mcBackup">Exporter sauvegarde</button>
<button class="mc-btn" id="mcRestore">Importer sauvegarde</button><button class="mc-btn" id="mcSync">Synchronisation</button><span class="mc-muted">Mes Comptes V0.5.65</span></div>`;document.body.append(menu);
el('bottomSettings').onclick=()=>menu.showModal();el('sideSettings').onclick=()=>menu.showModal();
el('mcMenuClose').onclick=()=>menu.close();
el('mcSettings').onclick=()=>{menu.close();el('settings').click()};
el('mcBackup').onclick=()=>{menu.close();el('export').click()};
el('mcRestore').onclick=()=>{menu.close();el('importFile').click()};
el('importFile').addEventListener('change',e=>{if(e.target.files.length&&!confirm('Importer cette sauvegarde et remplacer les données locales ? Exporte d’abord une copie de tes données actuelles.')){e.stopImmediatePropagation();e.target.value=''}},true);
el('mcSync').onclick=()=>{menu.close();const b=el('mcSyncBadge');if(b)b.click();else alert('La synchronisation est accessible depuis le bouton d’état de synchronisation.')};
const nav=document.querySelector('.month-nav'),ms=make('input',{id:'mcMonthSelect',type:'month','aria-label':'Choisir le mois'}),now=make('button',{class:'mc-btn',type:'button'},'Mois en cours');
const controls=make('div',{class:'mc-head'});controls.append(ms,now);nav.after(controls);
function setMonth(m){if(!/^\d{4}-\d{2}$/.test(m))return;state.currentMonth=m;save();refresh(true)}
ms.onchange=()=>setMonth(ms.value);now.onclick=()=>setMonth(today().slice(0,7));
document.querySelectorAll('#prevMonth,#nextMonth').forEach(b=>b.addEventListener('click',()=>{ms.value=state.currentMonth;refresh(true)}));
/* Keep legacy calculation and sync wrappers. Avoid building the old hidden lists. */
renderExpenses=function(){};renderIncomes=function(){};
function dedupeSummaries(){
 document.querySelectorAll('.grid,.advice-grid').forEach(grid=>{
  const seen=new Set();
  for(const card of grid.children){
   const label=card.querySelector('span')?.textContent?.trim(),value=card.querySelector('strong')?.textContent?.trim();
   if(!label||value==null)continue;
   const key=label+'|'+value;card.classList.toggle('mc-hidden',seen.has(key));seen.add(key);
  }
 });
}
const priorRender=render;render=function(){const y=v.scrollTop;priorRender();ms.value=state.currentMonth;refresh();v.scrollTop=y;dedupeSummaries();document.dispatchEvent(new CustomEvent('mescomptes:rendered'))};
window.addEventListener('mescomptes:remote-sync',()=>{ms.value=state.currentMonth;refresh()});
const oldSetView=setView;
setView=function(view){
 const changedView=currentView!==view;oldSetView(view);
 document.body.dataset.view=view;
 if(changedView)queueMicrotask(()=>render());
};
document.body.dataset.view=currentView;
document.addEventListener('click',e=>{const b=e.target.closest('[data-nav-view]');if(!b)return;const view=b.dataset.navView;
 if(view==='accounts'){activateVisualNav('accounts');return}
 document.querySelectorAll('#mcFab').forEach(x=>x.hidden=false);

});
document.querySelectorAll('[data-owner-jump]').forEach(b=>b.addEventListener('click',()=>{el('mcOwner').value=b.dataset.owner==='Vincent'?'card_vincent':b.dataset.owner==='Lili'?'card_lili':'';refresh(true);panel.scrollIntoView({block:'start'})}));
ms.value=state.currentMonth;refresh();

if('serviceWorker' in navigator){
 const update=make('button',{class:'mc-btn primary',type:'button',hidden:'hidden'},'Mettre à jour');
 const status=make('span',{id:'mcStatus'},'');document.querySelector('.top-actions').append(update,status);
 let requested=false;
 const show=()=>{update.hidden=false};
 navigator.serviceWorker.getRegistration().then(reg=>{
  if(!reg)return;if(reg.waiting)show();
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)show()})});
  update.onclick=()=>{if(reg.waiting){requested=true;reg.waiting.postMessage('ACTIVATE_UPDATE')}};
  reg.update().catch(()=>{});
 }).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requested)location.reload()});
 const sync=()=>{const b=el('mcSyncBadge');status.textContent=!navigator.onLine?'Hors ligne · données locales':b?.textContent?.includes('Synchronisé')?'Synchronisé':'Données locales · '+(b?.textContent||'hors synchro')};
 window.addEventListener('online',sync);window.addEventListener('offline',sync);
 const badge=el('mcSyncBadge');if(badge)new MutationObserver(sync).observe(badge,{childList:true,subtree:true,characterData:true});sync();
}
})();
