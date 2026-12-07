import {useLiveList} from './useLiveList';import {categories,defaultCategories,setCategories} from './data';import type {Cat} from './types';
export function useCategories(uid:string|null){
 const r=useLiveList<Cat>(uid,{items:categories,defaults:defaultCategories,set:setCategories,localKey:'cats',name:'categories'});
 return {cats:r.items,save:r.save,remove:r.remove,loaded:r.loaded};}
