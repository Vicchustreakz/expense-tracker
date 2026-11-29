import {useEffect,useState} from 'react';import {TxHelper,Format} from './helpers';import type {Tx} from './types';import type {useMonth} from './useMonth';
export default function Balance({tx,y,m,mo,defaultName}:{tx:Tx[];y:number;m:number;mo:ReturnType<typeof useMonth>;defaultName:string}){
 const [c,setC]=useState(''),[s,setS]=useState(''),[by,setBy]=useState(defaultName),[hint,setHint]=useState<number|null>(null),[ok,setOk]=useState(false);
 useEffect(()=>{setC(mo.carried?String(mo.carried):'');setS(mo.salary?String(mo.salary):'');},[mo.carried,mo.salary,y,m]);
 useEffect(()=>{if(!by&&defaultName)setBy(defaultName);},[defaultName]);
 useEffect(()=>{let live=true;mo.prevClosing().then(v=>live&&setHint(v));return()=>{live=false;};},[y,m,mo.carried,mo.salary]);
 const inc=TxHelper.totalOf(tx,'income'),exp=TxHelper.totalOf(tx,'expense'),cur=mo.carried+mo.salary+inc-exp;
 const rows:[string,number][]=[['Last month balance',mo.carried],['Salary',mo.salary],['Other income',inc],['Expenses',-exp]];
 const save=async()=>{await mo.save({carried:+c||0,salary:+s||0},by);setOk(true);setTimeout(()=>setOk(false),1500);};
 return <div className="bal">
  <div className="card"><h3>This month's setup</h3>
   <label>Last month balance<input type="number" step="0.01" value={c} onChange={e=>setC(e.target.value)}/></label>
   <label>Salary this month<input type="number" step="0.01" min="0" value={s} onChange={e=>setS(e.target.value)}/></label>
   <label>Added by<input required placeholder="Name of the person adding this" value={by} onChange={e=>setBy(e.target.value)}/></label>
   {hint!==null&&<button className="ghost" onClick={()=>setC(hint.toFixed(2))}>Use last month's closing ({Format.amount(hint)})</button>}
   <button className="btn" disabled={!by.trim()} style={!by.trim()?{opacity:.5}:undefined} onClick={save}>{ok?'Saved':'Save balance'}</button>
   <h3 style={{marginTop:18}}>Balance history</h3>
   {mo.log.length===0&&<p className="muted">No changes recorded for this month yet.</p>}
   <ul className="m-0 list-none p-0">{mo.log.map(l=><li key={l.id} className="border-t border-line py-2 text-sm"><div className="flex justify-between gap-2"><b>{l.addedBy}</b><small className="muted">{new Date(l.ts).toLocaleString()}</small></div>
    <small className="muted">Last month balance {Format.amount(l.carried)} · Salary {Format.amount(l.salary)}</small></li>)}</ul></div>
  <div className="card"><h3>Statement</h3>
   {rows.map(([l,v])=><div className="stmt" key={l}><span>{l}</span><b className={Format.tone(v)}>{Format.amount(v)}</b></div>)}
   <div className="stmt total"><span>Current balance</span><b>{Format.amount(cur)}</b></div></div></div>;}
