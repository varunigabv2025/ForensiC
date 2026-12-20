import React,{useEffect,useMemo,useRef} from 'react'
import {Canvas,useThree,useFrame} from '@react-three/fiber'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import type {Item} from './data'

type V=[number,number,number]
import Environment from './Environments'
type Props={room:string,anchors:Record<number,number[]>,flag:(r:Item)=>string,mode:string,rows:Item[],selected?:Item,labels:boolean,select:(i:Item)=>void,zoom:number,step:React.MutableRefObject<string>}
function surface(kind:string){
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')!
 if(kind==='tape'){
  g.fillStyle='#ffcb20';g.fillRect(0,0,512,512);g.fillStyle='#171717';g.font='bold 39px Arial';g.scale(1,10);g.fillText('DO NOT CROSS    ///',30,40)
 }else{
  g.fillStyle=kind==='oak'?'#965c36':kind==='rug'?'#68554a':'#595452';g.fillRect(0,0,512,512)
  for(let i=0;i<24000;i++){
   g.fillStyle=Math.random()>.5?'#ffffff10':'#0000001a'
   g.fillRect(Math.random()*512,Math.random()*512,kind==='oak'?Math.random()*90:2,1.3)
  }
  if(kind==='oak')for(let i=0;i<8;i++){g.fillStyle='#23190f';g.fillRect(0,i*64,512,2);g.fillRect((i*189)%512,i*64,2,64)}
  if(kind==='rug')for(let i=4;i<40;i+=6){g.strokeStyle='#b4956b';g.strokeRect(i,i,512-i*2,512-i*2)}
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
function Interior({plan}:{plan:boolean}){
 const cushions=useMemo(()=>new Map<string,RoundedBoxGeometry>(),[])
 useEffect(()=>()=>cushions.forEach(g=>g.dispose()),[cushions])
 const maps=useMemo(()=>Object.fromEntries(['oak','wall','rug','tape'].map(k=>[k,surface(k)])),[])
 useEffect(()=>()=>Object.values(maps).forEach(t=>t.dispose()),[maps])
 function box(p:V,d:V,color:string,rot:V=[0,0,0],glow=0){
  const soft=["#512810","#65351e","#743916","#814321","#743919","#b3996c"].includes(color)
  if(soft&&!cushions.has(d.join()))cushions.set(d.join(),new RoundedBoxGeometry(...d,4,.088))
  return <mesh position={p} rotation={rot} castShadow receiveShadow>{soft?<primitive attach="geometry" object={cushions.get(d.join())!}/>:<boxGeometry args={d}/>}<meshStandardMaterial color={maps[color]?'white':color} map={maps[color]} emissive={glow?color:'black'} emissiveIntensity={glow}/></mesh>
 }
 return <>
 <hemisphereLight intensity={1.4} color="#ffedd1" groundColor="#947663"/>
 <directionalLight position={[-3,5,3]} intensity={2.15} color="#ffebcd" castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6}/>
 <pointLight position={[1.85,1.75,-1.85]} intensity={13} color="#ffaf53" distance={5}/>
 <pointLight position={[-3,2,0]} intensity={9} color="#91cbff"/>
 {box([0,-.07,0],[8,.13,7],'oak')}
 {box([0,.01,.34],[4.8,.018,3.12],'rug')}
 {box([-.89,1.65,-3.5],[6.22,3.3,.1],'wall')}
 {box([3.67,1.65,-3.5],[.66,3.3,.1],'wall')}
 {box([2.78,1.45,-3.58],[1.14,2.91,.15],'#171a1d')}
 {!plan&&[.8,1.34].map((y,i)=><group key={y}>{box([2.78,y,-3.39],[1.22,.089,.02],'tape',[0,0,i?.16:-.16])}</group>)}
 {box([-.6,1.98,-3.39],[2.15,1.22,.06],'#171615')}
 {box([-.6,1.98,-3.34],[2.07,1.15,.02],'rug')}
 {box([4,1.65,0],[.1,3.3,7],'wall')}
 {!plan&&<>
 {box([-12,4,0],[.05,16,50],'#5d849b',[0,0,0],.6)}
 {Array.from({length:15},(_,i)=><group key={i} position={[-8-Math.sin(i*7),0,i*1.3-9]}>
 {box([0,-2,0],[1,5+Math.sin(i*4)*2.8,1.2],'#23323b')}
 {Array.from({length:6},(_,j)=><group key={j}>{box([.51,-j*.3+Math.sin(i*4)*1.4,0],[.02,.09,.8],(i+j)%3?'#4e687b':'#d69352',[0,0,0],.7)}</group>)}
 </group>)}
 {Array.from({length:8},(_,i)=><group key={i}>{box([-3.95,1.65,i-3.5],[.08,3.3,.045],'#15191b')}</group>)}
 {[.7,2.55].map(y=><group key={y}>{box([-3.94,y,0],[.06,.05,7],'#15191b')}</group>)}
 </>}
 {box([3.69,1.36,-1.05],[.5,2.72,2.6],'#3e291e')}
 {Array.from({length:6},(_,i)=><group key={i} position={[3.46,.13+i*.44,-1.04]}>
 {box([0,0,0],[.36,.04,2.52],'#815333')}
 {Array.from({length:11},(_,j)=><group key={j}>{box([0,.18,-1.1+j*.13],[.25,.24+.08*Math.sin(j+i),.105],['#78583a','#c3ae89','#283e43','#ab713a'][(i+j)%4])}</group>)}</group>)}
 <group position={[-.43,0,-1.81]}>
 {box([0,.26,0],[3.7,.39,1.18],'#512810')}
 {box([0,.7,-.51],[3.74,.82,.26],'#65351e',[-.12,0,0])}
 {[-1.74,1.74].map(x=><group key={x}>{box([x,.54,0],[.27,.62,1.2],'#743916')}</group>)}
 {[-1.06,0,1.06].map(x=><group key={x}>{box([x,.53,.11],[1.04,.19,.97],'#814321')}{box([x,.84,-.28],[1.04,.58,.26],'#743919',[-.17,0,0])}</group>)}
 {box([1.17,.89,.02],[.56,.56,.23],'#b3996c',[-.29,0,-.24])}
 </group>
 {plan?null:<mesh position={[0,1.65,3.55]} rotation={[0,Math.PI,0]}><planeGeometry args={[8,3.3]}/><meshStandardMaterial map={maps.wall}/></mesh>}
 {box([1.86,.85,-2],[.04,1.7,.04],'#44362b')}
 <mesh position={[1.86,1.81,-2]}><cylinderGeometry args={[.28,.34,.42,32]}/><meshStandardMaterial color="#fed790" emissive="#ffc46b" emissiveIntensity={1.4}/></mesh>
 {box([0,.52,.15],[2.94,.09,1.2],'oak')}
 {[-1.33,1.33].flatMap(x=>[-.34,.65].map(z=><group key={x+'-'+z}>{box([x,.26,z],[.09,.52,.09],'#633a20')}</group>))}
 {box([-.72,.59,.1],[.69,.035,.44],'#adb2b2')}
 {box([-.72,.8,.33],[.69,.42,.026],'#979ea1',[-.19,0,0])}
 {box([0,.594,.18],[.14,.03,.26],'#111318',[0,-.45,0])}
 {[0,1,2].map(i=><group key={i}>{box([.62+i*.115,.58+i*.007,.09],[.34,.008,.49],'#fff6de',[0,i*.29,0])}</group>)}
 <mesh position={[-2.97,.117,1.05]} rotation={[1.57,0,0]}><cylinderGeometry args={[.11,.09,.26,32,1,true]}/><meshStandardMaterial color="white" side={T.DoubleSide}/></mesh>
 </>
}
function Camera({anchors,mode,selected,rows,zoom,step,holder}:Props&{holder:React.RefObject<HTMLDivElement|null>}){
 const {camera,gl,size}=useThree()
 const controls=useRef<OrbitControls|null>(null),keys=useRef(new Set<string>()),goal=useRef<V|null>(null)
 const old=useRef(zoom)
 useEffect(()=>{
  const walk=mode==='Walk',top=mode==='Plan'
  if(camera instanceof T.PerspectiveCamera){camera.fov=size.width<size.height?73:52;camera.updateProjectionMatrix()}
  camera.position.set(...(top?[0,Math.max(10,6*size.height/size.width),.001]:walk?[0,1.6,3.25]:[1.8,2.55,4.7]) as V)
  const co=new OrbitControls(camera,gl.domElement)
  controls.current=co;co.target.set(0,top?0:.67,walk?-1:0)
  co.enableDamping=true;co.enableRotate=!top;co.maxPolarAngle=walk?2.8:1.54;co.minDistance=.35;co.maxDistance=16
  co.enablePan=!walk;co.update()
  if(walk){co.enableRotate=false;co.enableZoom=false}
  const drag=(e:PointerEvent)=>{if(!walk||!e.buttons)return
   const v=co.target.clone().sub(camera.position),s=new T.Spherical().setFromVector3(v)
   s.theta-=e.movementX*.005;s.phi=Math.max(.25,Math.min(2.9,s.phi+e.movementY*.005))
   co.target.copy(camera.position).add(v.setFromSpherical(s));goal.current=null
  }
  const down=(e:KeyboardEvent)=>{if(!(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement))keys.current.add(e.key.toLowerCase())}
  const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase())
  const clear=()=>keys.current.clear()
  gl.domElement.addEventListener('pointermove',drag);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
  co.addEventListener('start',()=>goal.current=null)
  return ()=>{co.dispose();clear();gl.domElement.removeEventListener('pointermove',drag);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}
 },[mode,camera,gl,size.width,size.height])
 useEffect(()=>{goal.current=selected?.spot?anchors[selected.spot].slice(2) as V:null},[selected,mode])
 useEffect(()=>{
  if(mode==='Walk'){camera.zoom=Math.max(.5,Math.min(3,1+zoom*.15));camera.updateProjectionMatrix()}
  else if(controls.current){const t=controls.current.target;camera.position.sub(t).multiplyScalar(Math.pow(.82,zoom-old.current)).add(t)}
  old.current=zoom
 },[zoom,camera,mode])
 useFrame((_,dt)=>{
  const co=controls.current;if(!co)return
  if(mode==='Walk'){
   const held=(a:string,b:string)=>Number(keys.current.has(a)||keys.current.has(b)||step.current===a)
   const v=camera.getWorldDirection(new T.Vector3());v.y=0;v.normalize()
   const d=v.clone().multiplyScalar(held('w','arrowup')-held('s','arrowdown')).add(v.cross(camera.up).multiplyScalar(held('d','arrowright')-held('a','arrowleft')))
   if(d.length()){
    goal.current=null
    const p=camera.position.clone().addScaledVector(d,Math.min(dt,.08)*2.3)
    p.x=T.MathUtils.clamp(p.x,-3.7,3.23);p.z=T.MathUtils.clamp(p.z,-3.18,3.27)
    co.target.add(p.clone().sub(camera.position));camera.position.copy(p)
   }
  }
  if(goal.current){
   const t=new T.Vector3(...goal.current),dest=t.clone().add(mode==='Plan'?new T.Vector3(0,5,.001):new T.Vector3(0,1.08,1.78))
   const k=1-Math.exp(-5*dt);camera.position.lerp(dest,k);co.target.lerp(t,k)
   if(camera.position.distanceTo(dest)<.02)goal.current=null
  }
  co.update()
  rows.forEach((r,i)=>{
   const el=holder.current?.children[i] as HTMLElement;if(!el)return
   const p=new T.Vector3(...anchors[r.spot].slice(2) as V);p.y+=.14;p.project(camera)
   el.style.display=p.z<1&&p.z>-1?'block':'none'
   el.style.left=(1+p.x)*size.width/2+'px';el.style.top=(1-p.y)*size.height/2+'px'
  })
 })
 return null
}
export default function Room(props:Props){
 const holder=useRef<HTMLDivElement>(null)
 return <><Canvas shadows dpr={[1,1.5]} camera={{fov:52,near:.04,far:80}}><color attach="background" args={['#192025']}/><Camera {...props} holder={holder}/>{props.room==='loft'?<Interior plan={props.mode==='Plan'}/>:<Environment room={props.room}/>}</Canvas>
 <div ref={holder}>{props.rows.map(r=><button key={r.id} className={'marker '+props.flag(r)+' '+(r===props.selected?'picked':'')} aria-label={r.title} onClick={()=>props.select(r)}>{r.spot}{props.labels&&<span>{r.title}</span>}</button>)}</div></>
}
