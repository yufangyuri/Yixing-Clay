import fs from 'node:fs/promises';
import path from 'node:path';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {meshopt,textureCompress} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const root='dist',stats=[];
const manifest=JSON.parse(await fs.readFile(path.join(root,'presentation.json'),'utf8'));
const snapshot=JSON.parse(await fs.readFile(path.join(root,'default-project.json'),'utf8'));
for(const kind of ['brewer','exploded','capsule']){
 const file=path.join(root,'assets',kind+'.glb');const original=await fs.readFile(file);const doc=await io.readBinary(original);
 // Retain authored stable IDs and names across geometry quantization and node serialization.
 const raw=JSON.parse(original.subarray(20,20+original.readUInt32LE(12)).toString());
 const nodes=doc.getRoot().listNodes();if(nodes.length!==raw.nodes.length)throw Error('Unexpected input node mapping');
 for(let i=0;i<nodes.length;i++)if(raw.nodes[i].mesh!==undefined)nodes[i].setExtras({...nodes[i].getExtras(),yixingPartId:raw.nodes[i].extras?.yixingPartId??i});
 const expected=nodes.filter(n=>n.getMesh()).map(n=>({name:n.getName(),id:n.getExtras().yixingPartId}));
 await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:88,slots:/^(?!normalTexture).*$/}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],lossless:true,slots:/^normalTexture$/}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:14,cleanup:true}));
 // Quantization may move a node's own mesh into a new child. Restore its authored ID there.
 for(const originalNode of nodes){const id=originalNode.getExtras().yixingPartId;if(id===undefined||originalNode.getMesh())continue;const created=originalNode.listChildren().filter(n=>!nodes.includes(n)&&n.getMesh());if(created.length===1){created[0].setName(originalNode.getName()).setExtras({...created[0].getExtras(),yixingPartId:id});}}
 const output=await io.writeBinary(doc),check=JSON.parse(Buffer.from(output).subarray(20,20+new DataView(output.buffer,output.byteOffset,output.byteLength).getUint32(12,true)).toString());
 const actual=check.nodes.filter(n=>n.mesh!==undefined).map(n=>({name:n.name,id:n.extras?.yixingPartId}));
 if(expected.length!==actual.length||expected.some(n=>!actual.some(a=>a.name===n.name&&a.id===n.id)))throw Error('Model hierarchy or stable IDs changed: '+kind);
 await fs.writeFile(file,output);const hash=createHash('sha256').update(output).digest('hex');
 if(kind==='brewer'){snapshot.model={...snapshot.model,hash,url:'./assets/brewer.glb',bytes:output.length};}else{manifest[kind]={...manifest[kind],hash,url:'/assets/'+kind+'.glb?v='+hash.slice(0,12),bytes:output.length};}
 const result={kind,before:original.length,after:output.length,nodes:actual.length};stats.push(result);console.log(JSON.stringify(result));
}
snapshot.resources=manifest;await fs.writeFile(path.join(root,'presentation.json'),JSON.stringify(manifest));await fs.writeFile(path.join(root,'default-project.json'),JSON.stringify(snapshot));await fs.writeFile(path.join(root,'performance-report.json'),JSON.stringify({models:stats},null,2));



