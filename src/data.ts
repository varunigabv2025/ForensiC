export type Item={original?:string,id:string,title:string,kind:string,text:string,date:string,place:string,source:string,collector:string,tags:string,spot:number,photo?:boolean,verified:boolean,sha?:string,mime?:string}
declare global {
 interface Window {
  portable?:(path:string,data:unknown,method:string)=>Promise<any>
  sceneImages?:Record<string,string>
  printCase?:(c:Case)=>void
 }
}
export const photoURL=(room:string)=>'url('+(window.sceneImages?.[room]||'/'+room+'.webp')+')'
export type Edge={a:string,b:string,status:string,label:string,why:string}
export const rooms={loft:'Apartment 4B · Living room',gallery:'Museum · Receiving gallery',lab:'Marine lab · Sample intake'}
export type Hypothesis={entity:string,attribute:string,title:string,explanation:string,support:string[],contrary:string[],uncertainty:string,gaps:string[]}
export const kindLabel=(i:Item)=>i.kind==='Statement'?'Reported claim':i.verified?'Verified record':'Unverified record'
export type Case={room:keyof typeof rooms,anchors:Record<number,number[]>,scenarios:Hypothesis[],title:string,id:string,summary:string,category:string,status:string,items:Item[],edges:Edge[],issues:{a:string,b:string,reason:string}[],tasks:string[],notes:string[],done:string[],history:string[],engine:string,role:string,demo:boolean}
export const status=(r:Item)=>r.verified?'Verified':'Pending'
export const chronology=(rows:Item[])=>[...rows].sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
export const type=(r:Item)=>!r.date||!r.source||!r.text?'Incomplete':r.kind==='Statement'?'Reported claim':'Documented'
export async function api(path:string,data?:unknown,method=data?'POST':'GET'){
 if(window.portable)return window.portable(path,data,method)
 const file=data instanceof FormData
 const res=await fetch('/api/'+path,{method,headers:{'X-Training':'1',...(!file?{'Content-Type':'application/json'}:{})},body:file?data:JSON.stringify(data)})
 if(res.status===401&&path!=='login'){window.dispatchEvent(new Event('expired'));throw Error('Sign in to continue')}
 if(!res.ok){const e=await res.json();throw Error(typeof e.detail==='string'?e.detail:'Please check all fields')}
 return res.json()
}
