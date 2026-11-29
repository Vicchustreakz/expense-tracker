import {useMemo,useState} from 'react';import {Plus,Pencil,Trash2,Star,Copy,ChevronDown,Repeat,Search,X,Check} from 'lucide-react';
import {TxHelper,Format,TodoHelper,TodoView} from './helpers';import {GlassCard,Segmented,Select,DatePicker,Chip} from './components';import type {Todo} from './types';
const PRIORITY={high:'#ef5b6b',medium:'#f59e0b',low:'#34c58a'} as const;
const VIEWS:[TodoView,string][]=[['all','All'],['today','Today'],['upcoming','Upcoming'],['overdue','Overdue'],['done','Done']];
const SORTS=[{value:'due',label:'Due date'},{value:'priority',label:'Priority'},{value:'newest',label:'Newest'},{value:'title',label:'A to Z'}];
const GROUPS=[{value:'none',label:'No grouping'},{value:'list',label:'By list'},{value:'priority',label:'By priority'}];
const REPEATS=[{value:'none',label:'Does not repeat'},{value:'daily',label:'Every day'},{value:'weekly',label:'Every week'},{value:'monthly',label:'Every month'}];
const field='rounded-xl border border-line bg-card/80 px-3 py-2 text-sm';
export default function TodoPage({todos,save,patch,remove,clearDone}:{todos:Todo[];save:(t:any)=>Promise<void>;patch:(t:any)=>void;remove:(t:Todo)=>void;clearDone:()=>void}){
 const today=TxHelper.isoDate(new Date());
 const [view,setView]=useState<TodoView>('all'),[query,setQuery]=useState(''),[list,setList]=useState(''),[sort,setSort]=useState('due'),[group,setGroup]=useState('none'),[quick,setQuick]=useState(''),[form,setForm]=useState<Partial<Todo>|null>(null),[open,setOpen]=useState<Record<string,boolean>>({});
 const lists=useMemo(()=>Array.from(new Set([...TodoHelper.defaultLists,...todos.map(t=>t.list)])),[todos]);
 const shown=useMemo(()=>TodoHelper.sort(TodoHelper.filter(todos,view,today,query,list),sort),[todos,view,today,query,list,sort]);
 const groups=TodoHelper.groupBy(shown,group),dueToday=todos.filter(t=>t.due===today),doneToday=dueToday.filter(t=>t.done).length;
 const toggle=(t:Todo)=>{if(!t.done&&t.repeat!=='none')patch({...t,due:TodoHelper.nextDue(t.due,t.repeat),subtasks:t.subtasks.map(s=>({...s,done:false}))});else patch({...t,done:!t.done,doneAt:t.done?0:Date.now()});};
 const addQuick=()=>{if(!quick.trim())return;patch(TodoHelper.create({title:quick.trim(),due:view==='today'?today:''}));setQuick('');};
 const stat=(label:string,value:string,extra?:number)=><GlassCard><p className="text-sm text-muted">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p>{extra!==undefined&&<div className="mt-2 h-1.5 rounded-full bg-line/50"><div className="h-full rounded-full" style={{width:`${extra}%`,background:'var(--grad)'}}/></div>}</GlassCard>;
 return <section className="space-y-4">
  <div className="grid gap-3 sm:grid-cols-3">{stat('Due today',`${doneToday}/${dueToday.length} done`,dueToday.length?Math.round(doneToday/dueToday.length*100):0)}{stat('Overdue',String(TodoHelper.filter(todos,'overdue',today).length))}{stat('Open tasks',String(todos.filter(t=>!t.done).length))}</div>
  <GlassCard><div className="flex flex-wrap gap-2"><input className={`${field} min-w-0 flex-1`} aria-label="Quick add task" placeholder="Add a task and press Enter" value={quick} onChange={e=>setQuick(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addQuick()}/>
    <button className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm text-white" style={{background:'var(--grad)'}} onClick={()=>setForm({})}><Plus size={16}/>New task</button></div>
   <div className="mt-3 overflow-x-auto"><Segmented value={view} onChange={setView} options={VIEWS.map(([v,l])=>[v,`${l} ${TodoHelper.filter(todos,v,today).length}`] as [TodoView,string])}/></div>
   <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><div className="relative lg:col-span-2"><Search size={14} className="pointer-events-none absolute left-3 top-3 text-muted"/><input className={`${field} w-full pl-9`} aria-label="Search tasks" placeholder="Search title, notes or tags" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <Select label="List" value={list} onChange={setList} options={[{value:'',label:'All lists'},...lists.map(l=>({value:l,label:l}))]}/><Select label="Sort" value={sort} onChange={setSort} options={SORTS}/><Select label="Group" value={group} onChange={setGroup} options={GROUPS}/></div></GlassCard>
  {shown.length===0&&<GlassCard><p className="text-sm text-muted">{view==='done'?'Nothing completed yet.':'No tasks here. Add one above to get started.'}</p></GlassCard>}
  {groups.map(([name,items])=><div key={name}>{name&&<h3 className="mb-2 px-1 text-sm capitalize text-muted">{name} · {items.length}</h3>}
   <div className="grid items-start gap-2 lg:grid-cols-2">{items.map(t=>{const over=TodoHelper.isOverdue(t,today),color=TodoHelper.listColor(t.list),exp=open[t.id];return <div key={t.id} className="rounded-2xl border border-line bg-card/70 p-3 backdrop-blur">
    <div className="flex items-start gap-3">
     <button role="checkbox" aria-checked={t.done} aria-label={t.done?'Mark not done':'Mark done'} onClick={()=>toggle(t)} className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 text-white transition ${t.done?'border-transparent':''}`} style={{borderColor:t.done?undefined:PRIORITY[t.priority],background:t.done?'var(--grad)':undefined}}>{t.done&&<Check size={14} strokeWidth={3}/>}</button>
     <div className="min-w-0 flex-1"><p className={`font-medium ${t.done?'text-muted line-through':''}`}>{t.title}</p>{t.notes&&<p className="line-clamp-2 text-xs text-muted">{t.notes}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
       {t.due&&<span className={`rounded-full bg-line/40 px-2 py-0.5 ${over?'expense':'text-muted'}`}>{t.due===today?'Today':Format.dayMonth(t.due)}{over?' · overdue':''}</span>}
       <span className="rounded-full px-2 py-0.5 text-white" style={{background:color}}>{t.list}</span><span className="capitalize" style={{color:PRIORITY[t.priority]}}>● {t.priority}</span>
       {t.repeat!=='none'&&<span className="flex items-center gap-1 text-muted"><Repeat size={12}/>{t.repeat}</span>}{t.tags.map(g=><span key={g} className="text-muted">#{g}</span>)}</div>
      {t.subtasks.length>0&&<button className="mt-2 flex w-full items-center gap-2 text-xs text-muted" aria-expanded={!!exp} onClick={()=>setOpen({...open,[t.id]:!exp})}><span className="h-1.5 flex-1 rounded-full bg-line/50"><span className="block h-full rounded-full" style={{width:`${TodoHelper.subtaskProgress(t)}%`,background:'var(--grad)'}}/></span>{t.subtasks.filter(s=>s.done).length}/{t.subtasks.length}<ChevronDown size={14} className={exp?'rotate-180':''}/></button>}</div>
     <div className="flex shrink-0 gap-0.5"><button className="icon" aria-label={t.pinned?'Unpin':'Pin'} onClick={()=>patch({...t,pinned:!t.pinned})}><Star size={15} fill={t.pinned?'#f59e0b':'none'} color={t.pinned?'#f59e0b':undefined}/></button>
      <button className="icon" aria-label="Edit task" onClick={()=>setForm(t)}><Pencil size={15}/></button><button className="icon" aria-label="Duplicate task" onClick={()=>patch(TodoHelper.create({...t,id:undefined,title:`${t.title} (copy)`,done:false,doneAt:0,createdAt:Date.now()} as any))}><Copy size={15}/></button>
      <button className="icon" aria-label="Delete task" onClick={()=>remove(t)}><Trash2 size={15}/></button></div></div>
    {exp&&<ul className="mt-2 space-y-1 border-t border-line pt-2">{t.subtasks.map(s=><li key={s.id}><label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={s.done} onChange={()=>patch({...t,subtasks:t.subtasks.map(x=>x.id===s.id?{...x,done:!x.done}:x)})}/><span className={s.done?'text-muted line-through':''}>{s.text}</span></label></li>)}</ul>}</div>;})}</div></div>)}
  {todos.some(t=>t.done)&&<button className="text-sm text-muted underline" onClick={clearDone}>Clear completed tasks</button>}
  {form&&<TodoForm init={form} lists={lists} onClose={()=>setForm(null)} onSave={async t=>{await save(t);setForm(null);}}/>}</section>;}
function TodoForm({init,lists,onSave,onClose}:{init:Partial<Todo>;lists:string[];onSave:(t:any)=>void;onClose:()=>void}){
 const [f,setF]=useState<any>({...TodoHelper.create({}),...init,tagsText:(init.tags??[]).join(', ')}),[sub,setSub]=useState(''),[newList,setNewList]=useState('');
 const set=(k:string)=>(v:any)=>setF({...f,[k]:v}),today=TxHelper.isoDate(new Date());
 const addSub=()=>{if(!sub.trim())return;setF({...f,subtasks:[...f.subtasks,{id:'s'+Date.now(),text:sub.trim(),done:false}]});setSub('');};
 const submit=(e:React.FormEvent)=>{e.preventDefault();const {tagsText,...rest}=f;onSave({...rest,title:rest.title.trim(),list:newList.trim()||rest.list,tags:tagsText.split(',').map((s:string)=>s.trim().replace(/^#/,'')).filter(Boolean)});};
 return <div className="modal" onClick={onClose}><form className="card form" onClick={e=>e.stopPropagation()} onSubmit={submit}>
  <h3>{f.id?'Edit task':'New task'}</h3>
  <input required autoFocus placeholder="Task title" value={f.title} onChange={e=>set('title')(e.target.value)}/>
  <textarea className={field} rows={2} placeholder="Notes" value={f.notes} onChange={e=>set('notes')(e.target.value)}/>
  <DatePicker label="Due date" placeholder="Due date" value={f.due} onChange={set('due')}/>
  <div className="flex flex-wrap gap-2">{[['Today',today],['Tomorrow',TxHelper.addDays(today,1)],['Next week',TxHelper.addDays(today,7)]].map(([l,d])=><Chip key={l} on={f.due===d} onClick={()=>set('due')(d)}>{l}</Chip>)}</div>
  <p className="text-xs text-muted">Priority</p><div className="flex gap-2">{(['low','medium','high'] as const).map(p=><Chip key={p} on={f.priority===p} color={PRIORITY[p]} onClick={()=>set('priority')(p)}><span className="capitalize">{p}</span></Chip>)}</div>
  <Select label="List" value={f.list} onChange={set('list')} options={lists.map(l=>({value:l,label:l}))}/><input placeholder="Or create a new list" value={newList} onChange={e=>setNewList(e.target.value)}/>
  <Select label="Repeat" value={f.repeat} onChange={set('repeat')} options={REPEATS}/>
  <input placeholder="Tags, separated by commas" value={f.tagsText} onChange={e=>set('tagsText')(e.target.value)}/>
  <p className="text-xs text-muted">Subtasks</p>{f.subtasks.map((s:any)=><div key={s.id} className="flex items-center gap-2 text-sm"><span className="flex-1">{s.text}</span><button type="button" className="icon" aria-label="Remove subtask" onClick={()=>set('subtasks')(f.subtasks.filter((x:any)=>x.id!==s.id))}><X size={14}/></button></div>)}
  <div className="flex gap-2"><input className="flex-1" placeholder="Add a subtask" value={sub} onChange={e=>setSub(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addSub();}}}/><button type="button" className="ghost" onClick={addSub}>Add</button></div>
  <div className="row"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="btn">Save task</button></div></form></div>;}
