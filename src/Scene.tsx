import React,{lazy,Suspense,useState,useRef} from 'react'
import {Image,Orbit,Footprints,Map,Tags,Plus,Minus,Maximize,Minimize,RotateCcw,MapPin,ChevronRight,StickyNote,CheckCircle2,FileText,ArrowUp,ArrowDown,ArrowLeft,ArrowRight} from 'lucide-react'
import {photoURL,rooms,Case,Item,Hypothesis} from './data'
const Room=lazy(()=>import('./Room'))
const modes=[['Photo',Image],['Orbit',Orbit],['Walk',Footprints],['Plan',Map]] as const
export function Thumb({r,c}:{r:Item,c:Case}){
 if(r.mime?.startsWith('image/'))return <img className="thumb" alt={r.title} src={'/api/cases/'+c.id+'/'+r.id+'/file'}/>
 if(!r.photo)return <div className="thumb center"><FileText/></div>
 const [x,y]=c.room==='gallery'?[[28,77],[92,74],[48,44],[90,43]][r.spot-1]:c.room==='lab'?[[28,70],[73,72],[58,49],[88,52],[15,52]][r.spot-1]:[[42,61],[51,66],[62,65],[11,76],[79,36]][r.spot-1]
 return <div role="img" aria-label={r.title+' · survey crop'} className="thumb" style={{backgroundImage:photoURL(c.room),backgroundSize:'440% auto',backgroundPosition:((x-11.36)*1.294)+'% '+((y-14)*1.39)+'%'}}/>
}
export default function Scene({c,select,selected,go,h,clear}:{h?:Hypothesis,clear:()=>void,c:Case,select:(r:Item)=>void,selected?:Item,go:(s:string)=>void}){
 const [mode,set]=useState('Photo'),[labels,toggle]=useState(false),[wide,full]=useState(false),[zoom,z]=useState(0),[reset,reload]=useState(0)
 const [pan,move]=useState([0,0]),step=useRef('')
 const rows=c.items.filter((r,i)=>r.spot&&c.anchors[r.spot]&&c.items.findIndex(a=>a.spot===r.spot)===i),photo=mode==='Photo'
 const flag=(r:Item)=>{
  const ids=c.items.filter(a=>a.spot===r.spot).map(a=>a.id)
  return h?(h.support.some(x=>ids.includes(x))?' supports':'')+(h.contrary.some(x=>ids.includes(x))?' disputes':''):''
 }
 function switchTo(m:string){set(m);z(0);move([0,0]);reload(x=>x+1)}
 const can3d=React.useMemo(()=>!!document.createElement('canvas').getContext('webgl2'),[])
 const focus=selected?.spot?c.anchors[selected.spot].slice(0,2):[50,50]
 const scale=Math.max(1,1+(selected?.spot?0.32:0)+zoom*.18)
 return <div className={'stage '+(wide?'wide':'')}>
 <div className="viewport">
 {photo?<div className="picture" style={{backgroundImage:photoURL(c.room),transform:'translate('+pan[0]+'px,'+pan[1]+'px) scale('+scale+')',transformOrigin:focus.join('% ')+'%'}} onPointerMove={e=>{if(e.buttons&&scale>1)move(([x,y])=>[x+e.movementX,y+e.movementY])}} onWheel={e=>z(v=>Math.max(0,Math.min(6,v-Math.sign(e.deltaY))))}>
 {rows.map(r=><button key={r.id} style={{left:c.anchors[r.spot][0]+'%',top:c.anchors[r.spot][1]+'%'}} className={'marker '+flag(r)+' '+(selected?.spot===r.spot?'picked':'')} aria-label={r.title} onClick={()=>select(r)}>{r.spot}<span className={labels?'':'hoverlabel'}>{r.title}</span></button>)}
 </div>:<Suspense fallback={<div className="center h-full">Loading room…</div>}><Room room={c.room} anchors={c.anchors} flag={flag} key={reset} {...{mode,rows,labels,select,selected,step,zoom}}/></Suspense>}
 <div className="shade"/>
 <section className="heading"><div className="eyebrow flex items-center gap-2"><i/>{c.status}<em/> {c.category}<span className="mobileTraining"> · Training</span></div><h1>{c.title}</h1><div className="flex items-center gap-2 text-sm"><MapPin size={15}/>{rooms[c.room]}</div></section>
 <div className="modes glass flex">{modes.map(([m,Icon])=><button key={m} disabled={!can3d&&m!=='Photo'} title={m==='Plan'?'Floor plan':m} aria-pressed={m===mode} onClick={()=>switchTo(m)}><Icon/>{m}</button>)}</div>
 <div className="tools glass">
 <button title="Toggle labels" aria-pressed={labels} onClick={()=>toggle(!labels)}><Tags/></button>
 {c.role==='investigator'&&<button title="Scene editor" aria-label="Scene editor" onClick={()=>go('Scene editor')}><StickyNote/></button>}
 <hr/><button title="Zoom in" onClick={()=>z(x=>Math.min(x+1,6))}><Plus/></button>
 <button title="Zoom out" disabled={zoom<=(photo?0:-3)} onClick={()=>z(x=>x-1)}><Minus/></button>
 <button title="Reset view" onClick={()=>switchTo(mode)}><RotateCcw/></button>
 <hr/><button title="Expand scene" onClick={()=>full(!wide)}>{wide?<Minimize/>:<Maximize/>}</button>
 </div>
 {mode==='Walk'&&<div className="arrows glass">{([['a',ArrowLeft],['w',ArrowUp],['s',ArrowDown],['d',ArrowRight]] as const).map(([key,I])=><button key={key} aria-label={'Move '+key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);step.current=key}} onLostPointerCapture={()=>step.current=''}><I/></button>)}</div>}
 {h?<div className="legend glass"><button onClick={()=>go('Scenarios')}>{h.title}</button><span className="support">Support</span><span className="contrary">Contrary</span><button onClick={clear} aria-label="Clear highlights">×</button></div>:<div className="hint">{photo?'Select a numbered marker to inspect evidence':mode==='Walk'?'WASD to move · Drag to look around':mode==='Plan'?'Scroll to zoom · Right-drag to pan':'Drag to orbit · Scroll to zoom'}</div>}
 </div>
 {!wide&&<section className="strip"><div className="flex items-center justify-between"><strong>Scene evidence <b>{rows.length}</b></strong><button onClick={()=>go('Evidence')}>View all evidence <ChevronRight size={15}/></button></div>
 <div className="rail">{rows.map(r=><button className={'tile'+flag(r)} key={r.id} onClick={()=>select(r)}><Thumb r={r} c={c}/><div><small>{r.id}</small><strong>{r.title}</strong></div>{r.verified?<CheckCircle2 className="ok" size={15}/>:<i className="pending"/>}</button>)}
 {!rows.length&&<p>No positioned evidence. Use the inventory for this case.</p>}</div></section>}
 </div>
}
