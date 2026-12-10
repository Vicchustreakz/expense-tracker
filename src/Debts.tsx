import {useMemo,useState} from 'react';import {Plus,Pencil,Trash2,Filter,History,HandCoins} from 'lucide-react';
import {TxHelper,Format,DebtHelper} from './helpers';import {GlassCard,Segmented,Select,DatePicker,Checkbox,Modal,accountOptions} from './components';import type {Acc,Debt} from './types';
type View='all'|'given'|'taken'|'settled';
const lab='flex flex-col gap-1 text-xs text-muted';
const F0={given:true,taken:true,status:'any',range:'all',min:'',max:''};
const SORTS=[{value:'due',label:'Due date'},{value:'amount',label:'Amount left'},{value:'newest',label:'Newest'}];
interface Props{debts:Debt[];accounts:Acc[];save:(d:any)=>Promise<void>;remove:(d:Debt)=>void;addPayment:(d:Debt,p:{date:string;amount:number;note:string})=>Promise<void>;removePayment:(d:Debt,id:string)=>void}
export default function Debts({debts,accounts,save,remove,addPayment,removePayment}:Props){
 const today=TxHelper.isoDate(new Date());
 const [view,setView]=useState<View>('all'),[q,setQ]=useState(''),[sort,setSort]=useState('due'),[open,setOpen]=useState(false),[draft,setDraft]=useState(F0),[f,setF]=useState(F0);
 const [form,setForm]=useState<(Partial<Debt>&{amountText?:string})|null>(null),[payFor,setPayFor]=useState<Debt|null>(null),[detailId,setDetailId]=useState(''),[pay,setPay]=useState({amount:'',date:today,note:''});
 const t=DebtHelper.totals(debts),openDebts=debts.filter(d=>!DebtHelper.isSettled(d)),nextDue=openDebts.filter(d=>d.due).map(d=>d.due).sort()[0];
 const shown=useMemo(()=>{const lim=f.range==='30'?TxHelper.addDays(today,30):f.range==='90'?TxHelper.addDays(today,90):f.range==='year'?`${today.slice(0,4)}-12-31`:'';
  const list=debts.filter(d=>{const settled=DebtHelper.isSettled(d),rem=DebtHelper.remaining(d);
   if(view==='settled'?!settled:view==='all'?false:settled||d.direction!==view)return false;
   if(!f[d.direction])return false;
   if(f.status==='open'&&settled||f.status==='settled'&&!settled||f.status==='overdue'&&!DebtHelper.isOverdue(d,today))return false;
   if(lim&&(!d.due||d.due>lim))return false;
   if(f.min&&rem<+f.min||f.max&&rem>+f.max)return false;
   return !q||`${d.person} ${d.note}`.toLowerCase().includes(q.trim().toLowerCase());});
  const by:Record<string,(a:Debt,b:Debt)=>number>={due:(a,b)=>(a.due||'9999').localeCompare(b.due||'9999'),amount:(a,b)=>DebtHelper.remaining(b)-DebtHelper.remaining(a),newest:(a,b)=>b.createdAt-a.createdAt};
  return [...list].sort(by[sort]);},[debts,view,f,q,sort,today]);
 const detail=debts.find(d=>d.id===detailId);
 const startPay=(d:Debt)=>{setPay({amount:String(DebtHelper.remaining(d)),date:today,note:''});setPayFor(d);};
 return <section className="space-y-4">
  <div className="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg" style={{background:'var(--grad)'}}><div className="absolute inset-0 bg-gradient-to-br from-white/20 to-black/25"/>
   <div className="relative grid gap-4 sm:grid-cols-3"><div><p className="text-sm text-white/80">You will receive</p><p className="text-3xl font-semibold">{Format.amount(t.receive)}</p></div><div><p className="text-sm text-white/80">You owe</p><p className="text-3xl font-semibold">{Format.amount(t.owe)}</p></div>
    <div className="sm:text-right"><p className="text-sm text-white/80">{openDebts.length} open · next due</p><p className="text-lg font-semibold">{nextDue?Format.shortDate(nextDue):'None set'}</p></div></div></div>
  <GlassCard><div className="flex flex-wrap items-center gap-2"><div className="overflow-x-auto"><Segmented value={view} onChange={setView} options={[['all','All'],['given','Given'],['taken','Taken'],['settled','Settled']]}/></div>
    <input className="min-w-0 flex-1 rounded-xl border border-line bg-card/80 px-3 py-2 text-sm" aria-label="Search debts" placeholder="Search person or note" value={q} onChange={e=>setQ(e.target.value)}/>
    <Select className="w-36" label="Sort" value={sort} onChange={setSort} options={SORTS}/>
    <button className="flex items-center gap-1.5 rounded-xl border border-line bg-card/80 px-3 py-2 text-sm" aria-expanded={open} onClick={()=>setOpen(!open)}><Filter size={14}/>Filter</button>
    <button className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm text-white" style={{background:'var(--grad)'}} onClick={()=>setForm({direction:'given',date:today,accountId:'',amountText:''})}><Plus size={16}/>Add debt</button></div>
   {open&&<div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
    <div className="space-y-2"><p className="text-xs uppercase text-muted">Type</p><Checkbox checked={draft.given} onChange={v=>setDraft({...draft,given:v})}>Money I gave</Checkbox><Checkbox checked={draft.taken} onChange={v=>setDraft({...draft,taken:v})}>Money I got</Checkbox></div>
    <div className="space-y-2"><p className="text-xs uppercase text-muted">Status</p><Select label="Status" value={draft.status} onChange={v=>setDraft({...draft,status:v})} options={[{value:'any',label:'Any status'},{value:'open',label:'Open'},{value:'overdue',label:'Overdue'},{value:'settled',label:'Settled'}]}/></div>
    <div className="space-y-2"><p className="text-xs uppercase text-muted">Due</p><Select label="Due within" value={draft.range} onChange={v=>setDraft({...draft,range:v})} options={[{value:'all',label:'All time'},{value:'30',label:'Next 30 days'},{value:'90',label:'Next 90 days'},{value:'year',label:'This year'}]}/></div>
    <div className="space-y-2"><p className="text-xs uppercase text-muted">Amount left</p><div className="grid grid-cols-2 gap-2"><input type="number" min="0" placeholder="Min" aria-label="Minimum amount" value={draft.min} onChange={e=>setDraft({...draft,min:e.target.value})}/><input type="number" min="0" placeholder="Max" aria-label="Maximum amount" value={draft.max} onChange={e=>setDraft({...draft,max:e.target.value})}/></div></div>
    <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end"><button className="rounded-xl border border-line px-4 py-2 text-sm" onClick={()=>{setDraft(F0);setF(F0);}}>Reset</button><button className="rounded-xl px-4 py-2 text-sm text-white" style={{background:'var(--grad)'}} onClick={()=>setF(draft)}>Apply filters</button></div></div>}</GlassCard>
  {shown.length===0&&<GlassCard><p className="text-sm text-muted">{debts.length?'No debts match these filters.':'No debts yet. Add money you gave or money you got.'}</p></GlassCard>}
  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">{shown.map(d=>{const rem=DebtHelper.remaining(d),paid=DebtHelper.paid(d),settled=rem<=0,late=DebtHelper.isOverdue(d,today),given=d.direction==='given';
   return <GlassCard key={d.id}><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full text-white" style={{background:given?'#34c58a':'#ef5b6b'}}>{d.person[0]?.toUpperCase()||'?'}</span>
    <div className="min-w-0 flex-1"><p className="truncate font-medium">{d.person}</p><p className="text-xs text-muted">{given?'You gave':'You got'} {Format.amount(d.amount)} · {Format.shortDate(d.date)}</p></div>
    <span className={`rounded-full px-2 py-0.5 text-xs ${settled?'bg-line/50 text-muted':late?'bg-down/20 text-down':given?'bg-up/20 text-up':'bg-accent/15 text-accent'}`}>{settled?'Settled':late?'Overdue':given?'To receive':'To pay'}</span></div>
    <p className="mt-3 text-2xl font-semibold">{Format.amount(rem)}<small className="ml-2 text-xs font-normal text-muted">left of {Format.amount(d.amount)}</small></p>
    <div className="mt-2 h-1.5 rounded-full bg-line/40"><div className="h-full rounded-full" style={{width:`${Format.percent(paid,d.amount)}%`,background:'var(--grad)'}}/></div>
    <p className="mt-1 flex justify-between text-xs text-muted"><span>{Format.amount(paid)} {given?'received':'paid'}</span><span>{d.due?`Due ${Format.shortDate(d.due)}`:'No due date'}</span></p>
    {d.note&&<p className="mt-1 truncate text-xs text-muted">{d.note}</p>}
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">{!settled&&<button className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-white" style={{background:'var(--grad)'}} onClick={()=>startPay(d)}><HandCoins size={13}/>{given?'Got paid':'Pay back'}</button>}
     <button className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5" onClick={()=>setDetailId(d.id)}><History size={13}/>History ({d.payments.length})</button>
     <span className="ml-auto flex"><button className="icon" aria-label="Edit debt" onClick={()=>setForm({...d,amountText:String(d.amount)})}><Pencil size={15}/></button><button className="icon" aria-label="Delete debt" onClick={()=>remove(d)}><Trash2 size={15}/></button></span></div></GlassCard>;})}</div>
  {form&&<Modal title={form.id?'Edit debt':'Add debt'} onClose={()=>setForm(null)}><form className="contents" onSubmit={async e=>{e.preventDefault();const {amountText,...d}=form;await save({...d,person:(d.person??'').trim(),amount:+(amountText??0),note:d.note??'',due:d.due??'',accountId:d.accountId??'',payments:d.payments??[],createdAt:d.createdAt??Date.now()});setForm(null);}}>
   <Segmented value={form.direction??'given'} onChange={v=>setForm({...form,direction:v as Debt['direction']})} options={[['given','I gave money'],['taken','I got money']]}/>
   <input required autoFocus placeholder="Person" value={form.person??''} onChange={e=>setForm({...form,person:e.target.value})}/>
   <input required type="number" min="0.01" step="0.01" placeholder="Amount" value={form.amountText??''} onChange={e=>setForm({...form,amountText:e.target.value})}/>
   <div className={lab}>Date<DatePicker label="Date" value={form.date??today} onChange={v=>setForm({...form,date:v||today})} clearable={false}/></div>
   <div className={lab}>Due date<DatePicker label="Due date" placeholder="No due date" value={form.due??''} onChange={v=>setForm({...form,due:v})}/></div>
   <div className={lab}>Update this account's balance<Select label="Account" value={form.accountId??''} onChange={v=>setForm({...form,accountId:v})} options={[{value:'',label:"Don't update any account"},...accountOptions(accounts)]}/></div>
   <input placeholder="Note (optional)" value={form.note??''} onChange={e=>setForm({...form,note:e.target.value})}/>
   <div className="row"><button type="button" className="ghost" onClick={()=>setForm(null)}>Cancel</button><button className="btn">Save</button></div></form></Modal>}
  {payFor&&<Modal title={payFor.direction==='given'?`${payFor.person} paid you`:`You paid ${payFor.person}`} onClose={()=>setPayFor(null)}><form className="contents" onSubmit={async e=>{e.preventDefault();await addPayment(payFor,{date:pay.date,amount:Math.min(+pay.amount,DebtHelper.remaining(payFor)),note:pay.note});setPayFor(null);}}>
   <input required autoFocus type="number" min="0.01" step="0.01" max={DebtHelper.remaining(payFor)} placeholder="Amount" value={pay.amount} onChange={e=>setPay({...pay,amount:e.target.value})}/>
   <button type="button" className="text-left text-xs text-accent" onClick={()=>setPay({...pay,amount:String(DebtHelper.remaining(payFor))})}>Settle in full ({Format.amount(DebtHelper.remaining(payFor))})</button>
   <div className={lab}>Date<DatePicker label="Payment date" value={pay.date} onChange={v=>setPay({...pay,date:v||today})} clearable={false}/></div>
   <input placeholder="Note (optional)" value={pay.note} onChange={e=>setPay({...pay,note:e.target.value})}/>
   <div className="row"><button type="button" className="ghost" onClick={()=>setPayFor(null)}>Cancel</button><button className="btn">Record</button></div></form></Modal>}
  {detail&&<Modal title={`${detail.person} · history`} onClose={()=>setDetailId('')}>{detail.payments.length===0&&<p className="text-sm text-muted">No payments recorded yet.</p>}
   <ul className="m-0 list-none divide-y divide-line p-0">{detail.payments.map(x=><li key={x.id} className="flex items-center gap-3 py-2 text-sm"><span className="flex-1">{Format.shortDate(x.date)}{x.note?<small className="ml-2 text-muted">{x.note}</small>:null}</span><b>{Format.amount(x.amount)}</b><button className="icon" aria-label="Delete payment" onClick={()=>removePayment(detail,x.id)}><Trash2 size={14}/></button></li>)}</ul>
   <div className="row"><button className="btn" onClick={()=>setDetailId('')}>Close</button></div></Modal>}</section>;}
