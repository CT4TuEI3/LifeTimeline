import {create} from 'zustand'
import {demo,now,type Project,type LifeEvent,type Category} from '../domain/model'
type State={project:Project;past:Project[];future:Project[];dirty:boolean;replace:(p:Project,dirty?:boolean)=>void;change:(fn:(p:Project)=>Project)=>void;saveEvent:(e:LifeEvent)=>void;remove:(id:string)=>void;saveCategory:(c:Category)=>void;undo:()=>void;redo:()=>void;markSaved:()=>void}
export const useStore=create<State>((set,get)=>({
 project:demo(),past:[],future:[],dirty:false,
 replace:(project,dirty=false)=>set({project,past:[],future:[],dirty}),
 change:fn=>set(s=>({project:{...fn(s.project),updatedAt:now()},past:[...s.past.slice(-49),s.project],future:[],dirty:true})),
 saveEvent:e=>get().change(p=>({...p,events:p.events.some(x=>x.id===e.id)?p.events.map(x=>x.id===e.id?e:x):[...p.events,e]})),
 remove:id=>get().change(p=>({...p,events:p.events.filter(e=>e.id!==id)})),
 saveCategory:c=>get().change(p=>({...p,categories:p.categories.some(x=>x.id===c.id)?p.categories.map(x=>x.id===c.id?c:x):[...p.categories,c]})),
 undo:()=>set(s=>s.past.length?{project:s.past.at(-1)!,past:s.past.slice(0,-1),future:[s.project,...s.future],dirty:true}:s),
 redo:()=>set(s=>s.future.length?{project:s.future[0],past:[...s.past,s.project],future:s.future.slice(1),dirty:true}:s),
 markSaved:()=>set({dirty:false})
}))
