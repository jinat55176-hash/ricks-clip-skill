import p from 'puppeteer-core'; import fs from 'fs';
const [,,frame='70',q='0.85']=process.argv;
const V=[
 {n:'A',p:[4.2,1.85,-0.6],l:[1.1,1.35,-5.0],f:32,roll:-0.03,foc:5.2},
 {n:'B',p:[5.1,2.3,-1.6],l:[1.0,1.30,-5.3],f:28,roll:-0.02,foc:6.4},
 {n:'C',p:[3.4,1.45,-1.2],l:[1.2,1.45,-4.9],f:37,roll:-0.04,foc:4.4},
 {n:'D',p:[4.6,1.6,-2.6],l:[1.1,1.45,-5.2],f:32,roll:-0.03,foc:4.8},
 {n:'E',p:[5.8,2.6,0.2],l:[1.0,1.25,-5.4],f:26,roll:-0.02,foc:7.0},
 {n:'F',p:[3.9,2.4,-1.0],l:[1.15,1.30,-5.0],f:35,roll:-0.05,foc:4.6},
];
const b=await p.launch({args:['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--allow-file-access-from-files'],executablePath:process.cwd()+'/out/chr/chromium',headless:'shell',protocolTimeout:600000,env:{...process.env,LD_LIBRARY_PATH:process.cwd()+'/out/chr/al2023/lib'}});
const g=await b.newPage(); g.on('pageerror',e=>console.log('ERR',e.message));
await g.goto('file://'+process.cwd()+'/out/hook.html');
await g.evaluate((s,k)=>window.init(s,k),0.5,1);
fs.mkdirSync('out/ct',{recursive:true});
for(const v of V){const d=await g.evaluate((f,q,o)=>window.drawCam(f,q,o),+frame,+q,v);fs.writeFileSync('out/ct/'+v.n+'.jpg',Buffer.from(d,'base64'));console.log('ok',v.n);}
await b.close();
