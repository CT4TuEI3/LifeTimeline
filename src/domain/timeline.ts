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
