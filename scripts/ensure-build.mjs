import fs from 'node:fs';if(!fs.existsSync('dist/config.mjs')||!fs.existsSync('dist/app.js')){console.error('Run npm run build before npm start.');process.exit(1);}
