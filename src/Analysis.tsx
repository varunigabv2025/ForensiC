import React,{useState} from 'react'
import {photoURL,Case,Item,Hypothesis,rooms,kindLabel} from './data'

export function Scenarios({c,select,index,choose,close}:{c:Case,select:(r:Item)=>void,index:number,choose:(n:number)=>void,close:()=>void}){
 const h=c.scenarios[index]
 function citations(ids:string[]){
  return ids.map(id=>{
   const r=c.items.find(x=>x.id===id)!
   return <button className="row" key={id} onClick={()=>select(r)}><div><small>{id} · {kindLabel(r)}</small><p>{r.text}</p><strong>{r.source} {r.spot?' · Marker '+r.spot:''}</strong></div></button>
  })
 }
 return <>
 <small>Scenario Analysis · {c.engine}</small>
 <p>Rule-generated hypotheses compare alternative readings of the records. They do not establish a sequence of events or responsibility.</p>
 {c.scenarios.length===0?<article>No competing sourced observations found. Add two records with the same object or reference code and different documented values.</article>:<>
 <div className="choices">{c.scenarios.map((s,i)=><button key={i} aria-pressed={i===index} onClick={()=>choose(i)}>{s.title}</button>)}</div>
 {h&&<><h3>{h.title}</h3><p>{h.explanation}</p>
 <p>{h.support.concat(h.contrary).filter(id=>!c.items.find(r=>r.id===id)?.spot).map(id=>id+' has no marker. ').join('')}</p>
 <button className="primary" onClick={close}>Show on scene</button>
 <h3 className="support">Supporting records</h3>{citations(h.support)}
 <h3 className="contrary">Contradictory records</h3>{citations(h.contrary)}
 <h3>Missing information & checks</h3>{h.gaps.map(t=><p key={t}>{t}</p>)}
 <article><strong>Uncertainty</strong><p>{h.uncertainty}</p></article></>}
 </>}
 </>
}
export function Editor({c,go,save,initial}:{c:Case,go:(p:string)=>void,save:(id:string,data:object)=>Promise<void>,initial:string}){
 const [id,set]=useState(initial||c.items[0]?.id)
 const item=c.items.find(i=>i.id===id)
 const start=(r?:Item)=>c.anchors[r?.spot||0]||[50,60,0,.05,0]
 const [pos,move]=useState<number[]>(start(item))
 const [x,y,wx,height,z]=pos
 return <>
 <small>Scene editor · {rooms[c.room]}</small>
 <p>Add a fictional document, object or note, then choose its marker position. Annotations can also share an existing marker.</p>
 <div className="flex gap-2"><button onClick={()=>go('Add evidence')}>+ Evidence / document</button><button onClick={()=>go('Annotate')}>+ Annotation</button></div>
 {item&&<>
 <label>Record<select value={id} onChange={e=>{set(e.target.value);move(start(c.items.find(r=>r.id===e.target.value)))}}>
 {c.items.map(i=><option key={i.id} value={i.id}>{i.id} · {i.title} {i.spot?' (#'+i.spot+')':''}</option>)}</select></label>
 <p>Click the photo to set the image position. Adjust the floor coordinates and height for the 3D view.</p>
 <div className="locator" style={{backgroundImage:photoURL(c.room)}} onClick={e=>{
  const b=e.currentTarget.getBoundingClientRect(),a=(e.clientX-b.left)*100/b.width,d=(e.clientY-b.top)*100/b.height
  move([a,d,(a-50)*.078,height,(d-50)*.069])
 }}><b style={{left:x+'%',top:y+'%'}}>+</b></div>
 {['Image X','Image Y','Room X','Height','Room Z'].map((name,i)=><label className="slider" key={name}>{name}<input type="range" min={[0,0,-4,0,-3.5][i]} max={[100,100,4,3,3.5][i]} step=".01" value={pos[i]} onChange={e=>move(pos.map((v,k)=>i===k?Number(e.target.value):v))}/>{pos[i].toFixed(2)}</label>)}
 {item.spot>0&&<p>Moving marker {item.spot} also moves any attached annotations.</p>}
 <button className="primary" onClick={()=>save(id,{x,y,wx,height,z})}>{item.spot?'Move marker':'Place marker'}</button>
 </>}
 </>
}
