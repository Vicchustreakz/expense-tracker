export type TxType='expense'|'income'|'transfer';
export interface Tx{id:string;date:string;categoryId:string;accountId:string;type:TxType;amount:number;note?:string;toAccountId?:string}
export interface Cat{id:string;name:string;tag:string;icon:string;color:string;type:'expense'|'income'}
export interface Acc{id:string;name:string;type:'bank'|'cash'|'card'|'wallet'|'savings';icon:string;color:string;opening:number}
export interface Period{id:string;start:string;end:string}
export interface SymptomLog{id:string;date:string;flow:string;mood:string;symptoms:string[];note:string}
export interface Subtask{id:string;text:string;done:boolean}
export interface Todo{id:string;title:string;notes:string;due:string;priority:'low'|'medium'|'high';list:string;tags:string[];subtasks:Subtask[];repeat:'none'|'daily'|'weekly'|'monthly';done:boolean;doneAt:number;pinned:boolean;createdAt:number}
