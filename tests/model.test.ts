import {describe,it,expect} from 'vitest'
import {empty,demo,eventFrom,validDate,validate,day,iso,today} from '../src/domain/model'
import {lanes,mapMarks} from '../src/domain/timeline'
import {csv,importCsv} from '../src/infrastructure/files'
const p=empty()
const make=(start:string,end?:string)=>eventFrom({title:'Test',type:end===undefined?'point':'interval',categoryId:p.categories[0].id,start,end:end??'',ongoing:end===''})
describe('domain',()=>{
 it('validates real calendar dates',()=>{expect(validDate('2024-02-29')).toBe(true);expect(validDate('2025-02-29')).toBe(false);expect(iso(day('2024-03-31')+1)).toBe('2024-04-01')})
 it('rejects inverted intervals',()=>expect(()=>make('2025-02-01','2025-01-01')).toThrow())
 it('supports ongoing intervals',()=>expect(make('2025-01-01','')).toMatchObject({type:'interval',endDate:null}))
 it('round-trips demo JSON',()=>{const d=demo();expect(validate(JSON.parse(JSON.stringify(d)))).toEqual(d)})
 it('rejects unknown category',()=>expect(()=>validate({...p,events:[{...make('2025-01-01'),categoryId:'missing'}]})).toThrow())
 it('packs collisions in separate lanes and reuses lanes',()=>{const r=lanes([make('2025-01-01','2025-01-03'),make('2025-01-03'),make('2025-01-04')]);expect(r.map(s=>s.lane)).toEqual([0,1,0])})
 it('prevents ongoing range ending before start',()=>{const r=lanes([make(iso(day(today())+10),'')]);expect(r[0].end).toBeGreaterThan(r[0].start)})
 it('round-trips CSV with quoted text and ongoing interval',()=>{const a={...p,events:[{...make('2025-01-01',''),title:'Книга, «тест»'}]};expect(importCsv(csv(a),p).events[0]).toMatchObject({title:'Книга, «тест»',endDate:null})})
 it('rejects malformed CSV',()=>expect(()=>importCsv('name,date\ntest,2020-01-01',p)).toThrow())
})

describe('memory map',()=>{
 it('stacks equal-date events around the axis without hiding any',()=>{
  const events=Array.from({length:5},()=>make('2025-01-03'))
  const marks=mapMarks(events,day('2025-01-01'),10,500)
  expect(marks).toHaveLength(5)
  expect(marks.map(m=>m.lane)).toEqual([0,-1,1,-2,2])
  expect(new Set(marks.map(m=>m.left)).size).toBe(1)
 })
 it('keeps interval geometry proportional and includes only visible dates',()=>{
  const marks=mapMarks([make('2024-12-30','2025-01-03'),make('2025-01-04'),make('2025-01-15')],day('2025-01-01'),10,500)
  expect(marks).toHaveLength(2)
  expect(marks[0].left).toBe(11)
  expect(marks[0].right).toBe(150)
 })
 it('does not use title length to pack map marks',()=>{
  const events=[{...make('2025-01-02'),title:'Длинное название '.repeat(30)},make('2025-01-03')]
  expect(mapMarks(events,day('2025-01-01'),10,500).map(m=>m.lane)).toEqual([0,0])
 })
})
