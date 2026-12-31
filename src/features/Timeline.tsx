import {useEffect,useMemo,useRef,useState} from 'react'
import {scaleUtc} from 'd3-scale'
import {utcDay,utcWeek,utcMonth,utcYear} from 'd3-time'
import {ChevronLeft,ChevronRight,Minus,Plus,CalendarDays,Maximize2,MousePointer2, X, Pencil} from 'lucide-react'
import {DAY,day,iso,today,startOf,endOf,fmt,type LifeEvent,type Category} from '../domain/model'
import {lifeRange,mapMarks} from '../domain/timeline'
export const presets=[{label:'День',days:1},{label:'Неделя',days:7},{label:'Месяц',days:30},{label:'Год',days:365},{label:'Вся жизнь',days:0}]
type Props={events:LifeEvent[];allEvents:LifeEvent[];categories:Category[];edit:(e:LifeEvent)=>void;add:(date:string)=>void;move:(e:LifeEvent,delta:number,edge?:'start'|'end')=>void;view:{start:number;span:number};setView:(v:{start:number;span:number})=>void}
const format=(n:number,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('ru-RU',{...opts,timeZone:'UTC'}).format(new Date(n*DAY))
const clamp=(n:number,min:number,max:number)=>Math.min(Math.max(n,min),Math.max(min,max))
export default function Timeline({events,allEvents,categories,edit,add,move,view,setView}:Props){
 const ref=useRef<HTMLDivElement>(null),svgRef=useRef<SVGSVGElement>(null),cardRef=useRef<HTMLDivElement>(null)
 const [size,setSize]=useState({width:900,height:480}),[hover,setHover]=useState<string|null>(null),[selected,setSelected]=useState<string|null>(null)
 const [cardHeight,setCardHeight]=useState(150)
 const drag=useRef<{x:number;start:number;event?:LifeEvent;edge?:'start'|'end';delta:number}|null>(null)
 const [shift,setShift]=useState<{id:string;delta:number;edge?:'start'|'end'}|null>(null)
 useEffect(()=>{const el=ref.current;if(!el)return;const r=new ResizeObserver(([e])=>setSize({width:Math.max(300,e.contentRect.width),height:Math.max(260,e.contentRect.height)}));r.observe(el);return()=>r.disconnect()},[])
 const {start,span}=view,{width}=size,px=width/span,x=(d:number)=>(d-start)*px
 const todayN=day(today())
 const allRange=useMemo(()=>lifeRange(allEvents,todayN),[allEvents,todayN])
 const navigate=(v:{start:number;span:number})=>{setHover(null);setSelected(null);setView(v)}
 const zoom=(newSpan:number,anchor=.5)=>{const s=Math.min(36525,Math.max(1,newSpan));navigate({start:start+(span-s)*anchor,span:s})}
 const choose=(s:number)=>{if(!s){navigate(allRange);return}const center=start+span/2,d=new Date(center*DAY);if(s===365){const from=day(d.getUTCFullYear()+'-01-01');navigate({start:from,span:day((d.getUTCFullYear()+1)+'-01-01')-from})}else if(s===30){const from=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/DAY;navigate({start:from,span:Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)/DAY-from})}else navigate({start:Math.floor(center-s/2),span:s})}
 const scale=useMemo(()=>scaleUtc().domain([new Date(start*DAY),new Date((start+span)*DAY)]).range([0,width]),[start,span,width])
 const ticks=useMemo(()=>{const interval=span<=16?utcDay:span<=100?utcWeek:span<=730?utcMonth:utcYear.every(span>7300?5:span>3650?2:1)!;return scale.ticks(interval).map(d=>+d/DAY).filter(t=>t<start+span-.001)},[scale,span,start])
 const yearStarts=useMemo(()=>scale.ticks(utcYear).map(d=>+d/DAY).filter(t=>t<start+span-.001),[scale,start,span])
 const yearStartSet=useMemo(()=>new Set(yearStarts),[yearStarts])
 const marks=useMemo(()=>mapMarks(events,start,span,width),[events,start,span,width])
 const maxLane=Math.max(0,...marks.map(r=>r.lane)),rowH=25,axis=50,firstRow=axis+19
 const height=Math.max(size.height,firstRow+maxLane*rowH+58)
 const cat=(id:string)=>categories.find(c=>c.id===id)
 const startDate=new Date(start*DAY),endDate=new Date((start+span-0.001)*DAY)
 const isCalendarYear=startDate.getUTCMonth()===0&&startDate.getUTCDate()===1&&Math.abs(span-(day((startDate.getUTCFullYear()+1)+'-01-01')-day(startDate.getUTCFullYear()+'-01-01')))<.01
 const dateLabel=isCalendarYear?String(startDate.getUTCFullYear()):span>730?startDate.getUTCFullYear()+' — '+endDate.getUTCFullYear():span<=2?format(start,{day:'numeric',month:'long',year:'numeric'}):span<100?format(start,{day:'numeric',month:'short'})+' — '+format(start+span-1,{day:'numeric',month:'short',year:'numeric'}):format(start,{month:'short',year:'numeric'})+' — '+format(start+span-1,{month:'short',year:'numeric'})
 const onWheel=(e:WheelEvent)=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const rect=ref.current!.getBoundingClientRect();zoom(span*Math.exp(e.deltaY*.006),clamp((e.clientX-rect.left)/width,0,1))}else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey){e.preventDefault();navigate({start:start+(e.deltaX||e.deltaY)/px,span})}}
 useEffect(()=>{const el=ref.current;el?.addEventListener('wheel',onWheel,{passive:false});return()=>el?.removeEventListener('wheel',onWheel)},[start,span,width])
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setSelected(null);setHover(null)}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[])
 const active=marks.find(m=>m.event.id===(selected??hover))
 useEffect(()=>{if(selected&&!marks.some(m=>m.event.id===selected))setSelected(null)},[marks,selected])
 useEffect(()=>{if(!active||!cardRef.current)return;const r=new ResizeObserver(([e])=>setCardHeight(e.contentRect.height+32));r.observe(cardRef.current);return()=>r.disconnect()},[active?.event.id,selected])
 function begin(e:React.PointerEvent<SVGElement>,event?:LifeEvent,edge?:'start'|'end'){
  if(e.button!==0)return;e.stopPropagation();drag.current={x:e.clientX,start,event,edge,delta:0}
  svgRef.current?.setPointerCapture(e.pointerId)
 }
 function pointerMove(e:React.PointerEvent<SVGSVGElement>){
  const d=drag.current;if(!d)return
  if(Math.abs(e.clientX-d.x)<=4)return
  d.delta=Math.round((e.clientX-d.x)/px);setHover(null);setSelected(null)
  if(d.event)setShift({id:d.event.id,delta:d.delta,edge:d.edge})
  else setView({start:d.start-(e.clientX-d.x)/px,span})
 }
 function pointerUp(e:React.PointerEvent<SVGSVGElement>){
  const d=drag.current;drag.current=null;setShift(null);if(!d)return
  const moved=Math.abs(e.clientX-d.x)>4
  if(d.event){if(moved&&d.delta)move(d.event,d.delta,d.edge);else if(!moved){setSelected(d.event.id);setHover(null)}}
  else if(!moved){setSelected(null);setHover(null)}
 }
 const todayX=x(todayN)
 const selectedIndex=active?marks.indexOf(active):-1
 const cardWidth=Math.min(290,width-24)
 const cardX=active?clamp((active.left+active.right)/2-cardWidth/2,12,width-cardWidth-12):0
 const anchorY=active?firstRow+active.lane*rowH:firstRow
 const cardY=clamp(anchorY-16-cardHeight>=12?anchorY-16-cardHeight:anchorY+16,12,height-cardHeight-12)
 return <div className="timeline-panel memory-map">
 <div className="timeline-toolbar map-toolbar"><div className="period"><button className="icon-btn" title="Предыдущий период" onClick={()=>navigate({start:start-span,span})}><ChevronLeft size={17}/></button><span>{dateLabel}</span><button className="icon-btn" title="Следующий период" onClick={()=>navigate({start:start+span,span})}><ChevronRight size={17}/></button><button className="small-btn today" onClick={()=>navigate({start:todayN-span/2,span})}><CalendarDays size={14}/> Сегодня</button></div><div className="segmented map-scales">{presets.map(p=><button key={p.label} className={(p.days?Math.abs(span-p.days)<(p.days===1?.01:2):Math.abs(span-allRange.span)<.01&&Math.abs(start-allRange.start)<.01)?'active':''} onClick={()=>choose(p.days)}>{p.label}</button>)}</div></div>
 <div className="canvas map-canvas" ref={ref}>
 <div className="map-plane" style={{width,height}}>
 <svg ref={svgRef} width={width} height={height} aria-label="Карта событий" onPointerDown={e=>begin(e)} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{drag.current=null;setShift(null)}} onPointerLeave={()=>setHover(null)} onDoubleClick={e=>{if(e.target===svgRef.current||(e.target as Element).classList.contains('grid-bg'))add(iso(start+(e.clientX-svgRef.current!.getBoundingClientRect().left)/px))}}>
 <rect className="grid-bg" width={width} height={height} fill="transparent"/>
 <g pointerEvents="none">
 {yearStarts.map(t=><line key={t} className="map-year-guide" x1={x(t)} x2={x(t)} y1={axis} y2={height-35}/>)}
 <line className="map-horizon" x1="0" x2={width} y1={axis} y2={axis}/>
 {span>730&&ticks.length>0&&x(ticks[0])>60&&<text x={24} y={32} textAnchor="start" className="map-tick-text">{startDate.getUTCFullYear()}</text>}
 {ticks.map((t)=>{const tx=x(t),text=span<=100?format(t,{day:'numeric',month:'short'}):span<=730?format(t,{month:'short'}).replace('.',''):format(t,{year:'numeric'});return <g key={t}><line className="map-tick" x1={tx} x2={tx} y1={axis-5} y2={axis+5}/>{!yearStartSet.has(t)&&<line className="map-guide" x1={tx} x2={tx} y1={axis} y2={height-35}/>}<text x={clamp(tx,24,width-28)} y={32} textAnchor="middle" className="map-tick-text">{text}</text></g>})}
 {todayX>=0&&todayX<=width&&<g><line className="map-today-line" x1={todayX} x2={todayX} y1={axis} y2={height-42}/><text x={clamp(todayX,30,width-30)} y={height-22} textAnchor="middle" className="map-today-label">Сегодня</text></g>}
 </g>
 {marks.map(m=>{const e=m.event,c=cat(e.categoryId)?.color??'#92929a',d=shift?.id===e.id?shift.delta:0,left=m.left+(shift?.id===e.id&&shift.edge!=='end'?d*px:0),right=m.right+(shift?.id===e.id&&shift.edge!=='start'?d*px:0),y=firstRow+m.lane*rowH,w=Math.max(0,right-left),isActive=active?.event.id===e.id,ongoing=e.type==='interval'&&!e.endDate;return <g key={e.id} data-event-id={e.id} className={'event-group map-mark '+(isActive?'map-active':'')} role="button" tabIndex={0} aria-label={e.title} aria-pressed={selected===e.id} onFocus={()=>setHover(e.id)} onBlur={()=>setHover(null)} onPointerEnter={()=>{if(!drag.current)setHover(e.id)}} onPointerLeave={()=>setHover(h=>h===e.id?null:h)} onKeyDown={k=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();setSelected(e.id);setHover(null)}}} onPointerDown={k=>begin(k,e)} onDoubleClick={k=>k.stopPropagation()}>
 {e.type==='point'?<><circle cx={left} cy={y} r="11" fill="transparent"/><circle className="map-dot-halo" cx={left} cy={y} r="10" fill={c}/><circle className="map-dot" cx={left} cy={y} r="5.5" fill={c}/></>:<><rect x={left-10} y={y-11} width={w+20} height="22" rx="11" fill="transparent"/><line className="map-interval-halo" x1={left} x2={right} y1={y} y2={y} stroke={c}/><line className="map-interval" x1={left} x2={right} y1={y} y2={y} stroke={c}/><circle className="map-interval-end" cx={left} cy={y} r="4.2" fill={c}/>{ongoing?<path d={`M${right-4} ${y-4} L${right+1} ${y} L${right-4} ${y+4}`} fill="none" stroke={c} strokeWidth="1.8"/>:<circle className="map-interval-end" cx={right} cy={y} r="4.2" fill={c}/>}
 {w>=24&&m.start>=start&&<rect x={left-6} y={y-10} width="12" height="20" fill="transparent" className="resize-handle" onPointerDown={k=>begin(k,e,'start')}/>}
 {w>=24&&!ongoing&&m.end<=start+span&&<rect x={right-6} y={y-10} width="12" height="20" fill="transparent" className="resize-handle" onPointerDown={k=>begin(k,e,'end')}/>}</>}
 </g>})}
 {!marks.length&&<text x={width/2} y={firstRow+30} textAnchor="middle" className="map-tick-text" pointerEvents="none">В этом периоде нет событий</text>}
 </svg>
 {active&&<div ref={cardRef} className={'memory-card '+(selected?'pinned':'hovered')} style={{left:cardX,top:cardY,width:cardWidth}} role={selected?'dialog':'tooltip'} aria-label={selected?'Событие':undefined}><div className="memory-card-top"><span className="memory-category"><i style={{background:cat(active.event.categoryId)?.color}}/>{cat(active.event.categoryId)?.name??'Событие'}</span>{selected&&<button className="icon-btn" aria-label="Закрыть событие" onClick={()=>{setSelected(null);setHover(null)}}><X size={15}/></button>}</div><strong className="memory-title">{active.event.title}</strong><div className="memory-date">{fmt(startOf(active.event))}{active.event.type==='interval'?' — '+(active.event.endDate?fmt(active.event.endDate):'Продолжается'):''}</div>{active.event.comment&&<p className="memory-comment">{active.event.comment}</p>}{selected&&<div className="memory-card-actions"><button className="memory-edit" onClick={()=>{edit(active.event);setSelected(null);setHover(null)}}><Pencil size={13}/> Редактировать</button><div><button className="icon-btn" title="Предыдущее событие" disabled={selectedIndex<=0} onClick={()=>setSelected(marks[selectedIndex-1]?.event.id??null)}><ChevronLeft size={16}/></button><button className="icon-btn" title="Следующее событие" disabled={selectedIndex>=marks.length-1} onClick={()=>setSelected(marks[selectedIndex+1]?.event.id??null)}><ChevronRight size={16}/></button></div></div>}</div>}
 </div>
 </div>
 <div className="timeline-footer map-footer"><span><MousePointer2 size={13}/> Наведите или нажмите на точку</span><span className="map-visible-count">{marks.length} событий в этом периоде</span><div className="zoom"><button className="icon-btn" title="Уменьшить масштаб" onClick={()=>zoom(span*1.5)}><Minus size={16}/></button><input aria-label="Масштаб" type="range" min="0" max={Math.log(36525)} step=".02" value={Math.log(36525/span)} onChange={e=>zoom(36525/Math.exp(+e.target.value))}/><button className="icon-btn" title="Увеличить масштаб" onClick={()=>zoom(span/1.5)}><Plus size={16}/></button><button className="icon-btn" title="Показать все события" onClick={()=>navigate(allRange)}><Maximize2 size={15}/></button></div></div>
 </div>
}
