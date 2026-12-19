import * as T from 'three';
import language from '../assets/aroma-language.json';
const random=i=>{const r=Math.sin(i*117.31+43.79)*43758.54;return r-Math.floor(r);};
const curve=(points,closed=true)=>new T.CatmullRomCurve3(points,closed,'catmullrom',.35);

export function createTeaIdentity(index){
 const preset=language.teas[index],group=new T.Group(),body=new T.Group(),nodes=new T.Group(),palette=preset.palette,weights=preset.weights;
 group.add(body,nodes);group.name=preset.english+' · volumetric aroma identity';group.userData.preset=preset;group.userData.envelope=1.02;
 const anchors=language.pores.map((p,i)=>new T.Vector3((p.x-.5)*1.7+(.5-random(index*17+i))*.07,(.5-p.y)*1.8+(.5-random(index*19+i+100))*.07,.28+.14*weights[i]));
 const tubes=(color,opacity=1)=>new T.MeshStandardMaterial({color,roughness:.42,metalness:.18,transparent:opacity<1,opacity,depthWrite:opacity>=1});
 const beads=(count,size,color,metalness=.12)=>{
  const material=new T.MeshStandardMaterial({color,roughness:index===5?.9:.48,metalness}),mesh=new T.InstancedMesh(new T.SphereGeometry(1,8,6),material,count),matrix=new T.Matrix4(),position=new T.Vector3(),q=new T.Quaternion();
  for(let i=0;i<count;i++){const node=i%6,w=weights[node],angle=random(i+index*1000)*Math.PI*2,r=Math.sqrt(random(i+70))*(.22+.1*w);position.copy(anchors[node]);position.x+=Math.cos(angle)*r;position.y+=Math.sin(angle)*r;position.z=(random(i+330)-.5)*(.55+.3*w);if(index===0){position.x=Math.round(position.x/.035)*.035;position.y=Math.round(position.y/.035)*.035;}const scale=size*(.6+.5*random(i+22))*(.75+.35*w);matrix.compose(position,q,new T.Vector3(scale,scale,scale));mesh.setMatrixAt(i,matrix);const c=new T.Color(palette[i%7===0?2:i%3===0?1:0]);if(index===5)c.set('#62675f').lerp(new T.Color('#d4d9d2'),i%9===0?.82:.12);mesh.setColorAt(i,c);}
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();body.add(mesh);return mesh;
 };
 if(index===0)beads(1600,.017,palette[1]);
 if(index===1){
  const glass=new T.MeshPhysicalMaterial({color:palette[0],roughness:.65,metalness:.05,transmission:.08,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide,emissive:palette[1],emissiveIntensity:.035});
  glass.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=smoothstep(.03,.7,abs(dot(normal,normalize(vViewPosition))));\n#include <opaque_fragment>');};glass.customProgramCacheKey=()=> 'soft-white-wash';
  for(let i=0;i<6;i++){const blob=new T.Mesh(new T.SphereGeometry(.3+.06*weights[i],36,24),glass);blob.position.copy(anchors[i]);blob.position.z-=.26;blob.scale.set(1.1,1,.8);body.add(blob);}beads(700,.009,palette[0]);
 }
 if(index===2)beads(660,.032,palette[1],.35);
 if(index===3||index===4){
  const count=index===3?26:22;
  for(let layer=0;layer<count;layer++){const r=.18+layer*(index===3?.023:.026),points=Array.from({length:120},(_,j)=>{const a=j/120*Math.PI*2,organic=1+.17*Math.sin(a*3+.35)+.055*Math.cos(a*5),radius=r*organic;return new T.Vector3(Math.cos(a)*radius,Math.sin(a)*radius,(index===3?(layer-count*.5)*.018:Math.sin(a*2+layer*.13)*.12));});
   const ring=new T.Mesh(new T.TubeGeometry(curve(points),120,index===3?.008:.011,6,true),tubes(palette[layer%5===0?0:1],index===3?.86:.72));body.add(ring);
  }
  if(index===3)beads(400,.008,palette[0]);
 }
 if(index===5){
  const core=new T.Mesh(new T.SphereGeometry(.57,48,32),new T.MeshStandardMaterial({color:palette[2],roughness:1,metalness:0}));core.scale.set(1,.95,.65);core.position.z=-.16;body.add(core);beads(2700,.011,palette[1]);
  const glow=new T.Mesh(new T.SphereGeometry(.64,40,24),new T.MeshPhysicalMaterial({color:'#cbd1c9',roughness:.7,transparent:true,opacity:.035,depthWrite:false,side:T.BackSide}));glow.scale.set(1.03,.98,.7);body.add(glow);
 }
 const linePoints=[...language.pores].sort((a,b)=>a.order-b.order).map(p=>anchors[p.id-1]);const line=new T.Mesh(new T.TubeGeometry(curve(linePoints,false),72,.009,6,false),tubes(palette[2]));nodes.add(line);
 const pores=[];for(let i=0;i<6;i++){const w=weights[i],pore=new T.Mesh(new T.TorusGeometry(.035+.064*w,.014,10,36),new T.MeshStandardMaterial({color:palette[2],roughness:.38,metalness:.1}));pore.position.copy(anchors[i]);pores.push(pore);nodes.add(pore);}
 return {obj:group,type:'identity3d',index,preset,update(time){const phase=time*(.44+.2*preset.normalised[0]),breath=1+Math.sin(phase)*language.breathAmplitude;body.scale.setScalar(breath);pores.forEach((p,i)=>p.scale.setScalar(1+Math.sin(phase+i*.12)*language.breathAmplitude));group.rotation.y=Math.sin(time*.18+index*.4)*.22;group.rotation.x=Math.sin(time*.14+index)*.09;}};
}

export const identityFeatures=language.teas.map((t,i)=>({texture:['细网点','银灰晕染','粗金网点','琥珀等高线','砖红同心环','墨色点刻'][i],parameter:[`${t.temperature}°C`,`${t.seconds}s`,`${t.grams}g / 100ml`,`${t.fermentation}% 发酵`,`${t.temperature}°C`,`${t.temperature}°C · 陈化`][i]}));
