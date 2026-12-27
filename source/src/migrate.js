/* ================= migrations ================= */
function migrateTransfers(S){
  const tx=(S.transfers||[]);if(!tx.length)return false;
  const {y,m}=monthInfo(S);const pre=`${y}-${String(m).padStart(2,'0')}-`;
  for(const t of tx){const r=txRevenue(S,t);if(!r.amount||!r.date||!r.date.startsWith(pre))continue;
    const day=Number(r.date.slice(8));let row=S.days.find(d=>d.branch===t.branch&&Number(d.day)===day);
    if(!row){row={id:'da'+Math.random().toString(36).slice(2,9),branch:t.branch,day};S.days.push(row)}
    row.bank=row.bank||{};row.bank[t.source]=Math.round(((row.bank[t.source]||0)+Number(t.amount))*100)/100}
  for(const row of S.days){if(row.foodicsCash==null){row.foodicsCash=Math.round((Number(row.cash||0)+Object.values(row.bank||{}).reduce((a,b)=>a+Number(b||0),0))*100)/100}}
  S.transfers=[];return true;
}
/* rows that only know their day number get a full date in the month they came from */
function datify(rows,ym){return (rows||[]).map(r=>{if(r.date&&/^\d{4}-\d{2}-\d{2}/.test(r.date))return r;const o={...r};const d=Math.max(1,Math.min(Number(o.day)||1,Number(ymEnd(ym).slice(8))));o.date=ym+'-'+String(d).padStart(2,'0');delete o.day;return o})}
function stripDay(rows){return (rows||[]).map(r=>{if('day' in r&&r.date){const o={...r};delete o.day;return o}return r})}
/* old one-month backup {meta:{month},days:[...]} → continuous store */
function convertLegacy(o){
  const ym=(o.meta&&o.meta.month)||new Date().toISOString().slice(0,7);
  const S0={month:ym,lists:(o.meta&&o.meta.lists)||{},days:(o.days||[]).map(x=>({...x})),transfers:o.transfers||[]};
  migrateTransfers(S0);
  const A0={shop:(o.meta&&o.meta.shop)||'حلويات روشان',lists:S0.lists,
    days:datify(S0.days,ym),warehouse:datify(o.warehouse,ym),whIn:datify(o.whIn,ym),expenses:datify(o.expenses,ym),
    partnerDebts:datify(o.partnerDebts,ym),debtMoves:datify(o.debtMoves,ym),payroll:(o.payroll||[]).map(p=>({...p,month:p.month||ym})),
    creditors:o.creditors||[],permits:o.permits||[],empDocs:o.empDocs||[],funds:o.funds||[],fundMoves:datify(o.fundMoves,ym),audit:[],transfers:[]};
  migrateFunds(A0);return A0;
}
/* creditors of type «صناديق التشغيل» become policy-driven support funds */
function migrateFunds(A0){
  const fc=(A0.creditors||[]).filter(c=>c.type==='صناديق التشغيل');if(!fc.length)return false;
  A0.funds=A0.funds||[];A0.fundMoves=A0.fundMoves||[];
  fc.forEach((c,i)=>{const mv=(A0.debtMoves||[]).filter(m=>m.creditor===c.name);
    const f={id:'fu'+Math.random().toString(36).slice(2,9),name:c.name,purpose:'',rule:'fixed',value:Number(c.opening)||0,cap:0,source:(mv.find(m=>m.source)||{}).source||'المدى',dueDay:28,active:true,opening:0};
    A0.funds.push(f);
    mv.filter(m=>m.kind==='سداد فاتورة سابقه').forEach(m=>A0.fundMoves.push({id:'fm'+Math.random().toString(36).slice(2,9),date:m.date,fund:f.id,type:'in',amount:Number(m.amount)||0,source:m.source||f.source,reason:'إيداع شهري',by:m.by||'نقل تلقائي'}))});
  const names=new Set(fc.map(c=>c.name));
  A0.creditors=A0.creditors.filter(c=>!names.has(c.name));A0.debtMoves=(A0.debtMoves||[]).filter(m=>!names.has(m.creditor));
  if(A0.lists&&A0.lists.creditorTypes)A0.lists.creditorTypes=A0.lists.creditorTypes.filter(x=>x!=='صناديق التشغيل');
  return true;
}
