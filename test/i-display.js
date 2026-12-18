// Display guard (v3.85a): long elapsed times, the PDF "Thermophilic started" field, the
// PDF chart image format, and the screen chart's last x-axis label.
//
// RUNTIME, same approach as h-escaping.js: the whole inline <script> of the target build is
// loaded into a Node vm with a fake DOM, and the real render / export functions are called.
// jsPDF and Chart.js are recording stubs, so the PDF's text and images are inspected as the
// app hands them over - no PDF is actually produced.
//
// Usage: node test/i-display.js [path/to/index.html]   (the path makes it mutation-testable)
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const ROOT=path.join(__dirname,'..');
const TARGET=process.argv[2]||'beta/index.html';
const html=fs.readFileSync(path.resolve(ROOT,TARGET),'utf8');

let js='';
{const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;let m;
 while((m=re.exec(html))!==null)js+=m[1]+'\n;\n';}

// ---- fake DOM ----
const writes=[];
const elements={};
// Recording 2d context: every call is logged with the fillStyle in force at the time.
const ctxLog=[];
function fakeCtx(owner){
  const c={fillStyle:"#000000"};
  ["fillRect","drawImage","fillText","save","restore","beginPath","moveTo","lineTo","stroke","fill","clearRect"].forEach(function(n){
    c[n]=function(){ctxLog.push({ctx:c,owner:owner,op:n,args:Array.prototype.slice.call(arguments),fillStyle:c.fillStyle});};
  });
  c.measureText=function(){return {width:10};};
  return c;
}
const canvases=[];
function mkEl(id){
  const store={innerHTML:"",textContent:"",value:"",style:{},className:"",id:id||"",
    children:[],clientWidth:600,scrollWidth:600,scrollLeft:0,width:600,height:300};
  const el={
    classList:{add(){},remove(){},toggle(){},contains(){return false;}},
    appendChild(c){store.children.push(c);return c;},removeChild(){},insertBefore(c){return c;},
    addEventListener(){},removeEventListener(){},setAttribute(){},getAttribute(){return null;},
    removeAttribute(){},querySelector(){return null;},querySelectorAll(){return [];},
    closest(){return null;},focus(){},blur(){},click(){},select(){},scrollIntoView(){},
    getContext(){return fakeCtx(self);},getBoundingClientRect(){return {top:0,left:0,width:600,height:300};},
    toDataURL(type){return "data:"+(type||"image/png")+";base64,AAAA";},
  };
  const self=new Proxy(el,{
    get(t,k){if(k in t)return t[k];return store[k];},
    set(t,k,v){if(k==="innerHTML")writes.push({id:id,html:String(v)});store[k]=v;return true;},
  });
  return self;
}
const document={
  getElementById(id){if(!elements[id])elements[id]=mkEl(id);return elements[id];},
  createElement(tag){const e=mkEl("<"+tag+">");if(tag==="canvas")canvases.push(e);return e;},
  querySelector(){return null;},querySelectorAll(){return [];},
  addEventListener(){},body:mkEl("body"),documentElement:mkEl("html"),visibilityState:"visible",
};
const storage={};
const localStorage={getItem(k){return k in storage?storage[k]:null;},
  setItem(k,v){storage[k]=String(v);},removeItem(k){delete storage[k];}};
const charts=[];
function Chart(canvas,config){charts.push({canvas:canvas,config:config});
  return {destroy(){},update(){},resize(){},data:(config&&config.data)||{datasets:[]},options:(config&&config.options)||{}};}
Chart.register=function(){};
// Recording jsPDF
const pdf={texts:[],images:[]};
function FakeDoc(){}
["setFillColor","rect","setFont","setFontSize","setTextColor","setDrawColor","line","addPage",
 "setLineWidth","circle","roundedRect","setLineDashPattern"].forEach(function(n){FakeDoc.prototype[n]=function(){return this;};});
