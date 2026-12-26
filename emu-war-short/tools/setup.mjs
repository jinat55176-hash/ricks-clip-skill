// Unpacks the headless Chromium + SwiftShader bundle that ships inside the npm package
import {brotliDecompressSync as d} from 'zlib';import fs from 'fs';import {execSync} from 'child_process';
const B='node_modules/@sparticuz/chromium/bin/';fs.mkdirSync('out/chr/al2023',{recursive:true});
fs.writeFileSync('out/chr/chromium',d(fs.readFileSync(B+'chromium.br')),{mode:0o755});
for(const [n,o] of [['al2023','out/chr/al2023'],['swiftshader','out/chr']]){fs.writeFileSync('/tmp/'+n+'.tar',d(fs.readFileSync(B+n+'.tar.br')));execSync(`tar xf /tmp/${n}.tar -C ${o}`)}
