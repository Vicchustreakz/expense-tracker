import {useEffect,useState} from 'react';import {RefreshCw} from 'lucide-react';import {GlassCard,Spinner} from './components';import {Format} from './helpers';
const API=import.meta.env.VITE_STOCK_API as string|undefined;
const OZ=31.1034768; // grams per troy ounce
interface Quote{price:number;prev?:number}
export default function Gold({premium,onPremium}:{premium:number;onPremium:(n:number)=>void}){
 const [d,setD]=useState<{gold?:Quote|null;usdInr?:Quote|null}|null>(null),[at,setAt]=useState<Date|null>(null),[err,setErr]=useState(''),[busy,setBusy]=useState(!!API),[mine,setMine]=useState(''),[prem,setPrem]=useState(String(premium));
 useEffect(()=>setPrem(String(premium)),[premium]);
 const load=async()=>{if(!API)return;setBusy(true);try{setD(await(await fetch(`${API}/gold`)).json());setAt(new Date());setErr('');}catch{setErr('Could not reach the rate service. Showing the last known rate.');}finally{setBusy(false);}};
 useEffect(()=>{load();const t=setInterval(load,300000);return()=>clearInterval(t);},[]);
 const g=d?.gold,fx=d?.usdInr,ok=!!(g?.price&&fx?.price);
 const per24=(usd:number,inr:number,p=premium)=>usd/OZ*inr*(1+p/100);
 const now24=ok?per24(g!.price,fx!.price):0,prev24=ok&&g!.prev&&fx!.prev?per24(g!.prev,fx!.prev):0,change=prev24?now24-prev24:0;
 const g22=now24*22/24,money=(n:number)=>Format.rupees(Math.round(n));
 const calibrate=()=>{const target=+mine;if(!ok||!target)return;const raw22=per24(g!.price,fx!.price,0)*22/24;onPremium(Math.round((target/raw22-1)*1000)/10);setMine('');};
 const card=(t:string,v:string,sub?:string)=><GlassCard><p className="text-sm text-muted">{t}</p><p className="mt-1 text-3xl font-semibold tracking-tight">{ok?v:busy?<Spinner size={26}/>:'—'}</p>{sub&&<p className="mt-1 text-xs text-muted">{sub}</p>}</GlassCard>;
 return <section className="space-y-4">
  {!API&&<GlassCard><p className="text-sm text-muted">Live rates need the quote service. Set VITE_STOCK_API in your .env (the same address used for stock prices) and redeploy the worker once so it includes the gold route.</p></GlassCard>}
  <div className="grid gap-4 sm:grid-cols-2">{card('22K gold · 1 gram',money(g22),ok&&prev24?`${change>=0?'▲':'▼'} ${money(Math.abs(change*22/24))} vs previous close`:undefined)}{card('22K gold · 8 grams',money(g22*8),'1 sovereign / pavan')}</div>
  <div className="grid gap-4 sm:grid-cols-2">{card('24K gold · 1 gram',money(now24))}{card('22K gold · 10 grams',money(g22*10))}</div>
  <div className="flex items-center justify-between"><small className="flex items-center gap-2 text-muted">{busy&&<Spinner/>}{busy?'Loading the latest rate…':at?`Updated ${at.toLocaleTimeString()}. Indicative only.`:''}</small><button className="ghost" onClick={load}><RefreshCw size={14} className={busy?'animate-spin':''}/> Refresh</button></div>
  {err&&<p className="expense" role="alert">{err}</p>}
  <GlassCard><h3 className="font-medium">Match your local rate</h3>
   <p className="mt-1 text-xs text-muted">Rates here are international spot gold converted to rupees, plus the premium below for India's import duty, dealer margin and city differences. Your jeweller's board rate will differ, so match it once and the page follows the market from there. GST and making charges are not included.</p>
   <div className="mt-3 flex flex-wrap items-end gap-3 text-xs text-muted">
    <label className="flex flex-col gap-1">Premium over spot (%)<input className="w-28" type="number" step="0.1" value={prem} onChange={e=>setPrem(e.target.value)} onBlur={()=>{const n=Math.min(40,Math.max(-20,+prem||0));onPremium(n);}}/></label>
    <label className="flex flex-col gap-1">Or enter your jeweller's 22K 1 g rate (₹)<input className="w-48" type="number" placeholder="e.g. 13500" value={mine} onChange={e=>setMine(e.target.value)}/></label>
    <button className="btn" disabled={!mine||!ok} onClick={calibrate}>Match</button></div></GlassCard></section>;}
