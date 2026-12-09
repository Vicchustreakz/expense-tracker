import {useEffect,useState} from 'react';
import {onAuthStateChanged,User} from 'firebase/auth';import {signInWithGoogle,signOutEverywhere} from './auth';
import {LayoutDashboard,ArrowLeftRight,Tags,Scale,Landmark,CalendarDays,Settings,Plus,LogOut,TrendingUp,History as HistoryIcon,ChevronsLeft,ChevronsRight,Menu,CalendarCheck,Flower2,ListChecks,Coins,CreditCard,HandCoins} from 'lucide-react';
import {auth,configured} from './firebase';import {useTx} from './useTx';import {accounts,catOf,accOf,GRADS,FONTS} from './data';import {Format,TxHelper,MONTHS} from './helpers';
import {NavItem,ThemeToggle,TabButton,Select,IconTipButton,accountOptions} from './components';
import Transactions from './Transactions';import Dashboard from './Dashboard';import Balance from './Balance';import Calendar from './Calendar';
import Categories from './Categories';import Accounts from './Accounts';import SettingsPage from './Settings';import Investments from './Investments';import History from './History';import Cycle from './Cycle';import TodoPage from './Todo';import {useCollection} from './useCollection';import Gold from './Gold';import Cards from './Cards';import Debts from './Debts';
import Entry from './Entry';import {useMonth} from './useMonth';import {useCategories} from './useCategories';import {useAccounts} from './useAccounts';
import {useSettings} from './useSettings';import {useHoldings} from './useHoldings';import {useHistory} from './useHistory';import {useUI} from './ui';import type {Tx,Acc,Emi,Debt,Period,SymptomLog,Todo} from './types';
const NAV=[['Dashboard',LayoutDashboard],['Transactions',ArrowLeftRight],['Categories',Tags],['Balance',Scale],['Accounts',Landmark],['Cards',CreditCard],['Debts',HandCoins],['Investments',TrendingUp],['Gold rate',Coins],['Calendar',CalendarDays],['Cycle',Flower2],['To-do',ListChecks],['History',HistoryIcon],['Settings',Settings]] as const;
const PAGES_WITHOUT_PERIOD=['Investments','Gold rate','History','Settings','Cycle','To-do','Debts'];
export default function App(){
 const now=new Date(),{confirm,run}=useUI();
 const [user,setUser]=useState<User|null>(null),[ready,setReady]=useState(!configured);
 const [page,setPage]=useState('Dashboard'),[y,setY]=useState(now.getFullYear()),[m,setM]=useState(now.getMonth()),[acc,setAcc]=useState('');
 const [mode,setMode]=useState(localStorage.mode||'dark'),[accent,setAccent]=useState(localStorage.accent||'#6d5dfc'),[edit,setEdit]=useState<Partial<Tx>|null>(null);
 const [collapsed,setCollapsed]=useState(()=>localStorage.sb?localStorage.sb==='1':window.innerWidth<=1100),[drawer,setDrawer]=useState(false);
 useEffect(()=>{if(configured)return onAuthStateChanged(auth,u=>{setUser(u);setReady(true);});},[]);
 const uid=user?.uid??null;
 const {all:rawAll,save,remove,related,purge,findOrphans}=useTx(uid);const mo=useMonth(uid,y,m);const cs=useCategories(uid);const ac=useAccounts(uid);const st=useSettings(uid);const hd=useHoldings(uid);const hs=useHistory(uid);const cp=useCollection<Omit<Period,'id'>>(uid,'periods');const sl=useCollection<Omit<SymptomLog,'id'>>(uid,'symptomLogs');const td=useCollection<Omit<Todo,'id'>>(uid,'todos');const em=useCollection<Omit<Emi,'id'>>(uid,'emis');const dbt=useCollection<Omit<Debt,'id'>>(uid,'debts');
 // entries tied to a deleted account or category are hidden everywhere (Settings > Data cleanup removes them for good)
 const accIds=ac.accs.map(a=>a.id),catIds=cs.cats.map(c=>c.id);
 const txAll=ac.loaded&&cs.loaded?rawAll.filter(t=>accIds.includes(t.accountId)&&(!t.toAccountId||accIds.includes(t.toAccountId))&&catIds.includes(t.categoryId)):rawAll;
 const monthKey=TxHelper.monthKey(y,m),tx=txAll.filter(t=>t.date.startsWith(monthKey)),report=tx.filter(t=>!t.debtId); // report = month entries without debt cash flow
 useEffect(()=>{if(st.mode)setMode(st.mode);if(st.accent)setAccent(st.accent);},[st.mode,st.accent]);
 useEffect(()=>{const r=document.documentElement,g=GRADS[st.gradient||''];r.dataset.theme=mode;r.style.setProperty('--accent',accent);
  if(g){r.dataset.grad='1';r.style.setProperty('--g1',g[0]);r.style.setProperty('--g2',g[1]);r.style.setProperty('--grad',`linear-gradient(135deg,${g[0]},${g[1]})`);}
  else{delete r.dataset.grad;r.style.removeProperty('--g1');r.style.removeProperty('--g2');r.style.setProperty('--grad','var(--accent)');}
  localStorage.mode=mode;localStorage.accent=accent;},[mode,accent,st.gradient]);
 useEffect(()=>{const r=document.documentElement;r.style.setProperty('--font',(FONTS[st.font||'system']??FONTS.system).stack);r.style.fontSize=({small:'14px',medium:'16px',large:'18px'} as Record<string,string>)[st.fontSize||'medium'];r.style.setProperty('--nav-weight',String(st.navWeight??500));},[st.font,st.fontSize,st.navWeight]);
 useEffect(()=>{ // the browser's status bar and gesture bar take this colour, so match the page background
  const bg=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();document.querySelectorAll('meta[name=theme-color]').forEach(x=>x.remove());
  const meta=document.createElement('meta');meta.name='theme-color';meta.content=bg;document.head.appendChild(meta);},[mode]);
 useEffect(()=>{const r=document.documentElement.style,on=st.glassOn!==false,L=st.glass??55;r.setProperty('--glass-a',on?`${Math.round(90-L*.55)}%`:'94%');r.setProperty('--glass-b',on?`${Math.round(8+L*.3)}px`:'0px');r.setProperty('--glass-s',on?`${100+L}%`:'100%');},[st.glass,st.glassOn]);
 const pickMode=(v:string)=>{setMode(v);st.save({mode:v});},pickAccent=(v:string)=>{setAccent(v);st.save({accent:v});};
 const go=(p:string)=>{setPage(p);setDrawer(false);};
 const ask=async(name:string,f:()=>Promise<any>)=>{if(await confirm(`Delete "${name}"?`))await run(f);};
 const act=(kind:string,action:string,summary:string,f:()=>Promise<any>)=>run(async()=>{await f();hs.log(action,kind,summary);});
 const del=async(kind:string,name:string,f:()=>Promise<any>,note='')=>{if(await confirm(`Delete "${name}"?${note}`))await act(kind,'deleted',name,f);};
 const cascadeNote=(n:number)=>n?` This also permanently deletes ${n} linked ${n===1?'entry':'entries'} (income, expenses and transfers).`:'';
 const saveAccount=(a:Acc,openingIncome:number)=>act('account',ac.accs.some(x=>x.id===a.id)?'edited':'added',a.name,async()=>{
  await ac.save(a);
  if(openingIncome>0){if(!cs.cats.some(c=>c.id==='opening'))await cs.save({id:'opening',name:'Opening balance',tag:'#opening',icon:'Landmark',color:'#6d5dfc',type:'income'});
   await save({type:'income',amount:openingIncome,date:TxHelper.isoDate(new Date()),categoryId:'opening',accountId:a.id,note:'Opening balance'} as any);}});
 const ensureCat=async(id:string,name:string,type:'expense'|'income',icon:string,color:string)=>{if(!cs.cats.some(c=>c.id===id))await cs.save({id,name,tag:'#'+id,icon,color,type});};
 const deleteEntry=(id:string)=>{const t=txAll.find(x=>x.id===id);if(t)del('entry',label(t),()=>remove(id));};
 const salaryId=`salary-${monthKey}`,salaryLinked=report.some(t=>t.id===salaryId);
 const syncSalary=async(salary:number,accountId:string)=>{if(salary>0&&accountId){await ensureCat('salary','Salary','income','Wallet','#34c58a');await save({id:salaryId,type:'income',amount:salary,date:`${monthKey}-01`,categoryId:'salary',accountId,note:'Salary'} as any);}else await remove(salaryId);};
 const saveBalance=(v:{carried:number;salary:number},by:string,accountId:string)=>act('balance','edited',`${monthKey} by ${by||'Unknown'}`,async()=>{await mo.save({...v,salaryAccount:accountId},by);await syncSalary(v.salary,accountId);});
 const saveCard=(a:Acc)=>act('card',ac.accs.some(x=>x.id===a.id)?'edited':'added',a.name,()=>ac.save(a));
 const removeCard=async(id:string)=>{const ids=await related('account',id),mine=em.list.filter(e=>e.cardId===id);
  await del('card',accOf(id).name,async()=>{await purge(ids);for(const e of mine)await em.remove(e.id);await ac.remove(id);if(acc===id)setAcc('');},cascadeNote(ids.length)+(mine.length?` Its ${mine.length} EMI plan${mine.length===1?'':'s'} will be removed too.`:''));};
 const saveEmi=(e:any)=>act('emi',e.id?'edited':'added',e.product,async()=>{const id=e.id||'emi'+Date.now().toString(36);await em.save({...e,id},id);});
 const payEmi=(e:Emi)=>act('emi','edited',`${e.product} EMI ${e.paid+1}/${e.months}`,async()=>{await ensureCat('emi','EMI','expense','CreditCard','#f59e0b');await save({id:`emi-${e.id}-${e.paid+1}`,type:'expense',amount:e.amount,date:TxHelper.isoDate(new Date()),categoryId:'emi',accountId:e.cardId,note:`EMI ${e.paid+1}/${e.months} · ${e.product}`} as any);await em.save({...e,paid:e.paid+1},e.id);});
 const undoEmi=(e:Emi)=>act('emi','edited',`${e.product} EMI ${e.paid} undone`,async()=>{await remove(`emi-${e.id}-${e.paid}`);await em.save({...e,paid:e.paid-1},e.id);});
 const removeEmi=(e:Emi)=>del('emi',e.product,async()=>{await purge(Array.from({length:e.paid},(_,i)=>`emi-${e.id}-${i+1}`));await em.remove(e.id);},e.paid?` Its ${e.paid} recorded payment${e.paid===1?'':'s'} will be removed too.`:'');
 const payBill=(cardId:string,fromId:string,amount:number)=>act('card','edited',`bill payment ${Format.amount(amount)}`,async()=>{await ensureCat('cardbill','Card bill','expense','CreditCard','#6d5dfc');await save({type:'transfer',amount,date:TxHelper.isoDate(new Date()),categoryId:'cardbill',accountId:fromId,toAccountId:cardId,note:'Card bill payment'} as any);});
 const debtTx=(d:Debt,key:string,amount:number,date:string,note:string,flow:'in'|'out')=>save({id:`debt-${d.id}-${key}`,type:flow==='in'?'income':'expense',amount,date,categoryId:'debt',accountId:d.accountId,note:`${d.person}: ${note}`,debtId:d.id} as any);
 const syncDebtOpen=async(d:Debt)=>{if(d.accountId){await ensureCat('debt','Debt','expense','HandCoins','#8b5cf6');await debtTx(d,'open',d.amount,d.date,d.direction==='given'?'Lent':'Borrowed',d.direction==='given'?'out':'in');}else await remove(`debt-${d.id}-open`);};
 const saveDebt=(d:Debt)=>act('debt',d.id?'edited':'added',`${d.person} (${d.direction})`,async()=>{const id=d.id||'debt'+Date.now().toString(36),full={...d,id};await dbt.save(full,id);await syncDebtOpen(full);});
 const addPayment=(d:Debt,p:{date:string;amount:number;note:string})=>act('debt','edited',`${d.person}: payment ${Format.amount(p.amount)}`,async()=>{const pid='p'+Date.now().toString(36);await dbt.save({...d,payments:[...d.payments,{id:pid,...p}]},d.id);
  if(d.accountId){await ensureCat('debt','Debt','expense','HandCoins','#8b5cf6');await debtTx(d,pid,p.amount,p.date,p.note||(d.direction==='given'?'Received back':'Repaid'),d.direction==='given'?'in':'out');}});
 const removePayment=(d:Debt,pid:string)=>del('debt','this payment',async()=>{await dbt.save({...d,payments:d.payments.filter(x=>x.id!==pid)},d.id);await remove(`debt-${d.id}-${pid}`);});
 const removeDebt=(d:Debt)=>del('debt',d.person,async()=>{await purge([`debt-${d.id}-open`,...d.payments.map(p=>`debt-${d.id}-${p.id}`)]);await dbt.remove(d.id);},' Entries it created in your account are removed too.');
 const label=(t:Partial<Tx>)=>`${catOf(t.categoryId||'').name} ${Format.amount(t.amount??0)}`;
 if(!ready)return null;
 if(configured&&!user)return <div className="login"><div className="card"><h2>Lifestyle Tracker</h2><p className="muted">Sign in to sync your entries across devices.</p><button className="btn" onClick={()=>signInWithGoogle().catch(e=>alert('Sign-in failed: '+(e?.message??e)))}>Continue with Google</button></div></div>;
 const isCurrent=y===now.getFullYear()&&m===now.getMonth();
 const shown=acc?tx.filter(t=>t.accountId===acc):tx,shownReport=acc?report.filter(t=>t.accountId===acc):report;
 const photo=st.photo||user?.photoURL,nm=st.name||user?.displayName;
 const screens:Record<string,JSX.Element>={
  Dashboard:<Dashboard tx={shownReport} y={y} m={m} name={nm?.split(' ')[0]||'there'} onAll={()=>go('Transactions')} carried={acc?0:mo.carried} salary={acc||salaryLinked?0:mo.salary}/>,
  Transactions:<Transactions tx={shown} y={y} m={m} onEdit={setEdit} onDelete={deleteEntry}/>,
  Categories:<Categories cats={cs.cats} tx={shownReport} save={c=>act('category',cs.cats.some(x=>x.id===c.id)?'edited':'added',c.name,()=>cs.save(c))} remove={async id=>{const ids=await related('category',id);await del('category',catOf(id).name,async()=>{await purge(ids);await cs.remove(id);},cascadeNote(ids.length));}}/>,
  Balance:<Balance report={report} allTx={txAll} accounts={ac.accs} debts={dbt.list} y={y} m={m} defaultName={nm||''} onSave={saveBalance} mo={{...mo,
   restore:(l,by)=>saveBalance({carried:l.carried,salary:l.salary},by,mo.salaryAccount||''),
   removeLog:l=>del('balance',`${monthKey} entry by ${l.addedBy}`,async()=>{await mo.removeLog(l);if(mo.log[0]?.id===l.id)await syncSalary(mo.log[1]?.salary??0,mo.salaryAccount||'');},' The month goes back to the previous entry\'s values.')}}/>,
  Accounts:<Accounts accs={ac.accs.filter(a=>a.type!=='credit')} tx={tx} allTx={txAll} save={saveAccount} remove={async id=>{const ids=await related('account',id);await del('account',accOf(id).name,async()=>{await purge(ids);await ac.remove(id);if(acc===id)setAcc('');},cascadeNote(ids.length));}} onOpen={id=>{setAcc(id);go('Transactions');}}/>,
  Investments:<Investments list={hd.list} save={h=>act('investment',h.id?'edited':'added',h.name,()=>hd.save(h))} remove={id=>{const h=hd.list.find(x=>x.id===id);if(h)del('investment',h.name,()=>hd.remove(id));}}/>,
  Calendar:<Calendar tx={shown} y={y} m={m} onAdd={d=>setEdit({date:d})} onEdit={setEdit} onJump={(yy,mm)=>{setY(yy);setM(mm);}}/>,
  Cards:<Cards cards={ac.accs.filter(a=>a.type==='credit')} accounts={ac.accs} allTx={txAll} emis={em.list} y={y} m={m} saveCard={saveCard} removeCard={removeCard} saveEmi={saveEmi} removeEmi={removeEmi} payEmi={payEmi} undoEmi={undoEmi} addSpend={id=>setEdit({accountId:id})} editTx={setEdit} deleteTx={deleteEntry} payBill={payBill}/>,
  Debts:<Debts debts={dbt.list} accounts={ac.accs} save={saveDebt} remove={removeDebt} addPayment={addPayment} removePayment={removePayment}/>,
  'Gold rate':<Gold premium={st.goldPremium??15} onPremium={n=>st.save({goldPremium:n})}/>,
  Cycle:<Cycle periods={cp.list} logs={sl.list} savePeriod={p=>run(()=>cp.save(p))} removePeriod={id=>ask('this period',()=>cp.remove(id))} saveLog={l=>run(()=>sl.save(l,l.date))} removeLog={d=>ask('this day\'s log',()=>sl.remove(d))} cfg={{cycleLength:st.cycleLength??28,periodLength:st.periodLength??5}} saveCfg={st.save}/>,
  'To-do':<TodoPage todos={td.list} save={t=>run(()=>td.save(t))} patch={t=>{td.save(t);}} remove={t=>ask(t.title,()=>td.remove(t.id))} clearDone={()=>{const d=td.list.filter(t=>t.done);if(d.length)ask('all completed tasks',async()=>{for(const t of d)await td.remove(t.id);});}}/>,
  History:<History items={hs.items}/>,
  Settings:<SettingsPage st={st} save={st.save} mode={mode} accent={accent} onMode={pickMode} onAccent={pickAccent} user={user} scanOrphans={()=>findOrphans(ac.accs.map(a=>a.id),cs.cats.map(c=>c.id))} purgeEntries={ids=>ask(`${ids.length} orphaned ${ids.length===1?'entry':'entries'}`,()=>purge(ids))}/>};
 return <div className="app-bg flex min-h-screen text-fg">
  {drawer&&<div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={()=>setDrawer(false)}/>}
  <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col gap-1 overflow-hidden border-r border-line side-glass p-3 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 md:transition-[width] ${drawer?'translate-x-0':'-translate-x-full'} ${collapsed?'md:w-16':'md:w-64'}`}>
   <IconTipButton label={collapsed?'Expand sidebar':'Collapse sidebar'} className={`mb-1 hidden size-8 place-items-center rounded-lg text-muted hover:bg-line/50 md:grid ${collapsed?'self-center':'self-end'}`} onClick={()=>setCollapsed(c=>{localStorage.sb=c?'0':'1';return !c;})}>{collapsed?<ChevronsRight size={18}/>:<ChevronsLeft size={18}/>}</IconTipButton>
   <div className="my-2 flex flex-col items-center gap-2">
    {photo?<img src={photo} alt="" className={`rounded-full object-cover ${collapsed?'size-16 md:size-9':'size-16'}`}/>:<span className={`grid place-items-center rounded-full text-2xl text-white ${collapsed?'size-16 md:size-9 md:text-sm':'size-16'}`} style={{background:'var(--grad)'}}>{(nm||'D')[0]}</span>}
    <span className={`text-sm font-medium ${collapsed?'md:hidden':''}`}>{nm||'Demo mode'}</span></div>
   <button onClick={()=>{setEdit({});setDrawer(false);}} aria-label="Add new" className={`mb-2 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white ${collapsed?'md:px-0':''}`} style={{background:'var(--grad)'}}><Plus size={16}/><span className={`[font-weight:var(--nav-weight,500)] ${collapsed?'md:hidden':''}`}>Add new</span></button>
   <nav aria-label="Pages" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{NAV.map(([n,I])=><NavItem key={n} label={n} icon={I} active={page===n} collapsed={collapsed} onClick={()=>go(n)}/>)}</nav>
   <ThemeToggle mode={mode} onChange={pickMode} collapsed={collapsed}/>
   {user&&<NavItem label="Log out" icon={LogOut} collapsed={collapsed} onClick={()=>signOutEverywhere()}/>}</aside>
  <main className="min-w-0 flex-1 p-4 pb-28 md:p-6 md:pb-6">
   <header className="mb-5 flex flex-wrap items-center justify-between gap-3">{page==='Dashboard'?<span/>:<h1 className="text-2xl font-semibold">{PAGES_WITHOUT_PERIOD.includes(page)?page:'My '+page}</h1>}
    {!PAGES_WITHOUT_PERIOD.includes(page)&&<div className="flex w-full items-center gap-2 sm:w-auto">
     <Select className="min-w-0 flex-1 sm:w-40 sm:flex-none" label="Account" value={acc} onChange={setAcc} options={[{value:'',label:'All accounts'},...accountOptions(accounts)]}/>
     <Select className="min-w-0 flex-1 sm:w-36 sm:flex-none" label="Month" value={String(m)} onChange={v=>setM(+v)} options={MONTHS.map((n,i)=>({value:String(i),label:n}))}/>
     <Select className="w-24 shrink-0" label="Year" value={String(y)} onChange={v=>setY(+v)} options={[y-2,y-1,y,y+1].map(v=>({value:String(v),label:String(v)}))}/>
     <button className="icon grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-card/80 text-accent disabled:opacity-40" aria-label="Jump to current month" disabled={isCurrent} onClick={()=>{setY(now.getFullYear());setM(now.getMonth());}}><CalendarCheck size={18}/></button></div>}</header>
   {screens[page]}</main>
  <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 px-3 md:hidden" style={{paddingBottom:'max(0.5rem,env(safe-area-inset-bottom))'}}>
   <div className="glass relative flex items-end rounded-3xl px-2 pb-2 pt-3">
    <TabButton label="Home" icon={LayoutDashboard} active={page==='Dashboard'} onClick={()=>go('Dashboard')}/><TabButton label="Transactions" icon={ArrowLeftRight} active={page==='Transactions'} onClick={()=>go('Transactions')}/>
    <span className="w-16"/>
    <TabButton label="Invest" icon={TrendingUp} active={page==='Investments'} onClick={()=>go('Investments')}/><TabButton label="Menu" icon={Menu} active={drawer} onClick={()=>setDrawer(d=>!d)}/>
    <button aria-label="Add new" onClick={()=>setEdit({})} className="absolute -top-6 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full text-white shadow-xl ring-4 ring-bg" style={{background:'var(--grad)'}}><Plus size={26}/></button></div></nav>
  {edit&&<Entry init={edit} onClose={()=>setEdit(null)} onSave={async t=>{await act('entry',t.id?'edited':'added',label(t),()=>save(t));setEdit(null);}}/>}</div>;}
