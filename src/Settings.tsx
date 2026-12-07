import {useEffect,useState} from 'react';import {Capacitor} from '@capacitor/core';import type {User} from 'firebase/auth';
import {GRADS,FONTS} from './data';import {ThemeToggle,Segmented,Select,Checkbox} from './components';import {pwa} from './pwa';import type {S} from './useSettings';
const SW=['#6d5dfc','#06b6d4','#34c58a','#eab308','#f59e0b','#ef5b6b','#ec4899','#a855f7'];
const CUR=['$','€','£','₹','¥'];
export default function Settings({st,save,mode,accent,onMode,onAccent,user,scanOrphans,purgeEntries}:{st:S;save:(p:S)=>void;mode:string;accent:string;onMode:(v:string)=>void;onAccent:(v:string)=>void;user:User|null;scanOrphans:()=>Promise<string[]>;purgeEntries:(ids:string[])=>void}){
 const [name,setName]=useState(st.name??'');useEffect(()=>setName(st.name??''),[st.name]);
 const [orphans,setOrphans]=useState<string[]|null>(null),[,tick]=useState(0);useEffect(()=>pwa.subscribe(()=>tick(n=>n+1)),[]);
 const c=st.currency||'$',font=st.font||'system';
 const pick=(f:File)=>{const img=new Image();img.onload=()=>{const k=document.createElement('canvas');k.width=k.height=128;const s=Math.min(img.width,img.height);k.getContext('2d')!.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,128,128);save({photo:k.toDataURL('image/jpeg',.8)});URL.revokeObjectURL(img.src);};img.src=URL.createObjectURL(f);};
 return <div className="bal">
  <div className="card"><h3>Appearance</h3><p className="muted">Saved to your account, so every device uses the same look.</p>
   <ThemeToggle mode={mode} onChange={onMode}/>
   <div className="my-2 px-3"><Checkbox checked={mode==='black'} onChange={v=>onMode(v?'black':'dark')}>Pure black background (AMOLED)</Checkbox></div>
   <p className="muted">Accent color</p>
   <div className="sw">{SW.map(x=><button key={x} aria-label={x} className={accent===x?'on':''} style={{background:x}} onClick={()=>onAccent(x)}/>)}<input type="color" value={accent} onChange={e=>onAccent(e.target.value)} aria-label="Custom accent color"/></div></div>
  <div className="card"><h3>Gradient</h3><p className="muted">Adds a gradient to buttons, the sidebar and headings.</p>
   <div className="mt-3 flex flex-wrap items-center gap-3"><button className={`h-9 rounded-full border px-4 text-sm ${!st.gradient?'border-accent text-accent':'border-line text-muted'}`} aria-pressed={!st.gradient} onClick={()=>save({gradient:''})}>None</button>{Object.entries(GRADS).map(([n,g])=><button key={n} title={n} aria-label={n+' gradient'} aria-pressed={st.gradient===n} className={`size-9 rounded-full transition ${st.gradient===n?'ring-2 ring-fg ring-offset-2 ring-offset-card':''}`} style={{background:`linear-gradient(135deg,${g[0]},${g[1]})`}} onClick={()=>save({gradient:n})}/>)}</div></div>
  <div className="card"><h3>Frosted glass</h3><p className="muted">Apple-style translucent panels. Raise the slider for more transparency and blur.</p>
   <div className="px-3"><Checkbox checked={st.glassOn!==false} onChange={v=>save({glassOn:v})}>Glass effect</Checkbox></div>
   <label className="mt-3 flex flex-col gap-1 text-xs text-muted">Transparency {st.glass??55}%<input type="range" min={0} max={100} value={st.glass??55} disabled={st.glassOn===false} className="accent-accent" onChange={e=>save({glass:+e.target.value})}/></label></div>
  <div className="card"><h3>Text</h3><p className="muted">Font, size and sidebar text weight.</p>
   <Select label="Font" value={font} onChange={v=>save({font:v})} options={Object.entries(FONTS).map(([k,f])=>({value:k,label:f.label}))}/>
   <p className="my-3 text-sm" style={{fontFamily:FONTS[font]?.stack}}>The quick brown fox jumps over the lazy dog. ₹12,345.67</p>
   <p className="mb-1 text-xs text-muted">Text size</p><Segmented value={st.fontSize||'medium'} onChange={v=>save({fontSize:v})} options={[['small','Small'],['medium','Medium'],['large','Large']]}/>
   <p className="mb-1 mt-3 text-xs text-muted">Sidebar text weight</p><Segmented value={String(st.navWeight??500)} onChange={v=>save({navWeight:+v})} options={[['400','Normal'],['500','Medium'],['600','Semibold'],['700','Bold']]}/></div>
  <div className="card"><h3>Currency</h3><p className="muted">Shown after every amount.</p>
   <div className="row">{CUR.map(x=><button key={x} className={'ghost'+(c===x?' on':'')} aria-pressed={c===x} onClick={()=>save({currency:x})}>{x}</button>)}
    <input style={{width:80}} maxLength={4} aria-label="Custom currency symbol" placeholder="Custom" value={CUR.includes(c)?'':c} onChange={e=>save({currency:e.target.value||'$'})}/></div></div>
  <div className="card"><h3>Profile</h3><div className="row"><span className="avp">{(st.photo||user?.photoURL)?<img src={st.photo||user?.photoURL||''} alt="" width={56} height={56}/>:(st.name||'D')[0]}</span><label className="ghost file">Upload photo<input hidden type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&pick(e.target.files[0])}/></label>{st.photo&&<button className="ghost" onClick={()=>save({photo:''})}>Remove</button>}</div>
   <label>Display name<input value={name} placeholder={user?.displayName??'Your name'} onChange={e=>setName(e.target.value)} onBlur={()=>name!==(st.name??'')&&save({name})}/></label>
   <p className="muted">{user?.email?`Signed in with Google as ${user.email}.`:'Demo mode. Sign in with Google to sync these settings across devices.'}</p></div>
  {!Capacitor.isNativePlatform()&&<div className="card"><h3>Install app</h3>{pwa.isStandalone()?<p className="muted">Installed. You are using the app version.</p>:pwa.canInstall()?<><p className="muted">Add it to your home screen or desktop. It opens in its own window and works offline.</p><button className="btn" onClick={()=>pwa.install()}>Install on this device</button></>:<p className="muted">In Chrome, open the menu (⋮) and choose Install app or Add to Home screen.</p>}</div>}
  <div className="card"><h3>Data cleanup</h3><p className="muted">Finds entries linked to an account or category that was deleted earlier.</p>
   <button className="ghost" onClick={async()=>setOrphans(await scanOrphans())}>Check now</button>
   {orphans&&(orphans.length===0?<p className="muted">Nothing to clean up.</p>:<><p>{orphans.length} orphaned {orphans.length===1?'entry':'entries'} found.</p><button className="btn" onClick={()=>{purgeEntries(orphans);setOrphans(null);}}>Delete them</button></>)}</div></div>;}