FakeDoc.prototype.text=function(t){pdf.texts.push(Array.isArray(t)?t.join(" "):String(t));return this;};
FakeDoc.prototype.addImage=function(){pdf.images.push(Array.prototype.slice.call(arguments));return this;};
FakeDoc.prototype.splitTextToSize=function(s){return [String(s)];};
FakeDoc.prototype.getTextWidth=function(s){return String(s).length*1.5;};
FakeDoc.prototype.save=function(){pdf.saved=true;};
let timers=[];
const sandbox={
  document,localStorage,sessionStorage:localStorage,console:{log(){},warn(){},error(){},info(){}},
  location:{pathname:"/compost-logger/beta/index.html",origin:"https://example.test",href:"https://example.test/compost-logger/beta/index.html",search:"",hash:""},
  navigator:{onLine:true,userAgent:"node"},
  setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},setInterval(){return 0;},clearInterval(){},
  requestAnimationFrame(){},
  alert(){},confirm(){return false;},prompt(){return null;},
  fetch(){return new Promise(function(){});},
  Chart,Blob:function(){},URL:{createObjectURL(){return "";}},
  FileReader:function(){},Image:function(){},
  innerWidth:1024,innerHeight:768,addEventListener(){},removeEventListener(){},
  matchMedia(){return {matches:false,addListener(){},addEventListener(){}};},
  history:{length:1,back(){}},screen:{width:1024,height:768},devicePixelRatio:3,
  Math,Date,JSON,Object,Array,String,Number,Boolean,RegExp,Error,Promise,Set,Map,
  parseFloat,parseInt,isNaN,isFinite,encodeURIComponent,decodeURIComponent,
};
sandbox.window=sandbox;sandbox.self=sandbox;
vm.createContext(sandbox);
try{vm.runInContext(js,sandbox,{filename:TARGET});}
catch(e){console.log("  FAIL  app script did not load in the harness: "+e.message);process.exit(1);}
sandbox.jspdf={jsPDF:FakeDoc};

let pass=0,fail=0;
function t(n,fn){try{fn();pass++;console.log("  PASS  "+n);}catch(e){fail++;console.log("  FAIL  "+n+"\n        "+e.message);}}
function eq(a,b,m){if(a!==b)throw new Error((m||"")+" expected "+JSON.stringify(b)+", got "+JSON.stringify(a));}

const H=3600000,D=24*H;
// ---- the app's own 30-day demo pile (SAMPLE_CSV), parsed here ----
function demoEntries(){
  const csv=vm.runInContext("SAMPLE_CSV",sandbox);
  const lines=csv.split("\n");const out=[];let on=false,n=0;
  lines.forEach(function(l){
    if(l==="[ENTRIES]"){on=true;return;}
    if(!on||!/^\d{4}-/.test(l))return;
    const c=l.split(",");
    out.push({id:"e"+(n++),ts:new Date(c[0]+"T"+c[1]+":00").toISOString(),date:c[0],time:c[1],
      core1:+c[2],core2:+c[3],core3:+c[4],moisture:+c[5],turned:c[6]==="YES",watered:false,notes:c[7]||""});
  });
  return out;
}
function setPiles(ps,activeId){
  sandbox.__piles=ps;sandbox.__aid=activeId||null;
  vm.runInContext("tempUnit='F';piles=__piles;sites=[];activeId=__aid;",sandbox);
}
function runPDF(pile){
  pdf.texts=[];pdf.images=[];pdf.saved=false;charts.length=0;timers=[];ctxLog.length=0;canvases.length=0;
  setPiles([pile],pile.id);
  vm.runInContext("exportPDF();",sandbox);
  const q=timers;timers=[];q.forEach(function(fn){fn();});   // the chart tick
  if(!pdf.saved)throw new Error("exportPDF did not reach doc.save()");
  return pdf;
}
// A pile whose readings are all recent: an hourly reading pattern ending `endAgoMs` ago.
function pileWithTurnAgo(turnAgoMs,lastReadingAgoMs){
  const now=Date.now();
  return {id:"p1",name:"P",created:new Date(now-turnAgoMs-2*D).toISOString(),status:"active",siteId:null,
    materials:{highN:[],greens:[],browns:[]},
    entries:[
      {id:"a",ts:new Date(now-turnAgoMs-2*D).toISOString(),core1:90,core2:90,core3:90,turned:false},
      {id:"b",ts:new Date(now-turnAgoMs).toISOString(),core1:140,core2:140,core3:140,turned:true},
      {id:"c",ts:new Date(now-lastReadingAgoMs).toISOString(),core1:100,core2:100,core3:100,turned:false}]};
}

