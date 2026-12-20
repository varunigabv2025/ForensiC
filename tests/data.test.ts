import {it,expect} from 'vitest'
import {type,chronology,status,Item} from '../src/data'
const a={kind:'Statement',date:'2026-05-09',source:'Survey',text:'Description'} as Item
const b={...a,date:''}
it('keeps undated records last and clearly incomplete',()=>{
 expect(chronology([b,a])).toEqual([a,b])
 expect(type(b)).toBe('Incomplete')
 expect(type(a)).toBe('Reported claim')
 expect(status(a)).toBe('Pending')
})
