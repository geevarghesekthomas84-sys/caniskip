import fs from 'node:fs';import {execSync} from 'node:child_process';
const L=fs.readFileSync('data/watchlist.tsv','utf8').split('\n').slice(2).map(l=>l.split('\t')[0]);let at=0;
async function go(label,conc,n,path,h={}){const c={};let first;const ts=[];const list=L.slice(at,at+n);at+=n;let i=0;const t0=Date.now();
await Promise.race([Promise.all(Array.from({length:conc},async()=>{while(i<list.length&&Date.now()-t0<20000){const x=list[i++];const t=Date.now();try{const r=await fetch('https://registry.npmjs.org/'+x.replace('/','%2f')+path,{headers:h,signal:AbortSignal.timeout(10000)});c[r.status]=(c[r.status]||0)+1;if(r.status!==200&&!first)first=[r.status,Object.fromEntries(r.headers),(await r.text()).slice(0,300)];else await r.arrayBuffer()}catch(e){const k=e.name+':'+(e.cause?.code||e.message);c[k]=(c[k]||0)+1}ts.push(Date.now()-t)}})),new Promise(r=>setTimeout(r,25000))]);
ts.sort((a,b)=>a-b);console.log(label,JSON.stringify(c),'done',ts.length,'in',Date.now()-t0,'ms p50',ts[ts.length>>1],'max',ts.at(-1));if(first)console.log(JSON.stringify(first))}
await go('latest c1',1,20,'/latest');await go('latest c5',5,200,'/latest');await go('latest c25',25,600,'/latest');
await go('abbrev c10',10,200,'',{accept:'application/vnd.npm.install-v1+json'});
console.log(execSync("curl -s -m 10 -o /dev/null -w '%{http_code} %{time_total}s http%{http_version}\\n' https://registry.npmjs.org/esbuild/latest").toString());
process.exit();
