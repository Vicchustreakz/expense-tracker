import {ReactNode,RefObject,KeyboardEvent,CSSProperties,useEffect,useRef,useState} from 'react';import {createPortal} from 'react-dom';import {Moon,Sun,ChevronDown,ChevronLeft,ChevronRight,CalendarDays,CreditCard,Check as CheckIcon} from 'lucide-react';import {catOf,icons} from './data';import type {Acc} from './types';import {TxHelper,Format,MONTHS} from './helpers';
export const GlassCard=({className='',children}:{className?:string;children:ReactNode})=>
 <div className={`min-w-0 glass rounded-3xl p-4 sm:p-5 ${className}`}>{children}</div>;
/** Dim backdrop for dialogs, rendered in <body> so it always covers the whole screen. */
export function Overlay({onClose,children}:{onClose:()=>void;children:ReactNode}){return createPortal(<div className="modal" onClick={onClose}>{children}</div>,document.body);}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 return <Overlay onClose={onClose}><div className="card form" onClick={e=>e.stopPropagation()}><h3>{title}</h3>{children}</div></Overlay>;}
export function CategoryIcon({id,size=18}:{id:string;size?:number}){const c=catOf(id),I=icons[c.icon]??icons.Tag;
 return <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{background:c.color+'33',color:c.color}}><I size={size}/></span>;}
export function Segmented<T extends string>({options,value,onChange}:{options:[T,string][];value:T;onChange:(v:T)=>void}){
 return <div role="group" className="inline-flex rounded-xl bg-line/40 p-0.5 text-xs">{options.map(([v,l])=>
  <button key={v} aria-pressed={value===v} onClick={()=>onChange(v)} className={`rounded-[10px] px-3 py-1.5 transition ${value===v?'text-white shadow':'text-muted'}`} style={value===v?{background:'var(--grad)'}:undefined}>{l}</button>)}</div>;}
/** Tooltip drawn in <body> so a scrolling or clipped sidebar never hides it. */
export function useTip(text:string,on:boolean){
 const [pos,setPos]=useState<{top:number;left:number}|null>(null);
 const show=(e:{currentTarget:HTMLElement})=>{if(!on)return;const r=e.currentTarget.getBoundingClientRect();setPos({top:r.top+r.height/2,left:r.right+8});};
 const bind={onMouseEnter:show,onFocus:show,onMouseLeave:()=>setPos(null),onBlur:()=>setPos(null)};
 const node=pos&&on?createPortal(<span role="tooltip" style={{position:'fixed',top:pos.top,left:pos.left,transform:'translateY(-50%)',zIndex:70}} className="pointer-events-none hidden whitespace-nowrap rounded-md bg-fg px-2 py-1 text-xs text-bg md:block">{text}</span>,document.body):null;
 return {bind,node};}
export function IconTipButton({label,onClick,className,children}:{label:string;onClick:()=>void;className:string;children:ReactNode}){
 const {bind,node}=useTip(label,true);return <button type="button" aria-label={label} onClick={onClick} className={className} {...bind}>{children}{node}</button>;}
export function NavItem({label,icon:Icon,active=false,collapsed=false,onClick}:{label:string;icon:any;active?:boolean;collapsed?:boolean;onClick:()=>void}){
 const {bind,node}=useTip(label,collapsed);
 return <button onClick={onClick} aria-current={active?'page':undefined} {...bind} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active?'bg-accent/15 text-accent':'text-muted hover:bg-line/40'} ${collapsed?'md:justify-center':''}`}>
  <Icon size={18} className="shrink-0"/><span className={`[font-weight:var(--nav-weight,500)] ${collapsed?'md:hidden':''}`}>{label}</span>{node}</button>;}
const Switch=({on}:{on:boolean})=><span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${on?'':'bg-line'}`} style={on?{background:'var(--grad)'}:undefined}><span className={`size-5 rounded-full bg-white shadow transition ${on?'translate-x-5':'translate-x-0.5'}`}/></span>;
/** Settings row: label on the left, switch on the right. */
export function Toggle({checked,onChange,children}:{checked:boolean;onChange:(v:boolean)=>void;children:ReactNode}){
 return <button type="button" role="switch" aria-checked={checked} onClick={()=>onChange(!checked)} className="flex w-full items-center justify-between gap-4 rounded-xl py-2 text-left text-sm hover:bg-line/30"><span>{children}</span><Switch on={checked}/></button>;}
