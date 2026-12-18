// XSS guard (v3.84b): user-controlled strings must never become live markup or code.
//
// RUNTIME, not static: the whole inline <script> of the target build is loaded into a Node
// vm with a recording fake DOM, the app state is filled with hostile values in every field a
// user, an import file, a synced vault or the AI photo scan can control, and the real render
// functions are called. Every string written to innerHTML is then parsed and checked:
//   1. no element outside the app's own tag vocabulary (no <img>, <svg>, <script>, ...),
//   2. no event-handler attribute outside the app's own set (no onerror / onload),
//   3. every inline handler the app DOES write still compiles, and once its string literals
//      are removed, no payload code (alert) is left - i.e. nothing broke out of a JS string,
//   4. the payload text is still visible as TEXT (so the check is not passing because a
//      view silently failed to render).
// It cannot see a browser's parser quirks; it does see exactly the markup the app builds.
//
// Usage: node test/h-escaping.js [path/to/index.html]   (the path makes it mutation-testable)
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const ROOT=path.join(__dirname,'..');
const TARGET=process.argv[2]||'beta/index.html';
const html=fs.readFileSync(path.resolve(ROOT,TARGET),'utf8');

// ---- extract the inline script(s) ----
let js='';
{const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;let m;
 while((m=re.exec(html))!==null)js+=m[1]+'\n;\n';}

// ---- recording fake DOM ----
const writes=[];            // every innerHTML assignment: {id, html}
const elements={};
function mkEl(id){
  const store={innerHTML:"",textContent:"",value:"",style:{},className:"",id:id||"",
    children:[],disabled:false,checked:false,clientWidth:600,scrollWidth:600,scrollLeft:0,
    width:600,height:300,src:"",href:"",download:""};
  const el={
    classList:{add(){},remove(){},toggle(){},contains(){return false;}},
    appendChild(c){store.children.push(c);return c;},removeChild(){},insertBefore(c){return c;},
    addEventListener(){},removeEventListener(){},setAttribute(){},getAttribute(){return null;},
    removeAttribute(){},querySelector(){return null;},querySelectorAll(){return [];},
    closest(){return null;},focus(){},blur(){},click(){},select(){},scrollIntoView(){},
    getContext(){return null;},getBoundingClientRect(){return {top:0,left:0,width:600,height:300};},
    toDataURL(){return "";},
  };
  return new Proxy(el,{
    get(t,k){
      if(k in t)return t[k];
      if(k==="firstChild"){if(!store._first)store._first=mkEl();return store._first;}
      return store[k];
    },
    set(t,k,v){
      if(k==="innerHTML"){writes.push({id:id,html:String(v)});}
      if(k==="textContent"&&store._first===undefined){}
      store[k]=v;return true;
    },
  });
}
const document={
  getElementById(id){if(!elements[id])elements[id]=mkEl(id);return elements[id];},
  createElement(tag){return mkEl("<"+tag+">");},
  querySelector(){return null;},querySelectorAll(){return [];},
  addEventListener(){},body:mkEl("body"),documentElement:mkEl("html"),
  visibilityState:"visible",
};
const storage={};
const localStorage={getItem(k){return k in storage?storage[k]:null;},
  setItem(k,v){storage[k]=String(v);},removeItem(k){delete storage[k];}};
function Chart(){return {destroy(){},update(){},resize(){},data:{datasets:[]},options:{}};}
Chart.register=function(){};
const sandbox={
  document,localStorage,sessionStorage:localStorage,console:{log(){},warn(){},error(){},info(){}},
  location:{pathname:"/compost-logger/beta/index.html",origin:"https://example.test",href:"https://example.test/compost-logger/beta/index.html",search:"",hash:""},
  navigator:{onLine:true,userAgent:"node"},
  setTimeout(){return 0;},clearTimeout(){},setInterval(){return 0;},clearInterval(){},
  requestAnimationFrame(){},
  alert(){},confirm(){return false;},prompt(){return null;},
  fetch(){return new Promise(function(){});},   // never resolves: no network
  Chart,Blob:function(){},URL:{createObjectURL(){return "";}},
  FileReader:function(){},Image:function(){},
  innerWidth:1024,innerHeight:768,addEventListener(){},removeEventListener(){},
  matchMedia(){return {matches:false,addListener(){},addEventListener(){}};},
  history:{length:1,back(){}},screen:{width:1024,height:768},
  Math,Date,JSON,Object,Array,String,Number,Boolean,RegExp,Error,Promise,Set,Map,
  parseFloat,parseInt,isNaN,isFinite,encodeURIComponent,decodeURIComponent,
};
sandbox.window=sandbox;sandbox.self=sandbox;
vm.createContext(sandbox);
try{vm.runInContext(js,sandbox,{filename:TARGET});}
catch(e){console.log("  FAIL  app script did not load in the harness: "+e.message);process.exit(1);}