// ---- 1. duration formatter boundaries ----
t("fmtElapsed: 47h59m stays hours+minutes",function(){
  eq(vm.runInContext("fmtElapsed("+(47*H+59*60000)+")",sandbox),"47h 59m");
});
t("fmtElapsed: exactly 48h switches to days",function(){
  eq(vm.runInContext("fmtElapsed("+(48*H)+")",sandbox),"2d 0h");
});
t("fmtElapsed: 6d 4h, and 14+ days as whole days",function(){
  eq(vm.runInContext("fmtElapsed("+(6*D+4*H+30*60000)+")",sandbox),"6d 4h");
  eq(vm.runInContext("fmtElapsed("+(14*D)+")",sandbox),"14 days");
  eq(vm.runInContext("fmtElapsed("+(156*D+5*H)+")",sandbox),"156 days");
});
t("fmtElapsed: short times unchanged from fmtHours",function(){
  [0,59*60000,5*H+2*60000,24*H].forEach(function(ms){
    eq(vm.runInContext("fmtElapsed("+ms+")",sandbox),vm.runInContext("fmtHours("+ms+")",sandbox));
  });
});
t("fmtHours: 59.5+ minutes carry into the hour (no 'Xh 60m')",function(){
  eq(vm.runInContext("fmtHours("+(47*H+59*60000+40000)+")",sandbox),"48h 0m");
  eq(vm.runInContext("fmtHours("+(59*60000+30000)+")",sandbox),"1h 0m");
  eq(vm.runInContext("fmtHours("+(5*H+29*60000+29000)+")",sandbox),"5h 29m");
});
// ---- 1b. the rendered screens use it ----
function homeHTML(p){setPiles([p]);const b=writes.length;vm.runInContext("renderHome();",sandbox);
  return writes.slice(b).map(function(w){return w.html;}).join("\n");}
t("home card: LAST TURN and STALE read in days, no raw 3-digit hours",function(){
  const h=homeHTML(pileWithTurnAgo(156*D,150*D));
  if(!/LAST TURN: 156 days AGO/.test(h))throw new Error("LAST TURN not in days: "+(h.match(/LAST TURN:[^<]*/)||["(missing)"])[0]);
  if(!/last reading 150 days ago/.test(h))throw new Error("STALE not in days: "+(h.match(/last reading[^<]*/)||["(missing)"])[0]);
  if(/\d{3,}h \d+m/.test(h))throw new Error("raw hours still shown: "+h.match(/\d{3,}h \d+m/)[0]);
});
t("home card: a turn 5h ago still shows hours+minutes",function(){
  const h=homeHTML(pileWithTurnAgo(5*H+7*60000,H));
  if(!/LAST TURN: 5h 7m AGO/.test(h))throw new Error((h.match(/LAST TURN:[^<]*/)||["(missing)"])[0]);
});
t("status card: SINCE LAST TURN in days",function(){
  const p=pileWithTurnAgo(244*D,240*D);setPiles([p],p.id);
  const b=writes.length;
  sandbox.__p=p;
  vm.runInContext("(function(){var s=__p.entries.slice().sort(function(a,b){return new Date(a.ts)-new Date(b.ts);});var l=s[s.length-1];renderStatusCard(__p,s,l,getBand(avgCore(l)));})();",sandbox);
  const h=writes.slice(b).map(function(w){return w.html;}).join("\n");
  const m=h.match(/SINCE LAST TURN<\/span><span class="status-val">([^<]*)/);
  if(!m)throw new Error("SINCE LAST TURN row not rendered");
  eq(m[1],"244 days","SINCE LAST TURN");
});

// ---- 2. PDF: "Thermophilic started" cannot contradict the PFRP verdict ----
function demoPile(){return {id:"demo",name:"Demo Pile",created:"2026-04-01T00:00:00.000Z",status:"active",siteId:null,
  materials:{highN:[],greens:[],browns:[]},entries:demoEntries()};}