export function ThemeToggle({mode,onChange,collapsed=false}:{mode:string;onChange:(v:string)=>void;collapsed?:boolean}){
 const dark=mode!=='light',{bind,node}=useTip(dark?'Dark mode':'Light mode',collapsed);
 return <button role="switch" aria-checked={dark} aria-label="Dark mode" onClick={()=>onChange(dark?'light':'dark')} {...bind} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-line/40 ${collapsed?'md:justify-center':''}`}>
  <span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${dark?'bg-accent':'bg-line'}`}><span className={`grid size-5 place-items-center rounded-full bg-white text-slate-700 shadow transition ${dark?'translate-x-5':'translate-x-0.5'}`}>{dark?<Moon size={12}/>:<Sun size={12}/>}</span></span>
  <span className={`[font-weight:var(--nav-weight,500)] ${collapsed?'md:hidden':''}`}>{dark?'Dark':'Light'} mode</span>{node}</button>;}
export const TabButton=({label,icon:I,active,onClick}:{label:string;icon:any;active:boolean;onClick:()=>void})=>
 <button onClick={onClick} aria-current={active?'page':undefined} className={`flex flex-1 flex-col items-center gap-0.5 text-[11px] ${active?'font-medium text-accent':'text-muted'}`}><I size={20}/>{label}</button>;

const trigger='flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-card/80 px-3 py-2 text-left text-sm backdrop-blur transition hover:border-accent/60';
/** Floating panel rendered in <body> (fixed position) so cards, blur layers and overflow never cover or clip it. */
function Popup({anchor,onClose,height,width,children,role,label}:{anchor:RefObject<HTMLElement>;onClose:()=>void;height:number;width?:number;children:ReactNode;role:string;label:string}){
 const box=useRef<HTMLDivElement>(null),r=anchor.current!.getBoundingClientRect(),w=width??r.width;
 const above=window.innerHeight-r.bottom<height+8&&r.top>height+8;
 const style:CSSProperties={position:'fixed',zIndex:60,minWidth:w,left:Math.max(8,Math.min(r.left,window.innerWidth-w-8)),top:above?r.top-height-4:r.bottom+4};
 useEffect(()=>{const inBox=(e:Event)=>!!box.current?.contains(e.target as Node);
  const away=(e:Event)=>{if(!inBox(e)&&!anchor.current?.contains(e.target as Node))onClose();},scroll=(e:Event)=>{if(!inBox(e))onClose();};
  document.addEventListener('mousedown',away);window.addEventListener('scroll',scroll,true);window.addEventListener('resize',onClose);
  return()=>{document.removeEventListener('mousedown',away);window.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',onClose);};},[]);
 return createPortal(<div ref={box} role={role} aria-label={label} style={style} className="rounded-2xl border border-line bg-card shadow-2xl">{children}</div>,document.body);}
/** Themed replacement for the native <select>, whose option list can't be styled. */
export function Select({value,onChange,options,label,className=''}:{value:string;onChange:(v:string)=>void;options:{value:string;label:string;badge?:ReactNode}[];label:string;className?:string}){
 const [open,setOpen]=useState(false),[hi,setHi]=useState(0),ref=useRef<HTMLDivElement>(null);
 const current=()=>Math.max(0,options.findIndex(o=>o.value===value));
 const pick=(v:string)=>{onChange(v);setOpen(false);};
 const onKey=(e:KeyboardEvent)=>{
  if(e.key==='Escape'){setOpen(false);return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open){setHi(current());setOpen(true);return;}setHi(i=>Math.min(Math.max(i+(e.key==='ArrowDown'?1:-1),0),options.length-1));}
  if((e.key==='Enter'||e.key===' ')&&open){e.preventDefault();if(options[hi])pick(options[hi].value);}};
 return <div ref={ref} className={`relative ${className}`} onKeyDown={onKey}>
  <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} className={trigger} onClick={()=>{setHi(current());setOpen(!open);}}>
   <span className="truncate">{options.find(o=>o.value===value)?.label??'Select'}</span><span className="flex shrink-0 items-center gap-2">{options.find(o=>o.value===value)?.badge}<ChevronDown size={16} className={`text-muted transition ${open?'rotate-180':''}`}/></span></button>
  {open&&<Popup anchor={ref} onClose={()=>setOpen(false)} height={Math.min(240,options.length*36+8)} role="listbox" label={label}><ul className="m-0 max-h-60 list-none overflow-auto p-1">{options.map((o,i)=>
   <li key={o.value} role="option" aria-selected={o.value===value} onMouseEnter={()=>setHi(i)} onClick={()=>pick(o.value)}
    className={`flex cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-sm ${i===hi?'bg-accent/15':''} ${o.value===value?'font-medium text-accent':''}`}>{o.label}<span className="flex items-center gap-2">{o.badge}{o.value===value&&<CheckIcon size={14}/>}</span></li>)}</ul></Popup>}</div>;}
/** Themed replacement for <input type="date">; value is YYYY-MM-DD. */
export function DatePicker({value,onChange,label,placeholder='Select date',clearable=true,className=''}:{value:string;onChange:(v:string)=>void;label:string;placeholder?:string;clearable?:boolean;className?:string}){
 const [open,setOpen]=useState(false),ref=useRef<HTMLDivElement>(null);
 const anchor=()=>value?new Date(value+'T00:00'):new Date();
 const [view,setView]=useState({y:anchor().getFullYear(),m:anchor().getMonth()});
 const toggle=()=>{if(!open){const a=anchor();setView({y:a.getFullYear(),m:a.getMonth()});}setOpen(!open);};
 const shift=(n:number)=>{const d=new Date(view.y,view.m+n,1);setView({y:d.getFullYear(),m:d.getMonth()});};
 const choose=(v:string)=>{onChange(v);setOpen(false);};
 const today=TxHelper.isoDate(new Date()),lead=new Date(view.y,view.m,1).getDay();
 const arrow='grid size-8 place-items-center rounded-lg text-muted hover:bg-line/50';
 return <div ref={ref} className={`relative ${className}`} onKeyDown={e=>e.key==='Escape'&&setOpen(false)}>
  <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={label} className={trigger} onClick={toggle}><span className={value?'':'text-muted'}>{value?Format.shortDate(value):placeholder}</span><CalendarDays size={16} className="shrink-0 text-muted"/></button>
  {open&&<Popup anchor={ref} onClose={()=>setOpen(false)} width={288} height={340} role="dialog" label={label}><div className="p-3">
   <div className="mb-2 flex items-center justify-between"><button type="button" aria-label="Previous month" className={arrow} onClick={()=>shift(-1)}><ChevronLeft size={16}/></button><b className="text-sm">{MONTHS[view.m]} {view.y}</b><button type="button" aria-label="Next month" className={arrow} onClick={()=>shift(1)}><ChevronRight size={16}/></button></div>
   <div className="grid grid-cols-7 gap-1 text-center text-xs">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><span key={d} className="py-1 text-muted">{d}</span>)}
    {Array.from({length:lead},(_,i)=><span key={'e'+i}/>)}
    {Array.from({length:TxHelper.daysIn(view.y,view.m)},(_,i)=>{const iso=`${TxHelper.monthKey(view.y,view.m)}-${TxHelper.pad(i+1)}`,sel=iso===value;
     return <button type="button" key={iso} aria-pressed={sel} onClick={()=>choose(iso)} className={`grid size-8 place-items-center rounded-lg text-sm transition ${sel?'text-white':iso===today?'ring-1 ring-accent hover:bg-line/50':'hover:bg-line/50'}`} style={sel?{background:'var(--grad)'}:undefined}>{i+1}</button>;})}</div>
   <div className="mt-2 flex justify-between border-t border-line pt-2 text-sm"><button type="button" className="px-2 text-accent" onClick={()=>choose(today)}>Today</button>{clearable&&<button type="button" className="px-2 text-muted" onClick={()=>choose('')}>Clear</button>}</div></div></Popup>}</div>;}
