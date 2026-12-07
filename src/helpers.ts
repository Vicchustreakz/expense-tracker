import {curr} from './data';import type {Tx,TxType,Period,Todo,Acc,Emi,Debt} from './types';
export const compact=<T extends object>(o:T):T=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined)) as T;
export interface TxCriteria{categoryId:string;from:string;to:string;maxAmount:number;types:Record<TxType,boolean>}
/** Every query/aggregate over a list of transactions lives here so screens never re-implement them. */
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export class TxHelper{
 static readonly defaultCriteria:TxCriteria={categoryId:'',from:'',to:'',maxAmount:Infinity,types:{expense:true,income:true,transfer:true}};
 static pad(n:number){return String(n).padStart(2,'0');}
 static monthKey(y:number,m:number){return `${y}-${TxHelper.pad(m+1)}`;}
 static monthRange(y:number,m:number){const k=TxHelper.monthKey(y,m);return {from:`${k}-01`,to:`${k}-31`};}
 static isoDate(d:Date){return `${d.getFullYear()}-${TxHelper.pad(d.getMonth()+1)}-${TxHelper.pad(d.getDate())}`;}
 static addDays(iso:string,n:number){const d=new Date(iso+'T00:00');d.setDate(d.getDate()+n);return TxHelper.isoDate(d);}
 static daysBetween(a:string,b:string){return Math.round((new Date(b+'T00:00').getTime()-new Date(a+'T00:00').getTime())/864e5);}
 static addMonths(iso:string,n:number){const d=new Date(iso+'T00:00'),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,TxHelper.daysIn(d.getFullYear(),d.getMonth())));return TxHelper.isoDate(d);}
 static inMonth(l:Tx[],y:number,m:number){const k=TxHelper.monthKey(y,m);return l.filter(t=>t.date.startsWith(k));}
 static daysIn(y:number,m:number){return new Date(y,m+1,0).getDate();}
 static dayOf(t:Tx){return +t.date.slice(8);}
 static sumAmounts(l:Tx[]){return l.reduce((s,t)=>s+t.amount,0);}
 static ofType(l:Tx[],type:TxType){return l.filter(t=>t.type===type);}
 static totalOf(l:Tx[],type:TxType){return TxHelper.sumAmounts(TxHelper.ofType(l,type));}
 static signed(t:Tx){return t.type==='income'?t.amount:t.type==='expense'?-t.amount:0;}
 static netChange(l:Tx[]){return l.reduce((s,t)=>s+TxHelper.signed(t),0);}
 static sortByDate(l:Tx[],ascending=false){return [...l].sort((a,b)=>ascending?a.date.localeCompare(b.date):b.date.localeCompare(a.date));}
 static latest(l:Tx[],n:number){return TxHelper.sortByDate(l).slice(0,n);}
 static groupByDay(l:Tx[]){const g:Record<number,Tx[]>={};l.forEach(t=>(g[TxHelper.dayOf(t)]??=[]).push(t));return g;}
 static groupByDate(l:Tx[]){const g:Record<string,Tx[]>={};l.forEach(t=>(g[t.date]??=[]).push(t));return Object.entries(g);}
 static dailyTotals(l:Tx[],fromDay:number,toDay:number){const g=TxHelper.groupByDay(l);
  return Array.from({length:Math.max(0,toDay-fromDay+1)},(_,i)=>{const day=fromDay+i,d=g[day]??[];return {day,expense:TxHelper.totalOf(d,'expense'),income:TxHelper.totalOf(d,'income')};});}
 static runningBalance(l:Tx[],start:number,days:number){let run=start;return TxHelper.dailyTotals(l,1,days).map(d=>({day:d.day,balance:(run+=d.income-d.expense)}));}
 static byCategory(l:Tx[]){const g:Record<string,number>={};l.forEach(t=>{g[t.categoryId]=(g[t.categoryId]??0)+t.amount;});return Object.entries(g).map(([id,total])=>({id,total})).sort((a,b)=>b.total-a.total);}
 static applyFilter(l:Tx[],c:TxCriteria){return l.filter(t=>(!c.categoryId||t.categoryId===c.categoryId)&&(!c.from||t.date>=c.from)&&(!c.to||t.date<=c.to)&&t.amount<=c.maxAmount&&c.types[t.type]);}
}
/** All number/date/label formatting. */
export class Format{
 static amount(n:number,symbol=curr()){return `${n<0?'-':''}${Math.abs(n).toFixed(2)}${symbol}`;}
 static signedAmount(t:Tx){return `${t.type==='income'?'+':t.type==='expense'?'-':''}${t.amount.toFixed(2)}${curr()}`;}
 static rupees(n:number){return '₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});}
 static tone(n:number){return n>0?'income':n<0?'expense':'';}
 static toneOf(t:Tx){return t.type==='income'?'income':t.type==='expense'?'expense':'';}
 static longDate(d:string){return new Date(d+'T00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
 static shortDate(d:string){return new Date(d+'T00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});}
 static dayMonth(d:string){return new Date(d+'T00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});}
 static percent(part:number,whole:number){return whole?Math.round(part/whole*100):0;}
 static greeting(date=new Date()){const h=date.getHours();return h<12?'Good morning':h<18?'Good afternoon':'Good evening';}
}
export const chartAxis={tick:{fill:'var(--muted)',fontSize:11},axisLine:false,tickLine:false} as const;

export interface CycleModel{sorted:Period[];cycle:number;plen:number;last:string}
export interface CyclePrediction{start:string;periodEnd:string;ovulation:string;fertileStart:string}
/** Cycle estimates from logged periods. Estimates only: ovulation = next period - 14 days, fertile window = the 5 days before it plus ovulation day. */
export class CycleHelper{
 static average(n:number[],fallback:number){return n.length?Math.round(n.reduce((s,v)=>s+v,0)/n.length):fallback;}
 static model(periods:Period[],cfg:{cycleLength:number;periodLength:number}):CycleModel{
  const sorted=[...periods].sort((a,b)=>a.start.localeCompare(b.start));
  const gaps=sorted.slice(1).map((p,i)=>TxHelper.daysBetween(sorted[i].start,p.start)).filter(g=>g>=15&&g<=60).slice(-6);
  const lens=sorted.filter(p=>p.end).map(p=>TxHelper.daysBetween(p.start,p.end)+1).slice(-6);
  return {sorted,cycle:CycleHelper.average(gaps,cfg.cycleLength),plen:CycleHelper.average(lens,cfg.periodLength),last:sorted.length?sorted[sorted.length-1].start:''};}
 static predictions(m:CycleModel,today:string):CyclePrediction[]{if(!m.last)return [];
  const count=Math.max(4,Math.ceil(TxHelper.daysBetween(m.last,today)/m.cycle)+3);
  return Array.from({length:count},(_,i)=>{const start=TxHelper.addDays(m.last,m.cycle*(i+1)),ovulation=TxHelper.addDays(start,-14);
   return {start,periodEnd:TxHelper.addDays(start,m.plen-1),ovulation,fertileStart:TxHelper.addDays(ovulation,-5)};});}
 static dayInfo(d:string,m:CycleModel,preds:CyclePrediction[]):{kind:'period'|'fertile'|'ovulation';predicted:boolean}|null{
  if(m.sorted.some(p=>d>=p.start&&d<=(p.end||TxHelper.addDays(p.start,m.plen-1))))return {kind:'period',predicted:false};
  for(const p of preds){if(d>=p.start&&d<=p.periodEnd)return {kind:'period',predicted:true};if(d===p.ovulation)return {kind:'ovulation',predicted:true};if(d>=p.fertileStart&&d<p.ovulation)return {kind:'fertile',predicted:true};}
  return null;}
 static phaseLabel(d:string,m:CycleModel,preds:CyclePrediction[]){const k=CycleHelper.dayInfo(d,m,preds);
  if(k)return k.kind==='period'?(k.predicted?'Predicted period':'Period'):k.kind==='ovulation'?'Ovulation day':'Fertile window';
  if(!m.last)return '';const day=TxHelper.daysBetween(m.last,d)+1;return day<1?'':day<=m.cycle-14?'Follicular phase':'Luteal phase';}
}
export type TodoView='all'|'today'|'upcoming'|'overdue'|'done';
export class TodoHelper{
 static readonly defaultLists=['Personal','Work','Shopping','Health'];
 static readonly palette=['#6d5dfc','#06b6d4','#34c58a','#f59e0b','#ec4899','#a855f7','#ef5b6b'];
 static create(p:Partial<Todo>):Omit<Todo,'id'>{return {title:'',notes:'',due:'',priority:'medium',list:'Personal',tags:[],subtasks:[],repeat:'none',done:false,doneAt:0,pinned:false,createdAt:Date.now(),...p};}
 static rank(p:string){return p==='high'?0:p==='medium'?1:2;}
 static isOverdue(t:Todo,today:string){return !t.done&&!!t.due&&t.due<today;}
 static listColor(name:string){let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))%997;return TodoHelper.palette[h%TodoHelper.palette.length];}
 static subtaskProgress(t:Todo){return t.subtasks.length?Math.round(t.subtasks.filter(s=>s.done).length/t.subtasks.length*100):0;}
 static nextDue(due:string,repeat:Todo['repeat']){const d=new Date((due||TxHelper.isoDate(new Date()))+'T00:00');
  if(repeat==='daily')d.setDate(d.getDate()+1);else if(repeat==='weekly')d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);return TxHelper.isoDate(d);}
 static filter(l:Todo[],view:TodoView,today:string,query='',list=''){const q=query.trim().toLowerCase();
  return l.filter(t=>(view==='done'?t.done:!t.done)&&(view!=='today'||(!!t.due&&t.due<=today))&&(view!=='upcoming'||(!!t.due&&t.due>today))&&(view!=='overdue'||TodoHelper.isOverdue(t,today))&&(!list||t.list===list)&&(!q||`${t.title} ${t.notes} ${t.tags.join(' ')}`.toLowerCase().includes(q)));}
 static sort(l:Todo[],by:string){const cmp:Record<string,(a:Todo,b:Todo)=>number>={due:(a,b)=>(a.due||'9999').localeCompare(b.due||'9999'),priority:(a,b)=>TodoHelper.rank(a.priority)-TodoHelper.rank(b.priority),newest:(a,b)=>b.createdAt-a.createdAt,title:(a,b)=>a.title.localeCompare(b.title)};
  return [...l].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||cmp[by](a,b));}
 static groupBy(l:Todo[],by:string):[string,Todo[]][]{if(by==='none')return [['',l]];const g:Record<string,Todo[]>={};l.forEach(t=>(g[by==='list'?t.list:t.priority]??=[]).push(t));
  return Object.entries(g).sort(([a],[b])=>by==='priority'?TodoHelper.rank(a)-TodoHelper.rank(b):a.localeCompare(b));}
}

/** Account balances (all time): opening + income - expenses, plus/minus transfers. Credit cards run negative = amount owed. */
export class AccountHelper{
 static balance(a:Acc,all:Tx[]){return a.opening+all.reduce((s,t)=>t.accountId===a.id?s+(t.type==='transfer'?-t.amount:TxHelper.signed(t)):t.type==='transfer'&&t.toAccountId===a.id?s+t.amount:s,0);}
 static summary(accs:Acc[],all:Tx[]){let cash=0,cards=0;accs.forEach(a=>{const b=AccountHelper.balance(a,all);if(a.type==='credit')cards+=b;else cash+=b;});return {cash,dues:-cards,net:cash+cards};}
}
export const CARD_THEMES:Record<string,{name:string;from:string;to:string}>={
 aurora:{name:'Aurora',from:'#6d5dfc',to:'#22d3ee'},sunset:{name:'Sunset',from:'#f59e0b',to:'#ec4899'},ocean:{name:'Ocean',from:'#2563eb',to:'#38bdf8'},
 forest:{name:'Forest',from:'#059669',to:'#a3e635'},graphite:{name:'Graphite',from:'#374151',to:'#9ca3af'},rose:{name:'Rose',from:'#e11d48',to:'#f9a8d4'},violet:{name:'Violet',from:'#7c3aed',to:'#f0abfc'}};
export class CardHelper{
 static theme(k?:string){return CARD_THEMES[k??'']??CARD_THEMES.aurora;}
 static outstanding(a:Acc,all:Tx[]){return Math.max(0,-AccountHelper.balance(a,all));}
 /** Next calendar date (today or later) that falls on the given day of the month. */
 static nextDate(day:number,today=new Date()){const at=(y:number,m:number)=>TxHelper.isoDate(new Date(y,m,Math.min(day,TxHelper.daysIn(y,m)))),t=TxHelper.isoDate(today),c=at(today.getFullYear(),today.getMonth());
  if(c>=t)return c;const n=new Date(today.getFullYear(),today.getMonth()+1,1);return at(n.getFullYear(),n.getMonth());}
}
export class EmiHelper{
 static remaining(e:Emi){return Math.max(0,e.months-e.paid);}
 static remainingAmount(e:Emi){return EmiHelper.remaining(e)*e.amount;}
 static nextDue(e:Emi){return TxHelper.addMonths(e.start,e.paid);}
}
export class DebtHelper{
 static paid(d:Debt){return d.payments.reduce((s,p)=>s+p.amount,0);}
 static remaining(d:Debt){return Math.max(0,d.amount-DebtHelper.paid(d));}
 static isSettled(d:Debt){return DebtHelper.remaining(d)<=0;}
 static isOverdue(d:Debt,today:string){return !DebtHelper.isSettled(d)&&!!d.due&&d.due<today;}
 static totals(l:Debt[]){return l.reduce((s,d)=>d.direction==='given'?{...s,receive:s.receive+DebtHelper.remaining(d)}:{...s,owe:s.owe+DebtHelper.remaining(d)},{receive:0,owe:0});}
}
