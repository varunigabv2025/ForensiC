import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {motion} from 'framer-motion'
import {GitBranch,Fingerprint,FolderOpen,Box,Network,Files,History,ListChecks,NotebookPen,Sparkles,ChevronRight,FileDown,Plus,X,FlaskConical,LogOut,ArrowLeft,Search} from 'lucide-react'
import {Case,Item,api,chronology,status,type} from './data'
import {Scenarios,Editor} from './Analysis'
import {photoURL,rooms,kindLabel} from './data'
import Scene,{Thumb} from './Scene'
import Graph from './Graph'
import './style.css'
import './additions.css'
const sections=[['Scene',Box],['Evidence',Files],['Graph',Network],['Timeline',History],['Review',ListChecks],['Scenarios',GitBranch],['Notes',NotebookPen],['Assistant',Sparkles]] as const
const kinds=['Photograph','Document','Object','Statement','Location','Lab report']
const fields=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>}
function App(){
 const [c,load]=useState<Case>(),[cases,list]=useState<Case[]>([]),[panel,show]=useState(''),[eid,pick]=useState(''),[back,remember]=useState('')
 const [query,q]=useState(''),[category,cat]=useState(''),[source,src]=useState(''),[state,filter]=useState('')
 const [error,msg]=useState(''),[locked,lock]=useState(false),[answer,reply]=useState<{answer:string,sources:{id:string,source:string,excerpt:string,verified:boolean}[]}>(),[busy,wait]=useState(false)
 const [scenario,choose]=useState(-1),[editing,edit]=useState('')
 const path='cases/'+c?.id
 const r=c?.items.find(i=>i.id===eid)
 const writer=c?.role==='investigator'
 function go(p:string){if(p==='Scenarios'&&scenario<0)choose(0);if(p==='Scene editor')edit(eid);show(p);q('');cat('');src('');filter('');if(p!=='Record')pick('');msg('')}
 async function open(id='CG-0248'){
  const data=await api('cases/'+id);load(data);choose(-1);edit('');reply(undefined);go('');lock(false)
 }
 useEffect(()=>{
  const expired=()=>{lock(true);load(undefined);list([]);reply(undefined)}
  const rejected=(e:PromiseRejectionEvent)=>{msg(e.reason.message);e.preventDefault()}
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')go('')}
  window.addEventListener('expired',expired);window.addEventListener('unhandledrejection',rejected);window.addEventListener('keydown',key)
  open()
  return ()=>{window.removeEventListener('expired',expired);window.removeEventListener('unhandledrejection',rejected);window.removeEventListener('keydown',key)}
 },[])
 useEffect(()=>{if(panel==='Cases')api('cases').then(list);document.querySelector('.body')?.scrollTo(0,0)},[panel,eid])
 useEffect(()=>{if(error){const t=setTimeout(()=>msg(''),5500);return ()=>clearTimeout(t)}},[error])
 async function change(data:object){load(await api(path,data,'PATCH'));reply(undefined)}
 function select(i:Item){if(panel!=='Record')remember(panel);pick(i.id);show('Record')}
 async function upload(id:string,file:File,action:string){
  const data=new FormData();data.append('file',file)
  const result=await api(path+'/'+id+'/'+action,data)
  load(await api(path));reply(undefined);msg(action==='check'?(result?'SHA-256 matches':'SHA-256 mismatch'):'File registered and sealed')
 }
 const notice=error&&<button className="toast" role="alert" onClick={()=>msg('')}>{error} <X/></button>
 if(!c)return <div className="center h-screen">{notice}{locked?<form onSubmit={async e=>{await api('login',fields(e));await open()}}><h2>ClueGraph · Training</h2><input type="password" name="password" placeholder="Training password" required/><button className="primary">Sign in</button></form>:<button onClick={()=>open()}>Opening workspace · Retry</button>}</div>
 const rows=c.items.filter(i=>(!category||i.kind===category)&&(!source||i.source===source)&&(!state||status(i)===state)&&[i.title,i.text,i.id,i.place,i.tags].join(' ').toLowerCase().includes(query.toLowerCase()))
 const outstanding=c.tasks.filter(t=>!c.done.includes(t)).length
 const record=(i:Item)=><button className="row" key={i.id} onClick={()=>select(i)}><Thumb r={i} c={c}/><div><small>{i.id} · {i.kind}</small><strong>{i.title}</strong><p>{i.source||'Source missing'} · {status(i)}</p></div><ChevronRight/></button>
 const dropdown=(title:string,options:string[],value:string,fn:(v:string)=>void)=><select aria-label={title} value={value} onChange={e=>fn(e.target.value)}><option value="">{title}</option>{options.filter(Boolean).map(s=><option key={s}>{s}</option>)}</select>
 const search=<label className="search"><Search/><input value={query} onChange={e=>q(e.target.value)} placeholder="Search by ID or keyword"/></label>
 const add=writer&&<button className="primary" onClick={()=>go('Add evidence')}><Plus/>Add evidence</button>
 return <main>{notice}
 <header><div className="brand"><Fingerprint size={33} strokeWidth={1.8}/>ClueGraph</div><div className="crumb"><button onClick={()=>go('Cases')}><FolderOpen/>Cases</button><ChevronRight size={14}/><button onClick={()=>go('Case details')}>{c.id}</button></div>
 <div className="grow"/><span className="training"><FlaskConical size={15}/>{location.protocol==='file:'?'Offline training':'Training mode'}</span>
 <button aria-label="Reports" className="export" onClick={()=>go('Reports')}><FileDown/> <span>Reports</span></button>
 <button className="avatar" aria-label="Case details" title="Case details" onClick={()=>go('Case details')}>{writer?'IN':'VR'}</button></header>
 <div className="shell"><nav>{sections.map(([s,Icon])=><button key={s} title={s==='Scenarios'?'Scenario Analysis':s} className={(panel||'Scene')===s?'active':''} onClick={()=>go(s==='Scene'?'':s)}><Icon size={22}/>{s}{s==='Review'&&outstanding>0&&<i/>}</button>)}</nav>
 <Scene h={c.scenarios[scenario]} clear={()=>choose(-1)} key={c.id} c={c} selected={r} select={select} go={go}/>
 </div>
 {busy&&<div className="busy center" role="status">Processing training records…</div>}{panel&&<><div className="scrim" onClick={()=>go('')}/><motion.aside key={panel} initial={{x:40,opacity:0}} animate={{x:0,opacity:1}} transition={{duration:.18}} className={['Graph','Review'].includes(panel)?'large':''} aria-label={panel}>
 <div className="panelTitle">{panel==='Record'&&back&&<button title="Back" onClick={()=>go(back)}><ArrowLeft/></button>}<h2>{r?.title||panel}</h2><button title="Close" onClick={()=>go('')}><X/></button></div>
 <div className="body">
 {panel==='Scenarios'&&<Scenarios c={c} select={select} index={scenario} choose={choose} close={()=>go('')}/>}
 {panel==='Scene editor'&&writer&&<Editor c={c} initial={editing} go={go} save={async(id,data)=>{load(await api(path+'/markers/'+id,data,'PUT'));go('');msg('Marker saved')}}/>}
 {panel==='Cases'&&<>{search}{dropdown('All statuses',['Open','In review','Closed'],state,filter)}
 {cases.filter(x=>(!state||x.status===state)&&(x.title+x.id+x.category).toLowerCase().includes(query.toLowerCase())).map(x=><button className="row" key={x.id} onClick={()=>open(x.id)}><div className="thumb" style={{backgroundImage:photoURL(x.room),backgroundSize:'cover'}}/><div><small>{x.id} · {x.status}</small><strong>{x.title}</strong>{x.category}</div><ChevronRight/></button>)}
 {writer&&<form onSubmit={async e=>open(await api('cases',fields(e)))}><h3>Create fictional case</h3><input required name="title" placeholder="Case title"/><input required name="category" placeholder="Category"/><label>Training environment<select name="room">{Object.entries(rooms).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label><textarea name="summary" placeholder="Summary"/><button className="primary">Create case</button></form>}</>}
 {panel==='Case details'&&<><small>{c.id} · {c.category}</small><h2>{c.title}</h2><p>{c.summary}</p><label>Status<select disabled={!writer} value={c.status} onChange={e=>change({action:'status',value:e.target.value})}>{['Open','In review','Closed'].map(s=><option key={s}>{s}</option>)}</select></label>
 {writer&&<details><summary>Edit case details</summary><form onSubmit={async e=>{
 const form=e.currentTarget
 await change({action:'details',...fields(e)})
 form.closest('details')?.removeAttribute('open')
 msg('Case updated')
 }}><label>Title<input required maxLength={90} name="label" defaultValue={c.title}/></label>
 <label>Category<input required maxLength={180} name="why" defaultValue={c.category}/></label>
 <label>Summary<textarea required maxLength={1500} name="value" defaultValue={c.summary}/></label>
 <button>Save case</button></form></details>}
 <h3>Documented locations</h3><p>{Array.from(new Set(c.items.map(i=>i.place).filter(Boolean))).join(' · ')||'No locations'}</p>
 {writer&&<button className="row" onClick={()=>go('Scene editor')}>Scene editor<ChevronRight/></button>}
 <button className="row" onClick={()=>go('Review')}>{outstanding} outstanding review tasks<ChevronRight/></button>
 <button className="row" onClick={()=>go('Notes')}>Notes & history<ChevronRight/></button><p>{c.role} · {c.demo?'Local demo · No sign-in':'Authenticated training session'}</p>
 {!c.demo&&<button onClick={async()=>{await api('logout',{});window.location.reload()}}><LogOut/> Sign out</button>}</>}
 {panel==='Reports'&&<><p>Fictional training data only. Includes inventory, relationship graph, timeline, review findings, tasks and audit history.</p><a className="primary" href={'/api/'+path+'/report'} download={c.id+'.pdf'} onClick={async e=>{
 e.preventDefault()
 if(window.printCase){window.printCase(c);return}
 const res=await fetch('/api/'+path+'/report')
 if(!res.ok)throw Error('Report generation failed. Check your session.')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await res.blob());a.download=c.id+'.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }}><FileDown/> {window.portable?"Print / save review PDF":"Download case review PDF"}</a><h3>Submitted lab reports</h3>{c.items.filter(i=>i.kind==='Lab report').map(record)}{writer&&<button onClick={()=>{go('Add evidence');cat('Lab report')}}>+ Submit report</button>}</>}
 {['Evidence','Timeline'].includes(panel)&&<>{search}<div className="filters">{dropdown('All types',kinds,category,cat)}{dropdown('All sources',Array.from(new Set(c.items.map(i=>i.source))),source,src)}{dropdown('All statuses',['Pending','Verified'],state,filter)}</div>
 <div className="flex justify-between items-center"><p>{rows.length} records</p>{add}</div>
 {panel==='Evidence'?rows.map(record):chronology(rows).map(i=><div className="event" key={i.id}><small>{i.date||'Undated'} · {type(i)}</small>{record(i)}</div>)}</>}
 {['Add evidence','Annotate'].includes(panel)&&<form onSubmit={async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),file=f.get('file') as File;f.delete('file')
  const data=Object.fromEntries(f)
  wait(true)
  try{const id=await api(path+'/evidence',{...data,date:data.date||null})
   load(await api(path));reply(undefined);remember('Evidence');pick(id);show('Record')
   if(file?.size)await upload(id,file,'file')
  }finally{wait(false)}
 }}><p>Synthetic material only. Missing fields will be flagged for review.</p>
 <input required name="title" placeholder="Record title"/><select aria-label="Type" name="kind" defaultValue={panel==='Annotate'?'Location':category||'Object'}>{kinds.map(k=><option key={k}>{k}</option>)}</select>
 <textarea name="text" required placeholder="Original passage or observation"/>
 <input name="source" placeholder="Source reference"/><input name="place" placeholder="Location"/><input name="collector" placeholder="Collected by"/>
 <label>Documented date<input name="date" type="date"/></label><input name="tags" placeholder="Shared objects or entities, comma separated"/>
 {Object.keys(c.anchors).length>0&&<label>Attach to scene marker<select name="spot"><option value="0">None</option>{c.items.filter((i,n)=>i.spot&&c.items.findIndex(j=>j.spot===i.spot)===n).map(i=><option key={i.id} value={i.spot}>{i.spot} · {i.title}</option>)}</select></label>}
 <label>{window.portable?"Offline · UTF-8 TXT up to 15 KB":"Optional file · TXT, PDF, JPEG or PNG ≤ 4 MB"}<input name="file" type="file" accept={window.portable?".txt":".txt,.pdf,.jpg,.jpeg,.png"}/></label><button disabled={busy} className="primary">Register record</button></form>}
 {panel==='Record'&&r&&<>
 <small>{r.id} · {r.kind} · {kindLabel(r)}</small>
 {(r.photo||r.mime?.startsWith('image/'))&&<div className="hero"><Thumb r={r} c={c}/></div>}
 <p className="whitespace-pre-wrap">{r.text}</p>
 <article>{Object.entries({Source:r.source,Location:r.place,Date:r.date,Collector:r.collector,Entities:r.tags}).map(([k,v])=><div key={k} className="meta"><span>{k}</span>{v||'Missing'}</div>)}</article>
 {writer&&<button disabled={!r.source} onClick={()=>change({action:'verify',a:r.id,value:r.verified?'Pending':'Verified'})}>{r.verified?'Reopen verification':'Verify source'}</button>}
 {writer&&<details key={r.id}><summary>Edit metadata</summary><form onSubmit={async e=>{
 const form=e.currentTarget;const updates=fields(e)
 load(await api(path+'/evidence/'+r.id,{...r,...updates,date:updates.date||null},'PUT'))
 reply(undefined);form.closest('details')?.removeAttribute('open');msg('Metadata saved')
 }}>{(['source','place','date','collector','tags'] as const).map(k=><label key={k}>{k}<input type={k==='date'?'date':'text'} name={k} defaultValue={r[k]}/></label>)}<button>Save metadata</button></form></details>}
 {writer&&<button onClick={()=>go('Scene editor')}>{r.spot?'Edit marker':'Place in scene'}</button>}
 <h3>File integrity</h3>
 {r.sha?<><small className="break-all">SHA-256 · {r.sha}</small><a href={r.original||'/api/'+path+'/'+r.id+'/file'} download={r.original?r.id+".txt":true}>Download original</a></>:<p>No sealed file. Survey crops are illustrative.</p>}
 {writer&&<label>{r.sha?'Compare a file':window.portable?'Register TXT · 15 KB':'Register original file'}<input key={r.id+String(r.sha)} type="file" onChange={e=>{const file=e.target.files?.[0];if(file)upload(r.id,file,r.sha?'check':'file');e.target.value=''}}/></label>}
 <h3>Related evidence</h3>
 {c.edges.filter(e=>e.status!=='Rejected'&&[e.a,e.b].includes(r.id)).map(e=>{const other=c.items.find(i=>i.id===(r.id===e.a?e.b:e.a))!;return <button key={other.id} className="row" onClick={()=>select(other)}><div><strong>{other.id} · {other.title}</strong><p>{e.label} · {e.status}</p></div><ChevronRight/></button>})}
 {r.spot>0&&<><h3>Scene annotations</h3>{c.items.filter(i=>i.spot===r.spot&&i!==r).map(record)}</>}
 <h3>Audit history</h3>{c.history.filter(t=>t.includes(r.id)).map((t,i)=><p key={i}>{t}</p>)}</>}
 {panel==='Graph'&&<Graph {...{c,select,change}}/>}
 {panel==='Review'&&<><small>{c.engine}</small><h3>Potential inconsistencies · {c.issues.length}</h3><p>Automated suggestions require human review. Differences do not establish deception.</p>
 {c.issues.map(x=><article key={x.a+x.b}><strong>{x.reason}</strong><div className="compare">{[x.a,x.b].map(id=>{const i=c.items.find(j=>j.id===id)!;return <div key={id}><button onClick={()=>select(i)}>{id} ↗</button><p>{i.text}</p><small>{i.source} · {i.date} · {i.place}</small></div>})}</div></article>)}
 <h3>Review checklist · {outstanding} open</h3><p>Checking a task records review only. Source verification remains separate.</p>{c.tasks.map(t=><label className="task" key={t}><input type="checkbox" disabled={!writer} checked={c.done.includes(t)} onChange={()=>change({action:'task',value:t})}/>{t}</label>)}</>}
 {panel==='Notes'&&<>{writer&&<form onSubmit={async e=>{const f=e.currentTarget;await change({action:'note',...fields(e)});f.reset()}}><textarea name="value" required placeholder="Add a case note"/><button className="primary">Save note</button></form>}{c.notes.map((t,i)=><article key={i}>{t}</article>)}<h3>Progress history</h3>{[...c.history].reverse().map((t,i)=><p key={i}>{t}</p>)}</>}
 {panel==='Assistant'&&<><small>{c.engine}</small><p>Extractive answers from this case only. Results may be incomplete or disputed. Check each original reference.</p>
 <form onSubmit={async e=>{wait(true);try{reply(await api(path+'/ask',fields(e)))}finally{wait(false)}}}><textarea required name="q" placeholder="What color was the drive?"/><button className="primary" disabled={busy}><Sparkles/>Search records</button></form>
 {answer&&<><h3>{answer.answer}</h3>{answer.sources.map((s,i)=><article key={i}><small>{s.id} · {s.source} · {s.verified?'Verified':'Pending'}</small><p>{s.excerpt}</p><button onClick={()=>select(c.items.find(r=>r.id===s.id)!)}>Open record</button></article>)}</>}</>}
 </div></motion.aside></>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
