// สัตว์บนแผนที่: ขยับข้อต่อเองทีละตัว สลับอิริยาบถไม่พร้อมกัน (เต้น พัก กินหญ้า หันมอง หาว หลับ)
// พิกัดเท้าอยู่ที่ 0,0 หน่วยเดียวกับกระดาน หันขวาเป็นหลัก · ตำแหน่งบนแผนที่มาจาก scenery.js ชนิดชื่อเดียวกัน
const ANIMALS=(()=>{
  const INK="#1C2B25", LW=.45;
  // ท่า: h หัว[x,y] c จุดดัดคอ[x,y] r เอียงหัว f หันหน้า(1 ขวา -1 ซ้าย) t ปลายงวงเทียบหัว lie หมอบ lid หลับตา m อ้าปาก
  const POSES={
    elephant:{stand:{h:[6.2,-11.6],t:[10.4,.4],c:[9.2,8.6]},graze:{h:[7,-10],r:.14,t:[8.6,7.4],c:[8.6,2.4]},look:{h:[2,-12],f:-1,t:[10.4,.4],c:[9.2,8.6]},yawn:{h:[6,-12.2],r:-.26,t:[9.4,-6],c:[10.4,3],m:1,lid:1},rest:{h:[6.2,-8.6],t:[10,2],c:[9,8.4],lie:1},sleep:{h:[7.4,-6.6],r:.1,t:[11,5],c:[6.6,7],lie:1,lid:1}},
    dino:{stand:{h:[12.5,-24],c:[6.5,-17]},graze:{h:[15.5,-3],c:[13.5,-15],r:.35},look:{h:[1,-23.4],c:[8.5,-19],f:-1},yawn:{h:[11,-24.6],c:[6.5,-17],r:-.45,m:1,lid:1},rest:{h:[12.5,-15.5],c:[8.5,-9],lie:1},sleep:{h:[16.5,-2.2],c:[11.5,-9],lie:1,lid:1}},
    naga:{stand:{h:[8.5,-20],c:[-2.5,-16]},graze:{h:[14,-3.4],c:[6,-17],r:.3},look:{h:[-5,-19.4],c:[5.5,-15],f:-1},yawn:{h:[7.5,-20.6],c:[-2.5,-15],r:-.4,m:1,lid:1},rest:{h:[8.5,-9.6],c:[1,-11]},sleep:{h:[10,-2.6],c:[5.5,-7.6],lid:1}}
  };
  for(const k in POSES) for(const p in POSES[k]) POSES[k][p]={c:[0,0],r:0,f:1,t:[0,0],lie:0,lid:0,m:0,...POSES[k][p]};
  const rand=(a,b)=>a+Math.random()*(b-a), lerp=(a,b,k)=>a+(b-a)*k;
  const SPAN={stand:[2,4],dance:[5,10],graze:[6,11],look:[3.5,6],yawn:[2.2,2.8],rest:[5,9],sleep:[9,16]};
  // ท่าถัดไปต่อกันตามธรรมชาติ: หาวแล้วหมอบ หมอบแล้วหลับ ตื่นแล้วหันมอง
  const NEXT={dance:"graze graze look yawn stand",stand:"dance dance graze look yawn",graze:"dance dance look stand graze",look:"dance graze graze stand",yawn:"rest rest stand",rest:"sleep sleep look yawn",sleep:"look yawn stand"};
  const make=kind=>{ const act=["dance","graze","look","rest","sleep"][Math.floor(Math.random()*5)], p=POSES[kind][act==="dance"?"stand":act];
    return {kind,act,left:rand(1,7),t:rand(0,9),since:3,dance:act==="dance"?1:0,p:JSON.parse(JSON.stringify(p)),blink:rand(1,4)}; };
  function set(a,act){ a.act=act; a.left=rand(...SPAN[act]); a.since=0; }
  function step(a,dt,music){
    a.t+=dt; a.since+=dt; a.left-=dt; a.blink-=dt; if(a.blink<-.14) a.blink=rand(2,5);
    if(a.left<=0){ const o=NEXT[a.act].split(" "); set(a,o[Math.floor(Math.random()*o.length)]); }
    const act=a.act==="dance"?"stand":a.act, q={...POSES[a.kind][act]};
    if(a.act==="look"&&Math.floor(a.since/1.5)%2) q.f=1,q.h=POSES[a.kind].stand.h,q.c=POSES[a.kind].stand.c;      // หันไปแล้วหันกลับ
    if(a.act==="graze"){ const w=a.t*2.1; if(a.kind==="elephant"){ if(Math.sin(w*.8)>.25) q.t=[4,4.6],q.c=[11,8],q.m=.5; } else q.h=[q.h[0]+Math.sin(w*.5)*1.2,q.h[1]-Math.max(0,Math.sin(w*2.6))*.7],q.m=.35*Math.max(0,Math.sin(w*2.6)); }
    if(a.act==="yawn"){ const y=Math.sin(Math.PI*Math.min(1,a.since/2.2)); q.m=y; q.lid=y>.35?1:0; }
    const slow=a.act==="sleep"||a.act==="rest"||a.act==="graze"?2.6:4.5, k=1-Math.exp(-dt*slow), p=a.p;
    for(const n of ["h","c","t"]) p[n]=[lerp(p[n][0],q[n][0],k),lerp(p[n][1],q[n][1],k)];
    for(const n of ["r","lie"]) p[n]=lerp(p[n],q[n],k);
    const fast=1-Math.exp(-dt*9); for(const n of ["f","lid","m"]) p[n]=lerp(p[n],q[n],fast);
    a.dance=lerp(a.dance,a.act==="dance"&&music?1:0,k);
  }
  // สีกลางคืนผสมกับสีเดียวกับชั้น night ของแผนที่
  const memo={}, tint=(c,n)=>{ if(!n) return c; const k=c+n; if(memo[k]) return memo[k]; const v=[1,3,5].map((i,j)=>Math.round(lerp(parseInt(c.slice(i,i+2),16),[7,19,39][j],n))); return memo[k]=`rgb(${v})`; };
  function draw(g,a,night){
    const C=c=>tint(c,night), ink=C(INK), p=a.p, t=a.t, calm=a.act==="sleep"?1.5:2.6, br=Math.sin(t*calm)*.25, lid=a.blink<0?1:p.lid;
    g.lineJoin="round"; g.lineCap="round";
    const P=d=>new Path2D(d), tube=(d,w,c)=>[()=>{g.lineWidth=w+LW*2;g.strokeStyle=ink;g.stroke(d);},()=>{g.lineWidth=w;g.strokeStyle=C(c);g.stroke(d);}];
    const shape=(d,c)=>[()=>{g.lineWidth=LW*2;g.strokeStyle=ink;g.stroke(d);},()=>{g.fillStyle=C(c);g.fill(d);}];
    const join=l=>{ for(const i of [0,1]) for(const x of l) x[i](); };        // เส้นขอบทั้งหมดก่อน แล้วทับด้วยสี รอยต่อจึงเนียน
    const leg=(x,top,w,c)=>{ g.lineCap="butt"; for(const [W,s] of [[w+LW*2,ink],[w,C(c)]]){ g.lineWidth=W;g.strokeStyle=s;g.beginPath();g.moveTo(x,Math.min(top,-.6));g.lineTo(x,0);g.stroke(); } g.lineCap="round"; };
    const eye=(x,y)=>{ g.strokeStyle=g.fillStyle=ink; g.beginPath(); if(lid>.5){ g.lineWidth=.55; g.arc(x,y-.3,.95,.25,Math.PI-.25); g.stroke(); } else { g.arc(x,y,.85,0,7); g.fill(); } };
    const thin=d=>{ g.lineWidth=.45; g.strokeStyle=ink; g.stroke(P(d)); };
    const head=(fn)=>{ g.save(); g.translate(p.h[0],p.h[1]); g.scale(Math.abs(p.f)<.18?(p.f<0?-.18:.18):p.f,1); g.rotate(p.r); fn(); g.restore(); };
    if(a.act==="graze"&&a.kind!=="naga"){ g.lineWidth=.8; g.strokeStyle=C("#2E6B47"); const x=a.kind==="dino"?20.4:19.6; g.stroke(P(`M${x-2} 0l-1-2.4M${x-.6} 0v-3M${x+.8} 0l1-2.4`)); }
    // ตากลมโตมีประกาย แก้มชมพู
    const big=(x,y,w=1.35,h=1.75)=>{ if(lid>.5){ g.lineWidth=.7; g.strokeStyle=ink; g.beginPath(); g.arc(x,y-.6,w*1.05,.2,Math.PI-.2); g.stroke(); return; } g.fillStyle=ink; g.beginPath(); g.ellipse(x,y,w,h,0,0,7); g.fill(); g.fillStyle=C("#FFFFFF"); g.beginPath(); g.arc(x+w*.32,y-h*.38,w*.42,0,7); g.fill(); };
    const dot=(x,y,rx,ry,c,al=1)=>{ g.globalAlpha=al; g.fillStyle=C(c); g.beginPath(); g.ellipse(x,y,rx,ry,0,0,7); g.fill(); g.globalAlpha=1; };
    const el=(x,y,rx,ry,ro=0)=>{ const d=new Path2D(); d.ellipse(x,y,rx,ry,ro,0,7); return d; };
    const toes=(x,w)=>{ g.fillStyle=C("#FFF7EC"); for(const o of [-w*.24,w*.24]){ g.beginPath(); g.arc(x+o,0,w*.2,Math.PI,0); g.fill(); } };
    if(a.kind==="elephant"){
      const skin="#F0C9CF", dark="#DDA9B4", pink="#FBE3E2", y=p.lie*2, ear=Math.sin(t*2.7)*.07;
      g.lineWidth=.9; g.strokeStyle=ink; g.stroke(P(`M-11.4 ${-9+y}q-2.4 .6 ${-2.6+Math.sin(t*2.3)*.8} 3.4`));
      for(const x of [-5.4,1.6]) leg(x,-4.2+y,3.6,dark); for(const x of [-8.4,-.8]) { leg(x,-4.6+y,4,skin); if(p.lie<.5) toes(x,4); }
      const body=el(-3.2,-9+y-br*.5,8.8,6.8+br);
      join([shape(body,skin)]);
      g.save(); g.clip(body); g.fillStyle=C("#D9463A"); const cl=P(`M-8.6 ${-17+y}H1.4V${-8+y}q-1.25 1.8-2.5 0q-1.25 1.8-2.5 0q-1.25 1.8-2.5 0q-1.25 1.8-2.5 0Z`); g.fill(cl); g.lineWidth=LW; g.strokeStyle=ink; g.stroke(cl); g.lineWidth=.8; g.strokeStyle=C("#F5C02E"); g.stroke(P(`M-8 ${-9.4+y}H.8`)); dot(-3.6,-12.4+y,1.3,1.3,"#F5C02E"); g.restore(); g.lineWidth=LW; g.strokeStyle=ink; g.stroke(body);
      head(()=>{ const [tx,ty]=p.t,[cx,cy]=p.c, R=6.2, tr=P(`M${R*.62} ${R*.3}Q${cx} ${cy} ${tx+Math.sin(t*1.9)*.4} ${ty}`);
        if(p.m>.15) join([shape(P(`M${R*.2} ${R*.62}Q${R*.5} ${R*.7} ${R*.66} ${R*.6}Q${R*.55} ${R*.7+p.m*3.4} ${R*.2} ${R*.62}Z`),"#D9677A")]);
        join([shape(el(0,0,R,R*.93),skin),tube(tr,2.7,skin)]);
        join([shape(P(`M-2.6 ${-R*.86}Q.6 ${-R*1.02} 3.6 ${-R*.78}L2.4 ${-R*.3}L.8 ${-R*.55}L-.8 ${-R*.32}Z`),"#F5C02E"),shape(P(`M-.8 ${-R*.93}L.6 ${-R*1.5}L2 ${-R*.9}Z`),"#F5C02E")]); dot(.9,-R*.74,.7,.7,"#D9463A");
        dot(R*.38,R*.36,1.35,.85,"#F08A9A",.75);
        big(R*.46,-R*.06); if(p.m<.15&&a.act!=="graze"){ g.lineWidth=.6; g.strokeStyle=ink; g.stroke(P(`M${R*.18} ${R*.62}q1 .9 2 .1`)); }
        g.save(); g.translate(-R*.36,-R*.12); g.rotate(ear); const E=P("M.8-3.2Q-2.6-6.4-6-3.4Q-7.6 1.6-3.4 6.2Q-.4 4.6 .8 2.4Q1.6-.4 .8-3.2Z"); join([shape(E,skin)]); g.scale(.66,.66); g.translate(-1.5,0); g.fillStyle=C(pink); g.fill(E); g.restore(); });
    } else if(a.kind==="dino"){
      const y=p.lie*4.6, skin="#7FB069", dark="#6B9A58", w=Math.sin(t*1.4)*1.2;
      for(const x of [-.6,7]) leg(x,-6+y,2.6,dark);
      const neck=P(`M4.6 ${-9.6+y}Q${p.c[0]} ${p.c[1]} ${p.h[0]} ${p.h[1]}`);
      for(const x of [-3.4,4.2]) leg(x,-6+y,2.8,skin);
      join([shape(P(`M-16.6 ${-4.6+y*.7+w}Q-9 ${-5+y} -6 ${-10-br+y}Q-2 ${-15-br+y} 4 ${-13.4-br+y}Q8.6 ${-12+y} 8.4 ${-6.4+y}Q8 ${-4.4+y} 2 ${-4.4+y}Q-7 ${-3.6+y} -16.6 ${-4.6+y*.7+w}Z`),skin),tube(neck,3.9,skin)]);
      thin(`M-3.4 ${-10.4+y}l1.6-2.4M.4 ${-10.8+y}l1.6-2.4`);
      head(()=>{ if(p.m>.12) join([shape(P(`M-1 .8L4 ${1.4+p.m*2.6}L1 ${1.6+p.m*2}Z`),"#C9605A")]);
        join([shape(P("M-2.4 0Q-2.6-2.6 .4-2.6H3.4Q5.4-2.4 5.4-.4Q5.4 1.5 3.4 1.5H-.6Q-2.4 1.6-2.4 0Z"),skin)]); g.lineWidth=3.6; g.strokeStyle=C(skin); g.beginPath(); g.moveTo(-1.2,-.1); g.lineTo(-.6,-.1); g.stroke(); eye(1,-.9); });
    } else {
      const skin="#3FA58A", s=Math.sin(t*1.6)*(p.lid>.5?.15:.9);
      const neck=P(`M-3.6 -4Q-1.6 -2.6 1 -4Q${p.c[0]+s*.8} ${p.c[1]} ${p.h[0]} ${p.h[1]}`), tail=P(`M-15.4 ${-5.4+s*.6}Q-13.4 -2.2 -10 -4Q-6.4 ${-8.4-s} -3.6 -4`);
      join([tube(tail,3.4,skin),tube(neck,4.2,skin)]);
      head(()=>{ const gold=P("M-3-1.6L-5.6-6.4L-1.6-4.6L-.6-8.4L1.4-4.6L4-6.6L3-1.8Z"); join([shape(gold,"#F5C02E")]);
        if(p.m>.12){ join([shape(P(`M-1 1L5 ${1.6+p.m*2.8}L1 ${2+p.m*2.2}Z`),"#C9605A")]); }
        join([shape(P("M-3 .2Q-3-2.8 .4-2.8Q3.6-2.8 6-.8Q6.6.8 4.6 1.4L-.6 2Q-3 2.2-3 .2Z"),skin)]); g.lineWidth=3.6; g.strokeStyle=C(skin); g.beginPath(); g.moveTo(-1.4,0); g.lineTo(-.6,0); g.stroke(); eye(1.4,-.9); });
    }
    if(a.act==="sleep"&&a.since>1.5) for(let i=0;i<3;i++){ const u=((t*.35+i/3)%1), x=p.h[0]+3+u*5+Math.sin(u*7)*.8, y=p.h[1]-5-u*11, z=1+u*1.1; g.globalAlpha=Math.sin(Math.PI*u);
      const d=P(`M${x-z} ${y-z}H${x+z}L${x-z} ${y+z}H${x+z}`); g.lineWidth=1.7; g.strokeStyle=ink; g.stroke(d); g.lineWidth=.8; g.strokeStyle="#fff"; g.stroke(d); g.globalAlpha=1; }
  }
  return {kinds:POSES,make,step,draw,set};
})();
