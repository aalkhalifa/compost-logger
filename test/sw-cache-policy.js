// Verify the sw.js caching predicate: API hosts must NOT be cached, assets must be.
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','sw.js'),'utf8');
const i=src.indexOf('const STATIC_HOSTS'), j=src.indexOf('// NETWORK-FIRST');
const self={location:{origin:'https://aalkhalifa.github.io'}};
const isCacheable=new Function('self','URL',src.slice(i,j)+'; return isCacheable;')(self,URL);

const CASES=[
  ['https://aalkhalifa.github.io/compost-logger/beta/index.html',true,'app shell'],
  ['https://aalkhalifa.github.io/compost-logger/sw.js',true,'sw itself'],
  ['https://cdn.jsdelivr.net/npm/chart.js',true,'Chart.js CDN'],
  ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/jspdf.min.js',true,'jsPDF CDN'],
  ['https://unpkg.com/xlsx/xlsx.min.js',true,'SheetJS CDN'],
  ['https://fonts.googleapis.com/css2?family=Inter',true,'fonts'],
  // The bug: these MUST be false
  ['https://democrats-rocky-dining-highs.trycloudflare.com/api/collections/vaults/records?perPage=1',false,'PB vault list (THE BUG)'],
  ['https://democrats-rocky-dining-highs.trycloudflare.com/api/health',false,'PB health'],
  ['https://www.googleapis.com/drive/v3/files?q=x',false,'Drive list'],
  ['https://api.open-meteo.com/v1/forecast?lat=1',false,'Open-Meteo'],
  ['https://api.anthropic.com/v1/messages',false,'Anthropic'],
  ['https://accounts.google.com/gsi/client',false,'GSI auth script'],
];
let pass=0,fail=0;
for(const [u,want,label] of CASES){
  const got=isCacheable(new URL(u));
  if(got===want){pass++;console.log(`  PASS  ${want?'cache  ':'BYPASS'}  ${label}`);}
  else{fail++;console.log(`  FAIL  ${label}: expected ${want} got ${got}`);}
}
// Precache list: addAll() is all-or-nothing, so ONE missing file silently kills the whole
// precache (v3.84b found icon-192.png listed and absent). Every entry must be relative to
// sw.js and exist in the repo next to it.
const assetSrc=src.slice(src.indexOf('const ASSETS'),src.indexOf('];',src.indexOf('const ASSETS')));
const assets=(assetSrc.match(/'[^']*'/g)||[]).map(s=>s.slice(1,-1));
if(!assets.length){fail++;console.log('  FAIL  no ASSETS entries parsed');}
for(const a of assets){
  const rel=a==='./'?'./index.html':a;
  const ok=/^\.\//.test(a)&&require('fs').existsSync(require('path').join(__dirname,'..',rel));
  if(ok){pass++;console.log(`  PASS  precache  ${a}`);}
  else{fail++;console.log(`  FAIL  precache entry ${a} is not a relative path to an existing file`);}
}
// beta/sw.js is a retired worker that only removes itself. It must keep the root worker's
// current cache, have no fetch handler (it must never serve from cache again), and unregister.
{
  const beta=require('fs').readFileSync(require('path').join(__dirname,'..','beta','sw.js'),'utf8');
  const rootKey=(/const CACHE = '([^']+)'/.exec(src)||[])[1];
  const keep=(/var KEEP="([^"]+)"/.exec(beta)||[])[1];
  const checks=[
    ['beta/sw.js KEEP equals root CACHE ('+rootKey+')',!!rootKey&&keep===rootKey],
    ['beta/sw.js has no fetch handler',!/addEventListener\(\s*["']fetch/.test(beta)],
    ['beta/sw.js unregisters itself',/registration\.unregister\(\)/.test(beta)],
    ['beta/sw.js reloads open clients',/clients\.matchAll[\s\S]*navigate\(/.test(beta)],
    ['beta/sw.js uses no arrow functions',!/=>/.test(beta)],
  ];
  for(const [label,ok] of checks){
    if(ok){pass++;console.log(`  PASS  ${label}`);}else{fail++;console.log(`  FAIL  ${label}`);}
  }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
