// usage: node render.mjs out_dir scale quality frame|a-b[:step] ...
import p from 'puppeteer-core'; import fs from 'fs';
const [,,out,scale,q,...ranges]=process.argv; fs.mkdirSync(out,{recursive:true});
let smp=null;const fr=[]; for(const r of ranges){if(r.startsWith('S:')){smp=r.slice(2).split(',');continue;}const [ab,s]=r.split(':');const [a,b]=ab.split('-').map(Number);for(let i=a;i<=(b??a);i+=+(s??1))fr.push(i);}
const b=await p.launch({args:['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--allow-file-access-from-files'],executablePath:process.cwd()+'/out/chr/chromium',headless:'shell',protocolTimeout:600000,env:{...process.env,LD_LIBRARY_PATH:process.cwd()+'/out/chr/al2023/lib'}});
const g=await b.newPage(); g.on('console',m=>console.log('·',m.text())); g.on('pageerror',e=>console.log('ERR',e.message));
await g.goto('file://'+process.cwd()+'/out/index.html'); const SH=await g.evaluate((s,k)=>window.init(s,k),+scale,+(process.env.K3??1));
if(smp){const [,...q]=smp;const only=smp[0]==='*'?null:smp[0].split('+');for(const [n,a,b] of SH)if(!only||only.includes(n))for(const u of q)fr.push(Math.floor((a+(b-a)*u)*40+.5));console.log(SH.map(s=>s[0]+' '+s[1].toFixed(2)).join(' | '));}
let t0=Date.now(),n=0; for(const f of fr){const fn=`${out}/${String(f).padStart(5,'0')}.jpg`; if(process.env.SKIP&&fs.existsSync(fn))continue; let d;try{d=await g.evaluate((f,q)=>window.draw(f,q),f,+q);}catch(e){console.log('FAIL',f,e.message,(e.stack.match(/app.js:\d+/g)||[]).join(' '));process.exitCode=1;continue;} fs.writeFileSync(fn+'.t',Buffer.from(d,'base64'));fs.renameSync(fn+'.t',fn); if(++n%50==0)console.log(f,((Date.now()-t0)/n).toFixed(0)+'ms/f');}
console.log('done',n,((Date.now()-t0)/Math.max(1,n)).toFixed(0)+'ms/f'); await b.close();
