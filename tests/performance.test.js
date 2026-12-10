// node tests/performance.test.js
const assert=require('node:assert/strict');
const api=require('../occurrenceguard.js');
const rows=Array.from({length:6000},(_,i)=>({id:'purchase-'+i,month:'2026-'+String(1+i%12).padStart(2,'0'),type:'expense',label:'Courses '+i%40,amount:20+i%100}));
const before=Date.now();assert.equal(api.cleanRows(rows).length,rows.length);
console.log('6000 opérations, dédoublonnage : '+(Date.now()-before)+' ms');
assert.equal(api.cleanRows([...rows,{...rows[0]}]).length,rows.length);
