import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {APIError} from './api.mjs';
export async function createDiskStore(directory,dist){
 const root=path.resolve(directory),stateFile=path.join(root,'project.json');await fs.mkdir(path.join(root,'models'),{recursive:true});await fs.mkdir(path.join(root,'backups'),{recursive:true});
 const seed=JSON.parse(await fs.readFile(path.join(dist,'default-project.json'),'utf8'));
 try{await fs.access(stateFile);}catch{
  const date=new Date().toISOString(),initial={config:seed.config,model:seed.model,resources:seed.resources||{},changes:null,savedAt:date},state={revision:1,draft:initial,published:structuredClone(initial),history:[{id:'v1',date,action:'initial',snapshot:structuredClone(initial)}]};
  await fs.copyFile(path.join(dist,'assets/brewer.glb'),path.join(root,'models',seed.model.hash+'.glb'));await fs.writeFile(stateFile,JSON.stringify(state,null,2),{flag:'wx'});
 }
 let lock=Promise.resolve();
 const etag=text=>createHash('sha256').update(text).digest('hex');
 return {kind:'local-disk',root,
  async read(){const text=await fs.readFile(stateFile,'utf8'),value=JSON.parse(text);for(const snapshot of [value.draft,value.published,...value.history.map(v=>v.snapshot)]){const merged={...seed.resources,...snapshot.resources};for(const [kind,resource]of Object.entries(seed.resources||{}))if(!snapshot.resources?.[kind]||snapshot.resources[kind].url?.startsWith('/assets/'))merged[kind]=resource;snapshot.resources=merged;}return {value,etag:etag(text)};},
  async commit(value,expected){const task=lock.then(async()=>{const previous=await fs.readFile(stateFile,'utf8');if(etag(previous)!==expected)throw new APIError(409,'保存冲突，请重新载入后端版本');await fs.writeFile(path.join(root,'backups',`revision-${value.revision-1}-${randomUUID()}.json`),previous);const temp=path.join(root,randomUUID()+'.tmp');await fs.writeFile(temp,JSON.stringify(value,null,2));await fs.rename(temp,stateFile);});lock=task.catch(()=>{});return task;},
  async putModel(hash,bytes){const file=path.join(root,'models',hash+'.glb');try{await fs.writeFile(file,bytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}},
  async getModel(hash){try{return await fs.readFile(path.join(root,'models',hash+'.glb'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 };
}