function field(texts,label){const i=texts.indexOf(label+":");return i<0?null:texts[i+1];}
t("PDF demo pile: PFRP days > 0 and Thermophilic started is a date, not 'not yet'",function(){
  const r=runPDF(demoPile());
  const det=r.texts.filter(function(s){return /cumulative day/.test(s);})[0];
  if(!det)throw new Error("PFRP detail line not written");
  const days=parseFloat(det);
  if(!(days>0))throw new Error("fixture should have PFRP days > 0: "+det);
  const v=field(r.texts,"Thermophilic started");
  if(v==null)throw new Error("Thermophilic started field not written");
  if(/not yet/i.test(v))throw new Error("says '"+v+"' while PFRP shows "+det);
  eq(v,"4/2 08:15 (first; last reading <131F)","Thermophilic started");
});
t("PDF: no '<131F' claim when the active cycle has no temperature reading",function(){
  const p=demoPile();
  // Cut at Turn 4, which closes its cycle (72H satisfied); Turn 5 does not close one.
  const lastTurn=p.entries.findIndex(function(e){return /^Turn 4/.test(e.notes);});
  p.entries=p.entries.slice(0,lastTurn+1);
  p.entries.push({id:"note",ts:new Date(new Date(p.entries[lastTurn].ts).getTime()+H).toISOString(),turned:false,notes:"no probe"});
  eq(field(runPDF(p).texts,"Thermophilic started"),"4/2 08:15 (first)","Thermophilic started");
});
t("PDF never-hot pile: still says not yet thermophilic",function(){
  const p=demoPile();p.entries=p.entries.map(function(e){return Object.assign({},e,{core1:110,core2:105,core3:105});});
  const v=field(runPDF(p).texts,"Thermophilic started");
  if(!/not yet thermophilic/.test(v||""))throw new Error("got '"+v+"'");
});

