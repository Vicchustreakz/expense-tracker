import {useLiveList} from './useLiveList';import {accounts,defaultAccounts,setAccounts} from './data';import type {Acc} from './types';
export function useAccounts(uid:string|null){
 const r=useLiveList<Acc>(uid,{items:accounts,defaults:defaultAccounts,set:setAccounts,localKey:'accs',name:'accounts'});
 return {accs:r.items,save:r.save,remove:r.remove,loaded:r.loaded};}
