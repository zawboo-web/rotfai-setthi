// ภาพต้นแบบแบบเรียบสำหรับให้โมเดลภาพวาดทับ พิกัดตรงกับกระดานในเกม: node tools/map_art/base.js
const {chromium}=require("playwright"),path=require("path");
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1152,height:2048}});
await p.goto("file://"+path.join(__dirname,"../../index.html"));await p.waitForTimeout(700);
console.log(await p.evaluate(()=>{
  const [,vy,,vh]=VB, w=vh*9/16, vx=VB[0]+VB[2]/2-w/2, rnd=srng(9), pts=[], boxes=[];
  for(const c of edgeCurves()) if(c.k!=="sea") for(let t=0;t<=1;t+=.08) pts.push([...curveAt(c.p,t),9]);
  for(const [id,n] of Object.entries(NODES)){ pts.push([n.x,n.y,n.t==="st"?14:9]); if(n.t==="st"||n.t==="jn") boxes.push(labelBox(id)); }
  for(const r of ringsOf(LAND.big+LAND.small)) for(const [x,y] of r) pts.push([x,y,7]);
  for(const [x,y] of Object.values(GEO.labels)) boxes.push([x-45,y-12,x+45,y+5]);
  const g=document.createElement("canvas").getContext("2d"), T=new Path2D(GEO.thai), inT=(x,y)=>g.isPointInPath(T,x,y), trees=[];
  const ok=(x,y)=>[[-7,0],[7,0],[0,5],[0,-16]].every(([a,b])=>inT(x+a,y+b))&&!pts.some(([a,b,r])=>Math.abs(a-x)<r&&b>y-17-r*.4&&b<y+r*.7)&&!boxes.some(b=>x+6>b[0]&&x-6<b[2]&&y>b[1]-1&&y-15<b[3]);
  for(let i=0;i<1500&&trees.length<230;i++){ const cx=vx+rnd()*w, cy=vy+rnd()*vh; if(!ok(cx,cy)||trees.some(t=>Math.hypot(t[0]-cx,t[1]-cy)<34)) continue;
    const n=1+Math.floor(rnd()*4); for(let k=0;k<n;k++){ const x=cx+(rnd()-.5)*22,y=cy+(rnd()-.5)*12; if(k===0||ok(x,y)) trees.push([k?x:cx,k?y:cy,.7+rnd()*.55,NORTH.size&&y>1000||rnd()<.3]); } }
  trees.sort((a,b)=>a[1]-b[1]);
  const isl=[...ISLANDS].map(k=>NODES[k]).map(n=>`<ellipse cx="${n.x}" cy="${n.y}" rx="14" ry="11.5" fill="#B5BC6A" stroke="#7A6A45" stroke-width="1.4"/>`).join("");
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${w} ${vh}" style="position:fixed;inset:0;width:1152px;height:2048px"><defs><linearGradient id="q" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7FB3CC"/><stop offset="1" stop-color="#4F8FB5"/></linearGradient><radialGradient id="l"><stop offset="0" stop-color="#D6CF7E"/><stop offset="1" stop-color="#D6CF7E" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="${GEO.thai}"/></clipPath></defs>
  <rect x="${vx}" y="${vy}" width="${w}" height="${vh}" fill="url(#q)"/><g fill="none" stroke="#A9CFDC" stroke-linejoin="round" opacity=".5"><path d="${LAND.nb}" stroke-width="16"/><path d="${GEO.thai}" stroke-width="16"/></g>
  <path d="${LAND.nb}" fill="#C9CBA8"/><path d="${GEO.thai}" fill="#A9B45F" stroke="#7A6A45" stroke-width="2.6" stroke-linejoin="round"/>
  <g clip-path="url(#c)">${[[330,650,190],[600,450,230],[240,250,150],[420,760,120],[200,1200,130]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#l)"/>`).join("")}</g>${isl}
  <g fill="none" stroke="#6FA9C6" stroke-linecap="round" stroke-linejoin="round"><path d="${LAND.small}" stroke-width="2.6"/><path d="${LAND.big}" stroke-width="4.6"/></g>
  ${trees.map(([x,y,z,r])=>`<g transform="translate(${x},${y})scale(${z})"><ellipse rx="6" ry="1.8" fill="#6E7B3C" opacity=".4"/>${r?`<circle cy="-6" r="5" fill="#6F9355"/><path d="M-.5 0V-3H.5V0z" fill="#6B5A3A"/>`:`<path d="M0-18L5.5 0H-5.5z" fill="#4C7A55"/>`}</g>`).join("")}</svg>`;
  document.body.innerHTML=s; return trees.length; }));
await p.screenshot({path:path.join(__dirname,"base.png")});await b.close();})();
