import fs from 'node:fs/promises';
for(const file of ['assets/brewer.glb','assets/exploded.glb','assets/capsule.glb']){const h=await fs.open(file,'r'),b=Buffer.alloc(128);await h.read(b,0,128,0);await h.close();if(b.toString().startsWith('version https://git-lfs.github.com/spec/'))throw Error(file+' is an LFS pointer. Run: git lfs install && git lfs pull');if(b.toString('ascii',0,4)!=='glTF')throw Error(file+' is not a binary GLB');}
for(const file of ['assets/story/structure.gif','assets/story/material.gif','assets/fonts/GeneralSans-400.woff2','assets/fonts/GeneralSans-500.woff2','assets/fonts/GeneralSans-600.woff2','assets/fonts/PingFang-Regular.woff2','assets/fonts/Inter-Variable.woff2']){const b=await fs.readFile(file);if(b.length<1000||b.subarray(0,100).toString().includes('git-lfs.github.com/spec/'))throw Error(file+' is incomplete. Run: git lfs pull');}
console.log('Assets OK: three GLBs, local fonts and two story GIFs.');

for(const id of ['green','white','yellow','oolong','black','dark']){const b=await fs.readFile('assets/tea/'+id+'.jpg');if(b.length<10000)throw Error('Tea foil texture incomplete: '+id);}
