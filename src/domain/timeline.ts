import {day,endOf,startOf,today,type LifeEvent} from './model'
export type Span={event:LifeEvent;start:number;end:number;lane:number}
export function lanes(events:LifeEvent[],gapDays=0,minWidthDays=0,pointWidthDays=0,daysPerPixel=0):Span[]{
 const spans=events.map(event=>{const start=day(startOf(event)),actual=Math.max(start+1,day(endOf(event)??today())+1);return {event,start,end:actual,lane:0}}).sort((a,b)=>a.start-b.start||b.end-a.end||a.event.id.localeCompare(b.event.id))
 const ends:number[]=[]
 for(const s of spans){let lane=ends.findIndex(end=>end+gapDays<=s.start);if(lane<0)lane=ends.length;ends[lane]=Math.max(s.end,s.start+(s.event.type==='point'?Math.max(pointWidthDays,(s.event.title.length*6.8+25)*daysPerPixel):Math.max(minWidthDays,s.event.title.length*6.8*daysPerPixel+25*daysPerPixel+(s.end-s.start < (s.event.title.length*6.8+15)*daysPerPixel ? s.end-s.start : 0))));s.lane=lane}
 return spans
}