export function Checkbox({checked,onChange,children}:{checked:boolean;onChange:(v:boolean)=>void;children:ReactNode}){
 return <label className="flex cursor-pointer select-none items-center gap-2 text-sm"><input type="checkbox" className="peer sr-only" checked={checked} onChange={e=>onChange(e.target.checked)}/>
  <span className="grid size-5 place-items-center rounded-md border border-line bg-card/80 text-white transition peer-checked:border-transparent peer-checked:[background:var(--grad)] peer-focus-visible:ring-2 peer-focus-visible:ring-accent [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"><CheckIcon size={13} strokeWidth={3}/></span>{children}</label>;}
export const Chip=({on,onClick,children,color}:{on:boolean;onClick:()=>void;children:ReactNode;color?:string})=>
 <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full border px-3 py-1 text-xs transition ${on?'border-transparent text-white':'border-line text-muted hover:bg-line/40'}`} style={on?{background:color??'var(--grad)'}:undefined}>{children}</button>;
/** Account choices for a Select; credit cards get a card icon on the right. */
export const accountOptions=(l:Acc[])=>l.map(a=>({value:a.id,label:a.name,badge:a.type==='credit'?<CreditCard size={14} className="text-accent" aria-label="Credit card"/>:undefined}));
/** Small loading ring for values that are still being fetched. */
export const Spinner=({size=16}:{size?:number})=><span role="status" aria-label="Loading" className="inline-block animate-spin rounded-full border-2 border-line border-t-accent align-middle" style={{width:size,height:size}}/>;
