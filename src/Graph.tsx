import React,{useState} from 'react'
import {Case,Item,Edge} from './data'
export default function Graph({c,select,change}:{c:Case,select:(r:Item)=>void,change:(x:object)=>Promise<void>}){
 const [id,focus]=useState(''),[filter,set]=useState('All')
 const xy=(i:number)=>[260+192*Math.sin(i*6.283/c.items.length),202-161*Math.cos(i*6.283/c.items.length)]
 const point=(s:string)=>xy(c.items.findIndex(x=>x.id===s))
 const edges=c.edges.filter(e=>(filter==='All'||e.status===filter)&&(!id||[e.a,e.b].includes(id)))
 const write=c.role==='investigator'
 const link=(e:Edge,status:string)=>change({...e,status:undefined,action:'link',value:status})
 return <>
 <p>Choose a node to isolate its connections. Solid teal lines are verified. Dashed amber lines are suggestions.</p>
 <div className="flex gap-2"><select aria-label="Relationship status" value={filter} onChange={e=>set(e.target.value)}>{['All','Suggested','Verified','Rejected'].map(x=><option key={x}>{x}</option>)}</select><button onClick={()=>focus('')}>All nodes</button></div>
 <svg className="network" viewBox="0 0 520 404">{edges.map(e=>{const [x,y]=point(e.a),[u,v]=point(e.b);return <line key={e.a+e.b} x1={x} y1={y} x2={u} y2={v} stroke={e.status==='Verified'?'#57d7bc':e.status==='Rejected'?'#808080':'#dda545'} strokeWidth="2" strokeDasharray={e.status==='Verified'?'':'6 5'}><title>{e.label}</title></line>})}
 {c.items.map((r,i)=><g key={r.id} transform={'translate('+xy(i)+')'} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')focus(r.id)}} onClick={()=>focus(r.id)}><rect x="-40" y="-18" rx="14" width="80" height="36" fill="#20282c" stroke={id===r.id?'#ffc85a':'#697782'}/><text textAnchor="middle" y="5" fill="white">{r.id}</text></g>)}</svg>
 {id&&<button onClick={()=>select(c.items.find(r=>r.id===id)!)}>Inspect {id}</button>}
 {write&&c.items.length>1&&<details><summary>+ Create connection</summary><form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));change({...f,action:'link',value:'Suggested'})}}>
 {['a','b'].map((n,i)=><select key={n} name={n} aria-label={n} defaultValue={c.items[i].id}>{c.items.map(r=><option key={r.id} value={r.id}>{r.id} · {r.title}</option>)}</select>)}<input required name="label" placeholder="Connection label"/><input required name="why" placeholder="Supporting observation"/><button className="primary">Save for review</button></form></details>}
 {edges.map(e=><article key={e.a+e.b}><small>{e.a} ↔ {e.b} · {e.status}</small><h3>{e.label}</h3><p>{e.why}</p>{write&&<div className="flex gap-2">{e.status!=='Verified'&&<button onClick={()=>link(e,'Verified')}>Approve</button>}{e.status!=='Rejected'&&<button onClick={()=>link(e,'Rejected')}>Reject</button>}</div>}</article>)}
 </>
}
