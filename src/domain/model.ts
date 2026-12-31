export type Category={id:string;name:string;color:string;icon:string}
type Base={id:string;title:string;comment?:string;categoryId:string;createdAt:string;updatedAt:string}
export type LifeEvent=Base & ({type:'point';date:string}|{type:'interval';startDate:string;endDate:string|null})
export type Project={schemaVersion:1;id:string;name:string;createdAt:string;updatedAt:string;categories:Category[];events:LifeEvent[]}
export type Draft={title:string;comment?:string;categoryId:string;type:'point'|'interval';start:string;end:string;ongoing:boolean}
export const uid=():string=>crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now()
export const now=()=>new Date().toISOString()
export const DAY=86400000
export const day=(s:string)=>Date.parse(s+'T00:00:00Z')/DAY
export const iso=(n:number)=>new Date(Math.floor(n)*DAY).toISOString().slice(0,10)
export const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export const validDate=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(day(s))&&iso(day(s))===s
export const startOf=(e:LifeEvent)=>e.type==='point'?e.date:e.startDate
export const endOf=(e:LifeEvent)=>e.type==='point'?e.date:e.endDate
export const fmt=(s:string)=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(day(s)*DAY)).replace(' г.','')
export const categories:Category[]=[
 {id:'personal',name:'Личная жизнь',color:'#D99448',icon:'heart'},
 {id:'work',name:'Работа',color:'#527ED4',icon:'briefcase'},
 {id:'education',name:'Образование',color:'#9979D0',icon:'graduation-cap'},
 {id:'travel',name:'Путешествия',color:'#399F90',icon:'plane'},
 {id:'books',name:'Книги',color:'#C5749A',icon:'book-open'},
 {id:'film',name:'Кино и сериалы',color:'#7989B0',icon:'film'},
 {id:'games',name:'Игры',color:'#8270D6',icon:'gamepad-2'},
 {id:'health',name:'Здоровье',color:'#D67579',icon:'activity'},
 {id:'sport',name:'Спорт',color:'#76A25C',icon:'dumbbell'},
 {id:'shopping',name:'Покупки',color:'#B59A6B',icon:'shopping-bag'},
 {id:'creative',name:'Творчество',color:'#47A8BC',icon:'music'},
 {id:'other',name:'Другое',color:'#92929A',icon:'ellipsis'}]
export function empty():Project {return {schemaVersion:1,id:uid(),name:'Моя жизнь',createdAt:now(),updatedAt:now(),categories:categories.map(c=>({...c})),events:[]}}
export function eventFrom(d:Draft,id=uid(),createdAt=now()):LifeEvent {
 if(!d.title.trim()||!validDate(d.start)||!d.categoryId)throw Error('Укажите название, категорию и корректную дату.')
 if(d.type==='interval'&&!d.ongoing&&(!validDate(d.end)||d.end<d.start))throw Error('Дата окончания не может быть раньше начала.')
 const b={id,title:d.title.trim(),comment:d.comment??'',categoryId:d.categoryId,createdAt,updatedAt:now()}
 return d.type==='point'?{...b,type:'point',date:d.start}:{...b,type:'interval',startDate:d.start,endDate:d.ongoing?null:d.end}
}
export const toDraft=(e:LifeEvent):Draft=>({title:e.title,comment:e.comment??'',categoryId:e.categoryId,type:e.type,start:startOf(e),end:endOf(e)??'',ongoing:e.type==='interval'&&e.endDate===null})
export function demo():Project {
 const p=empty(), y=new Date().getFullYear(), date=(s:string)=>y+'-'+s
 const rows:[string,string,string,string?][]=[
 ['Начало курса английского','education','01-10',''],
 ['Чтение «Мастера и Маргариты»','books','01-18','03-05'],
 ['Работа над личным проектом','work','02-05','05-22'],
 ['День рождения','personal','03-14'],
 ['Просмотр «Тьмы»','film','03-01','04-12'],
 ['Поездка в Стамбул','travel','05-15','05-29'],
 ['Покупка гитары','shopping','06-08'],
 ['Летние тренировки','sport','06-01','08-20'],
 ['Поездка в Петербург','travel','07-17','07-24'],
 ['Чтение «1984»','books','08-10','09-05'],
 ['Новый проект','work','09-01',''],
 ['Концерт','creative','10-16'],
 ['Вечер с друзьями','personal','11-08'],
 ['Просмотр «Настоящего детектива»','film','11-12','12-08']]
 p.events=rows.map(([title,categoryId,s,e])=>eventFrom({title,categoryId,type:e===undefined?'point':'interval',start:date(s),end:e?date(e):'',ongoing:e===''}))
 return p
}
export function validate(v:unknown):Project {
 if(!v||typeof v!=='object')throw Error('Некорректный файл проекта.')
 const p=v as Project
 if(p.schemaVersion!==1||typeof p.id!=='string'||typeof p.name!=='string'||typeof p.createdAt!=='string'||typeof p.updatedAt!=='string'||!Array.isArray(p.categories)||!Array.isArray(p.events)||!p.categories.length)throw Error('Неподдерживаемый формат проекта.')
 const ids=new Set<string>()
 for(const c of p.categories){if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||typeof c.name!=='string'||!c.name.trim()||typeof c.icon!=='string'||!/^#[0-9a-f]{6}$/i.test(c.color))throw Error('Некорректная категория.');ids.add(c.id)}
 const seen=new Set<string>()
 for(const e of p.events){if(!e||typeof e.id!=='string'||seen.has(e.id)||typeof e.title!=='string'||!e.title.trim()||(e.comment!==undefined&&typeof e.comment!=='string')||!ids.has(e.categoryId)||typeof e.createdAt!=='string'||typeof e.updatedAt!=='string')throw Error('Некорректное событие.');seen.add(e.id);if(e.type==='point'){if(!validDate(e.date))throw Error('Некорректная дата.')}else if(e.type==='interval'){if(!validDate(e.startDate)||(e.endDate!==null&&(!validDate(e.endDate)||e.endDate<e.startDate)))throw Error('Некорректный интервал.')}else throw Error('Неизвестный тип события.')}
 return p
}
