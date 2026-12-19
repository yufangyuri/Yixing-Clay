import * as T from 'three';
export const teas=[
 {id:'green',zh:'绿茶',en:'Green Tea',color:'#bcd7c7',ink:'#31614b',temperature:80},
 {id:'white',zh:'白茶',en:'White Tea',color:'#eee7d7',ink:'#817e6e',temperature:85},
 {id:'yellow',zh:'黄茶',en:'Yellow Tea',color:'#e6d68f',ink:'#a68527',temperature:85},
 {id:'oolong',zh:'乌龙',en:'Oolong',color:'#d9ac7b',ink:'#926233',temperature:95},
 {id:'black',zh:'红茶',en:'Black Tea',color:'#bb8181',ink:'#783f3b',temperature:90},
 {id:'dark',zh:'黑茶',en:'Dark Tea',color:'#c8ccc7',ink:'#4d4941',temperature:100}
];
export const logoSVG=`<svg class="yixing-symbol" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-label="Yixing brand mark"><g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 41V25H82V41M18 104H82"/><rect x="30" y="39" width="40" height="57" rx="11"/></g><rect x="34" y="43" width="32" height="53" rx="8" fill="#bd6b2c"/><circle cx="50" cy="12" r="6" fill="currentColor"/><circle cx="50" cy="54" r="8" fill="none" stroke="currentColor" stroke-width="4"/><path d="M37 73H63" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="84" r="3.5" fill="currentColor"/></svg>`;
export function drawLogo(ctx,x,y,size,color='#2c2824'){
 ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(18,41);ctx.lineTo(18,25);ctx.lineTo(82,25);ctx.lineTo(82,41);ctx.moveTo(18,104);ctx.lineTo(82,104);ctx.stroke();ctx.beginPath();ctx.roundRect(30,39,40,57,11);ctx.fill();ctx.fillStyle='#bd6b2c';ctx.beginPath();ctx.roundRect(34,43,32,53,8);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(50,12,6,0,Math.PI*2);ctx.fill();ctx.lineWidth=4;ctx.beginPath();ctx.arc(50,54,8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(37,73);ctx.lineTo(63,73);ctx.stroke();ctx.beginPath();ctx.arc(58,84,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
}
export class TeaTextures{
 constructor(){this.maps={};this.loader=new T.TextureLoader();}
 get(id){if(!this.maps[id]){const texture=this.loader.load(window.__YIXING_TEA__?.[id]||`./assets/tea/${id}.jpg`);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;this.maps[id]=texture;}return this.maps[id];}
}
export function membrane(radius,texture,pierced=false){
 const shape=new T.Shape();shape.absarc(0,0,radius,0,Math.PI*2,false);
 if(pierced)for(let i=0;i<3;i++){const a=i*Math.PI*2/3,hole=new T.Path();hole.absarc(Math.cos(a)*radius*.35,Math.sin(a)*radius*.35,radius*.11,0,Math.PI*2,true);shape.holes.push(hole);}
 const geometry=new T.ShapeGeometry(shape,64),positions=geometry.attributes.position,uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,positions.getX(i)/(radius*2)+.5,positions.getY(i)/(radius*2)+.5);
 const result=new T.Mesh(geometry,new T.MeshPhysicalMaterial({map:texture,color:'#ffffff',metalness:.03,roughness:.64,envMapIntensity:.25,side:T.DoubleSide}));result.rotation.x=-Math.PI/2;result.name=pierced?'Pierced foil membrane':'Pierceable membrane';return result;
}
