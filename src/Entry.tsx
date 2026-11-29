import {useState} from 'react';import {categories,accounts} from './data';import {Select,DatePicker} from './components';import {TxHelper} from './helpers';import type {Tx,TxType} from './types';
const TYPE_OPTIONS=[{value:'expense',label:'Expense'},{value:'income',label:'Income'},{value:'transfer',label:'Transfer'}];
export default function Entry({init,onSave,onClose}:{init:Partial<Tx>;onSave:(t:any)=>void;onClose:()=>void}){
 const [f,setF]=useState<any>({type:'expense' as TxType,amount:'',date:TxHelper.isoDate(new Date()),categoryId:categories.find(c=>c.type==='expense')?.id??'',accountId:accounts[0]?.id??'',note:'',...init});
 const set=(k:string)=>(v:string)=>setF({...f,[k]:v});
 const changeType=(t:string)=>setF({...f,type:t,categoryId:categories.find(c=>t==='transfer'||c.type===t)?.id??f.categoryId});
 const submit=(e:React.FormEvent)=>{e.preventDefault();const r={...f,amount:Math.abs(+f.amount)};
  if(r.type==='transfer'){if(!r.toAccountId||r.toAccountId===r.accountId)r.toAccountId=accounts.find(a=>a.id!==r.accountId)?.id;}else delete r.toAccountId;
  if(r.toAccountId===undefined)delete r.toAccountId;onSave(r);};
 return <div className="modal" onClick={onClose}><form className="card form" onClick={e=>e.stopPropagation()} onSubmit={submit}>
  <h3>{f.id?'Edit entry':'Add entry'}</h3>
  <Select label="Type" value={f.type} onChange={changeType} options={TYPE_OPTIONS}/>
  <input type="number" step="0.01" min="0" required placeholder="Amount" value={f.amount} onChange={e=>set('amount')(e.target.value)}/>
  <DatePicker label="Date" value={f.date} onChange={set('date')} clearable={false}/>
  <Select label="Category" value={f.categoryId} onChange={set('categoryId')} options={categories.filter(c=>f.type==='transfer'||c.type===f.type).map(c=>({value:c.id,label:c.name}))}/>
  <Select label="Account" value={f.accountId} onChange={set('accountId')} options={accounts.map(a=>({value:a.id,label:a.name}))}/>
  {f.type==='transfer'&&<Select label="Transfer to" value={f.toAccountId??''} onChange={set('toAccountId')} options={[{value:'',label:'Transfer to…'},...accounts.filter(a=>a.id!==f.accountId).map(a=>({value:a.id,label:a.name}))]}/>}
  <input placeholder="Note" value={f.note} onChange={e=>set('note')(e.target.value)}/>
  <div className="row"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="btn">Save entry</button></div></form></div>;}