// ---- hostile values ----
const P=[
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><svg onload=alert(1)>",
  "x');alert(1);//",
  'x");alert(1);//',
];
// Every field gets a distinct payload PLUS a combined one that breaks out of a double-quoted
// attribute, a single-quoted attribute and a JS string at once. So no field can pass just
// because the payload it happened to draw does not match its context.
const COMBO='"\'><svg onload=alert(1)>\');alert(1);//';
function bad(i){return P[i%P.length]+COMBO;}

function hostileItem(i){return {id:bad(i),name:bad(i+1),volume:bad(i+2),notes:bad(i+3),
  fastN:bad(i),slowN:bad(i+1),brown:bad(i+2),fastN_locked:false,slowN_locked:false,brown_locked:false};}
function hostileMats(){return {highN:[hostileItem(0),hostileItem(1)],greens:[hostileItem(2)],browns:[hostileItem(3)]};}
function hostileEntry(i,ts,extra){return Object.assign({id:bad(i),ts:ts,date:bad(i+1),time:bad(i+2),
  core1:140,core2:145,core3:150,moisture:bad(i+3),notes:bad(i+4),turned:false,watered:true,
  waterAmount:"medium",waterQty:bad(i+4)},extra||{});}
const now=Date.now();
function setState(){
  vm.runInContext("tempUnit='F';",sandbox);
  sandbox.__mats=hostileMats();
  sandbox.__site={id:bad(1),name:bad(0),lat:bad(1),lon:bad(2),managerName:bad(0),managerContact:bad(1),created:new Date().toISOString()};
  sandbox.__piles=[0,1,2,3,4].map(function(i){
    return {id:bad(i),name:bad(i),created:new Date(now-6*86400000).toISOString(),siteId:i<2?bad(1):null,
      status:(i===0||i===4)?"completed":"active",materials:hostileMats(),
      maturityData:{totalDays:bad(i),turns:bad(i+1),peakTemp:150},
      entries:[hostileEntry(i,new Date(now-5*86400000).toISOString(),{turned:true}),
               hostileEntry(i+1,new Date(now-3*86400000).toISOString()),
               hostileEntry(i+2,new Date(now-3600000).toISOString())]};
  });
  sandbox.__recipes=[0,1,2].map(function(i){return {id:bad(i),name:bad(i),saved:bad(i+1),materials:hostileMats()};});
  vm.runInContext(
    "piles=__piles;sites=[__site];recipes=__recipes;"+
    "ingHist={highN:__P.slice(),greens:__P.slice(),browns:__P.slice()};"+
    "containerUnit={name:__P[0],size:5,custom:true};"+
    "newMaterials=__mats;editMaterials=__mats;",sandbox);
}
sandbox.__P=P;

let pass=0,fail=0;
function t(n,fn){try{fn();pass++;console.log("  PASS  "+n);}catch(e){fail++;console.log("  FAIL  "+n+"\n        "+e.message);}}

// ---- markup checker ----
const TAGS=new Set(["div","span","button","input","label","select","option","table","thead",
  "tbody","tr","th","td","br","b","strong","em","i","small","a","canvas","p","ul","li"]);
const HANDLERS=new Set(["onclick","oninput","onfocus","onblur","onmousedown","onmouseover",
  "onmouseout","onchange"]);
function decode(s){return s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<")
  .replace(/&gt;/g,">").replace(/&amp;/g,"&");}
