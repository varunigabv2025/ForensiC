export type Item={id:string,title:string,kind:string,text:string,date:string,place:string,source:string,collector:string,tags:string,spot:number,photo?:boolean,verified:boolean,sha?:string,mime?:string}
export type Edge={a:string,b:string,status:string,label:string,why:string}
export type Case={title:string,id:string,summary:string,category:string,status:string,items:Item[],edges:Edge[],issues:{a:string,b:string,reason:string}[],tasks:string[],notes:string[],done:string[],history:string[],engine:string,role:string,demo:boolean}
export const positions=[[36,65],[52,67],[69,66],[15,77],[79,49]]
export const status=(r:Item)=>r.verified?'Verified':'Pending'
export const chronology=(rows:Item[])=>[...rows].sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
export const type=(r:Item)=>!r.date||!r.source||!r.text?'Incomplete':r.kind==='Statement'?'Reported claim':'Documented'
export async function api(path:string,data?:unknown,method=data?'POST':'GET'){
 const file=data instanceof FormData
 const res=await fetch('/api/'+path,{method,headers:{'X-Training':'1',...(!file?{'Content-Type':'application/json'}:{})},body:file?data:JSON.stringify(data)})
 if(res.status===401&&path!=='login'){window.dispatchEvent(new Event('expired'));throw Error('Sign in to continue')}
 if(!res.ok){const e=await res.json();throw Error(typeof e.detail==='string'?e.detail:'Please check all fields')}
 return res.json()
}
