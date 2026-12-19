import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('dist');
const snapshot=JSON.parse(await fs.readFile(path.join(root,'default-project.json'),'utf8'));
const manifest=JSON.parse(await fs.readFile(path.join(root,'presentation.json'),'utf8'));
for(const resource of Object.values(manifest)){
 if(!resource.url.startsWith('/assets/'))throw Error('Unexpected public resource URL');
 resource.url='.'+resource.url;
}
const safe=value=>JSON.stringify(value).replaceAll('<',String.fromCharCode(92)+'u003c');
const bootstrap=`<script>window.__YIXING_CONFIG__=${safe(snapshot.config)};window.__YIXING_ASSETS__=${safe(manifest)};window.__YIXING_MODE__='client';window.__YIXING_PUBLIC_STATIC__=true;</script>`;
const file=path.join(root,'index.html');
let html=await fs.readFile(file,'utf8');
if(!html.includes('<script src="./app.js"></script>'))throw Error('App entry not found');
html=html.replace('<script src="./app.js"></script>',bootstrap+'<script src="./app.js"></script>');
let css=await fs.readFile(path.join(root,'app.css'),'utf8');
css=css.replace(/@font-face\{[^}]*font-family:'PingFang Web';[^}]*\}/g,'').replaceAll('"PingFang Web"','"PingFang SC","Microsoft YaHei"').replaceAll("'PingFang Web'","'PingFang SC','Microsoft YaHei'");
await fs.writeFile(path.join(root,'app.css'),css);await fs.rm(path.join(root,'assets/fonts/PingFang-Regular.woff2'),{force:true});
const shell='<div class="public-shell"><span>YIXING · CLAY / PRECISION / RITUAL</span><h1>让日常，成为仪式。</h1><img src="./assets/preview/brewer.webp" alt="Yixing 紫砂产品预览"><p>正在打开交互体验…</p></div>';
html=html.replace('<div id="app"></div>','<div id="app">'+shell+'</div>').replace('</head>','<link rel="preload" as="image" href="./assets/preview/brewer.webp"></head>');
await fs.writeFile(file,html);await fs.writeFile(path.join(root,'.nojekyll'),'');
console.log('Public Pages build ready: embedded public configuration; relative model URLs; no backend API required.');


