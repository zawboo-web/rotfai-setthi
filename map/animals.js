// สัตว์บนแผนที่: ภาพวาด 8 ท่าต่อชนิด สลับอิริยาบถไม่พร้อมกัน (เต้น พัก กินหญ้า หันมอง หาว หลับ · นกสลับกระพือกับร่อน · ผีตาโขนเต้น โบกมือ นั่งพัก)
// พิกัดเท้าอยู่ที่ 0,0 หน่วยเดียวกับกระดาน หันขวาเป็นหลัก · ตำแหน่งบนแผนที่มาจาก scenery.js ชนิดชื่อเดียวกัน
const ANIMALS=(()=>{
  // ภาพ map/<ชนิด>.webp จาก tools/map_art/sprites.py: w h ขนาดช่อง, x y มุมซ้ายบนเทียบจุดเท้า, tail โคนหาง, wag ระยะแกว่งหาง, zz จุดเริ่ม Zzz, grass กอหญ้า, fly บินได้ (0,0 คือกลางตัว), show นักเต้น · ไม่มี tail คือไม่มีแถวหาง
  // เรียงช่อง: 0 ยืน 1 ยิ้มหลับตา 2 ก้ม 3 เคี้ยวหรือยิ้ม 4 หันมอง 5 หาว 6 หมอบ 7 หลับ · แถวล่างเป็นหาง · นก: 0-3 กระพือหนึ่งรอบ 4 ร่อน 5 หลับตา 6 เชิดขึ้น 7 โผลง · ผีตาโขน: 1 2 เต้นเอียงซ้ายขวา 3 กระโดด 5 โบกมือ 6 นั่ง 7 นั่งหลับ
  const SPRITE={elephant:{w:41.625,h:34.25,x:-16.33,y:-32.24,tail:[-9.7,-7.4],wag:.2,zz:[14.5,-18],grass:17.4},
    dino:{w:36.75,h:33,x:-14.82,y:-31.61,tail:[-8.8,-6],wag:.06,zz:[16,-13],grass:20},
    naga:{w:29.5,h:33,x:-11.27,y:-32.38,tail:[-7.7,-11.4],wag:.1,zz:[11.5,-17]},
    bird:{w:23.75,h:25.75,x:-12.14,y:-11.43,fly:1},
    mask:{w:23.75,h:30.875,x:-11.07,y:-30.27,show:1,zz:[12,-20]}};
  const rand=(a,b)=>a+Math.random()*(b-a);
  const SPAN={stand:[2,4],dance:[5,10],graze:[6,11],look:[3.5,6],yawn:[2.2,2.8],rest:[5,9],sleep:[9,16],flap:[3,6],glide:[2.5,4.5],wave:[2.5,4]};
  // ท่าถัดไปต่อกันตามธรรมชาติ: หาวแล้วหมอบ หมอบแล้วหลับ ตื่นแล้วหันมอง
  const NEXT={dance:"graze graze look yawn stand",stand:"dance dance graze look yawn",graze:"dance dance look stand graze",look:"dance graze graze stand",yawn:"rest rest stand",rest:"sleep sleep look yawn",sleep:"look yawn stand",flap:"glide",glide:"flap"};
  const SHOW={dance:"wave look stand rest",stand:"dance dance wave",wave:"dance dance look",look:"dance dance wave",rest:"sleep dance look",sleep:"look stand"};
  const make=kind=>{ const o=SPRITE[kind].fly?["flap","glide"]:SPRITE[kind].show?["dance","dance","wave","rest"]:["dance","graze","look","rest","sleep"], act=o[Math.floor(Math.random()*o.length)], a={kind,act,left:rand(1,7),t:rand(0,9),since:3,dance:act==="dance"?1:0,blink:rand(1,4),turn:1,beat:0,flap:0,x:0,y:0}; a.cell=a.next=cell(a); a.face=Math.cos(a.t*.4)<0?-1:1; return a; };
  // ช่องภาพที่ตรงกับอิริยาบถตอนนี้
  function cell(a){
    if(a.act==="flap") return Math.floor(a.flap)%4;
    if(a.act==="glide") return a.since<.5?6:a.since>1.5?7:a.blink<0?5:4;
    if(a.act==="wave") return Math.floor(a.t*2.5)%2?5:0;
    if(a.act==="dance"&&SPRITE[a.kind].show) return [1,2,1,3][Math.floor(a.beat)%4];
    if(a.act==="graze") return Math.sin(a.t*1.3)>.2?3:2;
    if(a.act==="look") return Math.floor(a.since/1.5)%2?0:4;
    if(a.act==="yawn") return a.since>.3&&a.since<2?5:0;
    if(a.act==="rest") return 6; if(a.act==="sleep") return 7;
    return a.act==="dance"&&a.t%6<2?1:0;
  }
  function set(a,act){ a.act=act; a.left=rand(...SPAN[act]); a.since=0; }
  // b = จังหวะเพลง (null ตอนไม่มีเพลง)
  function step(a,dt,b){
    a.t+=dt; a.since+=dt; a.left-=dt; a.blink-=dt; if(a.blink<-.14) a.blink=rand(2,5);
    if(a.left<=0){ const o=(SPRITE[a.kind].show?SHOW:NEXT)[a.act].split(" "); set(a,o[Math.floor(Math.random()*o.length)]); }
    a.beat=b===null?a.beat+dt*1.8:b+4; if(b===null) a.beat%=4;
    if(SPRITE[a.kind].fly){      // กระพือหนึ่งรอบต่อจังหวะและไต่ขึ้น แล้วร่อนลง บินวนไปกลับและหันหน้าตามทาง
      a.flap=b===null?a.flap+dt*8:(b-Math.floor(b))*4; const w=a.t*.4;
      a.x=Math.sin(w)*14; a.y+=((a.act==="flap"?-5:3)-a.y)*(1-Math.exp(-dt*.8)); a.face+=((Math.cos(w)<0?-1:1)-a.face)*(1-Math.exp(-dt*7));
      a.cell=cell(a); return;
    }
    // เปลี่ยนภาพตอนตัวยุบสุดของการเด้งสั้น ๆ จึงไม่เห็นภาพกระโดด
    const c=cell(a); if(a.act==="dance"&&SPRITE[a.kind].show){      // เปลี่ยนท่าตรงจังหวะพอดี ท่ากระโดดลอยขึ้นหนึ่งจังหวะ
      a.cell=a.next=c; a.turn=1; a.y=c===3?-5*Math.sin(Math.PI*(a.beat%1)):0;
    } else { a.y=0; if(c!==a.next&&a.turn>=1){ a.next=c; a.turn=0; } }
    if(a.turn<1){ a.turn=Math.min(1,a.turn+dt/.26); if(a.turn>=.5) a.cell=a.next; }
    a.dance+=((a.act==="dance"&&b!==null?1:0)-a.dance)*(1-Math.exp(-dt*4.5));
  }
  // สีกลางคืนผสมกับสีเดียวกับชั้น night ของแผนที่
  const tint=(c,n)=>`rgb(${[1,3,5].map((i,j)=>Math.round(parseInt(c.slice(i,i+2),16)*(1-n)+[7,19,39][j]*n))})`;
  // ภาพวาดย่อให้พอดีขนาดบนจอครั้งเดียวต่อขนาด และทำให้มืดในโหมดกลางคืน
  const sheets={};
  function load(done){ for(const k in SPRITE){ const im=new Image(); im.onload=()=>{ sheets[k]={im}; done(); }; im.src=`map/${k}.webp`; } }
  function sheet(kind,u,night){
    const s=sheets[kind], d=SPRITE[kind], key=u.toFixed(3)+night; if(!s) return null;
    if(s.key!==key){ s.key=key; s.w=Math.ceil(d.w*u); s.h=Math.ceil(d.h*u); const c=s.cv=document.createElement("canvas"); c.width=s.w*8; c.height=s.h*(d.tail?2:1);
      const g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(s.im,0,0,c.width,c.height);
      if(night){ g.globalCompositeOperation="source-atop"; g.globalAlpha=night; g.fillStyle="#071327"; g.fillRect(0,0,c.width,c.height); } }
    return s;
  }
  // u = พิกเซลต่อหน่วยกระดาน
  function draw(g,a,night,u){
    const d=SPRITE[a.kind], s=sheet(a.kind,u,night), t=a.t, n=a.blink<0&&a.cell===0&&d.tail?1:a.cell; if(!s) return;
    const put=r=>g.drawImage(s.cv,n*s.w,r*s.h,s.w,s.h,d.x,d.y,d.w,d.h);
    if(d.fly){ g.translate(a.x,a.y); g.scale(Math.abs(a.face)<.35?.35*(a.face<0?-1:1):a.face,1); put(0); return; }
    const low=a.cell>=6, br=Math.sin(t*(a.cell===7?1.5:2.6))*(low?.018:.012), pop=Math.sin(Math.PI*a.turn);
    const lean=d.show?0:a.cell===2?Math.sin(t*4.2)*.03:low?0:Math.sin(t*.9)*.03*(1-a.dance);
    if(a.act==="graze"&&d.grass) grass(g,d.grass,night);
    g.save(); g.transform(1+pop*.07,0,-lean,1+br-pop*.12,0,d.show?a.y:0);
    if(d.tail){ g.save(); g.translate(d.tail[0],d.tail[1]); g.rotate(Math.sin(t*(low?1.1:3.1))*d.wag*(low?.5:1)); g.translate(-d.tail[0],-d.tail[1]); put(1); g.restore(); }
    put(0); g.restore();
    if(a.act==="sleep"&&a.cell===7) snore(g,a,d.zz[0],d.zz[1],tint("#1C2B25",night));
  }
  const grass=(g,x,night)=>{ g.lineCap="round"; g.lineWidth=.8; g.strokeStyle=tint("#2E6B47",night); g.stroke(new Path2D(`M${x-2} 0l-1-2.4M${x-.6} 0v-3M${x+.8} 0l1-2.4`)); };
  function snore(g,a,x0,y0,ink){
    if(a.since<1.5) return; g.lineJoin="round"; g.lineCap="round";
    for(let i=0;i<3;i++){ const u=((a.t*.35+i/3)%1), x=x0+u*5+Math.sin(u*7)*.8, y=y0-u*11, z=1+u*1.1; g.globalAlpha=Math.sin(Math.PI*u);
      const d=new Path2D(`M${x-z} ${y-z}H${x+z}L${x-z} ${y+z}H${x+z}`); g.lineWidth=1.7; g.strokeStyle=ink; g.stroke(d); g.lineWidth=.8; g.strokeStyle="#fff"; g.stroke(d); g.globalAlpha=1; }
  }
  return {kinds:SPRITE,load,make,step,draw,set};
})();
