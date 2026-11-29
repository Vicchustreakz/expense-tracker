import {useMemo,useState} from 'react';import {ChevronLeft,ChevronRight,Pencil,Trash2,Plus} from 'lucide-react';
import {TxHelper,Format,CycleHelper,MONTHS} from './helpers';import {GlassCard,Chip,DatePicker} from './components';import type {Period,SymptomLog} from './types';
const FLOWS=['None','Light','Medium','Heavy'],MOODS=['Happy','Calm','Sad','Anxious','Irritable','Energetic'];
const SYMPTOMS=['Cramps','Headache','Bloating','Fatigue','Acne','Back pain','Nausea','Cravings','Tender breasts','Insomnia'];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],PINK='linear-gradient(135deg,#f472b6,#c084fc)';
interface Props{periods:Period[];logs:SymptomLog[];savePeriod:(p:any)=>void;removePeriod:(id:string)=>void;saveLog:(l:any)=>void;removeLog:(date:string)=>void;cfg:{cycleLength:number;periodLength:number};saveCfg:(p:{cycleLength?:number;periodLength?:number})=>void}
function Ring({L,day,plen,label,big,sub,onLog}:{L:number;day:number;plen:number;label:string;big:string;sub:string;onLog:()=>void}){
 const R=112,C=2*Math.PI*R,ang=(i:number)=>(i+.5)/L*2*Math.PI-Math.PI/2;
 const arc=(from:number,len:number,color:string)=><circle cx="130" cy="130" r={R} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${len/L*C} ${C}`} strokeDashoffset={-from/L*C} transform="rotate(-90 130 130)"/>;
 return <div className="relative mx-auto size-72 max-w-full"><svg viewBox="0 0 260 260" className="size-full" role="img" aria-label={`${label} ${big}`}>
  {arc(0,L,'rgba(148,163,184,.25)')}{arc(0,plen,'#f472b6')}{arc(L-19,5,'#a78bfa')}
  {Array.from({length:L},(_,i)=>{const t=ang(i),on=i+1===day;return <line key={i} x1={130+86*Math.cos(t)} y1={130+86*Math.sin(t)} x2={130+(on?100:92)*Math.cos(t)} y2={130+(on?100:92)*Math.sin(t)} stroke={on?'#f472b6':'currentColor'} strokeOpacity={on?1:.35} strokeWidth={on?3:1.5}/>;})}
  {day>0&&<circle cx={130+112*Math.cos(ang(Math.min(day,L)-1))} cy={130+112*Math.sin(ang(Math.min(day,L)-1))} r="9" fill="var(--card)" stroke="currentColor" strokeWidth="3"/>}</svg>
  <div className="absolute inset-0 flex flex-col items-center justify-center px-14 text-center"><small className="text-muted">{label}</small><b className="text-3xl">{big}</b><span className="text-xs text-muted">{sub}</span>
   <button onClick={onLog} className="mt-3 rounded-full px-4 py-1.5 text-xs text-white" style={{background:PINK}}>Log symptoms</button></div></div>;}
export default function Cycle(p:Props){
 const today=TxHelper.isoDate(new Date());
 const [view,setView]=useState({y:+today.slice(0,4),m:+today.slice(5,7)-1}),[sel,setSel]=useState(today),[logging,setLogging]=useState<string|null>(null),[pForm,setPForm]=useState<Partial<Period>|null>(null);
 const model=useMemo(()=>CycleHelper.model(p.periods,p.cfg),[p.periods,p.cfg.cycleLength,p.cfg.periodLength]);
 const preds=useMemo(()=>CycleHelper.predictions(model,today),[model,today]);
 const info=(d:string)=>CycleHelper.dayInfo(d,model,preds),phase=(d:string)=>CycleHelper.phaseLabel(d,model,preds);
 const cd=model.last?Math.max(1,TxHelper.daysBetween(model.last,today)+1):0,next=preds.find(x=>x.start>=today),upcoming=preds.find(x=>x.ovulation>=today);
 const ti=info(today),inPeriod=!!ti&&ti.kind==='period'&&!ti.predicted,daysToNext=next?TxHelper.daysBetween(today,next.start):0;
 const weekStart=TxHelper.addDays(today,-new Date(today+'T00:00').getDay()),log=p.logs.find(l=>l.date===sel);
 const lead=new Date(view.y,view.m,1).getDay(),shift=(n:number)=>{const d=new Date(view.y,view.m+n,1);setView({y:d.getFullYear(),m:d.getMonth()});};
 const startHere=()=>{if(!p.periods.some(x=>x.start===sel))p.savePeriod({start:sel,end:''});};
 const endHere=()=>{const x=[...model.sorted].reverse().find(q=>q.start<=sel);if(x)p.savePeriod({...x,end:sel});};
 const commit=(k:'cycleLength'|'periodLength',v:string,lo:number,hi:number)=>{const n=Math.min(hi,Math.max(lo,Math.round(+v)||p.cfg[k]));p.saveCfg({[k]:n});};
 const cards:[string,string,string][]=[['Next period',next?Format.dayMonth(next.start):'—','#93a5fb'],['Fertile window',upcoming?`${Format.dayMonth(upcoming.fertileStart)} – ${Format.dayMonth(upcoming.ovulation)}`:'—','#f08be6'],['Ovulation',upcoming?Format.dayMonth(upcoming.ovulation):'—','#f59c8f'],['Cycle day',cd?`Day ${cd}`:'—','#a78bfa']];
 const arrow='grid size-8 place-items-center rounded-lg text-muted hover:bg-line/50';
 return <div className="grid gap-4 lg:grid-cols-12">
  <div className="space-y-4 lg:col-span-5">
   <GlassCard><div className="grid grid-cols-7 gap-1.5 text-center text-xs">{Array.from({length:7},(_,i)=>TxHelper.addDays(weekStart,i)).map(d=>{const k=info(d);return <button key={d} onClick={()=>{setSel(d);setView({y:+d.slice(0,4),m:+d.slice(5,7)-1});}} className="flex flex-col items-center gap-1" aria-label={Format.longDate(d)}>
     <span className="text-muted">{d===today?'Today':WD[new Date(d+'T00:00').getDay()]}</span><span className={`grid size-9 place-items-center rounded-full border text-sm ${d===today?'border-transparent text-white':'border-line'} ${k&&d!==today?'bg-pink-400/20':''}`} style={d===today?{background:PINK}:undefined}>{+d.slice(8)}</span></button>;})}</div></GlassCard>
   <GlassCard><Ring L={model.cycle} plen={model.plen} day={cd} label={!model.last?'Welcome':inPeriod?'Period':'Next period in'} big={!model.last?'Log period':inPeriod?`Day ${cd}`:next?`${daysToNext} day${daysToNext===1?'':'s'}`:'—'} sub={!model.last?'to start predictions':phase(today)||'Be gentle with yourself'} onLog={()=>setLogging(today)}/>
    <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-muted"><span><i className="mr-1 inline-block size-2 rounded-full bg-pink-400"/>Period</span><span><i className="mr-1 inline-block size-2 rounded-full bg-violet-400"/>Fertile window</span><span><i className="mr-1 inline-block size-2 rounded-full bg-orange-400"/>Ovulation</span></div></GlassCard>
   <div className="grid grid-cols-2 gap-3">{cards.map(([t,v,c])=><div key={t} className="rounded-3xl p-4 text-slate-900" style={{background:c}}><p className="text-sm opacity-70">{t}</p><p className="mt-1 text-xl font-semibold">{v}</p></div>)}</div>
   <GlassCard><h3 className="mb-3 font-medium">Cycle settings</h3><div className="grid grid-cols-2 gap-3 text-xs text-muted">
    <label className="flex flex-col gap-1">Cycle length (days)<input key={p.cfg.cycleLength} type="number" min={20} max={45} defaultValue={p.cfg.cycleLength} onBlur={e=>commit('cycleLength',e.target.value,20,45)}/></label>
    <label className="flex flex-col gap-1">Period length (days)<input key={p.cfg.periodLength} type="number" min={2} max={10} defaultValue={p.cfg.periodLength} onBlur={e=>commit('periodLength',e.target.value,2,10)}/></label></div>
    <p className="mt-3 text-xs text-muted">Once you log periods, predictions use your own average. These are estimates, not medical advice or contraception. Your data stays in your account.</p></GlassCard></div>
  <div className="space-y-4 lg:col-span-7">
   <GlassCard><div className="mb-3 flex items-center justify-between"><b>{MONTHS[view.m]} {view.y}</b><span className="flex items-center gap-1"><button className="rounded-lg px-3 py-1 text-xs text-accent hover:bg-line/50" onClick={()=>{setView({y:+today.slice(0,4),m:+today.slice(5,7)-1});setSel(today);}}>Today</button>
     <button aria-label="Previous month" className={arrow} onClick={()=>shift(-1)}><ChevronLeft size={16}/></button><button aria-label="Next month" className={arrow} onClick={()=>shift(1)}><ChevronRight size={16}/></button></span></div>
    <div className="grid grid-cols-7 gap-1.5 text-center text-xs">{WD.map(d=><span key={d} className="py-1 text-muted">{d}</span>)}{Array.from({length:lead},(_,i)=><span key={'e'+i}/>)}
     {Array.from({length:TxHelper.daysIn(view.y,view.m)},(_,i)=>{const iso=`${TxHelper.monthKey(view.y,view.m)}-${TxHelper.pad(i+1)}`,k=info(iso);
      const tone=!k?'':k.kind==='period'?(k.predicted?'border border-dashed border-pink-400 bg-pink-400/15':'bg-pink-400 text-white'):k.kind==='ovulation'?'bg-orange-400 text-white':'bg-violet-400/25';
      return <button key={iso} onClick={()=>setSel(iso)} aria-pressed={iso===sel} aria-label={`${Format.longDate(iso)} ${phase(iso)}`} className={`relative grid aspect-square place-items-center rounded-full text-sm transition ${tone} ${iso===today?'ring-2 ring-fg':''} ${iso===sel?'outline outline-2 outline-offset-2 outline-accent':''}`}>{i+1}{p.logs.some(l=>l.date===iso)&&<i className="absolute bottom-1 size-1 rounded-full bg-current"/>}</button>;})}</div></GlassCard>
   <GlassCard><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-medium">{Format.longDate(sel)}</h3><p className="text-xs text-muted">{phase(sel)||'No phase yet'}{model.last&&TxHelper.daysBetween(model.last,sel)>=0?` · Cycle day ${TxHelper.daysBetween(model.last,sel)+1}`:''}</p></div>
     <div className="flex flex-wrap gap-2 text-xs"><button className="rounded-xl px-3 py-2 text-white" style={{background:PINK}} onClick={()=>setLogging(sel)}>Log symptoms</button><button className="rounded-xl border border-line px-3 py-2" onClick={startHere}>Period started</button><button className="rounded-xl border border-line px-3 py-2" onClick={endHere}>Period ended</button></div></div>
    {log&&<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">{log.flow&&log.flow!=='None'&&<span>Flow: {log.flow}</span>}{log.mood&&<span>Mood: {log.mood}</span>}{log.symptoms.map(s=><span key={s} className="rounded-full bg-line/40 px-2 py-0.5">{s}</span>)}{log.note&&<span>“{log.note}”</span>}</div>}</GlassCard>
   <GlassCard><div className="mb-2 flex items-center justify-between"><h3 className="font-medium">Period history</h3><button className="flex items-center gap-1 text-sm text-accent" onClick={()=>setPForm({start:today,end:''})}><Plus size={14}/>Add period</button></div>
    {model.sorted.length===0&&<p className="text-sm text-muted">No periods logged yet. Add your last period to start predictions.</p>}
    <ul className="divide-y divide-line">{[...model.sorted].reverse().map(x=><li key={x.id} className="flex items-center gap-3 py-2 text-sm"><span className="flex-1">{Format.dayMonth(x.start)} – {x.end?Format.dayMonth(x.end):'ongoing'}<small className="ml-2 text-muted">{x.end?`${TxHelper.daysBetween(x.start,x.end)+1} days`:''}</small></span>
     <button className="icon" aria-label="Edit period" onClick={()=>setPForm(x)}><Pencil size={15}/></button><button className="icon" aria-label="Delete period" onClick={()=>p.removePeriod(x.id)}><Trash2 size={15}/></button></li>)}</ul></GlassCard></div>
  {pForm&&<div className="modal" onClick={()=>setPForm(null)}><form className="card form" onClick={e=>e.stopPropagation()} onSubmit={e=>{e.preventDefault();p.savePeriod({...pForm,end:pForm.end&&pForm.end<(pForm.start??'')?pForm.start:pForm.end??''});setPForm(null);}}>
   <h3>{pForm.id?'Edit period':'Add period'}</h3><DatePicker label="Start date" value={pForm.start??''} onChange={v=>setPForm({...pForm,start:v})} clearable={false}/><DatePicker label="End date" placeholder="End date (optional)" value={pForm.end??''} onChange={v=>setPForm({...pForm,end:v})}/>
   <div className="row"><button type="button" className="ghost" onClick={()=>setPForm(null)}>Cancel</button><button className="btn" disabled={!pForm.start}>Save</button></div></form></div>}
  {logging&&<LogForm date={logging} init={p.logs.find(l=>l.date===logging)} onClose={()=>setLogging(null)} onSave={l=>{p.saveLog(l);setLogging(null);}} onDelete={d=>{p.removeLog(d);setLogging(null);}}/>}</div>;}
function LogForm({date,init,onSave,onDelete,onClose}:{date:string;init?:SymptomLog;onSave:(l:any)=>void;onDelete:(d:string)=>void;onClose:()=>void}){
 const [f,setF]=useState({date,flow:'None',mood:'',symptoms:[] as string[],note:'',...(init?{flow:init.flow,mood:init.mood,symptoms:init.symptoms,note:init.note}:{})});
 const toggle=(s:string)=>setF({...f,symptoms:f.symptoms.includes(s)?f.symptoms.filter(x=>x!==s):[...f.symptoms,s]});
 return <div className="modal" onClick={onClose}><form className="card form" onClick={e=>e.stopPropagation()} onSubmit={e=>{e.preventDefault();onSave(f);}}>
  <h3>Log for {Format.longDate(f.date)}</h3>
  <DatePicker label="Date" value={f.date} onChange={v=>setF({...f,date:v||f.date})} clearable={false}/>
  <p className="text-xs text-muted">Flow</p><div className="flex flex-wrap gap-2">{FLOWS.map(x=><Chip key={x} on={f.flow===x} color="#f472b6" onClick={()=>setF({...f,flow:x})}>{x}</Chip>)}</div>
  <p className="text-xs text-muted">Mood</p><div className="flex flex-wrap gap-2">{MOODS.map(x=><Chip key={x} on={f.mood===x} color="#a78bfa" onClick={()=>setF({...f,mood:f.mood===x?'':x})}>{x}</Chip>)}</div>
  <p className="text-xs text-muted">Symptoms</p><div className="flex flex-wrap gap-2">{SYMPTOMS.map(x=><Chip key={x} on={f.symptoms.includes(x)} color="#fb923c" onClick={()=>toggle(x)}>{x}</Chip>)}</div>
  <input placeholder="Note" value={f.note} onChange={e=>setF({...f,note:e.target.value})}/>
  <div className="row">{init&&<button type="button" className="ghost" onClick={()=>onDelete(f.date)}>Delete log</button>}<button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="btn">Save log</button></div></form></div>;}
