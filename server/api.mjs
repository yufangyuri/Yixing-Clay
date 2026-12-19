import {validateConfig} from '../dist/config.mjs';
import {reconcileModel,digest} from './glb.mjs';
export class APIError extends Error{constructor(status,message){super(message);this.status=status;}}
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const maxUpload=256*1024*1024;
async function body(req,limit){if(Number(req.headers.get('content-length'))>limit)throw new APIError(413,'文件过大，GLB 上限 256 MB');const chunks=[];let n=0;const reader=req.body?.getReader();if(!reader)throw new APIError(400,'请求内容为空');for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();throw new APIError(413,'请求内容超出限制');}chunks.push(value);}const result=new Uint8Array(n);let at=0;for(const c of chunks){result.set(c,at);at+=c.length;}return result;}
const cleanName=s=>String(s||'model.glb').replace(/[\\/\x00-\x1f]/g,'_').slice(0,160);
function output(state,kind='draft'){return {...structuredClone(state[kind]),revision:state.revision,publishedRevision:state.published?.savedAt||null};}
function checkRevision(req,state){const revision=Number(req.headers.get('if-match')?.replaceAll('"',''));if(!Number.isInteger(revision)||revision!==state.revision)throw new APIError(409,'配置已被另一处更新。请先重新载入后端版本，再保存。');}
export async function handleAPI(req,store,{adminToken='',allowLocal=false}={}){
 const url=new URL(req.url),pathname=url.pathname;
 if(!pathname.startsWith('/api/'))return null;
 const authenticated=allowLocal||Boolean(adminToken&&req.headers.get('authorization')===`Bearer ${adminToken}`);
 try{
  if(pathname==='/api/health')return json({ok:true,version:1,storage:store.kind,requiresAuth:!allowLocal,uploadLimit:maxUpload});
  const admin=pathname.startsWith('/api/admin/');if(admin&&!authenticated)throw new APIError(401,'请输入后台管理密钥 / Admin key required');
  if(!['GET','HEAD'].includes(req.method)){const origin=req.headers.get('origin');if(origin&&origin!==url.origin)throw new APIError(403,'不接受跨站修改请求');}
  if(pathname.startsWith('/api/assets/')){
   const hash=pathname.slice('/api/assets/'.length).replace(/\.glb$/,'');if(!/^[a-f0-9]{64}$/.test(hash))throw new APIError(404,'模型不存在');
   const {value:state}=await store.read();if(state.published.model.hash!==hash&&!Object.values(state.published.resources||{}).some(r=>r.hash===hash)&&!authenticated)throw new APIError(404,'模型不存在');
   const asset=await store.getModel(hash);if(!asset)throw new APIError(404,'模型文件不存在');
   return new Response(req.method==='HEAD'?null:asset,{headers:{'Content-Type':'model/gltf-binary','Cache-Control':authenticated?'no-store':'public, max-age=31536000, immutable','ETag':`"${hash}"`,'X-Content-Type-Options':'nosniff'}});
  }
  if(pathname==='/api/project'&&req.method==='GET'){const {value}=await store.read();return json(output(value,'published'));}
  if(pathname==='/api/admin/project'&&req.method==='GET'){const {value}=await store.read();return json(output(value));}
  if(pathname==='/api/admin/versions'&&req.method==='GET'){const {value}=await store.read();return json({revision:value.revision,versions:value.history.slice(-30).reverse().map(v=>({id:v.id,date:v.date,action:v.action,modelName:v.snapshot.model.name,parts:Object.keys(v.snapshot.config.parts).length}))});}
  const resourceKind=pathname.match(/^\/api\/admin\/resources\/(exploded|capsule)$/)?.[1];
  const writes={
   'PUT /api/admin/project':'save',
   'POST /api/admin/models':'model',
   'POST /api/admin/publish':'publish',
   'POST /api/admin/restore':'restore'
  },action=resourceKind&&req.method==='POST'?'resource':writes[`${req.method} ${pathname}`];
  if(!action)throw new APIError(404,'接口不存在');
  const loaded=await store.read(),state=loaded.value;checkRevision(req,state);const date=new Date().toISOString();
  let changes=null;
  if(action==='save'){
   const input=JSON.parse(new TextDecoder().decode(await body(req,1024*1024)));
   let cfg;try{cfg=validateConfig(input.config);}catch(e){throw new APIError(422,e.message);}
   const keys=Object.keys(state.draft.config.parts).sort(),incoming=Object.keys(cfg.parts).sort();if(JSON.stringify(keys)!==JSON.stringify(incoming))throw new APIError(422,'不能凭空增删网格，请上传更新后的 GLB；可自由增删模块和更改网格归属。');
   for(const id of keys){cfg.parts[id].sourceName=state.draft.config.parts[id].sourceName;cfg.parts[id].nodeIndex=state.draft.config.parts[id].nodeIndex;}
   state.draft={...state.draft,config:cfg,savedAt:date};
  }
  if(action==='model'){
   let result;try{result=reconcileModel(await body(req,maxUpload),state.draft.config);}catch(e){if(e.status)throw e;throw new APIError(422,e.message);}
   const hash=await digest(result.bytes);await store.putModel(hash,result.bytes);result.config.modelFingerprint=hash;
   state.draft={...state.draft,config:validateConfig(result.config),model:{hash,url:`/api/assets/${hash}.glb`,name:cleanName(decodeURIComponent(req.headers.get('x-file-name')||'model.glb')),...result.inventory},changes:result.changes,savedAt:date};changes=result.changes;
  }
  if(action==='resource'){
   let result;try{result=reconcileModel(await body(req,maxUpload),{...state.draft.config,parts:resourceKind==='exploded'?state.draft.config.externalParts||{}:{}});}catch(e){if(e.status)throw e;throw new APIError(422,e.message);}
   const hash=await digest(result.bytes);await store.putModel(hash,result.bytes);state.draft.resources={...state.draft.resources,[resourceKind]:{hash,url:`/api/assets/${hash}.glb`,name:cleanName(decodeURIComponent(req.headers.get('x-file-name')||`${resourceKind}.glb`)),...result.inventory}};
   if(resourceKind==='exploded')state.draft.config.externalParts=Object.fromEntries(Object.entries(result.config.parts).map(([id,p])=>[id,{...p,vector:p.vector||[0,0,0],groupId:state.draft.config.groups.some(g=>g.id===p.groupId)?p.groupId:'housing'}]));state.draft.savedAt=date;changes=result.changes;
  }
  if(action==='restore'){
   const input=JSON.parse(new TextDecoder().decode(await body(req,4096))),version=state.history.find(v=>v.id===input.versionId);if(!version)throw new APIError(404,'历史版本不存在');state.draft={...structuredClone(version.snapshot),savedAt:date};
  }
  if(action==='publish'){
   const pending=Object.values(state.draft.config.parts).filter(p=>p.visible!==false&&(p.groupId==='unassigned'||p.needsReview));
   if(pending.length)throw new APIError(422,`还有 ${pending.length} 个新增部件待确认绑定；请先绑定模块或隐藏。`);
   state.published={...structuredClone(state.draft),savedAt:date};
  }
  state.revision++;state.history.push({id:`v${state.revision}`,date,action,snapshot:structuredClone(state.draft)});await store.commit(state,loaded.etag);
  return json({...output(state),changes:changes||state.draft.changes,action});
 }catch(e){return json({error:e.message||'服务暂时不可用'},e.status||(e instanceof SyntaxError?400:500));}
}
