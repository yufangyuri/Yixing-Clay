const decoder=new TextDecoder(),encoder=new TextEncoder();
export function inspectGLB(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)throw Error('需要完整的 GLB 2.0 文件 / Invalid GLB');
 const chunks=[];let doc;
 for(let p=12;p<bytes.length;){if(p+8>bytes.length)throw Error('GLB chunk header truncated');const length=v.getUint32(p,true),type=v.getUint32(p+4,true);if(length%4||p+8+length>bytes.length)throw Error('GLB chunk truncated');const data=bytes.subarray(p+8,p+8+length);chunks.push({type,data});if(type===0x4e4f534a)doc=JSON.parse(decoder.decode(data).trim());p+=8+length;}
 if(!doc||!Array.isArray(doc.nodes)||!Array.isArray(doc.meshes))throw Error('GLB 缺少模型层级 / Missing model hierarchy');
 if(doc.nodes.length>3000)throw Error('模型最多支持 3000 个节点');
 if((doc.buffers||[]).some(b=>b.uri)||(doc.images||[]).some(i=>i.uri))throw Error('请上传贴图已内嵌的 GLB，不支持外部贴图路径');
 if((doc.extensionsUsed||[]).includes('KHR_draco_mesh_compression'))throw Error('请关闭 Draco 压缩后重新导出；当前支持原始 GLB 和 Meshopt');
 const nodes=doc.nodes.flatMap((n,index)=>n.mesh===undefined?[]:[{index,name:String(n.name||`Mesh ${index+1}`),stableId:Number.isSafeInteger(n.extras?.yixingPartId)?n.extras.yixingPartId:null}]);
 if(!nodes.length||nodes.some(n=>!doc.meshes[doc.nodes[n.index].mesh]))throw Error('GLB 中没有有效网格');
 return {doc,chunks,nodes,images:(doc.images||[]).length,materials:(doc.materials||[]).length};
}
function encodeGLB(doc,chunks){
 const text=encoder.encode(JSON.stringify(doc)),json=new Uint8Array(Math.ceil(text.length/4)*4);json.fill(32);json.set(text);
 const updated=chunks.map(c=>c.type===0x4e4f534a?{type:c.type,data:json}:c),length=12+updated.reduce((s,c)=>s+c.data.length+8,0),out=new Uint8Array(length),view=new DataView(out.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,length,true);
 let offset=12;for(const c of updated){view.setUint32(offset,c.data.length,true);view.setUint32(offset+4,c.type,true);out.set(c.data,offset+8);offset+=c.data.length+8;}return out;
}
export function reconcileModel(input,previous){
 const info=inspectGLB(input),config=structuredClone(previous),old=Object.entries(config.parts),used=new Set(),parts={},matched=[],added=[];
 const nameCounts=new Map();for(const n of info.nodes)nameCounts.set(n.name,(nameCounts.get(n.name)||0)+1);
 let nextId=Math.max(-1,...old.map(([id])=>Number(id)).filter(Number.isSafeInteger))+1;
 for(const node of info.nodes){
  let match=node.stableId!==null?old.find(([id])=>Number(id)===node.stableId&&!used.has(id)):null;
  if(!match&&nameCounts.get(node.name)===1){const candidates=old.filter(([id,p])=>p.sourceName===node.name&&!used.has(id));if(candidates.length===1)match=candidates[0];}
  const id=match?match[0]:String(nextId++);if(match){used.add(id);matched.push({id,sourceName:node.name});}else added.push({id,sourceName:node.name});
  const p=match?structuredClone(match[1]):{nameZh:node.name,nameEn:node.name,groupId:'unassigned',vector:null,labelOffset:[60,0],showLabel:false,visible:true,needsReview:true};
  parts[id]={...p,nodeIndex:Number(id),sourceName:node.name};info.doc.nodes[node.index].extras={...info.doc.nodes[node.index].extras,yixingPartId:Number(id)};
 }
 if(added.length&&!config.groups.some(g=>g.id==='unassigned'))config.groups.push({id:'unassigned',nameZh:'新增待绑定部件',nameEn:'New · needs binding',descriptionZh:'选择部件并绑定到模块，或新建模块。',descriptionEn:'Assign these meshes to an assembly.',vector:[0,0,0],labelOffset:[70,0],visible:true,labelVisible:true,order:config.groups.length});
 config.parts=parts;const bytes=encodeGLB(info.doc,info.chunks);
 return {config,bytes,changes:{matched,added,removed:old.filter(([id])=>!used.has(id)).map(([id,p])=>({id,sourceName:p.sourceName,nameZh:p.nameZh}))},inventory:{meshNodes:info.nodes.length,images:info.images,materials:info.materials,bytes:bytes.byteLength}};
}
export async function digest(bytes){const hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');}
