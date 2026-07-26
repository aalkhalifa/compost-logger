// Water-label placement guard (v3.84a).
//
// Guards the CLASS of bug, not the instance: chartjs-plugin-annotation computes a label's
// centre as `adjustLabelCoordinate(anchor, chartArea) + yAdjust` - the clamp that keeps a
// label inside the plot runs BEFORE the offset is added and never sees it. So any pixel
// yAdjust larger than the remaining plot height silently draws the label outside the plot,
// over the legend or off the canvas. v3.79p shipped exactly that and nobody could see it.
//
// The invariant: water labels express their vertical position as a PERCENT OF PLOT HEIGHT
// and carry no yAdjust at all. Then the clamp is the last word and ejection is impossible,
// whatever the chart height, label length or number of legend rows.
//
// Usage: node test/g-chart-annotations.js [path/to/index.html]
// The optional path is what makes this mutation-testable against an older build.
const fs=require('fs');
const path=require('path');
const ROOT=path.join(__dirname,'..');
const TARGET=process.argv[2]||'beta/index.html';
const src=fs.readFileSync(path.resolve(ROOT,TARGET),'utf8');

// A water-annotation site: everything from its leading comment to the end of the object
// literal, so the stagger variable and the label options are both in scope.
function waterBlock(anchor,key){
  const i=src.indexOf(anchor);
  if(i<0)throw new Error("anchor not found: "+anchor);
  const k=src.indexOf(key,i);
  if(k<0)throw new Error("annotation not found after anchor: "+key);
  const j=src.indexOf("};",k);
  if(j<0)throw new Error("unterminated annotation: "+key);
  return src.slice(i,j+2);
}
// Comments are stripped before any assertion: the comments at both sites explain the
// yAdjust trap by name, and a guard that its own explanation trips is a guard nobody keeps.
function stripComments(s){return s.replace(/^\s*\/\/.*$/gm,"");}
const SITES=[
  {name:"screen chart",block:stripComments(waterBlock("// Sit in the empty BOTTOM zone",'turnAnnotations["water"+i]='))},
  {name:"PDF chart",   block:stripComments(waterBlock('// Vertical "W Light/Medium/Heavy" label','ta["water"+i]='))},
];

let pass=0,fail=0;
function t(n,fn){try{fn();pass++;console.log("  PASS  "+n);}catch(e){fail++;console.log("  FAIL  "+n+"\n        "+e.message);}}
function percents(block){
  const out=[];const re=/"(\d+(?:\.\d+)?)%"/g;let m;
  while((m=re.exec(block))!==null)out.push(parseFloat(m[1])/100);
  return out;
}

// 1. THE assertion. A pixel offset on a water label is the bug; it must fail the suite.
SITES.forEach(function(s){
  t(s.name+": no yAdjust anywhere in the water annotation",function(){
    if(/yAdjust/.test(s.block))throw new Error(
      "water label uses a pixel yAdjust - the plugin clamps BEFORE adding it, so the label "+
      "can be drawn outside the plot. Use a percent-of-plot-height position instead.");
  });
  t(s.name+": position is a percent of plot height",function(){
    const p=/position:([A-Za-z0-9_$]+|"[^"]*")/.exec(s.block);
    if(!p)throw new Error("no position: option found on the water label");
    const v=p[1];
    if(/^"\d+(\.\d+)?%"$/.test(v))return;                    // inline percent literal
    if(/^"/.test(v))throw new Error("position is the fixed keyword "+v+", not a percent");
    const assign=new RegExp("var\\s+"+v+"\\s*=([^;]+);").exec(s.block);
    if(!assign)throw new Error("position variable "+v+" is not assigned in this block");
    if(percents(assign[1]).length<2)throw new Error(
      "position variable "+v+" is not built from percent strings: "+assign[1].trim());
  });
});

// 2. Both stagger levels sit in the bottom half, measured up from the bottom of the plot.
SITES.forEach(function(s){
  t(s.name+": both stagger levels are in the bottom half of the plot",function(){
    const p=percents(s.block);
    if(p.length!==2)throw new Error("expected exactly 2 stagger percentages, got "+p.length);
    p.forEach(function(v){
      if(!(v>0&&v<0.5))throw new Error(v*100+"% is not inside the bottom half of the plot");
    });
    if(p[0]===p[1])throw new Error("both stagger levels are "+p[0]*100+"% - that is not a stagger");
  });
});

// 3. The two charts must not drift apart again - same rule, same numbers.
t("screen and PDF use the same two stagger percentages",function(){
  const a=percents(SITES[0].block).slice().sort();
  const b=percents(SITES[1].block).slice().sort();
  // Guard against passing vacuously: two empty lists are equal but prove nothing.
  if(a.length!==2||b.length!==2)throw new Error(
    "expected 2 percentages per chart, got screen "+a.length+" / PDF "+b.length);
  if(a.join(",")!==b.join(","))throw new Error("screen ["+a+"] vs PDF ["+b+"]");
});

// 4. The percent semantics and the start=bottom orientation are specific to plugin v3.0.1.
//    A version bump must force a re-read, not silently move every label.
["index.html","beta/index.html"].forEach(function(f){
  t(f+": chartjs-plugin-annotation pinned at 3.0.1",function(){
    const html=fs.readFileSync(path.join(ROOT,f),'utf8');
    const m=/chartjs-plugin-annotation@([0-9.]+)/.exec(html);
    if(!m)throw new Error("plugin not pinned to a version in "+f);
    if(m[1]!=="3.0.1")throw new Error(
      "plugin is "+m[1]+", not 3.0.1 - re-verify label position semantics "+
      "(start/end orientation, percent support) before accepting this bump");
  });
});

console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
