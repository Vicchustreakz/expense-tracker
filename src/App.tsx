import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { LayoutDashboard, ArrowLeftRight, Tags, Scale, Landmark, CalendarDays, Settings, Plus, LogOut, TrendingUp, History as HistoryIcon, ChevronsLeft, ChevronsRight, Menu, CalendarCheck, Flower2, ListChecks } from 'lucide-react';
import { auth, configured } from './firebase'; import { useTx } from './useTx'; import { accounts, catOf, accOf, GRADS } from './data'; import { Format, TxHelper, MONTHS } from './helpers';
import { NavItem, ThemeToggle, TabButton, Select } from './components';
import Transactions from './Transactions'; import Dashboard from './Dashboard'; import Balance from './Balance'; import Calendar from './Calendar';
import Categories from './Categories'; import Accounts from './Accounts'; import SettingsPage from './Settings'; import Investments from './Investments'; import History from './History'; import Cycle from './Cycle'; import TodoPage from './Todo'; import { useCollection } from './useCollection';
import Entry from './Entry'; import { useMonth } from './useMonth'; import { useCategories } from './useCategories'; import { useAccounts } from './useAccounts';
import { useSettings } from './useSettings'; import { useHoldings } from './useHoldings'; import { useHistory } from './useHistory'; import { useUI } from './ui'; import type { Tx, Period, SymptomLog, Todo } from './types';
const NAV = [['Dashboard', LayoutDashboard], ['Transactions', ArrowLeftRight], ['Categories', Tags], ['Balance', Scale], ['Accounts', Landmark], ['Investments', TrendingUp], ['Calendar', CalendarDays], ['Cycle', Flower2], ['To-do', ListChecks], ['History', HistoryIcon], ['Settings', Settings]] as const;
const PAGES_WITHOUT_PERIOD = ['Investments', 'History', 'Settings', 'Cycle', 'To-do'];
export default function App() {
  const now = new Date(), { confirm, run } = useUI();
  const [user, setUser] = useState<User | null>(null), [ready, setReady] = useState(!configured);
  const [page, setPage] = useState('Dashboard'), [y, setY] = useState(now.getFullYear()), [m, setM] = useState(now.getMonth()), [acc, setAcc] = useState('');
  const [mode, setMode] = useState(localStorage.mode || 'dark'), [accent, setAccent] = useState(localStorage.accent || '#6d5dfc'), [edit, setEdit] = useState<Partial<Tx> | null>(null);
  const [collapsed, setCollapsed] = useState(() => localStorage.sb ? localStorage.sb === '1' : window.innerWidth <= 1100), [drawer, setDrawer] = useState(false);
  useEffect(() => { if (configured) return onAuthStateChanged(auth, u => { setUser(u); setReady(true); }); }, []);
  const uid = user?.uid ?? null;
  const { tx, save, remove } = useTx(uid, y, m); const mo = useMonth(uid, y, m); const cs = useCategories(uid); const ac = useAccounts(uid); const st = useSettings(uid); const hd = useHoldings(uid); const hs = useHistory(uid); const cp = useCollection<Omit<Period, 'id'>>(uid, 'periods'); const sl = useCollection<Omit<SymptomLog, 'id'>>(uid, 'symptomLogs'); const td = useCollection<Omit<Todo, 'id'>>(uid, 'todos');
  useEffect(() => { if (st.mode) setMode(st.mode); if (st.accent) setAccent(st.accent); }, [st.mode, st.accent]);
  useEffect(() => {
    const r = document.documentElement, g = GRADS[st.gradient || '']; r.dataset.theme = mode; r.style.setProperty('--accent', accent);
    if (g) { r.dataset.grad = '1'; r.style.setProperty('--g1', g[0]); r.style.setProperty('--g2', g[1]); r.style.setProperty('--grad', `linear-gradient(135deg,${g[0]},${g[1]})`); }
    else { delete r.dataset.grad; r.style.removeProperty('--g1'); r.style.removeProperty('--g2'); r.style.setProperty('--grad', 'var(--accent)'); }
    localStorage.mode = mode; localStorage.accent = accent;
  }, [mode, accent, st.gradient]);
  const pickMode = (v: string) => { setMode(v); st.save({ mode: v }); }, pickAccent = (v: string) => { setAccent(v); st.save({ accent: v }); };
  const go = (p: string) => { setPage(p); setDrawer(false); };
  const ask = async (name: string, f: () => Promise<any>) => { if (await confirm(`Delete "${name}"?`)) await run(f); };
  const act = (kind: string, action: string, summary: string, f: () => Promise<any>) => run(async () => { await f(); hs.log(action, kind, summary); });
  const del = async (kind: string, name: string, f: () => Promise<any>, note = '') => { if (await confirm(`Delete "${name}"?${note}`)) await act(kind, 'deleted', name, f); };
  const label = (t: Partial<Tx>) => `${catOf(t.categoryId || '').name} ${Format.amount(t.amount ?? 0)}`;
  if (!ready) return null;
  if (configured && !user) return <div className="login"><div className="card"><h2>Expense Tracker</h2><p className="muted">Sign in to sync your entries across devices.</p><button className="btn" onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}>Continue with Google</button></div></div>;
  const isCurrent = y === now.getFullYear() && m === now.getMonth();
  const shown = acc ? tx.filter(t => t.accountId === acc) : tx;
  const photo = st.photo || user?.photoURL, nm = st.name || user?.displayName;
  const screens: Record<string, JSX.Element> = {
    Dashboard: <Dashboard tx={shown} y={y} m={m} name={nm?.split(' ')[0] || 'there'} onAll={() => go('Transactions')} carried={acc ? 0 : mo.carried} salary={acc ? 0 : mo.salary} />,
    Transactions: <Transactions tx={shown} y={y} m={m} onEdit={setEdit} onDelete={id => { const t = tx.find(x => x.id === id); if (t) del('entry', label(t), () => remove(id)); }} />,
    Categories: <Categories cats={cs.cats} tx={shown} save={c => act('category', cs.cats.some(x => x.id === c.id) ? 'edited' : 'added', c.name, () => cs.save(c))} remove={id => del('category', catOf(id).name, () => cs.remove(id), ' Its entries will show as Uncategorized.')} />,
    Balance: <Balance tx={tx} y={y} m={m} defaultName={nm || ''} mo={{ ...mo, save: (v, by) => act('balance', 'edited', `${TxHelper.monthKey(y, m)} by ${by || 'Unknown'}`, () => mo.save(v, by)) }} />,
    Accounts: <Accounts accs={ac.accs} tx={tx} save={a => act('account', ac.accs.some(x => x.id === a.id) ? 'edited' : 'added', a.name, () => ac.save(a))} remove={id => del('account', accOf(id).name, async () => { await ac.remove(id); if (acc === id) setAcc(''); }, ' Its entries will show as Deleted account.')} onOpen={id => { setAcc(id); go('Transactions'); }} />,
    Investments: <Investments list={hd.list} save={h => act('investment', h.id ? 'edited' : 'added', h.name, () => hd.save(h))} remove={id => { const h = hd.list.find(x => x.id === id); if (h) del('investment', h.name, () => hd.remove(id)); }} />,
    Calendar: <Calendar tx={shown} y={y} m={m} onAdd={d => setEdit({ date: d })} onEdit={setEdit} onJump={(yy, mm) => { setY(yy); setM(mm); }} />,
    Cycle: <Cycle periods={cp.list} logs={sl.list} savePeriod={p => run(() => cp.save(p))} removePeriod={id => ask('this period', () => cp.remove(id))} saveLog={l => run(() => sl.save(l, l.date))} removeLog={d => ask('this day\'s log', () => sl.remove(d))} cfg={{ cycleLength: st.cycleLength ?? 28, periodLength: st.periodLength ?? 5 }} saveCfg={st.save} />,
    'To-do': <TodoPage todos={td.list} save={t => run(() => td.save(t))} patch={t => { td.save(t); }} remove={t => ask(t.title, () => td.remove(t.id))} clearDone={() => { const d = td.list.filter(t => t.done); if (d.length) ask('all completed tasks', async () => { for (const t of d) await td.remove(t.id); }); }} />,
    History: <History items={hs.items} />,
    Settings: <SettingsPage st={st} save={st.save} mode={mode} accent={accent} onMode={pickMode} onAccent={pickAccent} user={user} />
  };
  return <div className="app-bg flex min-h-screen text-fg">
    {drawer && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setDrawer(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col gap-1 overflow-y-auto border-r border-line bg-card p-3 md:bg-card/70 backdrop-blur-xl transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 md:overflow-visible md:transition-[width] ${drawer ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'md:w-16' : 'md:w-64'}`}>
      <button className={`group relative mb-1 hidden size-8 place-items-center rounded-lg text-muted hover:bg-line/50 md:grid ${collapsed ? 'self-center' : 'self-end'}`} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(c => { localStorage.sb = c ? '0' : '1'; return !c; })}>{collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}<span className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-fg px-2 py-1 text-xs text-bg group-hover:block">{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span></button>
      <div className="my-2 flex flex-col items-center gap-2">
        {photo ? <img src={photo} alt="" className={`rounded-full object-cover ${collapsed ? 'size-16 md:size-9' : 'size-16'}`} /> : <span className={`grid place-items-center rounded-full text-2xl text-white ${collapsed ? 'size-16 md:size-9 md:text-sm' : 'size-16'}`} style={{ background: 'var(--grad)' }}>{(nm || 'D')[0]}</span>}
        <span className={`text-sm font-medium ${collapsed ? 'md:hidden' : ''}`}>{nm || 'Demo mode'}</span></div>
      <button onClick={() => { setEdit({}); setDrawer(false); }} aria-label="Add new" className={`mb-2 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white ${collapsed ? 'md:px-0' : ''}`} style={{ background: 'var(--grad)' }}><Plus size={16} /><span className={collapsed ? 'md:hidden' : ''}>Add new</span></button>
      {NAV.map(([n, I]) => <NavItem key={n} label={n} icon={I} active={page === n} collapsed={collapsed} onClick={() => go(n)} />)}
      <div className="flex-1" />
      <ThemeToggle mode={mode} onChange={pickMode} collapsed={collapsed} />
      {user && <NavItem label="Log out" icon={LogOut} collapsed={collapsed} onClick={() => signOut(auth)} />}</aside>
    <main className="min-w-0 flex-1 p-4 pb-28 md:p-6 md:pb-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">{page === 'Dashboard' ? <span /> : <h1 className="text-2xl font-semibold">{PAGES_WITHOUT_PERIOD.includes(page) ? page : 'My ' + page}</h1>}
        {!PAGES_WITHOUT_PERIOD.includes(page) && <div className="flex w-full items-center gap-2 sm:w-auto">
          <Select className="min-w-0 flex-1 sm:w-40 sm:flex-none" label="Account" value={acc} onChange={setAcc} options={[{ value: '', label: 'All accounts' }, ...accounts.map(a => ({ value: a.id, label: a.name }))]} />
          <Select className="min-w-0 flex-1 sm:w-36 sm:flex-none" label="Month" value={String(m)} onChange={v => setM(+v)} options={MONTHS.map((n, i) => ({ value: String(i), label: n }))} />
          <Select className="w-24 shrink-0" label="Year" value={String(y)} onChange={v => setY(+v)} options={[y - 2, y - 1, y, y + 1].map(v => ({ value: String(v), label: String(v) }))} />
          <button className="icon grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-card/80 text-accent disabled:opacity-40" aria-label="Jump to current month" disabled={isCurrent} onClick={() => { setY(now.getFullYear()); setM(now.getMonth()); }}><CalendarCheck size={18} /></button></div>}</header>
      {screens[page]}</main>
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 px-3 md:hidden" style={{ paddingBottom: 'max(0.5rem,env(safe-area-inset-bottom))' }}>
      <div className="relative flex items-end rounded-3xl border border-line bg-card/80 px-2 pb-2 pt-3 shadow-xl backdrop-blur-xl">
        <TabButton label="Home" icon={LayoutDashboard} active={page === 'Dashboard'} onClick={() => go('Dashboard')} /><TabButton label="Transactions" icon={ArrowLeftRight} active={page === 'Transactions'} onClick={() => go('Transactions')} />
        <span className="w-16" />
        <TabButton label="Invest" icon={TrendingUp} active={page === 'Investments'} onClick={() => go('Investments')} /><TabButton label="Menu" icon={Menu} active={drawer} onClick={() => setDrawer(d => !d)} />
        <button aria-label="Add new" onClick={() => setEdit({})} className="absolute -top-6 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full text-white shadow-xl ring-4 ring-bg" style={{ background: 'var(--grad)' }}><Plus size={26} /></button></div></nav>
    {edit && <Entry init={edit} onClose={() => setEdit(null)} onSave={async t => { await act('entry', t.id ? 'edited' : 'added', label(t), () => save(t)); setEdit(null); }} />}</div>;
}
