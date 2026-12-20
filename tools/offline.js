/* Only embedded in the portable HTML build. No requests leave the browser. */
(()=>{
const {seeds,vectors,aliases,nouns,colors,numbers}=window.trainingBundle
const store='cluegraph.training.v2'
function read(){return JSON.parse(localStorage.getItem(store)||'null')||structuredClone(seeds)}
function words(text){return text.toLowerCase().match(/[\w-]{3,}/g)?.filter(w=>!('the and with was what where when how which from this for are that'.split(' ').includes(w)))||[]}
function vector(text){
 const v=Array(384).fill(0)
 for(const word of words(text))if(Object.hasOwn(vectors,word))vectors[word].forEach((w,i)=>v[i]+=w)
 const n=Math.hypot(...v)||1
 return v.map(x=>x/n)
}
function ask(c,q){
 const query=vector(q)
 if(/guilt|culprit|perpetrator|suspect|accus|blame|who\b|committ|responsible|liar|lying|stole|thief|criminal|murder/i.test(q))return {answer:'Attribution is outside this tool.',sources:[]}
 const matches=c.items.filter(r=>r.source).flatMap(r=>r.text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean).map(excerpt=>{
  const text=r.title+' '+excerpt
  const tokens=words(text+' '+r.id+' '+r.source)
  const score=words(q).filter(w=>tokens.includes(w)).length
  const sim=vector(text).reduce((total,v,i)=>total+v*query[i],0)
  return {excerpt,id:r.id,source:r.source,verified:r.verified,score:score+(sim>.61?sim:0)}
 })).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,4)
 return {answer:matches.length?matches[0].id+' · '+matches[0].excerpt:'No matching sourced passage.',sources:matches}
}
function extract(text){
 const facts=new Map()
 for(const passage of text.toLowerCase().split(/(?<=[.!?;])\s+|\n+/)){
  let s=passage
  for(const [alias,value] of Object.entries(aliases))s=s.replace(new RegExp('\\b'+alias+'s?\\b','g'),value)
  s=s.replace(/\b(\w+)s\b/g,(w,b)=>nouns.includes(b)?b:w)
  const tokens=s.match(/[a-z]+|\d+/g)||[]
  const keys=new Set(s.match(/\b[a-z]{1,12}[-_]\d+\b/g)||tokens.filter(w=>nouns.includes(w)))
  for(const k of keys)if(!facts.has(k))facts.set(k,new Map())
  if(keys.size!==1||/\b(may|might|possibly|unknown|perhaps|either)\b/.test(s))continue
  const f=facts.get([...keys][0])
  function add(a,v){if(!f.has(a))f.set(a,new Set());f.get(a).add(v)}
  for(const w of tokens)if(colors.includes(w)&&!s.includes('not '+w))add('color',w)
  for(const m of s.matchAll(/\b(?:(not|never)\s+)?(open|closed|present|absent|missing|intact|broken)\b/g)){
   const state=m[2].replace('missing','absent')
   add('state',m[1]?({open:'closed',closed:'open',absent:'present',present:'absent',intact:'broken',broken:'intact'})[state]:state)
  }
  for(const m of s.matchAll(/(-?\d+(?:\.\d+)?)\s*°?\s*(?:c|celsius)\b/g))add('temperature',Number(m[1])+' C')
  for(const m of s.matchAll(/\b(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:wooden )?([a-z]+)\b/g))if(nouns.includes(m[2]))add('quantity',numbers[m[1]]||m[1])
  for(const m of s.matchAll(/\b\d{4}-\d\d-\d\d\b/g))add('date',m[0])
  for(const m of s.matchAll(/\b(?:at|in|near|inside|on) (?:the )?([a-z][\w -]{1,35}?)(?= (?:on|at|in|was|is|and|with) |[.,;!?]|$)/g))add('location',m[1].trim())
 }
 return facts
}
function expand(c){
 const edges={...c.links},issues=[],tasks=[],scenarios=[],groups=new Map()
 const rows=c.items.map(r=>({...r,f:extract(r.text)}))
 for(const [i,a] of rows.entries()){
  const missing=['source','place','date','collector','text'].filter(k=>!a[k])
  if(!a.verified)missing.push('source verification')
  if(['Object','Photograph'].includes(a.kind)&&!a.photo)missing.push('supporting photograph')
  if(missing.length)tasks.push(a.id+' · Check '+missing.join(', '))
  for(const b of rows.slice(i+1)){
   const common=[...a.f.keys()].filter(k=>b.f.has(k))
   const tags=r=>r.tags.toLowerCase().split(',').map(t=>t.trim()).filter(Boolean)
   const reasons=[...new Set([...common,...tags(a).filter(t=>tags(b).includes(t))])].map(t=>'Shared entity: '+t)
   for(const k of ['source','date','place'])if(a[k]&&a[k]===b[k])reasons.push('Same '+k+': '+a[k])
   const key=[a.id,b.id].sort().join('|')
   if(reasons.length&&!edges[key])edges[key]={a:a.id,b:b.id,label:reasons[0],why:reasons.join(' · '),status:'Suggested'}
   const differences=[]
   for(const entity of common)for(const [attr,values] of a.f.get(entity)){
    const other=b.f.get(entity).get(attr)
    if(values.size!==1||other?.size!==1||other.has([...values][0]))continue
    if(attr==='state'&&!['closed open','absent present','broken intact'].includes([...values,...other].sort().join(' ')))continue
    differences.push(entity+' / '+attr)
    if(!a.source||!b.source)continue
    const name=entity.toUpperCase()+' · '+attr
    if(!groups.has(name))groups.set(name,new Map())
    const g=groups.get(name)
    for(const [id,val] of [[a.id,[...values][0]],[b.id,[...other][0]]]){
     if(!g.has(val))g.set(val,new Set())
     g.get(val).add(id)
    }
   }
   if(differences.length){
    issues.push({a:a.id,b:b.id,reason:differences.join(', ')})
    tasks.push(a.id+' / '+b.id+' · Compare '+differences.join(', '))
   }
  }
 }
 for(const [key,g] of groups)for(const [value,ids] of g){
  const support=[...ids],contrary=[...g.values()].flatMap(s=>[...s]).filter(i=>!ids.has(i))
  const gaps=tasks.filter(t=>[...support,...contrary].some(id=>t.startsWith(id+' · Check')))
  gaps.unshift('Check whether these records concern the same object, time and measurement conditions.')
  scenarios.push({title:key+' = '+value,support,contrary,gaps,explanation:'If '+support.join(', ')+' describes the target observation, '+value+' may be the applicable value. Other entries could describe a separate observation or a recording discrepancy.',uncertainty:'Unresolved. The source records do not establish why these values differ.'})
 }
 return {...c,edges:Object.values(edges),issues,tasks,scenarios,engine:'MiniLM vocabulary + offline language rules',role:'investigator',demo:true}
}
function report(c){
 const section=document.createElement('section')
 section.id='paper'
 const line=(s,t='p')=>{const el=document.createElement(t);el.textContent=s;section.appendChild(el)}
 line(c.title+' · '+c.id,'h1');line('Synthetic training only · '+c.status);line(c.summary)
 line('Inventory and timeline','h2')
 for(const r of [...c.items].sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))){
  line([r.id,r.title,r.date||'Undated',r.source,r.kind==='Statement'?'Claim':r.verified?'Verified record':'Unverified'].join(' · '),'h3');line(r.text)
 }
 line('Relationships','h2');c.edges.forEach(e=>line([e.a,e.b,e.status,e.why].join(' · ')))
 line('Scenario analysis · automated hypotheses','h2')
 c.scenarios.forEach(h=>{line(h.title,'h3');line(h.explanation);line('Contrary records '+h.contrary.join(', '));line(h.uncertainty);h.gaps.forEach(t=>line(t))})
 line('Review and history','h2');[...c.tasks,...c.notes,...c.history].forEach(t=>line(t))
 document.body.appendChild(section);window.print();section.remove()
}
window.printCase=report
window.portable=async(path,data,method)=>{
 const cases=read(),[,id,action,sub]=path.split('/')
 if(!id&&method==='GET')return cases
 if(!id){
  const created={...data,id:'CG-'+crypto.randomUUID().slice(0,8),status:'Open',items:[],notes:[],history:['Training case created'],links:{},done:[],anchors:{}}
  cases.push(created);localStorage.setItem(store,JSON.stringify(cases));return created.id
 }
 const c=cases.find(a=>a.id===id)
 if(method==='GET')return expand(c)
 if(action==='ask')return ask(c,data.q)
 const find=x=>c.items.find(r=>r.id===x)
 let result,log=action
 if(method==='PATCH'){
  const {action:op,value:v,a,b}=data
  log=op+' '+(a||'')+' '+(b||'')+' '+v
  if(op==='link'){
   if(a===b)throw Error('Choose two different records')
   c.links[[a,b].sort().join('|')]={...data,status:v}
  }
  if(op==='details')Object.assign(c,{title:data.label,category:data.why,summary:v})
  if(op==='task')c.done=c.done.includes(v)?c.done.filter(t=>t!==v):[...c.done,v]
  if(op==='note')c.notes.push(v)
  if(op==='verify')find(a).verified=v==='Verified'
  if(op==='status')c.status=v
 }else if(action==='markers'){
  const r=find(sub)
  if(!r.spot)r.spot=1+Math.max(0,...Object.keys(c.anchors).map(Number))
  c.anchors[r.spot]=[data.x,data.y,data.wx,data.height,data.z];log='Positioned '+sub
 }else if(action==='evidence'){
  if(sub){
   const r=find(sub)
   for(const k of ['date','tags','collector','place','source'])r[k]=data[k]||''
   r.verified=false;log='Updated '+sub
  }else{
   result='EV-'+String(c.items.length+1).padStart(3,'0')
   c.items.push({...data,date:data.date||'',spot:Number(data.spot||0),id:result,verified:false})
   log='Registered '+result
  }
 }else if(sub==='file'||sub==='check'){
  const f=data.get('file'),r=find(action)
  if(f.size>4000000)throw Error('File too large')
  const raw=await f.arrayBuffer()
  const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(n=>n.toString(16).padStart(2,'0')).join('')
  if(sub==='check'){result=sha===r.sha;log=action+' SHA-256 match '+result}
  else{
   if(r.sha||!f.name.toLowerCase().endsWith('.txt')||!f.size||f.size>15000)throw Error('Use a nonempty UTF-8 TXT file up to 15 KB offline.')
   const text=new TextDecoder('utf8',{fatal:true}).decode(raw)
   if(text.includes('\0'))throw Error('Invalid text')
   r.sha=sha;r.text+='\n'+text;r.verified=false;r.original='data:text/plain;base64,'+btoa(String.fromCharCode(...new Uint8Array(raw)));log='Sealed '+action
  }
 }
 c.history.push(new Date().toISOString()+' · '+log)
 localStorage.setItem(store,JSON.stringify(cases))
 return result??expand(c)
}
})()
