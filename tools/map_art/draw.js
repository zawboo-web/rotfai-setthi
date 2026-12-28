// วาดแผนที่ไทยสไตล์เกมย้อนยุค (เวกเตอร์ เส้นขอบเข้ม ชายฝั่งหักมุม) จากพิกัดกระดานจริงใน index.html
// node tools/map_art/draw.js
//   map/land_0..5.webp  พื้นหลังที่อยู่นิ่ง
//   map/scenery.webp    ภาพของตกแต่งแต่ละชนิด · map/scenery.js ตำแหน่ง ให้เกมวาดเองเพื่อขยับตามเพลง
// ย้ายช่องหรือถนนแล้วให้รันใหม่ ของตกแต่งหลบช่อง ถนน และป้ายชื่อให้เอง
const {chromium}=require("playwright"),path=require("path"),fs=require("fs");
const draw=()=>{
  const [VX,VY,VW,VH]=VB, rnd=srng(77), R=(a,b)=>a+(b-a)*rnd(), K="#1C2B25";
  // ---------- ชายฝั่งหักมุม 45 องศา ----------
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
  const dp=(q,e)=>{if(q.length<3)return q;let m=0,k=0;for(let i=1;i<q.length-1;i++){const d=seg(q[i],q[0],q[q.length-1]);if(d>m){m=d;k=i;}}return m<e?[q[0],q[q.length-1]]:[...dp(q.slice(0,k+1),e).slice(0,-1),...dp(q.slice(k),e)];};
  const octo=(ring,e)=>{ let q=ring.slice(); const l=q[q.length-1]; if(l[0]===q[0][0]&&l[1]===q[0][1]) q.pop();
    let far=0,fd=0; q.forEach((p,i)=>{const d=Math.hypot(p[0]-q[0][0],p[1]-q[0][1]);if(d>fd){fd=d;far=i;}});
    const s=[...dp(q.slice(0,far+1),e).slice(0,-1),...dp([...q.slice(far),q[0]],e).slice(0,-1)].map(p=>p.map(Math.round)), o=[];
    s.forEach((a,i)=>{const b=s[(i+1)%s.length],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.min(Math.abs(dx),Math.abs(dy)),D=[Math.sign(dx)*m,Math.sign(dy)*m]; o.push(a);
      if(m<2||Math.abs(Math.abs(dx)-Math.abs(dy))<2) return;
      const c1=[a[0]+D[0],a[1]+D[1]],c2=[b[0]-D[0],b[1]-D[1]],near=c=>Math.min(...ring.map((p,j)=>seg(c,p,ring[(j+1)%ring.length])));
      o.push(near(c1)<near(c2)?c1:c2);});
    return o; };
  const area=q=>Math.abs(q.reduce((s,p,i)=>{const b=q[(i+1)%q.length];return s+p[0]*b[1]-b[0]*p[1];},0))/2;
  const eight=(x,y,rx,ry)=>{const c=Math.min(rx,ry)*.55;return [[x-rx+c,y-ry],[x+rx-c,y-ry],[x+rx,y-ry+c],[x+rx,y+ry-c],[x+rx-c,y+ry],[x-rx+c,y+ry],[x-rx,y+ry-c],[x-rx,y-ry+c]].map(p=>p.map(Math.round));};
  const D=q=>"M"+q.map(p=>p.join(" ")).join("L")+"Z", rings=ringsOf(GEO.thai).sort((a,b)=>area(b)-area(a)), isl=[...ISLANDS].map(k=>NODES[k]);
  // รวมแผ่นดินกับแนวถนนเป็นผืนเดียว เกลาเศษแหลม แล้วเดินตามขอบเป็นเส้น ช่องริมทะเลจึงมีพื้นรองเสมอ
  const M=40,gw=VW+M*2,gh=VH+M*2,lc=document.createElement("canvas");lc.width=gw;lc.height=gh;const lg=lc.getContext("2d",{willReadFrequently:true});
  lg.filter="blur(3.5px)";lg.translate(M-VX,M-VY);lg.lineCap=lg.lineJoin="round";
  {const u=document.createElement("canvas");u.width=gw;u.height=gh;const h=u.getContext("2d");h.translate(M-VX,M-VY);h.lineCap="round";h.lineWidth=27;h.fill(new Path2D(rings.filter(q=>!isl.some(n=>area(q)<2000&&q.some(p=>Math.hypot(n.x-p[0],n.y-p[1])<14))).map(D).join("")));
    h.globalCompositeOperation="destination-out";for(const n of isl){h.beginPath();h.ellipse(n.x,n.y,25,24,0,0,7);h.fill();}h.globalCompositeOperation="source-over";   // เว้นร่องน้ำรอบเกาะ
    for(const c of edgeLines())if(c.k!=="sea"){h.beginPath();h.moveTo(c.p[0],c.p[1]);h.lineTo(c.p[2],c.p[3]);h.stroke();}lg.drawImage(u,VX-M,VY-M);}
  const ld=lg.getImageData(0,0,gw,gh).data,on=(x,y)=>x>=0&&y>=0&&x<gw&&y<gh&&ld[(y*gw+x)*4+3]>127,seen=new Uint8Array(gw*gh),lands=[];
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){ if(!on(x,y)||on(x,y-1)||seen[y*gw+x])continue; const q=[];let X=x,Y=y,d=0;   // d: 0 ขวา 1 ลง 2 ซ้าย 3 ขึ้น แผ่นดินอยู่ขวามือ
    do{ if(d===0)seen[Y*gw+X]=1; q.push([X+VX-M,Y+VY-M]); X+=[1,0,-1,0][d];Y+=[0,1,0,-1][d];
      const L=[[X,Y-1],[X,Y],[X-1,Y],[X-1,Y-1]][d],Rr=[[X,Y],[X-1,Y],[X-1,Y-1],[X,Y-1]][d]; if(on(...L))d=(d+3)%4;else if(!on(...Rr))d=(d+1)%4; }while(X!==x||Y!==y||d!==0);
    if(area(q)>60&&q.reduce((s,p,i)=>{const b=q[(i+1)%q.length];return s+p[0]*b[1]-b[0]*p[1];},0)>0)lands.push(octo(q,area(q)>2000?4.5:2.5)); }
  lands.sort((a,b)=>area(b)-area(a)); const main=lands[0], mainP=new Path2D(D(main)), g0=document.createElement("canvas").getContext("2d"), inP=(P,x,y)=>g0.isPointInPath(P,x,y);
  const isles=isl.map(n=>eight(n.x,n.y,15,12));
  const DEP=12, sh=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1];return Math.abs(dy)<1?"#7A6040":(dx*dy>0?"#6A5236":"#8A6D49");};
  const cliff=(ps,d)=>ps.flatMap(q=>q.map((a,i)=>[a,q[(i+1)%q.length]])).sort((u,v)=>Math.max(u[0][1],u[1][1])-Math.max(v[0][1],v[1][1])).map(([a,b])=>`<path d="M${a[0]} ${a[1]}V${a[1]+d}L${b[0]} ${b[1]+d}V${b[1]}Z" fill="${sh(a,b)}"/>`).join("");
  const top=(ps,f)=>`<path d="${ps.map(D).join("")}" fill="none" stroke="${K}" stroke-width="1.7" stroke-linejoin="round"/><g fill="${f}" stroke="none">${ps.map(q=>`<path d="${D(q)}"/>`).join("")}</g>`;
  // ---------- หน้ากากที่ห้ามวางของ ----------
  const cv=document.createElement("canvas");cv.width=VW;cv.height=VH;const g=cv.getContext("2d",{willReadFrequently:true});
  g.fillStyle="#000";g.fillRect(0,0,VW,VH);g.translate(-VX,-VY);g.fillStyle="#fff";for(const q of [...lands,...isles])g.fill(new Path2D(D(q)));
  g.strokeStyle=g.fillStyle="#000";g.lineWidth=3;for(const q of [main,...isles])g.stroke(new Path2D(D(q)));
  g.lineCap="round";g.lineWidth=9;for(const c of edgeLines())if(c.k!=="sea"){g.beginPath();g.moveTo(c.p[0],c.p[1]);g.lineTo(c.p[2],c.p[3]);g.stroke();}
  for(const [id,n] of Object.entries(NODES)){const s=n.t==="st"||n.t==="jn";g.beginPath();g.arc(n.x,n.y,s?12:7,0,7);g.fill();if(s){const b=labelBox(id);g.fillRect(b[0]-1,b[1]-2,b[2]-b[0]+2,b[3]-b[1]+3);}}
  for(const [k,[x,y]] of Object.entries(GEO.labels)){const w=k==="ne"?66:36;g.fillRect(x-w,y-12,w*2,16);} g.fillRect(NODES.f2.x,NODES.f2.y-5,62,9);
  const riv=ringsOf(LAND.big+LAND.small).map(q=>{const s=dp(q,7).map(p=>p.map(Math.round)),o=[];s.forEach((a,i)=>{o.push(a);const b=s[i+1];if(!b)return;const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.min(Math.abs(dx),Math.abs(dy));if(m>1&&Math.abs(Math.abs(dx)-Math.abs(dy))>1)o.push([a[0]+Math.sign(dx)*m,a[1]+Math.sign(dy)*m]);});return o;});
  const edgeD=p=>Math.min(...main.map((a,i)=>seg(p,a,main[(i+1)%main.length])));
  const rivD=riv.map(q=>{let o="",on=false;q.forEach((p,i)=>{const ok=inP(mainP,...p)&&(edgeD(p)>13||p[1]>747&&p[1]<885&&p[0]>243&&p[0]<482);o+=ok?(on?"L":"M")+p.join(" "):"";on=ok;});return o;}).join("");
  g.lineWidth=7;g.lineJoin="round";g.stroke(new Path2D(rivD));
  const px=g.getImageData(0,0,VW,VH).data,I=new Uint32Array((VW+1)*(VH+1));for(let y=0;y<VH;y++){let s=0;for(let x=0;x<VW;x++){s+=px[(y*VW+x)*4]<128?1:0;I[(y+1)*(VW+1)+x+1]=I[y*(VW+1)+x+1]+s;}}
  const bad=(a,b,c,d)=>{a=Math.round(a-VX);b=Math.round(b-VY);c=Math.round(c-VX);d=Math.round(d-VY);if(a<0||b<0||c>=VW||d>=VH)return true;const W=VW+1;return I[d*W+c]-I[b*W+c]-I[d*W+a]+I[b*W+a]>0;};
  const put=[], free=(x,y,w,h,gap=1)=>!bad(x-w/2,y-h,x+w/2,y+1)&&!put.some(o=>Math.abs(o.x-x)<(o.w+w)/2+gap&&y-h*.8<o.y+gap&&o.y-o.h*.8<y+gap);
  const add=(k,x,y,w,h,s=1)=>{put.push({k,x:+x.toFixed(1),y:+y.toFixed(1),w,h,s});};
  // ---------- ภาพของแต่ละชิ้น จุดยืนอยู่ที่ 0,0 ----------
  const r=(x,y,w,h,f,q=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${q?` rx="${q}"`:""}/>`, p=(d,f="none",x="")=>`<path d="${d}" fill="${f}" ${x}/>`, thin=`stroke-width=".4" opacity=".75"`;
  const roof=(x,y,w,h,f)=>p(`M${x-w/2-1.5} ${y}L${x-w/2+2} ${y-h*.55}L${x} ${y-h}L${x+w/2-2} ${y-h*.55}L${x+w/2+1.5} ${y}Z`,f);
  const chedi=(c,b,w=1)=>r(-10*w,-3,20*w,3,b)+r(-8*w,-6,16*w,3,b)+p(`M${-6.5*w}-6Q${-6.5*w}-9 ${-5*w}-11Q${-3*w}-14 ${-2*w}-15H${2*w}Q${3*w}-14 ${5*w}-11Q${6.5*w}-9 ${6.5*w}-6Z`,c)+r(-2.2*w,-17,4.4*w,2,b)+p(`M${-1.6*w}-17L0-27L${1.6*w}-17Z`,c)+p(`M${-6*w}-8.5H${6*w}`,"none",thin);
  const prang=(x,h,w,c)=>p(`M${x-w} 0V${-h*.25}H${x-w*.8}V${-h*.4}H${x-w*.62}Q${x-w*.62} ${-h*.8} ${x} ${-h}Q${x+w*.62} ${-h*.8} ${x+w*.62} ${-h*.4}H${x+w*.8}V${-h*.25}H${x+w}V0Z`,c)+p(`M${x-w*.8} ${-h*.25}H${x+w*.8}M${x-w*.62} ${-h*.4}H${x+w*.62}M${x-w*.55} ${-h*.57}H${x+w*.55}M${x-w*.4} ${-h*.75}H${x+w*.4}`,"none",thin);
  const ART={
    goldhill:()=>p("M-16 0Q-13-9-4-9H4Q13-9 16 0Z","#3E8A55")+`<g transform="translate(0,-8)scale(.8)">${chedi("#F5C02E","#E0A21C")}</g>`,
    white:()=>r(-12,-7,24,7,"#fff")+roof(0,-7,22,8,"#E9EFF2")+roof(0,-12,13,9,"#fff")+p("M-3 0V-4L0-7L3-4V0Z","#9FB6C2")+p("M0-21V-25M-12.5-7L-15-10.5M12.5-7L15-10.5"),
    arun:()=>prang(-9.5,13,3,"#DDE3DA")+prang(9.5,13,3,"#DDE3DA")+prang(0,28,6.5,"#F2F0E2"),
    ruin:()=>r(-13,-3,26,3,"#B0693F")+`<g transform="translate(0,-3)">${prang(-8.5,13,3.2,"#C9804F")+prang(8.5,10,3.2,"#C9804F")+prang(0,22,5,"#D68F5B")}</g>`,
    khmer:()=>r(-14,-4,28,4,"#A97362")+r(-11,-8,22,4,"#B98271")+`<g transform="translate(0,-8)">${prang(-7.5,10,2.8,"#C8917F")+prang(7.5,10,2.8,"#C8917F")+prang(0,17,4.6,"#D29C89")}</g>`,
    lotus:()=>r(-10,-4,20,4,"#A0805C")+r(-7,-8,14,4,"#B4946C")+r(-3.6,-17,7.2,9,"#C4A57C")+p("M-3.4-17Q-5-21 0-26Q5-21 3.4-17Z","#D9BC92")+r(-13,-9,3,9,"#C4A57C")+r(10,-9,3,9,"#C4A57C"),
    whitechedi:()=>chedi("#FBFBF4","#D5DCDD",.9), bigchedi:()=>chedi("#E8893A","#F3D9A6",1.25),
    tallchedi:()=>r(-7,-4,14,4,"#fff")+p("M-5-4L-4-13H4L5-4Z","#fff")+p("M-4-13L-1.6-27H1.6L4-13Z","#F7F3E4")+p("M-1.6-27L0-32L1.6-27Z","#F5C02E")+p("M-3-8L0-11L3-8V-4H-3Z","#F5C02E",thin),
    naga:()=>p("M-13 0Q-14-7-8-7T-2-7Q2-7 2-13Q2-22 9-22L15-19L14-16L8-16Q8-15 8-11Q8 0-2-1Q-5-1-7 0Z","#3FA58A")+p("M8-22L6-28L11-24L13-28L13-21","#F5C02E")+p("M14-17.5H10","none",thin)+`<circle cx="11" cy="-19.2" r=".9" fill="${K}" stroke="none"/>`,
    dino:()=>p("M-15-5Q-8-5-6-9Q-3-15 4-14Q7-15 7-21Q7-26 12-26H16V-22H12Q11-20 11-15Q11-7 8-6V0H4.5V-5H0V0H-3.5V-5Q-8-2-15-3Z","#7FB069")+`<circle cx="12.4" cy="-24" r=".8" fill="${K}" stroke="none"/>`+p("M-3-10L-1-13M1-10L3-13","none",thin),
    candle:()=>r(-11,-4,22,4,"#B65A3A")+r(-4,-22,8,18,"#F5B731")+p("M-4-18H4M-4-13H4M-4-8H4","none",thin)+p("M0-22Q-3-25 0-30Q3-25 0-22Z","#E9573A"),
    elephant:()=>p("M-13-6Q-13-15-4-15H4Q5-19 9-19Q14-19 14-13V-4Q14-2 16-2.4L16.6-.6Q12 .6 11.4-4V-8Q9-7 7.5-8V0H4V-6H-5V0H-8.6V-6Q-10-7-10.6-9L-12.6-4Z","#A3ADB3")+p("M5-17Q2-13 5-9.5Q9-10 8.4-15Z","#8A959C")+`<circle cx="11" cy="-15" r=".8" fill="${K}" stroke="none"/>`+p("M-7-15H2V-10H-7Z","#D9463A",thin),
    turbine:()=>p("M-1.2 0L-.6-22H.6L1.2 0Z","#fff"),
    blade:()=>p("M0 0L-1-11L1-11ZM0 0L10 5L9 6.6ZM0 0L-10 5L-9 6.6Z","#fff"),
    bridge:()=>r(-17,-8,34,2.6,"#59646B")+p("M-16-8Q-10.7-18-5.4-8M-5.4-8Q0-18 5.4-8M5.4-8Q10.7-18 16-8","none","stroke-width='1.1'")+p("M-10.7-13V-8M0-13V-8M10.7-13V-8","none",thin)+r(-6.6,-5.4,2.6,5.4,"#C9BFA2")+r(4,-5.4,2.6,5.4,"#C9BFA2")+r(-17,-5.4,2.6,5.4,"#C9BFA2")+r(14.4,-5.4,2.6,5.4,"#C9BFA2"),
    durian:()=>p("M-9-9L-11-10L-9-12.4L-9.6-15L-7-15.6L-6-18.4L-3.4-17.6L-1.4-20L0-18.4L1.4-20L3.4-17.6L6-18.4L7-15.6L9.6-15L9-12.4L11-10L9-7.6L9.6-5L7-4.4L6-1.6L3.4-2.4L1.4 0L0-1.6L-1.4 0L-3.4-2.4L-6-1.6L-7-4.4L-9.6-5L-9-7.6Z","#B9BF4B")+p("M0-19V-24M-3-24H3")+p("M-2-3Q-6-9-1-16Q5-10 2-3Z","#F7DC6F",thin),
    beach:()=>p("M-12 0Q0-4 12 0Z","#EBD9A0")+p("M0-1L2-17")+p("M-9-13Q-6-22 3-21Q11-19 12-10L5-13L1.6-15L-3-14Z","#E9573A")+p("M2.6-21L1.6-15M2.6-21Q-2-19-3-14M2.6-21Q7-18 5-13","none",thin),
    buddha:()=>r(-10,-4,20,4,"#C98B2B")+p("M-9-4Q-10-8-4-9L-5-15Q0-18 5-15L4-9Q10-8 9-4Z","#F5C02E")+`<circle cy="-19" r="3.4" fill="#F5C02E"/>`+p("M-2-22L0-27L2-22Z","#F5C02E")+p("M-5-6H5","none",thin),
    mask:()=>p("M-7 0Q-9-13 0-14Q9-13 7 0Q0 3-7 0Z","#F2E3C0")+p("M-6-12L-9-24L-2-16L0-26L2-16L9-24L6-12Q0-15-6-12Z","#D9463A")+p("M-4-8H-1.4M1.4-8H4M0-7V-2.4M-4-1Q0 1 4-1","none","stroke-width='.9'"),
    bowl:()=>p("M-9-9H9Q8-1 3-1V0H-3V-1Q-8-1-9-9Z","#fff")+p("M-3-8Q-5-3 0-3Q5-3 3-6M3-6L5.6-7M-1-6L-2-9","#D9463A",thin)+p("M-3-12Q-1-14-3-16M2-12Q4-14 2-16"),
    pine:()=>r(-1.5,-5,3,5,"#7A5A4A")+p("M0-19L5.2-7.4L1.6-4H-1.6L-5.2-7.4Z","#35704C")+p("M-1.6-13.6Q0-12.6 1.8-13.2M-2.6-10.6Q0-9.4 3-10.4M-3.4-7.6Q0-6.4 3.6-7.4","none",thin),
    tree:()=>r(-1.5,-5,3,5,"#7A5A4A")+r(-3.6,-14.5,7.2,10.5,"#3F7A4A",3.2),
    bush:()=>p("M-3.4 0Q-5-5 0-5.2Q5-5 3.4 0Z","#35704C")+p("M-2-2.6Q0-1.8 2-2.6","none",thin),
    hill:()=>p("M-10 0V-6Q-10-15 0-15Q10-15 10-6V0Z","#57A36C")+p("M-5-6q1-1.4 2 0M2-9q1-1.4 2 0M4-4q1-1.4 2 0","none",thin),
    hillS:()=>p("M-5.4 0V-4Q-5.4-9.4 0-9.4Q5.4-9.4 5.4-4V0Z","#57A36C"),
    mount:()=>p("M-15 0L-6-14L-3-11L3-22L15 0Z","#7B6A58")+p("M3-22L8-12.8L4.6-14L2.6-11L0-13.5L-1.6-13.7Z","#F4F3E8",thin)+p("M3-9L6-3M-6-8L-8-3","none",thin),
    rock:()=>p("M-7 0L-3-8L1-6L3-9L8 0Z","#7D674E")+p("M-3-8L-1 0M3-9L4 0","none",thin),
    karst:()=>p("M-9 0V-12Q-9-17-5-17T-1.4-12V-19Q-1-24 3-24T8-18V0Z","#A9B3A0")+p("M-9-11V-12Q-9-17-5-17T-1.4-12L-3-10L-5-12L-7-9ZM-1.4-16V-19Q-1-24 3-24T8-18V-15L5.6-17L3-14L1-17Z","#4C9A62")+p("M-5-7V-2M3-10V-5M0-4V-1","none",thin),
    palm:()=>p("M-.8 0Q.6-7-.4-12H1Q2-6 1.2 0Z","#9A7448")+p("M.3-12Q-4-16-7.4-10.6Q-4-12.4.3-12Q-3-19 3-18.6Q1-16 .3-12Q3-17.6 8-12Q4-13 .3-12Z","#3B8A55"),
    rice:()=>p("M-7-7H5L7 0H-9Z","#C9CF6A")+p("M-7.6-4.6H5.6M-8.2-2.2H6.2","none",thin),
    hut:()=>r(-5,-5,10,5,"#D9B98A")+p("M-7-5L-4-11H4L7-5Z","#B5563A")+r(-1.4,-3.6,2.8,3.6,"#6B4A32")
  };
  // ---------- แลนด์มาร์ก แล้วค่อยป่าเขา ----------
  const LMK={CMI:"goldhill",CRI:"white",BKK:"arun",AYT:"ruin",LOP:"khmer",SKT:"lotus",LPG:"bowl",NAN:"whitechedi",LOE:"mask",NKI:"naga",KKN:"dino",NPM:"tallchedi",UBN:"candle",SRN:"elephant",BRM:"khmer",PKC:"turbine",NPT:"bigchedi",KRI:"bridge",CTI:"durian",PTY:"beach",HHN:"beach",NST:"whitechedi",KBI:"buddha"};
  const miss=[];
  for(const [id,k] of Object.entries(LMK)){const n=NODES[id];let ok=false;for(const s of [1.35,1.15,1,.85,.72,.62]){for(let d=16;d<=(s<.8?90:62)&&!ok;d+=2)for(let a=0;a<36&&!ok;a++){const x=n.x+d*Math.cos(a*Math.PI/18),y=n.y+d*Math.sin(a*Math.PI/18)+12*s;if(free(x,y,31*s,29*s,2)){add(k,x,y,31*s,29*s,s);ok=true;}}if(ok)break;}if(!ok)miss.push(id);}
  const reg={};for(const k in GEO.regions)reg[k]=new Path2D(GEO.regions[k]);const at=(x,y)=>["s","w","e","ne","n"].find(k=>reg[k]&&inP(reg[k],x,y))||"c";
  const SZ={pine:[11,20],tree:[8,15],bush:[9,6],hill:[21,16],hillS:[13,10],mount:[31,23],rock:[16,10],karst:[18,25],palm:[15,19],rice:[17,8],hut:[14,12]};
  const sow=(k,n,where,gap,near)=>{let c=0;const [w,h]=SZ[k];for(let i=0;i<14000&&c<n;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH;if(!inP(mainP,x,y)||!where.includes(at(x,y))||k==="karst"&&y>1509)continue;const s=R(.9,1.15);if(!free(x,y,w*s,h*s,gap))continue;add(k,x,y,w*s,h*s,s);c++;
    for(let j=0;j<(near||0);j++){const X=x+R(-26,26),Y=y+R(-16,16),t=R(.88,1.1);if(inP(mainP,X,Y)&&free(X,Y,w*t,h*t,gap)){add(k,X,Y,w*t,h*t,t);}}}};
  sow("mount",9,["n","w"],2);sow("hill",22,["n","w","e"],1,3);sow("karst",16,["s"],1,2);sow("hill",7,["ne","s"],1,2);sow("rice",22,["c","ne"],1.5,3);sow("hut",14,["n","c","ne","s"],2);
  sow("pine",60,["n","w","ne"],.6,5);sow("palm",40,["s","e"],.6,3);sow("tree",80,["n","w","c","e","ne","s"],.6,5);sow("hillS",26,["n","w","ne","e","s"],.8,1);sow("rock",14,["n","w","ne"],1);sow("bush",90,["n","w","c","e","ne","s"],.8,2);
  // ---------- ผืนสีบนแผ่นดิน ----------
  const blob=(x,y,a,b,f)=>{const q=[];for(let i=0;i<11;i++){const t=i/11*6.283,s=R(.78,1.15);q.push([x+a*s*Math.cos(t),y+b*s*Math.sin(t)]);}return `<path d="${D(octo(q.map(v=>v.map(Math.round)),3))}" fill="${f}" stroke="${f}" stroke-width="9" stroke-linejoin="round"/>`;};
  const OL="#A9A46C",GR="#5BA871",LT="#8CBF6B";
  const patch=blob(696,450,190,120,OL)+blob(836,594,110,70,OL)+blob(616,530,70,50,GR)+blob(756,370,60,34,GR)+blob(386,594,75,110,LT)+blob(386,821,70,70,LT)+blob(210,440,46,60,OL)+blob(531,723,60,40,LT)+blob(258,150,60,36,LT)+blob(170,1000,30,50,OL)+blob(190,1390,50,60,LT)+blob(386,1560,50,34,OL)+blob(616,934,40,30,LT);
  let tuft="";for(let i=0;i<1500;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH;if(!inP(mainP,x,y)||bad(x-4,y-3,x+4,y+3)||put.some(o=>Math.abs(o.x-x)<o.w/2+3&&y<o.y+3&&y>o.y-o.h-2))continue;tuft+=`M${x.toFixed(0)} ${y.toFixed(0)}l2-1.6`;}
  // ---------- ทะเล เมฆ เรือ นก ----------
  ART.cloud=()=>`<g stroke="none"><ellipse cy="22" rx="13" ry="2" fill="#20496E" opacity=".35"/><path d="M-15 6Q-20 6-20 1T-14-4Q-13-12-5-12Q1-17 7-11Q14-11 14-4Q20-4 20 1T15 6Z" fill="#fff"/><path d="M-15 6Q-20 6-20 1Q-18 3-14 3H15Q19 3 20 1Q20 6 15 6Z" fill="#E6EEF3"/></g>`;
  const wave=(x,y)=>`<path d="${[0,1,2].map(j=>[0,1,2,3].map(i=>`M${x+i*9+j%2*4} ${y+j*6}q2.2 3 4.5 0q2.2 3 4.5 0`).join("")).join("")}" fill="none" stroke="#A9CBE3" stroke-width="1"/>`;
  ART.boat=()=>`<g><path d="M-14-5Q-8 0 10-1Q14-3 17-9L13-6H-10Z" fill="#B5763F"/><path d="M-5-5V-10H5V-5" fill="#F3E2B5"/><path d="M-7-10H7L5-12.5H-5Z" fill="#D9463A"/><path d="M16-9l1 5M15-8.6l0 4" stroke="#E8C52E"/></g>`;
  ART.bird=()=>`<path d="M-9-4Q-4-5 0 0Q4-6 10-5Q5-2 1 4Q-2 2-9-4Z" fill="#fff"/>`;
  // เพื่อนบ้าน: สีเรียบสีเดียว ไม่มีรายละเอียด เส้นขอบสีเดียวกันปิดร่องตามพรมแดน
  const NB="#C6C3A0", nb=ringsOf(LAND.nb).filter(q=>area(q)>90).map(q=>octo(q,area(q)>2000?5:3)), nbP=new Path2D(nb.map(D).join(""));
  const wet=(x,y,a,b)=>[[0,0],[-a,0],[a,0],[0,-b],[0,b],[-a,b],[a,b],[a,-b],[-a,-b]].every(([i,j])=>!inP(nbP,x+i,y+j)&&!inP(mainP,x+i,y+j));
  const float=(k,l,w,h,dy)=>l.filter(([x,y,z=1])=>wet(x,y+dy,w*z,h*z)).map(([x,y,z=1])=>({k,x,y,s:z}));
  put.sort((a,b)=>a.y-b.y);
  const items=put.flatMap(o=>o.k==="turbine"?[o,{k:"blade",x:o.x,y:+(o.y-22*o.s).toFixed(1),s:o.s}]:[o]).concat(
    float("boat",[[605,1130],[90,1420,.9],[696,1310,1.1],[386,1240,.8]],22,14,-6),
    float("bird",[[636,1080],[664,1094,.7],[70,1200],[531,1300,.8]],14,10,0),
    float("cloud",[[70,691],[736,1310,.8],[258,1360,.8],[499,1510,.9],[288,1190,.7],[110,821,.8],[60,1000,1.1],[876,1160,1.2],[656,1360,.9],[726,1510,1.1],[916,1420,.8],[110,1190,.8],[60,1600],[696,1630,.8]],16,14,6));
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VX} ${VY} ${VW} ${VH}"><rect x="${VX-20}" y="${VY-20}" width="${VW+40}" height="${VH+40}" fill="#4F88B8"/>`
    +`<path d="${nb.map(D).join("")}" fill="${NB}" stroke="${NB}" stroke-width="14" stroke-linejoin="round"/><path d="${LAND.nbLines}" fill="none" stroke="${NB}" stroke-width="36" stroke-linejoin="round"/><path d="M505 262H612V338H505ZM126 655H142V680H126Z" fill="${NB}"/><clipPath id="nc"><path d="${LAND.nb}"/></clipPath><path d="${D(main)}" clip-path="url(#nc)" fill="none" stroke="${NB}" stroke-width="30"/><path d="${LAND.nb}" clip-path="url(#mc)" fill="none" stroke="${NB}" stroke-width="16"/><clipPath id="mc"><path d="${GEO.thai}"/></clipPath>`
    +[[563,1040],[605,1190],[531,1410],[736,1440],[60,1310],[70,1140],[386,1110]].filter(([x,y])=>wet(x+18,y+6,26,14)).map(q=>wave(...q)).join("")
    +`<g stroke="${K}" stroke-width=".65" stroke-linejoin="round">${cliff(lands,DEP)}</g>${top(lands,GR)}`
    +`<clipPath id="rc"><path d="${D(main)}"/></clipPath><g clip-path="url(#rc)">${patch}<path d="${tuft}" stroke="#2E6B47" stroke-width="1.5" opacity=".32" stroke-linecap="round"/></g>`
    +`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${rivD}" stroke="${K}" stroke-width="4.6"/><path d="${rivD}" stroke="#5FA3D0" stroke-width="3.6"/></g>`
    +`<g stroke="${K}" stroke-width=".65" stroke-linejoin="round">${cliff(isles,8)}</g>${top(isles,LT)}`
    +`</svg>`;
  // ---------- แผ่นรวมภาพของตกแต่ง: clip ตัดเส้นขอบล่าง ให้ฐานกลืนกับพื้น ----------
  const U=7, FLOAT=["cloud","boat","bird","blade"], kinds={}, probe=document.createElementNS("http://www.w3.org/2000/svg","svg");document.body.append(probe);
  let X=0,Y=0,row=0,at2="";
  for(const k of [...new Set(items.map(o=>o.k))]){ probe.innerHTML=`<g>${ART[k]()}</g>`;const b=probe.firstChild.getBBox(),g=.8,x0=Math.floor(b.x-g),y0=Math.floor(b.y-g),w=Math.ceil(b.x+b.width+g)-x0,h=(FLOAT.includes(k)?Math.ceil(b.y+b.height+g):0)-y0;
    if(X+w>190){X=0;Y+=row+1;row=0;} kinds[k]=[X,Y,w,h,x0,y0];
    at2+=`<clipPath id="k${k}"><rect x="${x0}" y="${y0}" width="${w}" height="${h-(FLOAT.includes(k)?0:.4)}"/></clipPath><g transform="translate(${X-x0},${Y-y0})" clip-path="url(#k${k})">${ART[k]()}</g>`; X+=w+1;row=Math.max(row,h); }
  const AH=Y+row, atlas=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 ${AH}" width="${190*U}" height="${AH*U}"><g stroke="${K}" stroke-width=".65" stroke-linejoin="round" stroke-linecap="round">${at2}</g></svg>`;
  const names=Object.keys(kinds);
  return {s,atlas,miss,n:put.length,js:`// สร้างจาก tools/map_art/draw.js อย่าแก้มือ\n// k: ชนิด [x,y,กว้าง,สูง ในแผ่นภาพ, มุมซ้ายบนเทียบจุดยืน] · i: ชนิด,x,y,ขนาด\nconst SCENERY={w:190,h:${AH},k:${JSON.stringify(kinds)},i:[${items.map(o=>`[${names.indexOf(o.k)},${o.x},${o.y},${+o.s.toFixed(2)}]`).join()}]};\n`};
};
(async()=>{const b=await chromium.launch(),p=await b.newPage(),out=path.join(__dirname,"../../map");
p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto("file://"+path.join(__dirname,"../../index.html"));await p.waitForTimeout(700);
const o=await p.evaluate(draw);console.log("ของตกแต่ง",o.n,"แลนด์มาร์กที่ไม่มีที่ว่าง",o.miss.join()||"-");
// แปลง svg เป็น webp ในเบราว์เซอร์: rows คือจำนวนแถบแนวนอน
const webp=(svg,W,rows,q)=>p.evaluate(async([svg,W,rows,q])=>{const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);await im.decode();const r=svg.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).slice(1).map(Number),k=W/r[2];
  return Array.from({length:rows},(_,i)=>{const a=Math.round(r[3]*i/rows),b=Math.round(r[3]*(i+1)/rows),c=document.createElement("canvas");c.width=W;c.height=Math.round((b-a)*k);c.getContext("2d").drawImage(im,0,-a*k,W,r[3]*k);return c.toDataURL("image/webp",q).split(",")[1];});},[svg,W,rows,q]);
const size=o.s.match(/viewBox="\S+ \S+ (\S+) (\S+)"/);
(await webp(o.s.replace("<svg ",`<svg width="${size[1]*3}" height="${size[2]*3}" `),size[1]*3,6,.9)).forEach((d,i)=>fs.writeFileSync(path.join(out,`land_${i}.webp`),Buffer.from(d,"base64")));
fs.writeFileSync(path.join(out,"scenery.webp"),Buffer.from((await webp(o.atlas,190*7,1,.92))[0],"base64"));
fs.writeFileSync(path.join(out,"scenery.js"),o.js);
await b.close();})();
