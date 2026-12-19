import {AromaAtlas} from './aroma-atlas.js';
import {createTeaIdentity} from './tea-identities.js';
import * as T from 'three';
import {teas} from './tea-system.js';
export const storyChapters=[
 {id:'story',number:'01',title:'Brand Principle',zh:'让孔隙，成为呼吸的起点。',words:['Porosity','Breathing','Diffusion'],description:'紫砂微孔构成骨架，呼吸赋予节奏，香气在有限空间中扩散。'},
 {id:'story-visual',number:'02',title:'Visual System',zh:'同一套规则，不同的流动。',words:['Grid','Particles','Motion'],description:'网格限定秩序，粒子描绘孔隙，运动由连续的呼吸相位驱动。'},
 {id:'story-identities',number:'03',title:'Generated Identities',zh:'六种茶，六种呼吸。',words:['One skeleton','Six identities'],description:'六点骨架与孔径权重来自表格预设。温度、浸泡、投茶量和发酵度，驱动六种独立立体形态。'},
 {id:'story-packaging',number:'04',title:'Packaging Applications',zh:'让生成的视觉，落在器物上。',words:['Six-tea matrix','Foil × shell'],description:'六款封膜使用作者的原始纹理；柔和的胶囊侧壁色从淡青过渡到灰褐。'},
 {id:'story-digital',number:'05',title:'Digital Experience',zh:'从微孔，走向可感知的香气。',words:['Porosity','Breath','Spatial diffusion'],description:'在空间香气与萃取镜头间切换。孔隙的呼吸延展为红模、白模到原材质的连续渲染与注水特写。'}
];
const skeleton=[[-.3,.55],[-.65,.05],[.55,.15],[.3,-.5],[-.45,-.8],[.02,-.12]];
const rand=i=>{const x=Math.sin(i*127.13+43.7)*43758.5453;return x-Math.floor(x);};
export class BrandSystem{
 constructor(scene,podFactory){this.s=scene;this.factory=podFactory;this.root=new T.Group();this.root.name='Generative brand · porosity / breath / diffusion';scene.scene.add(this.root);this.root.position.set(0,scene.baseHeight*.5,0);this.root.visible=false;this.mode=null;this.breath=1;this.density=.7;this.items=[];}
 clear(){this.atlas?.dispose();this.atlas=null;for(const o of this.root.children.slice())this.root.remove(o);this.items=[];}
 setMode(id){this.mode=id;this.root.visible=id?.startsWith('story');if(!this.root.visible){this.clear();return;}this.clear();if(id==='story'||id==='story-visual'){this.atlas=new AromaAtlas(this,id);return;}if(id==='story-digital')return;
  if(id==='story-identities'){for(let i=0;i<6;i++){const item=createTeaIdentity(i);item.obj.position.set((i%3-1)*2.45,1.55-Math.floor(i/3)*3.1,0);this.root.add(item.obj);this.items.push(item);}return;}
  if(id==='story-packaging'){for(let i=0;i<6;i++){const pod=this.factory?.(i,false);if(pod){pod.position.set((i%3-1)*1.75,1.2-Math.floor(i/3)*2,0);pod.scale.multiplyScalar(1.2);pod.rotation.x=.3;this.root.add(pod);this.items.push({obj:pod,type:'pod',index:i});}}return;}
  const count=id==='story-identities'?6:1;for(let index=0;index<count;index++){
   const group=new T.Group();if(count===6)group.position.set((index%3-1)*1.85,1.15-Math.floor(index/3)*2,0);this.root.add(group);
   const n=id==='story-visual'?6400:count===6?1400:8200,positions=new Float32Array(n*3),colors=new Float32Array(n*3),base=new Float32Array(n*3),tint=new T.Color(count===6?teas[index].color:'#c37437');
   for(let i=0;i<n;i++){let x,y,z;if(id==='story-visual'){x=(i%100/99-.5)*5.5;y=(Math.floor(i/100)/63-.5)*3.8;z=0;}else if(count===6){const node=skeleton[i%6],r=Math.sqrt(rand(i*3+index))*([.35,.48,.4,.52,.42,.7][index]),a=rand(i+29)*Math.PI*2;x=node[0]*.7+Math.cos(a)*r;y=node[1]*.7+Math.sin(a)*r;z=(rand(i+100)-.5)*.18;}else{const yUnit=1-2*(i+.5)/n,a=i*2.399963,r=Math.sqrt(1-yUnit*yUnit)*(1.5+.18*Math.sin(a*5));x=Math.cos(a)*r;y=yUnit*1.65;z=Math.sin(a)*r;}
    if(count===6&&(index===0||index===2)){const grid=index===0?.035:.065;x=Math.round(x/grid)*grid;y=Math.round(y/grid)*grid;}base.set([x,y,z],i*3);positions.set([x,y,z],i*3);const f=.45+.55*rand(i*11);colors.set([tint.r*f,tint.g*f,tint.b*f],i*3);
   }
   const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('color',new T.BufferAttribute(colors,3));const material=new T.PointsMaterial({size:count===6?.018:.022,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});if(count===6){material.size=[.023,.095,.036,.014,.017,.012][index];material.opacity=[.8,.14,.75,.3,.38,.6][index];if(index===1){const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,246,1)');g.addColorStop(1,'rgba(255,255,246,0)');ctx.fillStyle=g;ctx.fillRect(0,0,32,32);material.map=new T.CanvasTexture(c);}if(index===3)for(let ring=0;ring<18;ring++){const radius=.35+ring*.025,pts=Array.from({length:140},(_,j)=>{const a=j/140*Math.PI*2,r=radius*(1+.16*Math.cos(a*3));return new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,.12);});group.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:'#d9ac7b',transparent:true,opacity:.55})));}if(index===4)for(const [x,y]of skeleton){const petal=new T.Mesh(new T.CircleGeometry(.4,48),new T.MeshBasicMaterial({color:'#bd8181',transparent:true,opacity:.10,depthWrite:false,side:T.DoubleSide}));petal.position.set(x*.7,y*.7,.05);group.add(petal);}}
   const points=new T.Points(geometry,material);group.add(points);this.items.push({obj:group,points,base,index,type:'points'});
   if(count===6){const g=new T.BufferGeometry().setFromPoints(skeleton.map(([x,y])=>new T.Vector3(x*.7,y*.7,.15)));group.add(new T.Line(g,new T.LineBasicMaterial({color:teas[index].ink,transparent:true,opacity:.8})));for(const [x,y]of skeleton){const dot=new T.Mesh(new T.SphereGeometry(.045,12,8),new T.MeshBasicMaterial({color:teas[index].ink}));dot.position.set(x*.7,y*.7,.17);group.add(dot);}}
  }
 }
 bounds(){if(this.atlas)return this.atlas.bounds();if(this.mode==='story-identities')return new T.Box3(new T.Vector3(-3.65,this.s.baseHeight*.5-3.3,-.8),new T.Vector3(3.65,this.s.baseHeight*.5+2.75,.8));const z=this.mode==='story'?1.8:.45,x=this.mode==='story'?2.25:3,y=this.mode==='story'?2.1:2.15;return new T.Box3(new T.Vector3(-x,this.s.baseHeight*.5-y,-z),new T.Vector3(x,this.s.baseHeight*.5+y,z));}
 frame(time){if(!this.root.visible)return;if(this.atlas){this.atlas.frame(time);return;}for(const item of this.items){if(item.type==='identity3d'){item.update(time*this.breath);continue;}if(item.type==='pod'){item.obj.rotation.y=time*.17+item.index*.3;continue;}const {points,base,index}=item,position=points.geometry.attributes.position,phase=time*.7*this.breath,breath=1+.045*Math.sin(phase+index*.25);points.geometry.setDrawRange(0,Math.round(position.count*(.15+.85*this.density)));
   for(let i=0;i<position.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2];if(this.mode==='story-visual')position.setXYZ(i,x,y,z+Math.sin(x*2.4+y*.7+phase)*.25+Math.sin(y*3-phase*.6)*.15);else{const r=Math.hypot(x,y),a=Math.atan2(y,x)+Math.sin(phase*.5+r*2)*.035*(index+1);position.setXYZ(i,Math.cos(a)*r*breath,Math.sin(a)*r*breath,z+Math.sin(phase+r*5)*.045);}}
   position.needsUpdate=true;item.obj.rotation.y=this.mode==='story'?Math.sin(time*.12)*.4:Math.sin(time*.12)*.08;
  }}
}


