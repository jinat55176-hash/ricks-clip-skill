import esbuild from 'esbuild'; import fs from 'fs';
const F=p=>'data:font/woff2;base64,'+fs.readFileSync('node_modules/'+p).toString('base64');
const fonts=[['Montserrat',800,'@fontsource/montserrat/files/montserrat-latin-800-normal.woff2'],['Montserrat',900,'@fontsource/montserrat/files/montserrat-latin-900-normal.woff2'],['Oswald',600,'@fontsource/oswald/files/oswald-latin-600-normal.woff2'],['Slab',400,'@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2'],['Elite',400,'@fontsource/special-elite/files/special-elite-latin-400-normal.woff2']].map(([n,w,p])=>`@font-face{font-family:${n};font-weight:${w};src:url(${F(p)})}`).join('\n');
await esbuild.build({entryPoints:['src/hookmain.js'],bundle:true,outfile:'out/hook.js',format:'iife',loader:{'.json':'json'},logLevel:'warning'});
fs.writeFileSync('out/hook.html',`<!doctype html><meta charset=utf8><style>${fonts} body{margin:0;background:#000}</style><canvas id=out></canvas><script src=hook.js></script>`);
