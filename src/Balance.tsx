import {useEffect,useState} from 'react';
import {TxHelper,Format,AccountHelper,DebtHelper} from './helpers';import {GlassCard,Select} from './components';import {icons} from './data';import type {Tx,Acc,Debt} from './types';import type {useMonth} from './useMonth';
interface Props{report:Tx[];allTx:Tx[];accounts:Acc[];debts:Debt[];y:number;m:number;mo:ReturnType<typeof useMonth>;defaultName:string;onSave:(v:{carried:number;salary:number},by:string,accountId:string)=>Promise<void>}
export default function Balance({report,allTx,accounts,debts,y,m,mo,defaultName,onSave}:Props){
 const key=TxHelper.monthKey(y,m),banks=accounts.filter(a=>a.type!=='credit');
 const [c,setC]=useState(''),[s,setS]=useState(''),[by,setBy]=useState(defaultName),[acct,setAcct]=useState(mo.salaryAccount||banks[0]?.id||''),[hint,setHint]=useState<number|null>(null),[ok,setOk]=useState(false);
 useEffect(()=>{setC(mo.carried?String(mo.carried):'');setS(mo.salary?String(mo.salary):'');setAcct(mo.salaryAccount||banks[0]?.id||'');},[mo.carried,mo.salary,mo.salaryAccount,y,m]);
 useEffect(()=>{if(!by&&defaultName)setBy(defaultName);},[defaultName]);
 useEffect(()=>{let live=true;mo.prevClosing().then(v=>live&&setHint(v));return()=>{live=false;};},[y,m,mo.carried,mo.salary]);
 const sum=AccountHelper.summary(accounts,allTx),debt=DebtHelper.totals(debts);
 const linked=report.find(t=>t.id===`salary-${key}`),salary=linked?linked.amount:mo.salary;
 const otherInc=TxHelper.totalOf(report,'income')-(linked?.amount??0),exp=TxHelper.totalOf(report,'expense'),cur=mo.carried+salary+otherInc-exp;
 const rows:[string,number][]=[['Last month balance',mo.carried],['Salary',salary],['Other income',otherInc],['Expenses',-exp]];
 const save=async()=>{await onSave({carried:+c||0,salary:+s||0},by,acct);setOk(true);setTimeout(()=>setOk(false),1500);};
 const chip=(label:string,v:number,tone?:string)=><div className="rounded-2xl bg-line/30 px-3 py-2"><p className="text-xs text-muted">{label}</p><p className={`font-semibold ${tone??''}`}>{Format.amount(v)}</p></div>;
 return <div className="space-y-4">
  <div className="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg" style={{background:'var(--grad)'}}><div className="absolute inset-0 bg-gradient-to-br from-white/20 to-black/25"/>
   <div className="relative"><p className="text-sm text-white/80">Total balance</p><p className="mt-1 text-4xl font-semibold tracking-tight">{Format.amount(sum.net)}</p><p className="text-xs text-white/70">Every account added together, minus what your credit cards owe. Each spend is deducted from its account.</p>
    <div className="mt-4 grid grid-cols-2 gap-2 text-slate-900 sm:grid-cols-4">{[['Cash & bank',sum.cash],['Card dues',-sum.dues],['To receive',debt.receive],['To pay',-debt.owe]].map(([l,v])=><div key={l as string} className="rounded-2xl bg-white/85 px-3 py-2"><p className="text-xs opacity-70">{l}</p><p className="font-semibold">{Format.amount(v as number)}</p></div>)}</div></div></div>
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{accounts.map(a=>{const b=AccountHelper.balance(a,allTx),mine=TxHelper.inMonth(allTx.filter(t=>t.accountId===a.id),y,m),I=icons[a.icon]??icons.Landmark,credit=a.type==='credit';
   return <GlassCard key={a.id}><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl" style={{background:a.color+'33',color:a.color}}><I size={18}/></span><div className="min-w-0 flex-1"><p className="truncate font-medium">{a.name}</p><p className="text-xs capitalize text-muted">{credit?'Credit card':a.type}</p></div></div>
    <p className={`mt-3 text-2xl font-semibold ${b<0&&!credit?'expense':''}`}>{credit?Format.amount(Math.max(0,-b)):Format.amount(b)}</p><p className="text-xs text-muted">{credit?`owed${a.limit?` · ${Format.amount(Math.max(0,a.limit-Math.max(0,-b)))} available`:''}`:'current balance'}</p>
    <p className="mt-2 text-xs text-muted">This month <span className="income">+{TxHelper.totalOf(mine,'income').toFixed(0)}</span> <span className="expense">-{TxHelper.totalOf(mine,'expense').toFixed(0)}</span></p></GlassCard>;})}</div>
  <div className="bal">
   <div className="card"><h3>This month's setup</h3>
    <label>Last month balance<input type="number" step="0.01" value={c} onChange={e=>setC(e.target.value)}/></label>
    <label>Salary this month<input type="number" step="0.01" min="0" value={s} onChange={e=>setS(e.target.value)}/></label>
    <div className="my-2 flex flex-col gap-1 text-xs text-muted">Credit salary to<Select label="Salary account" value={acct} onChange={setAcct} options={banks.map(a=>({value:a.id,label:a.name}))}/></div>
    <label>Added by<input required placeholder="Name of the person adding this" value={by} onChange={e=>setBy(e.target.value)}/></label>
    {hint!==null&&<button className="ghost" onClick={()=>setC(hint.toFixed(2))}>Use last month's closing ({Format.amount(hint)})</button>}
    <button className="btn" disabled={!by.trim()} style={!by.trim()?{opacity:.5}:undefined} onClick={save}>{ok?'Saved':'Save balance'}</button>
    <h3 style={{marginTop:18}}>Balance history</h3>
    {mo.log.length===0&&<p className="muted">No changes recorded for this month yet.</p>}
    <ul className="m-0 list-none p-0">{mo.log.map(l=><li key={l.id} className="border-t border-line py-2 text-sm"><div className="flex justify-between gap-2"><b>{l.addedBy}</b><small className="muted">{new Date(l.ts).toLocaleString()}</small></div>
     <small className="muted">Last month balance {Format.amount(l.carried)} · Salary {Format.amount(l.salary)}</small>
     <div className="mt-1 flex gap-4 text-xs">{(l.carried!==mo.carried||l.salary!==mo.salary)&&<button className="text-accent" onClick={()=>mo.restore(l,by.trim()||'Unknown')}>Restore these values</button>}<button className="expense" onClick={()=>mo.removeLog(l)}>Delete</button></div></li>)}</ul></div>
   <div className="card"><h3>Month statement</h3>
    {rows.map(([l,v])=><div className="stmt" key={l}><span>{l}</span><b className={Format.tone(v)}>{Format.amount(v)}</b></div>)}
    <div className="stmt total"><span>Month balance</span><b>{Format.amount(cur)}</b></div>
    <p className="muted" style={{marginTop:8,fontSize:12}}>Salary is added to the account you pick as an income entry, so that account's balance grows by it.</p></div></div></div>;}
