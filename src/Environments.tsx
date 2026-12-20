import React from 'react'
type V=[number,number,number]
function Block({p,d,color,glow=0}:{p:V,d:V,color:string,glow?:number}){
 return <mesh position={p} castShadow receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={.48}/></mesh>
}
function Crate({open=false}:{open?:boolean}){
 return <>
 <Block p={[0,.34,0]} d={[1.33,.68,.96]} color="#9a6238"/>
 {[-.58,.58].map(x=><Block key={x} p={[x,.36,0]} d={[.1,.72,1.01]} color="#dca970"/>)}
 {[-.44,.44].map(z=><Block key={z} p={[0,.38,z]} d={[1.39,.12,.13]} color="#b98756"/>)}
 {open&&<><Block p={[0,.7,0]} d={[1.14,.03,.8]} color="#372a23"/>
 <group rotation={[-.24,0,0]} position={[0,.69,-.48]}><Block p={[0,.47,0]} d={[1.34,.95,.06]} color="#bc844c"/></group>
 <Block p={[.36,.76,.23]} d={[.42,.013,.53]} color="#fff3db"/></>}
 </>
}
function Gallery(){
 return <>
 <group position={[-1.7,0,1.27]}><Crate open/></group><group position={[2.42,0,1.14]}><Crate/></group>
 <Block p={[0,.48,-.66]} d={[1,.96,1]} color="#e4d5be"/>
 <mesh position={[0,1.39,-.66]} castShadow><torusKnotGeometry args={[.29,.097,96,12,2,3]}/><meshStandardMaterial color="#b7793e" roughness={.39} metalness={.52}/></mesh>
 {[-2.7,-.76].map(x=><group key={x} position={[x,1.65,-3.36]}>
 <Block p={[0,0,0]} d={[1.38,1.44,.09]} color="#40382a"/>
 {Array.from({length:16},(_,i)=><Block key={i} p={[(i%4-1.5)*.32,(Math.floor(i/4)-1.5)*.34,.06]} d={[.32,.34,.02]} color={['#9e603e','#ddc59f','#424345','#c98a39','#e2d8c8'][i*i%7%5]}/>)}
 <pointLight position={[0,.82,.64]} intensity={3} color="#ffcd8b"/></group>)}
 {[1.37,2.42].map(x=><group key={x}>
 <Block p={[x,1.29,-3.38]} d={[1.05,2.58,.1]} color="#3e392f"/>
 <Block p={[x,1.29,-3.3]} d={[.94,2.45,.05]} color="#88928f"/>
 <Block p={[x,1.17,-3.24]} d={[.055,.55,.05]} color="#d5b989"/></group>)}
 <Block p={[3.21,1.23,-3.36]} d={[.19,.32,.09]} color="#172020"/>
 </>
}
function Laboratory(){
 return <>
 {[-2.38,.72].map(z=><group key={z} position={[0,0,z]}>
 <Block p={[0,.89,0]} d={[3.6,.09,1.07]} color="#a2b2ba"/>
 {[-1.63,1.63].map(x=><Block key={x} p={[x,.43,0]} d={[.08,.86,.96]} color="#71848b"/>)}</group>)}
 <Block p={[1.15,.95,.7]} d={[.63,.03,.42]} color="#fff7e3"/>
 <Block p={[0,1.27,-2.46]} d={[.075,.7,.08]} color="#192124"/>
 <Block p={[0,1.52,-2.4]} d={[1.16,.66,.09]} color="#11191c"/>
 <Block p={[0,1.52,-2.349]} d={[1.1,.58,.01]} color="#064367" glow={.46}/>
 {Array.from({length:22},(_,i)=><Block key={i} p={[(i-11)*.046,1.43,-2.33]} d={[.027,.08+.25*Math.abs(Math.sin(i*1.6)),.01]} color="#58dcff" glow={.52}/>)}
 <mesh position={[-1.32,1.07,.75]}><cylinderGeometry args={[.067,.067,.27,24]}/><meshStandardMaterial color="#ff9524"/></mesh>
 <Block p={[-1.32,1.24,.75]} d={[.14,.06,.14]} color="#eb5913"/>
 <Block p={[3.42,1.3,-1.23]} d={[.93,2.6,2.08]} color="#d5e1e1"/>
 {[-1.72,-.74].map(z=><group key={z}><Block p={[2.94,1.33,z]} d={[.06,2,.87]} color="#506f80"/><Block p={[2.89,1.3,z]} d={[.05,.68,.06]} color="#bed4d6"/></group>)}
 {[-2,-.25,1.5].map(z=><group key={z} position={[-3.52,0,z]}>
 <Block p={[0,1.28,0]} d={[.81,2.56,1.75]} color="#102630"/>
 {[.73,1.95].map(y=><group key={y}><Block p={[.41,y,0]} d={[.07,1.02,1.59]} color="#00698e" glow={.43}/>
 <Block p={[.48,y+.5,0]} d={[.05,.034,1.53]} color="#8aeaff" glow={2}/>
 {Array.from({length:9},(_,i)=><mesh key={i} position={[.46,y+Math.sin(i*7)*.34,i*.16-.65]} scale={[.5,.55,1.45]}><sphereGeometry args={[.055,12,8]}/><meshStandardMaterial color={i%2?'#54c1bb':'#fdc470'}/></mesh>)}</group>)}</group>)}
 <pointLight position={[-2,1.5,0]} intensity={8} color="#4adfff"/>
 </>
}
export default function Environment({room}:{room:string}){
 const lab=room==='lab'
 return <>
 <hemisphereLight intensity={1.72} color={lab?'#c9eeff':'#ffeed6'}/>
 <directionalLight castShadow intensity={2.3} position={[2,5,3]} shadow-mapSize={[1024,1024]}/>
 <Block p={[0,-.09,0]} d={[8,.17,7]} color={lab?'#83969e':'#a59885'}/>
 <Block p={[0,1.6,-3.51]} d={[8,3.2,.1]} color={lab?'#b9d2d6':'#baaa95'}/>
 {[-4,4].map(x=><Block key={x} p={[x,1.6,0]} d={[.08,3.2,7]} color={lab?'#b1c3c7':'#ae9f8d'}/>)}
 {lab?<Laboratory/>:<Gallery/>}
 </>
}
