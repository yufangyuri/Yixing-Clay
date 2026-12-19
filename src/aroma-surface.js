import * as T from 'three';

// Surface-only motion: the authored silhouette and mesh topology stay intact.
export function aromaSurface(material, uniforms) {
 const previous=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  previous?.(shader);
  Object.assign(shader.uniforms,{uAromaTime:uniforms.time,uAromaGrain:uniforms.grain});
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAromaPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAromaPosition=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vAromaPosition;
uniform float uAromaTime;
uniform float uAromaGrain;
float aromaHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float aromaNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(aromaHash(i),aromaHash(i+vec3(1,0,0)),f.x),mix(aromaHash(i+vec3(0,1,0)),aromaHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(aromaHash(i+vec3(0,0,1)),aromaHash(i+vec3(1,0,1)),f.x),mix(aromaHash(i+vec3(0,1,1)),aromaHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 aromaFlow(vec3 p,float time){for(int i=0;i<3;i++){float f=float(i)+1.;p+=.23/f*sin(p.yzx*(1.8+f)+time*.18+f*2.1);}return p;}
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float aromaStrength=pow(clamp(uAromaGrain,0.,1.),1.45);
vec3 aromaP=vAromaPosition*2.2;
vec3 aromaWarp=aromaFlow(aromaP,uAromaTime*aromaStrength);
float aromaAngle=atan(aromaWarp.z,aromaWarp.x);
float aromaFold=abs(mod(aromaAngle+uAromaTime*.035*aromaStrength,1.0471976)-.5235988);
float aromaRadius=length(aromaWarp.xz);
float aromaOrbit=sin(aromaRadius*6.+sin(aromaFold*9.+uAromaTime*.09*aromaStrength)*1.2+aromaWarp.y*1.8);
float aromaField=aromaNoise(aromaWarp*1.25)+aromaOrbit*.22;
float aromaVein=pow(1.-abs(sin(aromaField*11.+length(aromaWarp.xz)*1.2)),10.);
float aromaPore=smoothstep(.39,.49,aromaNoise(aromaP*mix(16.,5.,uAromaGrain)));
float aromaGlint=pow(max(0.,aromaNoise(aromaWarp*12.)),19.)*6.;
vec3 aromaCopper=diffuseColor.rgb;
diffuseColor.rgb=aromaCopper*mix(1.,.25+smoothstep(-.6,.7,aromaOrbit)*.65+aromaPore*.13+aromaVein*.65,aromaStrength);
diffuseColor.rgb+=vec3(.20,.105,.043)*aromaGlint*aromaStrength;
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.14,.052,.012)*(aromaVein*.3+aromaGlint)*aromaStrength;
`);
 };
 material.customProgramCacheKey=()=> 'yixing-aroma-flow-v2';
 material.needsUpdate=true;
 return material;
}
