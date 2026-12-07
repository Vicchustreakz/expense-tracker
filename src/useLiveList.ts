import {useEffect,useState} from 'react';import {collection,onSnapshot,setDoc,deleteDoc,doc,getDoc,writeBatch,CollectionReference} from 'firebase/firestore';import {configured,db} from './firebase';import {compact} from './helpers';
interface Store<T>{items:T[];defaults:T[];set:(l:T[])=>void;localKey:string;name:string}
/** Seeds the starter rows once per user (flag in users/{uid}/meta), so deleting them never brings them back. */
async function seedOnce<T extends {id:string}>(uid:string,name:string,col:CollectionReference,defaults:T[]){
 const flag=doc(db,'users',uid,'meta',name);if((await getDoc(flag)).exists())return false;
 const b=writeBatch(db);defaults.forEach(d=>b.set(doc(col,d.id),d));b.set(flag,{seeded:true});await b.commit();return true;}
/** Shared engine for categories and accounts: a live per-user list mirrored into a module-level array. */
export function useLiveList<T extends {id:string}>(uid:string|null,s:Store<T>){
 const live=configured&&!!uid;const [loaded,setLoaded]=useState(!live),[,bump]=useState(0);
 const apply=(l:T[])=>{s.set(l);bump(n=>n+1);};
 useEffect(()=>{
  if(!live){apply(JSON.parse(localStorage[s.localKey]||'null')??s.defaults);setLoaded(true);return;}
  setLoaded(false);const col=collection(db,'users',uid!,s.name);
  return onSnapshot(col,snap=>{
   if(snap.empty&&snap.metadata.fromCache)return; // wait for the server before treating the list as empty
   if(snap.empty){seedOnce(uid!,s.name,col,s.defaults).then(seeded=>{if(!seeded){apply([]);setLoaded(true);}});return;}
   apply(snap.docs.map(d=>({...d.data(),id:d.id}) as T));setLoaded(true);});},[uid,live]);
 const persist=(l:T[])=>{localStorage[s.localKey]=JSON.stringify(l);apply(l);};
 const save=async(item:T)=>{if(live){await setDoc(doc(db,'users',uid!,s.name,item.id),compact(item));return;}persist(s.items.some(x=>x.id===item.id)?s.items.map(x=>x.id===item.id?item:x):[...s.items,item]);};
 const remove=async(id:string)=>{if(live){await deleteDoc(doc(db,'users',uid!,s.name,id));return;}persist(s.items.filter(x=>x.id!==id));};
 return {items:s.items,save,remove,loaded};}
