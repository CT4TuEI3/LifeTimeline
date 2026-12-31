import Papa from 'papaparse'
import {eventFrom,uid,validate,type Project,type Category} from '../domain/model'
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open('life-timeline',1);req.onupgradeneeded=()=>req.result.createObjectStore('project');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
export async function restore():Promise<Project|undefined>{const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('project');const req=tx.objectStore('project').get('current');req.onsuccess=()=>{try{resolve(req.result?validate(req.result):undefined)}catch(e){reject(e)}};req.onerror=()=>reject(req.error);tx.oncomplete=()=>d.close()})}
export async function cache(p:Project){const d=await db();return new Promise<void>((resolve,reject)=>{const tx=d.transaction('project','readwrite');tx.objectStore('project').put(p,'current');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>{d.close();reject(tx.error)}})}
export function download(text:string,name:string,type:string){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function csv(p:Project){return Papa.unparse(p.events.map(e=>({title:e.title,comment:e.comment??'',type:e.type,start:e.type==='point'?e.date:e.startDate,end:e.type==='point'?'':e.endDate??'',category:p.categories.find(c=>c.id===e.categoryId)?.name??''})),{columns:['title','type','start','end','category','comment'],escapeFormulae:true})}
export function importCsv(text:string,p:Project):Project{
 const result=Papa.parse<Record<string,string>>(text.replace(/^\uFEFF/,''),{header:true,skipEmptyLines:'greedy'})
 if(result.errors.length||!['title','type','start','end','category'].every(x=>result.meta.fields?.includes(x)))throw Error('CSV должен содержать колонки title, type, start, end, category.')
 const cats:Category[]=[...p.categories]
 const events=result.data.map((r,i)=>{try{if(!['point','interval'].includes(r.type))throw Error('Тип должен быть point или interval.');const name=r.category.trim();if(!name)throw Error('Категория обязательна.');let c=cats.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!c){c={id:uid(),name,color:'#7894BA',icon:'ellipsis'};cats.push(c)}return eventFrom({title:r.title,comment:r.comment??'',categoryId:c.id,type:r.type as 'point'|'interval',start:r.start,end:r.end,ongoing:r.type==='interval'&&!r.end})}catch(e){throw Error('Строка '+(i+2)+': '+(e as Error).message)}})
 return {...p,categories:cats,events:[...p.events,...events]}
}
export type Handle={name:string;getFile:()=>Promise<File>;createWritable:()=>Promise<{write:(s:string)=>Promise<void>;close:()=>Promise<void>}>}
type Pickers=Window & {showOpenFilePicker?: (o:unknown)=>Promise<Handle[]>;showSaveFilePicker?:(o:unknown)=>Promise<Handle>}
export const pickers=(typeof window==="undefined"?{}:window) as Pickers
export const fileTypes=[{description:'Life Timeline',accept:{'application/json':['.lifetimeline','.json']}}]
