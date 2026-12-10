import {useMemo,useState} from 'react';
import {BarChart,Bar,LineChart,Line,AreaChart,Area,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts';
import {Filter,Pencil,Trash2,ArrowUpDown,CornerDownRight} from 'lucide-react';
import {categories,catOf,accOf,TS} from './data';import {TxHelper,Format,chartAxis,TxCriteria} from './helpers';import {GlassCard,Segmented,CategoryIcon,Select,DatePicker,Checkbox} from './components';import type {Tx,TxType} from './types';
const field='rounded-xl border border-line bg-card/80 px-3 py-2 text-sm';
const TYPES:TxType[]=['expense','income','transfer'];
type View='bar'|'line'|'area';
export default function Transactions({tx,y,m,onEdit,onDelete}:{tx:Tx[];y:number;m:number;onEdit:(t:Tx)=>void;onDelete:(id:string)=>void}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState<TxCriteria>(TxHelper.defaultCriteria),[applied,setApplied]=useState<TxCriteria>(TxHelper.defaultCriteria),[asc,setAsc]=useState(false),[view,setView]=useState<View>('area');
 const rows=useMemo(()=>TxHelper.sortByDate(TxHelper.applyFilter(tx,applied),asc),[tx,applied,asc]);
 const chart=useMemo(()=>TxHelper.dailyTotals(rows,1,TxHelper.daysIn(y,m)),[rows,y,m]);
 const groups=useMemo(()=>TxHelper.groupByDate(rows),[rows]);
 const top=useMemo(()=>Math.max(10,Math.ceil(Math.max(0,...tx.map(t=>t.amount)))),[tx]);
 const reset=()=>{setDraft(TxHelper.defaultCriteria);setApplied(TxHelper.defaultCriteria);};
 const axes=[<XAxis key="x" dataKey="day" {...chartAxis}/>,<YAxis key="y" {...chartAxis} width={36}/>,<Tooltip key="t" contentStyle={TS} cursor={view==='bar'?{fill:'var(--line)'}:undefined}/>];
 return <section className="space-y-4">
  <GlassCard><div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-3 text-xs text-muted"><i className="inline-block size-2 rounded-full bg-down"/>Expense<i className="inline-block size-2 rounded-full bg-up"/>Income</span>
    <Segmented value={view} onChange={setView} options={[['bar','Bar'],['line','Line'],['area','Area']]}/></div>
   <div className="mt-3 h-44 sm:h-56"><ResponsiveContainer width="100%" height="100%">{view==='bar'?
    <BarChart data={chart}>{axes}<Bar dataKey="expense" fill="var(--red)" radius={[6,6,0,0]}/><Bar dataKey="income" fill="var(--green)" radius={[6,6,0,0]}/></BarChart>:view==='line'?
    <LineChart data={chart}>{axes}<Line type="monotone" dataKey="expense" stroke="var(--red)" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="income" stroke="var(--green)" strokeWidth={2} dot={false}/></LineChart>:
    <AreaChart data={chart}>{axes}<Area type="monotone" dataKey="expense" stroke="var(--red)" fill="var(--red)" fillOpacity={.25}/><Area type="monotone" dataKey="income" stroke="var(--green)" fill="var(--green)" fillOpacity={.25}/></AreaChart>}</ResponsiveContainer></div></GlassCard>
  <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Transactions</h2><div className="flex gap-2">
   <button className={`${field} flex items-center gap-1.5`} onClick={()=>setAsc(!asc)}><ArrowUpDown size={14}/>{asc?'Oldest':'Latest'}</button>
   <button className={`${field} flex items-center gap-1.5`} aria-expanded={open} onClick={()=>setOpen(!open)}><Filter size={14}/>Filter</button></div></div>
  {open&&<GlassCard><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
   <Select label="Category" value={draft.categoryId} onChange={v=>setDraft({...draft,categoryId:v})} options={[{value:'',label:'All categories'},...categories.map(c=>({value:c.id,label:c.name}))]}/>
   <DatePicker label="From date" placeholder="From date" value={draft.from} onChange={v=>setDraft({...draft,from:v})}/><DatePicker label="To date" placeholder="To date" value={draft.to} onChange={v=>setDraft({...draft,to:v})}/>
   <label className="flex flex-col gap-1 text-xs text-muted">Amount up to {draft.maxAmount>=top?'any':draft.maxAmount}<input type="range" className="accent-accent" min={0} max={top} value={Math.min(draft.maxAmount,top)} onChange={e=>{const v=+e.target.value;setDraft({...draft,maxAmount:v>=top?Infinity:v});}}/></label></div>
   <div className="mt-4 flex flex-wrap items-center gap-5">{TYPES.map(k=><Checkbox key={k} checked={draft.types[k]} onChange={v=>setDraft({...draft,types:{...draft.types,[k]:v}})}><span className="capitalize">{k}</span></Checkbox>)}
    <span className="ml-auto flex gap-2"><button className={field} onClick={reset}>Reset</button><button className="rounded-xl px-4 py-2 text-sm text-white" style={{background:'var(--grad)'}} onClick={()=>setApplied(draft)}>Apply</button></span></div></GlassCard>}
  {groups.length===0&&<GlassCard><p className="text-sm text-muted">No entries match. Change the filters or add a new entry.</p></GlassCard>}
  <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">{groups.map(([date,list])=><div key={date} className="min-w-0">
   <div className="mb-2 flex items-center justify-between px-1 text-sm text-muted"><span>{Format.longDate(date)}</span><span>Total <b className="text-fg">{Format.amount(TxHelper.netChange(list))}</b></span></div>
   <div className="grid grid-cols-1 gap-2">{list.map(t=>{const cat=catOf(t.categoryId);return <div key={t.id} role="button" tabIndex={0} aria-label={`Edit ${cat.name}`} onClick={()=>onEdit(t)} onKeyDown={e=>e.key==='Enter'&&onEdit(t)}
     className="glass flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl p-3 transition hover:brightness-105">
     <CategoryIcon id={t.categoryId}/>
     <div className="min-w-0 flex-1"><p className="font-medium [overflow-wrap:anywhere]">{cat.name}</p>
      <p className="line-clamp-4 text-xs text-muted [overflow-wrap:anywhere]">{t.toAccountId?<><CornerDownRight size={12} className="mr-1 inline"/>{accOf(t.accountId).name} → {accOf(t.toAccountId).name}</>:accOf(t.accountId).name}{t.note&&<> · {t.note}</>}</p></div>
     <div className="shrink-0 text-right"><p className={`font-semibold ${Format.toneOf(t)}`}>{Format.signedAmount(t)}</p><p className="text-xs capitalize text-muted">{t.type}</p></div>
     <button className="icon" aria-label="Edit entry" onClick={e=>{e.stopPropagation();onEdit(t);}}><Pencil size={15}/></button>
     <button className="icon" aria-label="Delete entry" onClick={e=>{e.stopPropagation();onDelete(t.id);}}><Trash2 size={15}/></button></div>;})}</div></div>)}</div>
 </section>;}
