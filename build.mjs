import {build} from 'esbuild';import fs from 'node:fs/promises';import path from 'node:path';
import {reconcileModel,digest,inspectGLB} from './server/glb.mjs';
await fs.mkdir('dist/assets',{recursive:true});
await build({entryPoints:['src/app.js'],bundle:true,outfile:'dist/app.js',format:'iife',target:['es2022'],minify:true,legalComments:'eof',loader:{'.json':'json'},define:{'process.env.NODE_ENV':'"production"'}});
for(const f of ['index.html','app.css'])await fs.copyFile(f,'dist/'+f);
const bundle=await build({entryPoints:['src/config.js'],bundle:true,format:'cjs',platform:'node',write:false});
const module={exports:{}};new Function('module','exports',bundle.outputFiles[0].text)(module,module.exports);
let initialConfig=module.exports.createDefaultConfig();try{initialConfig=module.exports.validateConfig(JSON.parse(await fs.readFile('assets/project-config.json','utf8')));}catch(e){if(e.code!=='ENOENT')throw e;}
const result=reconcileModel(await fs.readFile('assets/brewer.glb'),initialConfig),config=module.exports.validateConfig(result.config),safe=module.exports.safeJSON,hash=await digest(result.bytes);config.modelFingerprint=hash;
await fs.writeFile('dist/assets/brewer.glb',result.bytes);
const resources={};for(const kind of ['exploded','capsule']){const bytes=await fs.readFile(`assets/${kind}.glb`),info=inspectGLB(bytes),resourceHash=await digest(bytes);await fs.copyFile(`assets/${kind}.glb`,`dist/assets/${kind}.glb`);resources[kind]={url:`/assets/${kind}.glb?v=${resourceHash.slice(0,12)}`,hash:resourceHash,name:kind==='exploded'?'源文件爆炸效果.glb2.glb':'锁香舱和胶囊.glb',meshNodes:info.nodes.length,images:info.images,materials:info.materials,bytes:bytes.length};}
await fs.cp('assets/preview','dist/assets/preview',{recursive:true});await fs.cp('assets/fonts','dist/assets/fonts',{recursive:true});await fs.cp('assets/tea','dist/assets/tea',{recursive:true});await fs.copyFile('assets/brand-logo.svg','dist/assets/brand-logo.svg');try{await fs.cp('assets/story','dist/assets/story',{recursive:true});}catch(e){if(e.code!=='ENOENT')throw e;}await fs.writeFile('dist/presentation.json',JSON.stringify(resources));
await fs.writeFile('dist/default-project.json',JSON.stringify({config,model:{hash,url:`/api/assets/${hash}.glb`,name:'完整模型_材质已打包副本.glb',...result.inventory},resources,changes:result.changes}));
await build({entryPoints:['src/config.js'],bundle:true,outfile:'dist/config.mjs',format:'esm',platform:'node'});
const runtime=await fs.readFile('dist/app.js','utf8'),css=await fs.readFile('app.css','utf8'),model=Buffer.from(result.bytes).toString('base64');
await fs.mkdir('deliverables',{recursive:true});
let standaloneCSS=css;const embeddedResources={},storyMedia={},teaMedia={};if(process.argv.includes('--standalone')){for(const id of ['green','white','yellow','oolong','black','dark'])teaMedia[id]='data:image/jpeg;base64,'+(await fs.readFile(`assets/tea/${id}.jpg`)).toString('base64');for(const id of ['structure','material']){try{storyMedia[id]='data:image/gif;base64,'+(await fs.readFile(`assets/story/${id}.gif`)).toString('base64');}catch(e){if(e.code!=='ENOENT')throw e;}}for(const match of [...css.matchAll(/url\(['"]?(\.?\/assets\/fonts\/[^)'"]+)['"]?\)/g)]){const font=await fs.readFile(path.join('dist',match[1].replace(/^\//,'')));standaloneCSS=standaloneCSS.replaceAll(match[0],`url(data:font/woff2;base64,${font.toString('base64')})`);}for(const [kind,resource] of Object.entries(resources))embeddedResources[kind]={...resource,data:(await fs.readFile(`assets/${kind}.glb`)).toString('base64')};}
if(process.argv.includes('--standalone'))for(const mode of ['client','editor']){
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>YIXING · Product Experience</title><link rel="icon" href="data:,"><style id="yixing-style">${standaloneCSS}</style></head><body><div id="app"></div><script>window.__YIXING_MODE__=${safe(mode)};window.__YIXING_CONFIG__=${safe(config)};window.__YIXING_GLB__=${safe(model)};window.__YIXING_ASSETS__=${safe(embeddedResources)};window.__YIXING_STORY__=${safe(storyMedia)};window.__YIXING_TEA__=${safe(teaMedia)};<\/script><script id="yixing-runtime">${runtime.replace(/<\/script/gi,'<\\/script')}<\/script></body></html>`;
 await fs.writeFile(`deliverables/Yixing_${mode==='client'?'Product_Client':'Studio_Editable'}.html`,html);
 if(mode==='client')await fs.writeFile('dist/Yixing_Product_Client.html',html);
}
console.log('Built dist: real model + bundled, self-contained runtime.');

