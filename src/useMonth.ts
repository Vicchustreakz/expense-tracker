import {useEffect,useState} from 'react';
import {doc,onSnapshot,setDoc,getDoc,getDocs,collection,query,where,orderBy,limit,addDoc} from 'firebase/firestore';
import {configured,db} from './firebase';import {sample} from './useTx';import {TxHelper} from './helpers';import type {Tx} from './types';
type M={carried:number;salary:number};
export interface BalanceLog{id:string;ts:number;month:string;carried:number;salary:number;addedBy:string}
const demo=(y:number,m:number):M=>JSON.parse(localStorage['mo'+TxHelper.monthKey(y,m)]||'{"carried":0,"salary":0}');
export function useMonth(uid:string|null,y:number,m:number){
 const live=configured&&!!uid,key=TxHelper.monthKey(y,m);
 const [mo,setMo]=useState<M>({carried:0,salary:0}),[all,setAll]=useState<BalanceLog[]>([]);
 useEffect(()=>{if(!live){setMo(demo(y,m));return;}
  return onSnapshot(doc(db,'users',uid!,'months',key),s=>setMo({carried:0,salary:0,...(s.data() as any)}));},[uid,y,m,live]);
 useEffect(()=>{if(!live){setAll(JSON.parse(localStorage.balog||'[]'));return;}
  return onSnapshot(query(collection(db,'users',uid!,'balanceLog'),orderBy('ts','desc'),limit(100)),s=>setAll(s.docs.map(d=>({...d.data(),id:d.id} as BalanceLog))));},[uid,live]);
 const save=async(v:M,addedBy='')=>{const changed=v.carried!==mo.carried||v.salary!==mo.salary;
  if(live)await setDoc(doc(db,'users',uid!,'months',key),v);else{localStorage['mo'+key]=JSON.stringify(v);setMo(v);}
  if(!changed)return;
  const entry={ts:Date.now(),month:key,carried:v.carried,salary:v.salary,addedBy:addedBy.trim()||'Unknown'};
  if(live)await addDoc(collection(db,'users',uid!,'balanceLog'),entry);
  else{const l=[{...entry,id:'b'+entry.ts},...JSON.parse(localStorage.balog||'[]')].slice(0,100);localStorage.balog=JSON.stringify(l);setAll(l);}};
 const prevClosing=async()=>{const py=m?y:y-1,pm=m?m-1:11,k=TxHelper.monthKey(py,pm);let pv:M,tx:Tx[];
  if(live){pv={carried:0,salary:0,...((await getDoc(doc(db,'users',uid!,'months',k))).data() as any)};
   const {from,to}=TxHelper.monthRange(py,pm);
   tx=(await getDocs(query(collection(db,'users',uid!,'transactions'),where('date','>=',from),where('date','<=',to)))).docs.map(d=>d.data() as Tx);}
  else{pv=demo(py,pm);tx=sample(py,pm);}
  return pv.carried+pv.salary+TxHelper.netChange(tx);};
 return {...mo,save,prevClosing,log:all.filter(l=>l.month===key)};}
