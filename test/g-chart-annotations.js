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

// A water-annotation site: from the `if(e.watered){` that follows the stagger counter to the
// end of the water object literal, so the label text, the stagger variable and the label
// options are all in scope. Anchored on CODE, not comments, so the same anchors exist in
// older builds and the suite can be mutation-tested against them.
function waterBlock(anchor,key){
  const a=src.indexOf(anchor);
  if(a<0)throw new Error("anchor not found: "+anchor);
  const i=src.indexOf("if(e.watered){",a);
  if(i<0)throw new Error("no if(e.watered){ after anchor: "+anchor);
  const k=src.indexOf(key,i);
  if(k<0)throw new Error("annotation not found after anchor: "+key);
  const j=src.indexOf("};",k);
  if(j<0)throw new Error("unterminated annotation: "+key);
  return src.slice(i,j+2);
}
// Comments are stripped before any assertion: the comments at both sites explain the
// yAdjust trap by name, and a guard that its own explanation trips is a guard nobody keeps.
function stripComments(s){return s.replace(/^\s*\/\/.*$/gm,"");}
// MIN_PLOT_H is the smallest plot-area height (px) each chart can have. Separation between
// stagger levels is a percent of THIS, so the tightest case is the one that matters.
//  - screen: canvas is never shorter than 260px CSS; legend is HTML (outside the canvas);
//    the x-axis tick row at font 11 costs ~20px, so ~235px - 210 is a conservative floor.
//  - PDF: a fixed 800x300 canvas that also draws a Chart.js legend (up to 2 rows, ~55px)
//    plus x ticks and the "Day" title (~40px): ~205px - 180 is a conservative floor.
const SITES=[
  {name:"screen chart",minPlotH:210,block:stripComments(waterBlock("var waterSeq=0;",'turnAnnotations["water"+i]='))},
  {name:"PDF chart",   minPlotH:180,block:stripComments(waterBlock("var waterSeqPdf=0;",'ta["water"+i]='))},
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

// 5. SEPARATION, the property that actually failed on device in v3.84a. A label rotated
//    90 degrees occupies its unrotated TEXT WIDTH vertically. The gap between the two
//    stagger levels, on the tightest plot, must comfortably exceed the tallest label the
//    code can produce, or the solid backgrounds paint one label over the other.
//    Label text is not guessed: the label-building code is extracted from the block and run
//    for every waterAmount / waterQty shape an entry can have.
// Helvetica advance widths in em (upper-case, digits, punctuation); unknown chars 0.7em.
const EM={" ":0.28,".":0.28,"0":0.56,"1":0.56,"2":0.56,"3":0.56,"4":0.56,"5":0.56,"6":0.56,
  "7":0.56,"8":0.56,"9":0.56,A:0.67,B:0.67,C:0.72,D:0.72,E:0.67,F:0.61,G:0.78,H:0.72,I:0.28,
  J:0.5,K:0.67,L:0.56,M:0.83,N:0.72,O:0.78,P:0.67,Q:0.78,R:0.72,S:0.67,T:0.61,U:0.72,V:0.67,
  W:0.94,X:0.67,Y:0.67,Z:0.61};
function textEm(t){var w=0;for(var c of String(t)){w+=(c in EM)?EM[c]:(/[a-z]/.test(c)?0.56:0.7);}return w;}
function labelTexts(block){
  const i=block.indexOf("if(e.watered){")+"if(e.watered){".length;
  const j=block.search(/var\s+wpos\s*=/);
  if(j<0)throw new Error("no wpos assignment in block");
  const body=block.slice(i,j);
  const cm=/content:([A-Za-z0-9_$]+)/.exec(block);
  if(!cm)throw new Error("no content: variable on the water label");
  const fn=new Function("e","xVal","return (function(){"+body+";return "+cm[1]+";})();");
  const out=[];
  [null,"light","medium","heavy"].forEach(function(a){[null,5,20,150].forEach(function(q){
    out.push(String(fn({watered:true,waterAmount:a,waterQty:q,ts:0},function(){return 0;})));
  });});
  return out;
}
function num(block,re,what){const m=re.exec(block);if(!m)throw new Error("no "+what+" on the water label");return parseFloat(m[1]);}
SITES.forEach(function(s){
  t(s.name+": stagger separation exceeds the rotated label extent on the tightest plot",function(){
    const font=num(s.block,/font:\{size:([0-9.]+)\}/,"font.size");
    const pad=num(s.block,/padding:([0-9.]+)/,"padding");
    const bw=num(s.block,/label:\{[^}]*borderWidth:([0-9.]+)/,"label borderWidth");
    const texts=labelTexts(s.block);
    let worst="",worstEm=0;
    texts.forEach(function(x){var w=textEm(x);if(w>worstEm){worstEm=w;worst=x;}});
    const extent=worstEm*font+2*pad+2*bw;               // vertical px once rotated 90deg
    const p=percents(s.block).sort(function(a,b){return a-b;});
    if(p.length!==2)throw new Error("expected 2 stagger percentages, got "+p.length);
    const gap=(p[1]-p[0])*s.minPlotH;
    // "Comfortably": centres must be 1.5 label-extents apart, i.e. at least half a label of
    // clear space between neighbours, so font metrics and rounding cannot close it.
    if(gap<1.5*extent)throw new Error("stagger gap "+gap.toFixed(1)+"px on a "+s.minPlotH+
      "px plot < 1.5 x label extent "+extent.toFixed(1)+"px (worst label \""+worst+"\") - labels overlap");
    // The lower level must sit above the plugin clamp zone (padding + half the extent from the
    // plot floor), or the clamp pushes it up toward the upper level and eats the gap.
    const lowCentre=p[0]*s.minPlotH;
    if(lowCentre<pad+extent/2)throw new Error("lower level centre "+lowCentre.toFixed(1)+
      "px is inside the clamp zone ("+(pad+extent/2).toFixed(1)+"px) - it will be pushed up");
  });
});

t("screen and PDF produce the same label text for every water entry shape",function(){
  const a=labelTexts(SITES[0].block).join("|"),b=labelTexts(SITES[1].block).join("|");
  if(a!==b)throw new Error("screen ["+a+"] vs PDF ["+b+"]");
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