function stripStrings(code){
  return code.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g,"S");
}
function checkMarkup(h,where){
  const problems=[];
  const tagRe=/<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g;
  let m;
  while((m=tagRe.exec(h))!==null){
    const tag=m[1].toLowerCase();
    if(!TAGS.has(tag))problems.push("live <"+tag+"> element");
    const attrRe=/([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;let a;
    while((a=attrRe.exec(m[2]))!==null){
      const name=a[1].toLowerCase();
      if(!/^on/.test(name))continue;
      if(!HANDLERS.has(name)){problems.push("event attribute "+name+" on <"+tag+">");continue;}
      let v=a[2]||"";if(/^["']/.test(v))v=v.slice(1,-1);
      const code=decode(v);
      try{new Function("event",code);}catch(e){problems.push(name+" handler no longer parses ("+e.message+"): "+code.slice(0,80));continue;}
      if(/alert\s*\(/.test(stripStrings(code)))problems.push(name+" handler: payload escaped its string: "+code.slice(0,100));
    }
  }
  if(problems.length)throw new Error(where+": "+problems.slice(0,4).join(" | ")+(problems.length>4?" (+"+(problems.length-4)+" more)":""));
}
function render(label,code,mustShowText,mustContain){
  t(label,function(){
    setState();
    const before=writes.length;
    vm.runInContext(code,sandbox);
    const out=writes.slice(before);
    if(!out.length)throw new Error("view wrote no markup - the check would be vacuous");
    if(mustContain&&out.map(function(w){return w.html;}).join("").indexOf(mustContain)<0)
      throw new Error("expected markup not rendered: "+mustContain);
    out.forEach(function(w){checkMarkup(w.html,"#"+w.id);});
    if(mustShowText){
      const all=out.map(function(w){return w.html;}).join("\n");
      // Strip the tags; what remains is text. A payload must still be readable there.
      const text=all.replace(/<[^>]*>/g,"");
      if(text.indexOf("alert(1)")<0)
        throw new Error("payload text not rendered anywhere - the view may have failed silently");
    }
  });
}

// ---- views ----
render("home: pile cards grouped by site (pile + site names, maturity data)","renderHome();",true);
render("home: flat list when there are no sites","sites=[];renderHome();",true);
render("sites manager (site name, manager)","renderSitesList();",true);
render("site <select> options","populateSiteSelect('new-pile-site-select',null);",true);
render("operation summary (matured pile names)","renderOpSummary();",true);
render("recipes panel (recipe name, saved)","renderRecipesPanel();",true);
render("settings recipes list","renderSettingsRecipes();",true);
render("ingredient editor, new pile (name, volume, notes, ratios, ids)","renderCatItems(CATS[0],'new');renderCatItems(CATS[1],'new');",false);
render("ingredient editor, edit recipe","renderCatItems(CATS[0],'edit');",false);
render("ingredient suggestions dropdown (ingredient history)","(function(){var it=newMaterials.highN[0];var inp=document.getElementById('cat-iname-'+it.id);inp.value='';showSuggFor('highN',it.id,'cat','new');})();",true);
render("dashboard recipe summary (item names, notes, container unit)","expandedCats.add('highN');expandedCats.add('greens');expandedCats.add('browns');renderRecipeSummary(piles[0]);",true);
render("entries table (date, time, moisture, water amount/qty, entry ids)","renderLogTable(piles[0].entries.slice().sort(function(a,b){return new Date(a.ts)-new Date(b.ts);}),piles[0]);",true);
render("status card incl. calendar button (pile name in handler)","(function(){var p=piles[1];p.entries=p.entries.slice(1);p.entries[0].ts=new Date(Date.now()-7200000).toISOString();var s=p.entries.slice().sort(function(a,b){return new Date(a.ts)-new Date(b.ts);});var l=s[s.length-1];renderStatusCard(p,s,l,getBand(avgCore(l)));})();",false,"addToCalendar(");
render("setup validation errors (ingredient name)","(function(){var it=newMaterials.highN[0];it.volume='';document.getElementById('new-pile-name').value='x';validatePileSetup();})();",true);
render("toast message (pile name on delete)","showToast(piles[0].name,function(){});",false);

// The toast writes its message as text: check that text did not become markup at all.
t("toast message is set as text, not markup",function(){
  setState();
  const before=writes.length;
  vm.runInContext("showToast(piles[0].name,null);",sandbox);
  const out=writes.slice(before).map(function(w){return w.html;}).join("");
  if(out.indexOf("<img")>=0)throw new Error("toast markup contains the pile name as HTML: "+out.slice(0,120));
});

// ---- spreadsheet formula injection (CSV export) ----
// Minimal RFC 4180 reader: returns rows of {v: value, q: wasQuoted}.
function readCSV(text){
  const rows=[];let row=[],cell="",q=false,inQ=false,i=0;
  for(;i<text.length;i++){
    const c=text[i];
    if(inQ){
      if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else inQ=false;}
      else cell+=c;
    }else if(c==='"'&&cell===""){inQ=true;q=true;}
    else if(c===","){row.push({v:cell,q:q});cell="";q=false;}
    else if(c==="\n"||c==="\r"){row.push({v:cell,q:q});rows.push(row);row=[];cell="";q=false;if(c==="\r"&&text[i+1]==="\n")i++;}
    else cell+=c;
  }
  row.push({v:cell,q:q});rows.push(row);
  return rows;
}
t("CSV export: formula and newline injection neutralised, text quoted, numbers bare",function(){
  setState();
  let blobs=[];
  sandbox.Blob=function(parts){blobs.push(parts.join(""));};
  vm.runInContext("activeId=piles[2].id;"+
    "piles[2].entries=[{id:'e1',ts:new Date(Date.now()-7200000).toISOString(),date:'@SUM(A1)',time:'+1+1',"+
    "ambient:-5,core1:140,core2:-3.5,core3:150,moisture:50,turned:false,notes:'=HYPERLINK(\"http://x\",\"y\")'},"+
    "{id:'e2',ts:new Date(Date.now()-3600000).toISOString(),date:'2026-01-02',time:'09:00',"+
    "ambient:'-7',core1:141,core2:142,core3:143,moisture:51,turned:true,notes:'ok, fine\\n=cmd|calc\\r\\n-2+3'}];"+
    "exportCSV();",sandbox);
  if(blobs.length!==1)throw new Error("exportCSV produced "+blobs.length+" files");
  const rows=readCSV(blobs[0]);
  // Newlines inside a note must not create extra rows: header + 2 entries, all 15 wide.
  if(rows.length!==3)throw new Error("expected 3 CSV rows, got "+rows.length+" - a newline in a note split a row");
  rows.forEach(function(r,ri){if(r.length!==15)throw new Error("row "+ri+" has "+r.length+" cells, expected 15");});
  const bad=[];
  rows.slice(1).forEach(function(r,ri){r.forEach(function(c,ci){
    const at="row "+(ri+1)+" col "+(ci+1)+": "+c.v;
    if(/[\r\n]/.test(c.v))bad.push(at+" (contains a newline)");
    if(/^[=+@\t\r]/.test(c.v))bad.push(at);
    if(/^-/.test(c.v)&&!/^-?\d+(\.\d+)?$/.test(c.v))bad.push(at);
    if(!c.q&&c.v!==""&&!/^-?\d+(\.\d+)?$/.test(c.v))bad.push(at+" (text cell not quoted)");
  });});
  if(bad.length)throw new Error("unsafe cells exported: "+bad.join(" | "));
  // Numbers stay bare numbers, negatives included.
  if(rows[1][3].v!=="-5"||rows[1][3].q)throw new Error("negative ambient changed: "+JSON.stringify(rows[1][3]));
  if(rows[1][6].v!=="-3.5"||rows[1][6].q)throw new Error("negative core changed: "+JSON.stringify(rows[1][6]));
  if(rows[2][3].v!=="-7"||rows[2][3].q)throw new Error("numeric-string ambient changed: "+JSON.stringify(rows[2][3]));
  if(rows[1][1].v!=="'@SUM(A1)")throw new Error("expected quote prefix, got "+rows[1][1].v);
  // Quoting preserves commas and quotes instead of mangling them.
  if(rows[1][14].v!=="'=HYPERLINK(\"http://x\",\"y\")")throw new Error("formula note not preserved/neutralised: "+rows[1][14].v);
  if(rows[2][14].v.indexOf("ok, fine")!==0)throw new Error("comma in note was not preserved: "+rows[2][14].v);
});

// Photo scan: notes/confidence/values come back from an external API. Async, so it runs
// last and the summary is printed after it settles.
function scanTest(){
  const n="photo scan results (AI response notes, confidence, values)";
  setState();
  const reply=JSON.stringify({ambient:P[1],core1:150,core2:P[0],core3:null,confidence:P[1],notes:P[0]});
  sandbox.fetch=function(){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({content:[{type:"text",text:reply}]});}});};
  sandbox.FileReader=function(){var self=this;this.readAsDataURL=function(){self.onload({target:{result:"data:image/jpeg;base64,AAAA"}});};};
  storage["ca_anthropicKey"]="test-key-not-real";
  const before=writes.length;
  let p;
  try{p=vm.runInContext("handleScanPhotos({target:{files:[{type:'image/jpeg'}],value:''}})",sandbox);}
  catch(e){fail++;console.log("  FAIL  "+n+"\n        "+e.message);return Promise.resolve();}
  return p.then(function(){
    const out=writes.slice(before).filter(function(w){return w.html;});
    t(n,function(){
      if(!out.length)throw new Error("scan wrote no markup - the check would be vacuous");
      out.forEach(function(w){checkMarkup(w.html,"#"+w.id);});
      const all=out.map(function(w){return w.html;}).join("");
      if(all.indexOf("CONFIDENCE")<0)throw new Error("scan result view did not render (went down the error path?): "+all.slice(0,160));
    });
  });
}
// Error path: an exception message is put into the results box as well.
function scanErrorTest(){
  const n="photo scan error message (unparseable AI reply)";
  setState();
  sandbox.fetch=function(){return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve({content:[{type:"text",text:"{"+P[0]}]});}});};
  const before=writes.length;
  return vm.runInContext("handleScanPhotos({target:{files:[{type:'image/jpeg'}],value:''}})",sandbox).then(function(){
    const out=writes.slice(before).filter(function(w){return w.html;});
    t(n,function(){
      // Node's JSON.parse message may or may not quote the input; the invariant is only
      // that whatever lands in the box is not live markup.
      out.forEach(function(w){checkMarkup(w.html,"#"+w.id);});
    });
  });
}
scanTest().then(scanErrorTest).then(function(){
  console.log("\n"+pass+" passed, "+fail+" failed");
  process.exit(fail?1:0);
});
