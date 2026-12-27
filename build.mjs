import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=f=>fs.readFileSync('mini-app/'+f,'utf8');
const encode=f=>fs.readFileSync('mini-app/'+f).toString('base64');
const css=read('style.css').replace(/url\((Manrope_\w+.woff)\)/g,(_,f)=>'url(data:font/woff;base64,'+encode(f)+')');
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
.replace(/src="(\w+.webp)"/g,(_,f)=>'src="data:image/webp;base64,'+encode(f)+'"')
.replace(/<script src="(config.js|app.js)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>')
.replace('</head>',()=>'<!--\n'+read('OFL.txt')+'\n-->\n</head>');
fs.writeFileSync('index.html',html);
if(html.includes('const RECEIVER = "";')){
 const data='<script type="application/octet-stream" id="bundle">'+Buffer.from(html).toString('base64')+'</script>';
 fs.writeFileSync('Start.html',html.replace('<body>','<body>'+data));
}
