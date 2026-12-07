import {useEffect,useState} from 'react';import {collection,onSnapshot,addDoc,setDoc,deleteDoc,doc} from 'firebase/firestore';import {configured,db} from './firebase';import {compact} from './helpers';
/** Generic per-user Firestore collection (users/{uid}/{name}); falls back to localStorage in demo mode. */
export function useCollection<T extends object>(uid:string|null,name:string){
 type Item=T&{id:string};const live=configured&&!!uid;const [list,setList]=useState<Item[]>([]);
 useEffect(()=>{if(!live){setList(JSON.parse(localStorage['col_'+name]||'[]'));return;}
  return onSnapshot(collection(db,'users',uid!,name),s=>setList(s.docs.map(d=>({...d.data(),id:d.id}) as Item)));},[uid,live,name]);
 const local=(l:Item[])=>{localStorage['col_'+name]=JSON.stringify(l);setList(l);};
 const save=async(item:T&{id?:string},id=item.id)=>{const {id:_omit,...raw}=item as any,rest=compact(raw);
  if(live){if(id)await setDoc(doc(db,'users',uid!,name,id),rest);else await addDoc(collection(db,'users',uid!,name),rest);return;}
  if(id&&list.some(x=>x.id===id))local(list.map(x=>x.id===id?{...rest,id}:x) as Item[]);else local([...list,{...rest,id:id||name+Date.now()}] as Item[]);};
 const remove=async(id:string)=>{if(live)await deleteDoc(doc(db,'users',uid!,name,id));else local(list.filter(x=>x.id!==id));};
 return {list,save,remove};}
