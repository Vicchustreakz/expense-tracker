import {useEffect,useState} from 'react';
import {collection,query,orderBy,onSnapshot,addDoc,setDoc,deleteDoc,doc,writeBatch} from 'firebase/firestore';
import {configured,db} from './firebase';import {TxHelper,compact} from './helpers';import type {Tx} from './types';
export const sample=(y:number,m:number):Tx[]=>{const cs=['sport','grocery','shopping','education','bills','transport'],as=['bnp','cash','citi'];
 return Array.from({length:14},(_,i)=>({id:`s${y}${m}-${i}`,date:`${y}-${TxHelper.pad(m+1)}-${TxHelper.pad(1+(i*2)%28)}`,categoryId:i===5?'salary':cs[i%cs.length],accountId:as[i%3],type:i===5?'income':'expense',amount:i===5?2180:5+(i*37)%90} as Tx));};
export type LinkKind='account'|'category';
const linked=(t:Tx,k:LinkKind,id:string)=>k==='category'?t.categoryId===id:t.accountId===id||t.toAccountId===id;
const DEMO_KEY='demo_tx';
/** Demo mode (no Firebase keys): entries live in this browser's localStorage, like categories and accounts do. */
const loadDemo=():Tx[]=>{try{const s=localStorage[DEMO_KEY];if(s)return JSON.parse(s);}catch{/* fall through to samples */}
 const n=new Date(),p=new Date(n.getFullYear(),n.getMonth()-1,1);return [...sample(n.getFullYear(),n.getMonth()),...sample(p.getFullYear(),p.getMonth())];};
/** Loads every entry once (balances need the full history); screens filter by month themselves. */
export function useTx(uid:string|null){
 const live=configured&&!!uid;
 const [all,setAll]=useState<Tx[]>(()=>configured?[]:loadDemo());
 const col=()=>collection(db,'users',uid!,'transactions');
 useEffect(()=>{if(!live)return;
  return onSnapshot(query(col(),orderBy('date','desc')),s=>setAll(s.docs.map(d=>({...d.data(),id:d.id} as Tx))));},[uid,live]);
 useEffect(()=>{if(!configured)localStorage[DEMO_KEY]=JSON.stringify(all);},[all]);
 const save=async(t:Omit<Tx,'id'>&{id?:string})=>{const {id,...r}=t,data=compact(r);
  if(live){if(id)await setDoc(doc(db,'users',uid!,'transactions',id),data);else await addDoc(col(),data);return;}
  setAll(l=>id&&l.some(x=>x.id===id)?l.map(x=>x.id===id?{...data,id} as Tx:x):[{...data,id:id||'l'+Date.now()} as Tx,...l]);};
 const remove=async(id:string)=>{if(live)await deleteDoc(doc(db,'users',uid!,'transactions',id));else setAll(l=>l.filter(x=>x.id!==id));};
 /** Ids of every entry (any month) that uses an account or a category. */
 const related=async(k:LinkKind,id:string)=>all.filter(t=>linked(t,k,id)).map(t=>t.id);
 const purge=async(ids:string[])=>{
  if(!live){setAll(l=>l.filter(t=>!ids.includes(t.id)));return;}
  for(let i=0;i<ids.length;i+=400){const b=writeBatch(db);ids.slice(i,i+400).forEach(x=>b.delete(doc(db,'users',uid!,'transactions',x)));await b.commit();}};
 /** Entries that point at an account or category that no longer exists. */
 const findOrphans=async(accountIds:string[],categoryIds:string[])=>all.filter(t=>!accountIds.includes(t.accountId)||(!!t.toAccountId&&!accountIds.includes(t.toAccountId))||!categoryIds.includes(t.categoryId)).map(t=>t.id);
 return {all,save,remove,related,purge,findOrphans};}
