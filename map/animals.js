// สัตว์บนแผนที่: ช้างเป็นภาพวาด 8 ท่า ตัวอื่นขยับข้อต่อเอง สลับอิริยาบถไม่พร้อมกัน (เต้น พัก กินหญ้า หันมอง หาว หลับ)
// พิกัดเท้าอยู่ที่ 0,0 หน่วยเดียวกับกระดาน หันขวาเป็นหลัก · ตำแหน่งบนแผนที่มาจาก scenery.js ชนิดชื่อเดียวกัน
const ANIMALS=(()=>{
  const INK="#1C2B25", LW=.45;
  // ท่า: h หัว[x,y] c จุดดัดคอ[x,y] r เอียงหัว f หันหน้า(1 ขวา -1 ซ้าย) t ปลายงวงเทียบหัว lie หมอบ lid หลับตา m อ้าปาก
  const POSES={
    dino:{stand:{h:[12.5,-24],c:[6.5,-17]},graze:{h:[15.5,-3],c:[13.5,-15],r:.35},look:{h:[1,-23.4],c:[8.5,-19],f:-1},yawn:{h:[11,-24.6],c:[6.5,-17],r:-.45,m:1,lid:1},rest:{h:[12.5,-15.5],c:[8.5,-9],lie:1},sleep:{h:[16.5,-2.2],c:[11.5,-9],lie:1,lid:1}},
    naga:{stand:{h:[8.5,-20],c:[-2.5,-16]},graze:{h:[14,-3.4],c:[6,-17],r:.3},look:{h:[-5,-19.4],c:[5.5,-15],f:-1},yawn:{h:[7.5,-20.6],c:[-2.5,-15],r:-.4,m:1,lid:1},rest:{h:[8.5,-9.6],c:[1,-11]},sleep:{h:[10,-2.6],c:[5.5,-7.6],lid:1}}
  };
  for(const k in POSES) for(const p in POSES[k]) POSES[k][p]={c:[0,0],r:0,f:1,t:[0,0],lie:0,lid:0,m:0,...POSES[k][p]};
  // ชนิดที่ใช้ภาพวาด map/<ชนิด>.webp จาก tools/map_art/sprites.py: w h ขนาดช่อง, x y มุมซ้ายบนเทียบจุดเท้า, tail โคนหาง, zz จุดเริ่ม Zzz, grass กอหญ้า
  // เรียงช่อง: 0 ยืน 1 ยิ้มหลับตา 2 ก้มกิน 3 เคี้ยว 4 หันมอง 5 หาว 6 หมอบ 7 หลับ · แถวล่างเป็นหาง
  const SPRITE={elephant:{w:41.625,h:34.25,x:-16.33,y:-32.24,tail:[-9.7,-7.4],zz:[14.5,-18],grass:17.4}};
  const kinds={...POSES,...SPRITE};
  const rand=(a,b)=>a+Math.random()*(b-a), lerp=(a,b,k)=>a+(b-a)*k;
  const SPAN={stand:[2,4],dance:[5,10],graze:[6,11],look:[3.5,6],yawn:[2.2,2.8],rest:[5,9],sleep:[9,16]};
  // ท่าถัดไปต่อกันตามธรรมชาติ: หาวแล้วหมอบ หมอบแล้วหลับ ตื่นแล้วหันมอง
  const NEXT={dance:"graze graze look yawn stand",stand:"dance dance graze look yawn",graze:"dance dance look stand graze",look:"dance graze graze stand",yawn:"rest rest stand",rest:"sleep sleep look yawn",sleep:"look yawn stand"};
  const make=kind=>{ const act=["dance","graze","look","rest","sleep"][Math.floor(Math.random()*5)], p=SPRITE[kind]?{}:POSES[kind][act==="dance"?"stand":act];
    const a={kind,act,left:rand(1,7),t:rand(0,9),since:3,dance:act==="dance"?1:0,p:JSON.parse(JSON.stringify(p)),blink:rand(1,4)};
    if(SPRITE[kind]) a.cell=a.next=cell(a),a.turn=1; return a; };
  // ช่องภาพที่ตรงกับอิริยาบถตอนนี้
  function cell(a){
    if(a.act==="graze") return Math.sin(a.t*1.3)>.2?3:2;
    if(a.act==="look") return Math.floor(a.since/1.5)%2?0:4;
    if(a.act==="yawn") return a.since>.3&&a.since<2?5:0;
    if(a.act==="rest") return 6; if(a.act==="sleep") return 7;
    return a.act==="dance"&&a.t%6<2?1:0;
  }
  // เปลี่ยนภาพตอนตัวยุบสุดของการเด้งสั้น ๆ จึงไม่เห็นภาพกระโดด
  function stepSprite(a,dt,music){
    const c=cell(a); if(c!==a.next&&a.turn>=1){ a.next=c; a.turn=0; }
    if(a.turn<1){ a.turn=Math.min(1,a.turn+dt/.26); if(a.turn>=.5) a.cell=a.next; }
    a.dance=lerp(a.dance,a.act==="dance"&&music?1:0,1-Math.exp(-dt*4.5));
  }
  function set(a,act){ a.act=act; a.left=rand(...SPAN[act]); a.since=0; }
  function step(a,dt,music){
    a.t+=dt; a.since+=dt; a.left-=dt; a.blink-=dt; if(a.blink<-.14) a.blink=rand(2,5);
    if(a.left<=0){ const o=NEXT[a.act].split(" "); set(a,o[Math.floor(Math.random()*o.length)]); }
    if(SPRITE[a.kind]) return stepSprite(a,dt,music);
    const act=a.act==="dance"?"stand":a.act, q={...POSES[a.kind][act]};
    if(a.act==="look"&&Math.floor(a.since/1.5)%2) q.f=1,q.h=POSES[a.kind].stand.h,q.c=POSES[a.kind].stand.c;      // หันไปแล้วหันกลับ
    if(a.act==="graze"){ const w=a.t*2.1; q.h=[q.h[0]+Math.sin(w*.5)*1.2,q.h[1]-Math.max(0,Math.sin(w*2.6))*.7]; q.m=.35*Math.max(0,Math.sin(w*2.6)); }
    if(a.act==="yawn"){ const y=Math.sin(Math.PI*Math.min(1,a.since/2.2)); q.m=y; q.lid=y>.35?1:0; }
    const slow=a.act==="sleep"||a.act==="rest"||a.act==="graze"?2.6:4.5, k=1-Math.exp(-dt*slow), p=a.p;
    for(const n of ["h","c","t"]) p[n]=[lerp(p[n][0],q[n][0],k),lerp(p[n][1],q[n][1],k)];
    for(const n of ["r","lie"]) p[n]=lerp(p[n],q[n],k);
    const fast=1-Math.exp(-dt*9); for(const n of ["f","lid","m"]) p[n]=lerp(p[n],q[n],fast);
    a.dance=lerp(a.dance,a.act==="dance"&&music?1:0,k);
  }
  // สีกลางคืนผสมกับสีเดียวกับชั้น night ของแผนที่
  const memo={}, tint=(c,n)=>{ if(!n) return c; const k=c+n; if(memo[k]) return memo[k]; const v=[1,3,5].map((i,j)=>Math.round(lerp(parseInt(c.slice(i,i+2),16),[7,19,39][j],n))); return memo[k]=`rgb(${v})`; };
  // ภาพวาดย่อให้พอดีขนาดบนจอครั้งเดียวต่อขนาด และทำให้มืดในโหมดกลางคืน
  const sheets={};
  function load(done){ for(const k in SPRITE){ const im=new Image(); im.onload=()=>{ sheets[k]={im}; done(); }; im.src=`map/${k}.webp`; } }
  function sheet(kind,u,night){
    const s=sheets[kind], d=SPRITE[kind], key=u.toFixed(3)+night; if(!s) return null;
    if(s.key!==key){ s.key=key; s.w=Math.ceil(d.w*u); s.h=Math.ceil(d.h*u); const c=s.cv=document.createElement("canvas"); c.width=s.w*8; c.height=s.h*2;
      const g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(s.im,0,0,c.width,c.height);
      if(night){ g.globalCompositeOperation="source-atop"; g.globalAlpha=night; g.fillStyle="#071327"; g.fillRect(0,0,c.width,c.height); } }
    return s;
  }
  function drawSprite(g,a,night,u){
    const d=SPRITE[a.kind], s=sheet(a.kind,u,night), t=a.t, n=a.blink<0&&a.cell===0?1:a.cell; if(!s) return;
    const low=a.cell>=6, br=Math.sin(t*(a.cell===7?1.5:2.6))*(low?.018:.012), pop=Math.sin(Math.PI*a.turn);
    const lean=a.cell===2?Math.sin(t*4.2)*.03:low?0:Math.sin(t*.9)*.03*(1-a.dance);
    if(a.act==="graze") grass(g,d.grass,night);
    g.save(); g.transform(1+pop*.07,0,-lean,1+br-pop*.12,0,0);
    const put=r=>g.drawImage(s.cv,n*s.w,r*s.h,s.w,s.h,d.x,d.y,d.w,d.h);
    g.save(); g.translate(d.tail[0],d.tail[1]); g.rotate(Math.sin(t*(low?1.1:3.1))*(low?.1:.2)); g.translate(-d.tail[0],-d.tail[1]); put(1); g.restore();
    put(0); g.restore();
    if(a.act==="sleep"&&a.cell===7) snore(g,a,d.zz[0],d.zz[1],tint(INK,night));
  }
  const grass=(g,x,night)=>{ g.lineCap="round"; g.lineWidth=.8; g.strokeStyle=tint("#2E6B47",night); g.stroke(new Path2D(`M${x-2} 0l-1-2.4M${x-.6} 0v-3M${x+.8} 0l1-2.4`)); };
  function snore(g,a,x0,y0,ink){
    if(a.since<1.5) return; g.lineJoin="round"; g.lineCap="round";
    for(let i=0;i<3;i++){ const u=((a.t*.35+i/3)%1), x=x0+u*5+Math.sin(u*7)*.8, y=y0-u*11, z=1+u*1.1; g.globalAlpha=Math.sin(Math.PI*u);
      const d=new Path2D(`M${x-z} ${y-z}H${x+z}L${x-z} ${y+z}H${x+z}`); g.lineWidth=1.7; g.strokeStyle=ink; g.stroke(d); g.lineWidth=.8; g.strokeStyle="#fff"; g.stroke(d); g.globalAlpha=1; }
  }
  // u = พิกเซลต่อหน่วยกระดาน
  function draw(g,a,night,u){
    if(SPRITE[a.kind]) return drawSprite(g,a,night,u);
    const C=c=>tint(c,night), ink=C(INK), p=a.p, t=a.t, calm=a.act==="sleep"?1.5:2.6, br=Math.sin(t*calm)*.25, lid=a.blink<0?1:p.lid;
    g.lineJoin="round"; g.lineCap="round";
    const P=d=>new Path2D(d), tube=(d,w,c)=>[()=>{g.lineWidth=w+LW*2;g.strokeStyle=ink;g.stroke(d);},()=>{g.lineWidth=w;g.strokeStyle=C(c);g.stroke(d);}];
    const shape=(d,c)=>[()=>{g.lineWidth=LW*2;g.strokeStyle=ink;g.stroke(d);},()=>{g.fillStyle=C(c);g.fill(d);}];
    const join=l=>{ for(const i of [0,1]) for(const x of l) x[i](); };        // เส้นขอบทั้งหมดก่อน แล้วทับด้วยสี รอยต่อจึงเนียน
    const leg=(x,top,w,c)=>{ g.lineCap="butt"; for(const [W,s] of [[w+LW*2,ink],[w,C(c)]]){ g.lineWidth=W;g.strokeStyle=s;g.beginPath();g.moveTo(x,Math.min(top,-.6));g.lineTo(x,0);g.stroke(); } g.lineCap="round"; };
    const eye=(x,y)=>{ g.strokeStyle=g.fillStyle=ink; g.beginPath(); if(lid>.5){ g.lineWidth=.55; g.arc(x,y-.3,.95,.25,Math.PI-.25); g.stroke(); } else { g.arc(x,y,.85,0,7); g.fill(); } };
    const thin=d=>{ g.lineWidth=.45; g.strokeStyle=ink; g.stroke(P(d)); };
    const head=(fn)=>{ g.save(); g.translate(p.h[0],p.h[1]); g.scale(Math.abs(p.f)<.18?(p.f<0?-.18:.18):p.f,1); g.rotate(p.r); fn(); g.restore(); };
    if(a.act==="graze"&&a.kind==="dino") grass(g,20.4,night);
    if(a.kind==="dino"){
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
    if(a.act==="sleep") snore(g,a,p.h[0]+3,p.h[1]-5,ink);
  }
  return {kinds,load,make,step,draw,set};
})();