// ---- 3. PDF size: the chart goes in as a compressed JPEG at a bounded pixel ratio ----
t("PDF chart image is JPEG, not PNG",function(){
  const r=runPDF(demoPile());
  const chartImgs=r.images.filter(function(a){return /^data:image\//.test(String(a[0]));});
  if(!chartImgs.length)throw new Error("no chart image passed to addImage");
  chartImgs.forEach(function(a){
    if(!/^data:image\/jpeg/.test(a[0]))throw new Error("chart data URL is "+String(a[0]).slice(0,22));
    eq(a[1],"JPEG","addImage format");
  });
});
t("PDF chart rendered at a fixed pixel ratio <= 2 (not the device's 3x)",function(){
  runPDF(demoPile());
  const c=charts.filter(function(c){return c.config&&c.config.options&&c.config.options.responsive===false;})[0];
  if(!c)throw new Error("export chart not built");
  const r=c.config.options.devicePixelRatio;
  if(!(r>=1&&r<=2))throw new Error("devicePixelRatio is "+r+" (inherits the device's when unset)");
});
t("PDF chart placed at the export canvas's true aspect ratio (800x300)",function(){
  const r=runPDF(demoPile());
  const a=r.images.filter(function(a){return /^data:image\//.test(String(a[0]));})[0];
  if(!a)throw new Error("no chart image");
  const ratio=a[5]/a[4];
  if(Math.abs(ratio-300/800)>0.002)throw new Error("height/width "+ratio.toFixed(4)+" (want 0.375)");
});
t("PDF chart is flattened: white full-canvas fill, THEN the chart drawn at 0,0",function(){
  // A JPEG has no alpha: without the white fill the transparent background turns black.
  // Size the export canvas like Chart.js would at devicePixelRatio 2 before the tick runs.
  pdf.texts=[];pdf.images=[];pdf.saved=false;charts.length=0;timers=[];ctxLog.length=0;canvases.length=0;
  setPiles([demoPile()],"demo");
  vm.runInContext("exportPDF();",sandbox);
  const exportCanvas=charts.filter(function(c){return c.config&&c.config.options&&c.config.options.responsive===false;})[0].canvas;
  exportCanvas.width=1600;exportCanvas.height=600;
  const q=timers;timers=[];q.forEach(function(fn){fn();});
  const draw=ctxLog.filter(function(l){return l.op==="drawImage"&&l.args[0]===exportCanvas;})[0];
  if(!draw)throw new Error("export chart never drawn onto a flattening canvas");
  eq(draw.args[1],0,"drawImage x");eq(draw.args[2],0,"drawImage y");
  const flat=draw.owner;
  const fill=ctxLog.filter(function(l){return l.ctx===draw.ctx&&l.op==="fillRect";})[0];
  if(!fill)throw new Error("no fillRect on the flattening canvas");
  eq(String(fill.fillStyle).toLowerCase(),"#ffffff","fillStyle at fillRect");
  if(ctxLog.indexOf(fill)>ctxLog.indexOf(draw))throw new Error("white fill painted OVER the chart");
  eq(fill.args.join(","),"0,0,1600,600","fillRect covers the canvas sized from exportCanvas");
  if(canvases.indexOf(flat)<0)throw new Error("flattening canvas not created by the app");
  if(!pdf.saved)throw new Error("exportPDF did not reach doc.save()");
});
t("PDF export frees both canvases (width/height 0) after use",function(){
  runPDF(demoPile());
  const exportCanvas=charts.filter(function(c){return c.config&&c.config.options&&c.config.options.responsive===false;})[0].canvas;
  const flat=ctxLog.filter(function(l){return l.op==="drawImage";})[0].owner;
  [["export",exportCanvas],["flattening",flat]].forEach(function(p){
    if(p[1].width!==0||p[1].height!==0)throw new Error(p[0]+" canvas still "+p[1].width+"x"+p[1].height);
  });
});
t("PDF embeds each image once (banner + chart)",function(){
  const r=runPDF(demoPile());
  if(r.images.length>2)throw new Error(r.images.length+" addImage calls");
});

// ---- 4. screen chart: the forced last Day label keeps its distance ----
function lastTickGap(entries){
  setPiles([{id:"x",name:"X",created:entries[0].ts,status:"active",siteId:null,materials:{highN:[],greens:[],browns:[]},entries:entries}],"x");
  charts.length=0;
  vm.runInContext("chartExpand='fit';",sandbox);
  sandbox.__s=entries.slice();
  vm.runInContext("renderChart(__s);",sandbox);
  const c=charts.filter(function(c){return c.config&&c.config.options&&c.config.options.scales&&c.config.options.scales.x&&c.config.options.scales.x.afterBuildTicks;})[0];
  if(!c)throw new Error("screen chart not built");
  const axis={};c.config.options.scales.x.afterBuildTicks(axis);
  const v=axis.ticks.map(function(k){return k.value;});
  if(v.length<4)throw new Error("too few ticks to judge: "+v.length);
  const gaps=[];for(let i=1;i<v.length;i++)gaps.push(v[i]-v[i-1]);
  // Typical spacing = the median gap (the first tick is clamped to 0, so gaps[0] is short).
  const sortedGaps=gaps.slice(0,-1).sort(function(a,b){return a-b;});
  return {stride:sortedGaps[Math.floor(sortedGaps.length/2)],last:gaps[gaps.length-1]};
}
// 30-day demo: stride 3, the forced Day 30 would sit 1 day after Day 28 ("Day 29Day 30" class).
// 50 daily readings: stride 5, the forced last day would sit 4 days (< one stride) after a label.
[["30-day demo pile",function(){return demoEntries();}],
 ["50 daily readings",function(){const s=Date.parse("2026-01-01T09:00:00");const o=[];
   for(let d=0;d<50;d++)o.push({id:"d"+d,ts:new Date(s+d*D).toISOString(),core1:130,core2:130,core3:130,turned:false});return o;}]
].forEach(function(f){
  t("screen chart FIT ("+f[0]+"): last x tick is at least a full stride from the one before",function(){
    const g=lastTickGap(f[1]());
    if(g.last<g.stride-0.01)throw new Error("last gap "+g.last.toFixed(2)+" days vs stride "+g.stride.toFixed(2));
  });
});

console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
