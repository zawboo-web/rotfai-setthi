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
  // ลบมุม: ปัดเส้นให้โค้งมนโดยไม่เลื่อนแนว
  // ซอยเส้นยาวก่อน และตรึงจุดที่อยู่บนขอบกรอบของ LAND ไว้ ไม่งั้นแผ่นดินเพื่อนบ้านจะแหว่ง
  const edge=p=>p[0]<=-29||p[0]>=894||p[1]<=-29||p[1]>=1539;
  const dense=(q,closed)=>{ const o=[],n=q.length; for(let i=0;i<n;i++){ const a=q[i]; o.push(a); if(!closed&&i===n-1) break; const b=q[(i+1)%n],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6); for(let k=1;k<m;k++) o.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]); } return o; };
  const relax=(q,closed)=>q.map((p,i)=>{ const n=q.length; if(edge(p)) return p; if(!closed&&(i===0||i===n-1)) return p; const a=q[(i-1+n)%n],b=q[(i+1)%n]; return [p[0]*.5+(a[0]+b[0])*.25,p[1]*.5+(a[1]+b[1])*.25]; });
  const cut=(q,closed)=>{ const o=[],n=q.length; if(!closed) o.push(q[0]); for(let i=0;i<(closed?n:n-1);i++){ const a=q[i],b=q[(i+1)%n]; o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]); } if(!closed) o.push(q[n-1]); return o; };
  const round=(d,closed)=>ringsOf(d).map(q=>{ if(q.length<4) return closed?"":"M"+q.map(p=>p.join(" ")).join("L"); let k=dense(q,closed); for(let i=0;i<(q.length>14?5:2);i++) k=relax(k,closed); for(let i=0;i<2;i++) k=cut(k,closed); return "M"+k.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+(closed?"Z":""); }).join("");
  const TH=round(GEO.thai,true), NB=round(LAND.nb,true), RS=round(LAND.small,false), RB=round(LAND.big,false);
  trees.sort((a,b)=>a[1]-b[1]);
  const isl=[...ISLANDS].map(k=>NODES[k]).map((n,i)=>{ const q=[]; for(let a=0;a<18;a++){ const t=a/18*6.283,f=1+.07*Math.sin(t*3+i)+.05*Math.sin(t*2+i*2); q.push([(n.x+14*f*Math.cos(t)).toFixed(1),(n.y+11.5*f*Math.sin(t)).toFixed(1)]); } return "M"+q.map(p=>p.join(" ")).join("L")+"Z"; }).join("");
  const blur=(id,v)=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${v}"/></filter>`;
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${w} ${vh}" style="position:fixed;inset:0;width:1152px;height:2048px"><defs>${blur("f1",.7)}${blur("f4",4)}${blur("f9",9)}<linearGradient id="q" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8DBCD0"/><stop offset="1" stop-color="#6BA3C2"/></linearGradient><radialGradient id="l"><stop offset="0" stop-color="#D8D28A"/><stop offset="1" stop-color="#D8D28A" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="${TH}"/></clipPath></defs>
  <rect x="${vx}" y="${vy}" width="${w}" height="${vh}" fill="url(#q)"/>
  <g fill="#C3DDDF" stroke="#C3DDDF" stroke-linejoin="round"><path d="${NB}${TH}" stroke-width="26" opacity=".45" filter="url(#f9)"/><path d="${NB}${TH}" stroke-width="9" opacity=".7" filter="url(#f4)"/><path d="${isl}" stroke-width="9" opacity=".7" filter="url(#f4)"/></g>
  <g filter="url(#f1)"><path d="${NB}" fill="#CFD0B2" stroke="#D9D4B4" stroke-width="2.4" stroke-linejoin="round"/><path d="${TH}" fill="#B3BC6E" stroke="#DDD3A0" stroke-width="2.6" stroke-linejoin="round"/></g>
  <g clip-path="url(#c)">${[[330,650,200],[600,450,240],[240,250,170],[420,760,130],[200,1200,140]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#l)"/>`).join("")}<path d="${TH}" fill="none" stroke="#DDD6A2" stroke-width="12" opacity=".55" filter="url(#f4)"/></g>
  <path d="${isl}" fill="#B9C075" stroke="#DDD3A0" stroke-width="2.6" stroke-linejoin="round" filter="url(#f1)"/>
  <g fill="none" stroke="#86B7CC" stroke-linecap="round" stroke-linejoin="round" filter="url(#f1)"><path d="${RS}" stroke-width="2.6"/><path d="${RB}" stroke-width="4.4"/></g>
  ${trees.map(([x,y,z,r])=>`<g transform="translate(${x},${y})scale(${z})"><ellipse rx="6" ry="1.8" fill="#6E7B3C" opacity=".4"/>${r?`<circle cy="-6" r="5" fill="#6F9355"/><path d="M-.5 0V-3H.5V0z" fill="#6B5A3A"/>`:`<path d="M0-16L4.6-1H-4.6z" fill="#5F8A62" stroke="#5F8A62" stroke-width="2" stroke-linejoin="round"/>`}</g>`).join("")}</svg>`;
  document.body.innerHTML=s; return trees.length; }));
await p.screenshot({path:path.join(__dirname,"base_soft.png")});await b.close();})();
