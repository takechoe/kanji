/* Shared handwriting utilities. Keep in sync between kanji and 4ji. */
/* Draw normalized 300x300 handwriting data on any canvas size. */
function drawInk(canvas, strokes) {
  var ctx = canvas && canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  var sx = canvas.width / 300, sy = canvas.height / 300;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  var color = getComputedStyle(canvas).color;
  ctx.strokeStyle = ctx.fillStyle = color && color !== "rgba(0, 0, 0, 0)" ? color : "#222";
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
  (strokes || []).forEach(function (stroke) {
    if (!stroke || !stroke.length) return;
    ctx.beginPath();
    if (stroke.length === 1) { ctx.arc(stroke[0][0], stroke[0][1], 3, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.moveTo(stroke[0][0], stroke[0][1]);
    stroke.slice(1).forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
  });
}

function sampleInk(points) {
  if (!points || !points.length) return [];
  var lengths=[0], total=0;
  for(var i=1;i<points.length;i++){total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);lengths.push(total);}
  var out=[], j=1;
  for(var k=0;k<20;k++){var d=total*k/19;while(j<lengths.length-1&&lengths[j]<d)j++;if(points.length===1||total===0){out.push(points[0]);continue;}var t=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1);out.push([points[j-1][0]+t*(points[j][0]-points[j-1][0]),points[j-1][1]+t*(points[j][1]-points[j-1][1])]);}
  return out;
}
var strokeCache = new Map(), sampleCache = new Map();
function strokePaths(c) {
  if(strokeCache.has(c))return strokeCache.get(c);
  var hex=c.codePointAt(0).toString(16).padStart(5,"0");
  var promise=fetch("https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@r20250816/kanji/"+hex+".svg").then(function(r){if(!r.ok)throw Error("書き順データを取得できません");return r.text();}).then(function(xml){
    var doc=new DOMParser().parseFromString(xml,"image/svg+xml");
    var paths=Array.from(doc.querySelectorAll("path")).filter(function(p){return /-s\d+$/.test(p.id);}).sort(function(a,b){return Number(a.id.match(/-s(\d+)$/)[1])-Number(b.id.match(/-s(\d+)$/)[1]);}).map(function(p){return p.getAttribute("d");});
    if(!paths.length||paths.some(function(p){return !p;}))throw Error("書き順データがありません");return paths;
  }).catch(function(e){strokeCache.delete(c);throw e;});strokeCache.set(c,promise);return promise;
}
function strokeSamples(c) {
  if(sampleCache.has(c))return sampleCache.get(c);
  var promise=strokePaths(c).then(function(paths){
    var ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.style.cssText="position:fixed;left:-10000px;top:-10000px;width:109px;height:109px;visibility:hidden";document.body.appendChild(svg);
    try{return paths.map(function(d){var p=document.createElementNS(ns,"path");p.setAttribute("d",d);svg.appendChild(p);var len=p.getTotalLength(),out=[];if(!len)throw Error("invalid stroke geometry");for(var k=0;k<24;k++){var v=p.getPointAtLength(len*k/23);out.push([v.x/109,v.y/109]);}return out;});}finally{svg.remove();}
  }).catch(function(e){sampleCache.delete(c);throw e;});sampleCache.set(c,promise);return promise;
}
function compareInk(ink,paths){
  if (!Array.isArray(ink) || !ink.length) return {ok:false,message:"書いていません。"};
  if (!Array.isArray(paths) || !paths.length) return {ok:false,message:"お手本を読み取れませんでした。"};
  if(ink.length!==paths.length)return {ok:false,message:"画数がちがうかもしれません。"};
  var worst=0,sum=0;
  for(var i=0;i<ink.length;i++){var a=sampleInk(ink[i]);if(!a.length||!paths[i])return {ok:false,message:"線を読み取れませんでした。"};var f=0,rev=0;for(var k=0;k<20;k++){var j=Math.round(k*23/19),p=paths[i][j],q=paths[i][23-j];f+=Math.hypot(a[k][0]/300-p[0],a[k][1]/300-p[1])/20;rev+=Math.hypot(a[k][0]/300-q[0],a[k][1]/300-q[1])/20;}var err=Math.min(f,rev);sum+=err;worst=Math.max(worst,err);}
  return {ok:sum/paths.length<0.23&&worst<0.38,message:"形や位置をお手本に近づけてみよう。"};
}
