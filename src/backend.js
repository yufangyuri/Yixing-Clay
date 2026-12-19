export class BackendClient{
 constructor(){this.connected=false;this.authorized=false;this.requiresAuth=false;this.dirty=false;this.revision=null;this.snapshot=null;this.busy=false;try{this.token=sessionStorage.getItem('yixing-admin-key')||'';}catch{this.token='';}}
 headers(extra={}){return {...(this.token?{Authorization:`Bearer ${this.token}`}:{ }),...extra};}
 async request(path,options={}){const response=await fetch(path,{cache:'no-store',...options,headers:this.headers(options.headers)}),data=await response.json();if(!response.ok){const e=Error(data.error||'后端请求失败');e.status=response.status;throw e;}return data;}
 async connect(admin){if(location.protocol==='file:')return null;try{const health=await this.request('/api/health',{signal:AbortSignal.timeout(2000)});if(!health.ok)return null;this.connected=true;this.requiresAuth=health.requiresAuth;let data;if(admin){try{data=await this.request('/api/admin/project');this.authorized=true;}catch(e){if(e.status!==401)throw e;data=await this.request('/api/project');}}else data=await this.request('/api/project');return this.accept(data);}catch(e){if(this.connected)throw e;return null;}}
 accept(data){this.snapshot=data;this.revision=data.revision;this.dirty=false;return data;}
 async login(token){this.token=token.trim();const data=await this.request('/api/admin/project');this.authorized=true;try{sessionStorage.setItem('yixing-admin-key',this.token);}catch{}return this.accept(data);}
 async reload(){return this.accept(await this.request('/api/admin/project'));}
 async save(config){return this.accept(await this.request('/api/admin/project',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(this.revision)},body:JSON.stringify({config})}));}
 async upload(file){return this.accept(await this.request('/api/admin/models',{method:'POST',headers:{'Content-Type':'model/gltf-binary','X-File-Name':encodeURIComponent(file.name),'If-Match':String(this.revision)},body:file}));}
 async uploadResource(kind,file){return this.accept(await this.request('/api/admin/resources/'+kind,{method:'POST',headers:{'Content-Type':'model/gltf-binary','X-File-Name':encodeURIComponent(file.name),'If-Match':String(this.revision)},body:file}));}
 async publish(){return this.accept(await this.request('/api/admin/publish',{method:'POST',headers:{'If-Match':String(this.revision)}}));}
 async versions(){return this.request('/api/admin/versions');}
 async restore(versionId){return this.accept(await this.request('/api/admin/restore',{method:'POST',headers:{'Content-Type':'application/json','If-Match':String(this.revision)},body:JSON.stringify({versionId})}));}
 async model(url){const response=await fetch(url,{headers:this.headers()});if(!response.ok)throw Error('模型加载失败，请重新载入后台');return response.arrayBuffer();}
}
