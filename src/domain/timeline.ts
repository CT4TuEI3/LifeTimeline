import {day,endOf,startOf,today,type LifeEvent} from './model'
export type Span={event:LifeEvent;start:number;end:number;lane:number}
export function label(s:string,max=30){return s.length<=max?s:max<2?'':s.slice(0,max-1)+'…'}
export function lanes(events:LifeEvent[],gapDays=0,minWidthDays=0,pointWidthDays=0,daysPerPixel=0,maxChars=30,rangeStart=-Infinity):Span[]{
 const spans=events.map(event=>{const start=day(startOf(event)),actual=Math.max(start+1,day(endOf(event)??today())+1);return {event,start,end:actual,lane:0}}).sort((a,b)=>a.start-b.start||b.end-a.end||a.event.id.localeCompare(b.event.id))
 const ends:number[]=[]
 for(const s of spans){
  const visibleStart=Math.max(s.start,rangeStart),textWidth=(Math.min(s.event.title.length,maxChars)*6.8+20)*daysPerPixel
  let lane=ends.findIndex(end=>end+gapDays<=visibleStart);if(lane<0)lane=ends.length
  const minEnd=s.event.type==='point'?visibleStart+Math.max(pointWidthDays,textWidth):s.end-visibleStart>=textWidth?s.end:Math.max(s.end,visibleStart+minWidthDays)+textWidth
  ends[lane]=Math.max(s.end,minEnd);s.lane=lane
 }
 return spans
}

// Pack visual footprints, not labels. Dates remain on the horizontal axis;
// vertical lanes only prevent collisions and are balanced around the axis.
export type MapMark={event:LifeEvent;start:number;end:number;left:number;right:number;lane:number}
export function mapMarks(events:LifeEvent[],start:number,span:number,width:number,spacing=22):MapMark[]{
 const px=width/span, radius=spacing/2, until=start+span
 const items=events.flatMap(event=>{
  const a=day(startOf(event)),end=Math.max(a+1,day(endOf(event)??today())+1)
  if(a>=until||end<=start)return []
  const center=Math.max(radius,Math.min(width-radius,(a+.5-start)*px))
  const left=event.type==='point'?center:Math.max(radius,Math.min(width-radius,(a-start)*px))
  const right=event.type==='point'?center:Math.max(radius,Math.min(width-radius,(end-start)*px))
  return [{event,start:a,end,left,right,lane:0}]
 }).sort((a,b)=>a.left-b.left||b.right-a.right||a.event.id.localeCompare(b.event.id))
 const ends:number[]=[]
 for(const item of items){
  const left=item.left-radius,right=Math.max(item.left,item.right)+radius
  let i=ends.findIndex(end=>end<=left)
  if(i<0)i=ends.length
  ends[i]=right
  item.lane=i===0?0:i%2===1?-(i+1)/2:i/2
 }
 return items
}

export function lifeRange(events:LifeEvent[],todayValue=day(today())){
 const dates=events.flatMap(e=>[day(startOf(e)),day(endOf(e)??today())])
 const min=Math.min(todayValue,...dates),max=Math.max(todayValue,...dates)
 const pad=Math.max(6,(max-min)*.04)
 return {start:min-pad,span:Math.max(30,max-min+2*pad)}
}
