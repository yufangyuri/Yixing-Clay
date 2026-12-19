import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('dist');
const snapshot=JSON.parse(await fs.readFile(path.join(root,'default-project.json'),'utf8'));
const manifest=JSON.parse(await fs.readFile(path.join(root,'presentation.json'),'utf8'));
for(const resource of Object.values(manifest)){
 if(!resource.url.startsWith('/assets/'))throw Error('Unexpected public resource URL');
 resource.url='.'+resource.url;
}
const safe=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const bootstrap=`<script>window.__YIXING_CONFIG__=${safe(snapshot.config)};window.__YIXING_ASSETS__=${safe(manifest)};window.__YIXING_MODE__='client';</script>`;
const file=path.join(root,'index.html');
let html=await fs.readFile(file,'utf8');
if(!html.includes('<script src="./app.js"></script>'))throw Error('App entry not found');
html=html.replace('<script src="./app.js"></script>',bootstrap+'<script src="./app.js"></script>');
await fs.writeFile(file,html);await fs.writeFile(path.join(root,'.nojekyll'),'');
console.log('Public Pages build ready: embedded public configuration; relative model URLs; no backend API required.');
