import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {Readable} from 'node:stream';import {fileURLToPath} from 'node:url';
import {createDiskStore} from './server/disk-store.mjs';import {handleAPI} from './server/api.mjs';
const project=path.dirname(fileURLToPath(import.meta.url)),root=path.join(project,'dist'),port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1',token=process.env.ADMIN_TOKEN||'',local=['127.0.0.1','localhost','::1'].includes(host);
if(!local&&token.length<24)throw Error('对外部署请配置至少24位 ADMIN_TOKEN');
const store=await createDiskStore(process.env.DATA_DIR||path.join(project,'.local/backend'),root);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.gif':'image/gif','.woff2':'font/woff2','.webm':'video/webm','.mp4':'video/mp4'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);if(local&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname)){res.writeHead(403).end('Invalid host');return;}
 if(url.pathname.startsWith('/api/')){
  const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req),duplex:'half'}),response=await handleAPI(request,store,{adminToken:token,allowLocal:local&&!token});
  res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body)Readable.fromWeb(response.body).pipe(res);else res.end();return;
 }
 let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end();return;}
 if(pathname==='/admin/'){res.writeHead(302,{Location:'/admin'}).end();return;}
 const file=path.resolve(root,'.'+(['/', '/admin'].includes(pathname)?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 fs.stat(file,(err,st)=>{if(err||!st.isFile()){res.writeHead(404).end('Not found');return;}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);});
 }catch(e){if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'}).end(JSON.stringify({error:e.message}));else res.end();}});
server.listen(port,host,()=>console.log(`Client: http://${host==='::1'?'[::1]':host}:${port}/\nAdmin: http://${host==='::1'?'[::1]':host}:${port}/admin\nPersistent data: ${store.root}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
