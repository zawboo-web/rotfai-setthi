// ปั้นฉากแผนที่ 3 มิติจากข้อมูลจริงใน index.html (NODES, EDGES, GEO, LAND) แล้วเรนเดอร์เป็นภาพพื้นหลัง
// กล้องตั้งฉากเอียงลง: พื้นราบตรงกับพิกัดกระดานเป๊ะ ส่วนของที่มีความสูงจะตั้งขึ้นไปทางเหนือ
import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
const TH=41*Math.PI/180, SIN=Math.sin(TH), COS=Math.cos(TH);
const [VX,VY,VW,VH]=VB, X0=VX-30, Y0=VY-30, GWd=VW+60, GHt=VH+90;   // เผื่อขอบ ของสูงจากล่างจอจะได้ไม่ขาด
const rnd=srng(2026), R=(a,b)=>a+(b-a)*rnd(), clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t;
// ---------- noise ----------
const perm=new Uint8Array(512); {const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)perm[i]=p[i&255];}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),h=(a,b)=>perm[perm[a&255]+(b&255)]/255;return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v);};
const fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let k=0;k<o;k++){s+=a*vn(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7;}return s/t;};
const ridge=(x,y,o=5)=>{let s=0,a=.5,t=0,w=1;for(let k=0;k<o;k++){let n=1-Math.abs(2*vn(x,y)-1);n*=n*w;w=clamp(n*1.8);s+=a*n;t+=a;a*=.5;x=x*2.1+5.3;y=y*2.1+11.9;}return s/t;};
// ---------- หน้ากากและระยะห่าง (1 หน่วย = 1 พิกเซล) ----------
const mask=draw=>{const c=document.createElement("canvas");c.width=GWd;c.height=GHt;const g=c.getContext("2d",{willReadFrequently:true});g.translate(-X0,-Y0);g.lineCap=g.lineJoin="round";g.fillStyle=g.strokeStyle="#fff";draw(g);const d=g.getImageData(0,0,GWd,GHt).data,o=new Uint8Array(GWd*GHt);for(let i=0;i<o.length;i++)o[i]=d[i*4+3]>127?1:0;return o;};
// ระยะจากทุกจุดไปยังจุดที่หน้ากากเป็น v (chamfer)
const dist=(m,v)=>{const W=GWd,H=GHt,d=new Float32Array(W*H);for(let i=0;i<d.length;i++)d[i]=m[i]===v?0:1e4;const D=1.414;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let b=d[i];if(x)b=Math.min(b,d[i-1]+1);if(y){b=Math.min(b,d[i-W]+1);if(x)b=Math.min(b,d[i-W-1]+D);if(x<W-1)b=Math.min(b,d[i-W+1]+D);}d[i]=b;}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let b=d[i];if(x<W-1)b=Math.min(b,d[i+1]+1);if(y<H-1){b=Math.min(b,d[i+W]+1);if(x<W-1)b=Math.min(b,d[i+W+1]+D);if(x)b=Math.min(b,d[i+W-1]+D);}d[i]=b;}return d;};
const S2=(f,x,y)=>{x=clamp(x-X0,0,GWd-1.01);y=clamp(y-Y0,0,GHt-1.01);const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=j*GWd+i;return mix(mix(f[k],f[k+1],u),mix(f[k+GWd],f[k+GWd+1],u),v);};
const P=d=>new Path2D(d), isl=[...ISLANDS].filter(k=>NODES[k]).map(k=>NODES[k]);
const thaiM=mask(g=>{g.fill(P(GEO.thai));for(const n of isl){g.beginPath();g.ellipse(n.x,n.y,15,12.5,0,0,7);g.fill();}});
const landM=mask(g=>{g.fill(P(GEO.thai));g.fill(P(LAND.nb));g.lineWidth=3;g.stroke(P(LAND.nb));for(const n of isl){g.beginPath();g.ellipse(n.x,n.y,15,12.5,0,0,7);g.fill();}});
const dSea=dist(landM,0), dLand=dist(landM,1), dOut=dist(thaiM,0), dThai=dist(thaiM,1);
const riv=mask(g=>{g.lineWidth=1.6;g.stroke(P(LAND.small));g.lineWidth=3.2;g.stroke(P(LAND.big));}), dRiv=dist(riv,1);
const curves=edgeCurves();
const dWay=dist(mask(g=>{g.lineWidth=5;for(const c of curves)if(c.k!=="sea")g.stroke(P(curveD(c.p)));for(const n of Object.values(NODES)){g.beginPath();g.arc(n.x,n.y,n.t==="st"||n.t==="jn"?8:4.5,0,7);g.fill();}}),1);
const dLbl=dist(mask(g=>{for(const [id,n] of Object.entries(NODES))if(n.t==="st"||n.t==="jn"){const b=labelBox(id);g.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);}for(const [x,y] of Object.values(GEO.labels))g.fillRect(x-42,y-10,84,13);g.fillRect(NODES.f2.x,NODES.f2.y-4,58,8);}),1);
const KEYS=["c","n","ne","e","w","s"], regM=KEYS.map((k,i)=>i?mask(g=>g.fill(P(wobble(GEO.regions[k])))):null);
const regAt=(x,y)=>{const i=Math.round(clamp(y-Y0,0,GHt-1))*GWd+Math.round(clamp(x-X0,0,GWd-1));for(const k of [5,4,3,2,1])if(regM[k][i])return KEYS[k];return "c";};
// น้ำหนักภาคแบบเบลอขอบ
const regW=regM.map(m=>{if(!m)return null;const a=dist(m,1),b=dist(m,0),o=new Float32Array(a.length);for(let i=0;i<o.length;i++)o[i]=smooth(-12,12,b[i]-a[i]);return o;});
const regW2=(x,y)=>{const w={};let rest=1;for(const k of [5,4,3,2,1]){const v=S2(regW[k],x,y)*rest;w[KEYS[k]]=v;rest-=v;}w.c=rest;return w;};
// ---------- ที่ว่างสำหรับของชิ้นใหญ่ ----------
const taken=[], clearAt=(x,y)=>Math.min(S2(dWay,x,y),S2(dLbl,x,y),S2(dRiv,x,y)+1);
const roomy=(x,y,r,h,need=0)=>{   // r ฐานบนจอ, h สูงบนจอ
  for(const [px,py] of [[x,y],[x-r,y],[x+r,y],[x,y+r*.5],[x,y-r*.7]]) if(S2(dOut,px,py)<2+need||clearAt(px,py)<2) return false;
  for(let t=.3;t<=1;t+=.23) for(const s of [-.4,.4]) if(Math.min(S2(dWay,x+s*r,y-h*t),S2(dLbl,x+s*r,y-h*t))<1.5) return false;
  return !taken.some(q=>Math.hypot(q[0]-x,(q[1]-y)*1.25)<q[2]+r+1.5);
};
const LMK_AT={CMI:"goldhill",CRI:"white",BKK:"arun",AYT:"ruin",LOP:"khmer",SKT:"lotus",LPG:"bowl",NAN:"whitechedi",LOE:"mask",NKI:"naga",KKN:"dino",NPM:"tallchedi",UBN:"candle",SRN:"elephant",BRM:"khmer",PKC:"turbine",KRT:"ruin",NPT:"bigchedi",KRI:"bridge",CTI:"durian",PTY:"beach",HHN:"beach",NST:"whitechedi",KBI:"buddha"};
const lmk=[];
for(const [id,k] of Object.entries(LMK_AT)){const n=NODES[id];let done=false;for(const s of [1.3,1.1,.9,.72]){for(let d=17;d<=60&&!done;d+=2.5)for(let a=0;a<28&&!done;a++){const x=n.x+d*Math.cos(a*Math.PI/14),y=n.y+d*Math.sin(a*Math.PI/14)+6*s;if(roomy(x,y,10*s,17*s)){lmk.push({k,x,y,s});taken.push([x,y,10*s]);done=true;}}if(done)break;}if(!done)console.log("no room",id);}
const peaks=[];
const addPeaks=(n,reg,r0,r1,h0,h1,gap)=>{let c=0;for(let i=0;i<9000&&c<n;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH,r=R(r0,r1);if(!reg.includes(regAt(x,y))||!roomy(x,y,r*.8,r*.95,2)||S2(dRiv,x,y)<r*.75+3)continue;if(peaks.some(p=>Math.hypot(p.x-x,p.y-y)<(p.r+r)*gap))continue;peaks.push({x,y,r,h:r*R(h0,h1),a:rnd()*6.28,e:R(1,1.5),sd:rnd()*99});taken.push([x,y,r*.75]);c++;}};
addPeaks(4,["n"],32,40,1.05,1.3,1.6);addPeaks(7,["n","w"],22,29,1.0,1.3,1.1);addPeaks(20,["n","w"],12,20,.9,1.25,.8);addPeaks(5,["ne"],14,20,.7,.95,1);addPeaks(5,["e"],15,24,.8,1.1,.9);addPeaks(9,["s"],14,26,.85,1.25,.8);
// ---------- ความสูง ----------
const BASE=4;
const isRock=(x,y)=>{let m=0;for(const p of peaks){const dx=x-p.x,dy=(y-p.y)/SIN,ca=Math.cos(p.a),sa=Math.sin(p.a),u=(dx*ca+dy*sa)/p.e,v=-dx*sa+dy*ca,d=Math.hypot(u,v)/p.r;if(d<1.25)m=Math.max(m,1-d);}return m;};
const heightAt=(x,y)=>{
  const ds=S2(dSea,x,y); if(ds<.8) return -3*smooth(0,14,S2(dLand,x,y))-.6;
  const inT=S2(dOut,x,y), th=smooth(0,3,inT), shore=smooth(0,9,ds);
  const cl=smooth(3,17,Math.min(S2(dWay,x,y),S2(dLbl,x,y)+5)), rv=smooth(-.2,6,S2(dRiv,x,y)), w=regW2(x,y);
  const amp=th?w.n*19+w.w*19+w.s*15+w.e*13+w.c*8+w.ne*11:6;
  const zz=y/SIN, n=fbm(x/46,zz/46,4), n2=ridge(x/34+9,zz/34,5);
  let h=.8+(BASE-.8)*shore*(th?1:.55);
  h+=((n*.55+n2*.6)*amp*(.12+.88*cl)-amp*.1)*shore*rv*(inT>0?smooth(0,10,inT):1);
  for(const p of peaks){const dx=x-p.x,dy=zz-p.y/SIN,ca=Math.cos(p.a),sa=Math.sin(p.a),u=(dx*ca+dy*sa)/p.e,v=-dx*sa+dy*ca,d=Math.hypot(u,v)/p.r;
    if(d<1.3){const f=Math.pow(clamp(1-d/1.18),1.35),rg=ridge(u/p.r*1.9+p.sd,v/p.r*1.9+p.sd*.7,5);h+=p.h*f*(.28+1.25*rg)*smooth(2,9,S2(dWay,x,y))*rv;}}
  if(rv<1) h=mix(Math.min(h,1.2),h,rv);
  return Math.max(h,.7);
};
const STEP=1, NX=Math.floor((GWd-2)/STEP), NY=Math.floor((GHt-2)/STEP);
const hgt=new Float32Array((NX+1)*(NY+1));
for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)hgt[j*(NX+1)+i]=heightAt(X0+i*STEP,Y0+j*STEP);
const H=(x,y)=>{const u=clamp((x-X0)/STEP,0,NX-.01),v=clamp((y-Y0)/STEP,0,NY-.01),i=Math.floor(u),j=Math.floor(v),k=j*(NX+1)+i;return mix(mix(hgt[k],hgt[k+1],u-i),mix(hgt[k+NX+1],hgt[k+NX+2],u-i),v-j);};
// เบลอความสูงไว้หาร่องเขา (เงาในร่อง)
const blur=(()=>{let a=hgt.slice();const r=6,W=NX+1;for(const [st,n,len,ln] of [[1,NX+1,NY+1,W],[W,NY+1,NX+1,1]]){const o=new Float32Array(a.length);for(let l=0;l<len;l++){let s=0;const b=l*ln;for(let k=-r;k<=r;k++)s+=a[b+clamp(k,0,n-1)*st];for(let k=0;k<n;k++){o[b+k*st]=s/(2*r+1);s+=a[b+clamp(k+r+1,0,n-1)*st]-a[b+clamp(k-r,0,n-1)*st];}}a=o;}return a;})();
// ---------- สีพื้น ----------
const C=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];}, cm=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const G={n:[C("#8cc152"),C("#b9dc78")],w:[C("#9db554"),C("#c6d272")],c:[C("#a3c450"),C("#cbd96e")],ne:[C("#cfc25a"),C("#efdc86")],e:[C("#74c48c"),C("#a8e0a6")],s:[C("#66ba68"),C("#9ad782")]};
const SAND=C("#dfa866"),SAND2=C("#f0cf92"),WET=C("#c58f55"),ROCK=C("#8d7b6c"),ROCK2=C("#b9a692"),SNOW=C("#f4f6f8"),NB=C("#b4bd90"),NB2=C("#d3d2aa"),DIRT=C("#c98f52");
const paddies=[];   // แปลงนา
for(let i=0;i<9000&&paddies.length<78;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH,g=regAt(x,y);if(!["c","ne","e"].includes(g)&&rnd()>.12)continue;const w=R(8,14),h=R(6,10);if(!roomy(x,y,w,2,3))continue;taken.push([x,y,w]);paddies.push({x,y,w,h,a:R(-.5,.5),n:2+Math.floor(rnd()*2),m:2+Math.floor(rnd()*3),t:rnd()});}
const pos=new Float32Array((NX+1)*(NY+1)*3),col=new Float32Array(pos.length);
for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const k=j*(NX+1)+i,x=X0+i*STEP,y=Y0+j*STEP,h=hgt[k],z=y/SIN;pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;
  const ds=S2(dSea,x,y),inT=S2(dOut,x,y),l=hgt[k-(i?1:0)],r=hgt[k+(i<NX?1:0)],u=hgt[k-(j?NX+1:0)],d=hgt[k+(j<NY?NX+1:0)],sl=Math.hypot(r-l,(d-u)*SIN)/(2*STEP);
  const n1=fbm(x/26+40,z/26,4),n2=fbm(x/6,z/6+70,3),st=vn(x/1.6+z/7,z/1.6);let c;
  if(ds<.8) c=SAND2;
  else{
    {const w=regW2(x,y);let a=[0,0,0],b=[0,0,0];for(const q of KEYS)for(let t=0;t<3;t++){a[t]+=G[q][0][t]*w[q];b[t]+=G[q][1][t]*w[q];}c=cm(a,b,smooth(.3,.7,n1*.7+n2*.3));
      const pat=smooth(.66,.7,fbm(x/34+200,z/34,3)+(w.ne*.05)-(w.n+w.w)*.03);c=cm(c,cm(SAND,SAND2,n2),pat*.8);
      const rm=isRock(x,y);if(rm>0){const hi=h/40,rk=smooth(.3,.75,sl)*smooth(.02,.28,rm)+smooth(.3,.6,rm)*.8;c=cm(c,cm(ROCK,ROCK2,clamp(n2*1.1+st*.25)),clamp(rk));
        const reg=w.n+w.w;c=cm(c,SNOW,smooth(25,34,h+n2*9-sl*2)*clamp(reg*1.3));}
      c=cm(cm(NB,NB2,n1),c,smooth(.2,1.8,inT));}
    c=cm(c,cm(SAND,SAND2,n2),1-smooth(2.5,6+n2*4,ds)); c=cm(c,WET,(1-smooth(.8,2.4,ds))*.5);
    const rv=S2(dRiv,x,y);c=cm(c,cm(SAND,SAND2,n2),(1-smooth(.8,1.8+n2*1.6,rv))*.7);
  }
  if(inT>1)for(const p of paddies){const dx=x-p.x,dy=(y-p.y);if(Math.abs(dx)>18||Math.abs(dy)>14)continue;const ca=Math.cos(p.a),sa=Math.sin(p.a),u=(dx*ca+dy*sa)/p.w,v=(-dx*sa+dy*ca)/p.h;if(Math.abs(u)<1&&Math.abs(v)<1){const fu=((u+1)/2*p.m)%1,fv=((v+1)/2*p.n)%1,e=Math.min(fu,1-fu)*p.w*2/p.m,f=Math.min(fv,1-fv)*p.h*2/p.n,cell=(Math.floor((u+1)/2*p.m)*7+Math.floor((v+1)/2*p.n)*13+Math.floor(p.t*10))%4;
      c=Math.min(e,f)<.7?C("#8a7a3c"):[C("#9fd05a"),C("#c9dc62"),C("#7fbf5a"),C("#e6cd62")][cell];c=cm(c,[c[0]*.82,c[1]*.82,c[2]*.7],(Math.floor((dx*sa+dy*ca)*1.1)&1)?.45:0);}}
  const ao=clamp(1+(h-blur[k])*.06,.55,1.22),v=ao*(.93+st*.1);for(let t=0;t<3;t++)col[k*3+t]=clamp(c[t]*v);
}
const idx=new Uint32Array(NX*NY*6);{let q=0;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d;}}
const scene=new THREE.Scene();
const tg=new THREE.BufferGeometry();tg.setAttribute("position",new THREE.BufferAttribute(pos,3));tg.setAttribute("color",new THREE.BufferAttribute(col,3));tg.setIndex(new THREE.BufferAttribute(idx,1));tg.computeVertexNormals();
const lam=o=>new THREE.MeshLambertMaterial(o), terrain=new THREE.Mesh(tg,lam({vertexColors:true}));terrain.receiveShadow=terrain.castShadow=true;scene.add(terrain);
// ---------- น้ำ ----------
{const W=GWd,HH=GHt,c=document.createElement("canvas");c.width=W*2;c.height=HH*2;const g=c.getContext("2d"),im=g.createImageData(W*2,HH*2);
 const deep=[58,140,205],mid=[86,172,226],shal=[136,214,232],foam=[232,248,250];
 for(let y=0;y<HH*2;y++)for(let x=0;x<W*2;x++){const X=X0+x/2,Y=Y0+y/2,d=S2(dLand,X,Y),i=(y*W*2+x)*4,n=fbm(X/40,Y/30,3),r=vn(X/4.5+Y/20,Y/1.5);let q=cm(cm(shal,mid,smooth(3,20,d+n*9)),deep,smooth(20,95,d+n*36));
  q=cm(q,foam,(1-smooth(.6,1.9,Math.abs(d-1.6-n*1.6)))*.55); q=cm(q,foam,(1-smooth(.3,.9,Math.abs(d-6-n*5)))*.14);
  if(r>.9&&d>10) q=cm(q,[190,226,244],.32); if(S2(dRiv,X,Y)<3.4&&S2(dSea,X,Y)>1) q=cm([92,178,226],[150,214,240],smooth(.7,.95,vn(X/1.5+Y/6,Y/1.1))*.6);
  im.data[i]=q[0];im.data[i+1]=q[1];im.data[i+2]=q[2];im.data[i+3]=255;}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(W,HH/SIN),lam({map:t}));m.rotation.x=-Math.PI/2;m.position.set(X0+W/2,1.35,(Y0+HH/2)/SIN);m.receiveShadow=true;scene.add(m);}
// ใต้แม่น้ำให้พื้นต่ำกว่าผิวน้ำ
{const p=tg.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getZ(k)*SIN;if(S2(dRiv,x,y)<1&&S2(dSea,x,y)>1)p.setY(k,.6);}p.needsUpdate=true;tg.computeVertexNormals();}
// ---------- รูปทรงพื้นฐาน ----------
const paint=(g,c,jit=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute("uv");const n=g.attributes.position.count,a=new Float32Array(n*3),b=C(c);for(let i=0;i<n;i+=3){const v=1+(rnd()-.5)*jit;for(let k=0;k<9;k++)a[i*3+k]=clamp(b[k%3]*v);}g.setAttribute("color",new THREE.BufferAttribute(a,3));return g;};
const flat=g=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g;};
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)));return g;};
const box=(w,h,d,c)=>paint(new THREE.BoxGeometry(w,h,d),c), cyl=(a,b,h,c,n=10)=>paint(new THREE.CylinderGeometry(a,b,h,n),c), sph=(r,c,d=12)=>paint(new THREE.SphereGeometry(r,d,Math.ceil(d*.7)),c), cone=(r,h,c,n=8)=>paint(new THREE.ConeGeometry(r,h,n),c);
const lathe=(pts,c,n=18)=>paint(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n),c), tube=(pts,r,c,n=30)=>paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,8),c);
const lumpy=(r,c,det=2,amp=.18)=>{const g=new THREE.IcosahedronGeometry(r,det),p=g.attributes.position,s=rnd()*50;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+amp*(2*vn(x/r*2.2+s+20,(y+z)/r*2.2+20)-1)*2;p.setXYZ(i,x*f,y*f,z*f);}return paint(flat(g),c,.22);};
const join=a=>mergeGeometries(a.map(g=>{if(g.index)g=g.toNonIndexed();if(g.attributes.uv)g.deleteAttribute("uv");return g;}));
const vmat=lam({vertexColors:true,side:THREE.DoubleSide});
// ---------- ต้นไม้ ----------
const pineG=(c,n=4)=>{const a=[at(cyl(.32,.45,2.4,"#6b4528",6),0,1,0)];for(let i=0;i<n;i++){const t=i/n,r=2.9*(1-t*.78),h=3.6*(1-t*.3),g=new THREE.ConeGeometry(r,h,11,1),p=g.attributes.position;for(let k=0;k<p.count;k++)if(p.getY(k)<0){const f=1+(k%2?-.2:.12);p.setXYZ(k,p.getX(k)*f,p.getY(k)-(k%2?0:.35),p.getZ(k)*f);}a.push(at(paint(flat(g),c,.3),0,3.1+i*1.95,0,0,i*1.1));}return join(a);};
const roundG=c=>join([at(cyl(.4,.6,3,"#7a5230",6),0,1.3,0),at(lumpy(2.6,c),0,5,0),at(lumpy(1.8,c),1.7,4.2,.8),at(lumpy(1.7,c),-1.6,4.1,.9),at(lumpy(1.7,c),.2,6.7,-.2)]);
const palmG=()=>{const a=[tube([[0,0,0],[.3,2.6,0],[.9,5,0],[1.9,7.4,0]],.32,"#a5794a",8)];for(let i=0;i<9;i++){const t=i/9*6.28,l=3.6+(i%2)*.5,g=new THREE.PlaneGeometry(l,1.15,5,1),p=g.attributes.position;for(let k=0;k<p.count;k++){const u=(p.getX(k)+l/2)/l;p.setXYZ(k,u*l,Math.sin(u*2.4)*1.1-u*u*2.6-Math.abs(p.getY(k))*.4,p.getY(k)*(1-u*.75));}a.push(at(paint(flat(g),i%2?"#4ba552":"#3a9148",.2),1.9,7.4,0,0,t));}a.push(at(sph(.42,"#8a5a2e",6),1.6,7,.3),at(sph(.42,"#8a5a2e",6),2.2,7,-.3));return join(a);};
const bushG=c=>join([at(lumpy(1.5,c,1),0,.9,0),at(lumpy(1.1,c,1),1.3,.7,.4)]);
const KIND={p1:pineG("#287a58"),p2:pineG("#389078"),p3:pineG("#5c9c52",3),r1:roundG("#3f8d3c"),r2:roundG("#5da544"),r3:roundG("#2f7f62"),y1:roundG("#e3b43c"),o1:roundG("#cf7a2c"),pa:palmG(),b1:bushG("#5a9d43"),b2:bushG("#3e8a4c")}, inst={}; for(const k in KIND)inst[k]=[];
const grid=new Map(), near=(x,y,r)=>{const a=Math.floor(x/8),b=Math.floor(y/8);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get((a+i)*4096+b+j)||[])if(Math.hypot(q[0]-x,(q[1]-y)/SIN)<r+q[2])return true;return false;};
const plant=(k,x,y,s,r)=>{const key=Math.floor(x/8)*4096+Math.floor(y/8);(grid.get(key)||grid.set(key,[]).get(key)).push([x,y,r]);inst[k].push([x,y,s,rnd()*6.28]);};
const treeOK=(x,y,h)=>{if(S2(dOut,x,y)<4.5||S2(dSea,x,y)<5||S2(dRiv,x,y)<3)return false;if(S2(dWay,x,y)<3.2||S2(dLbl,x,y)<1.5)return false;if(S2(dWay,x,y-h)<1.2||S2(dLbl,x,y-h)<.5)return false;if(taken.some(q=>{const f=q[2]*.95;return Math.abs(q[0]-x)<f+2&&y>q[1]-f&&y<q[1]+f+2;}))return false;return true;};
for(let i=0;i<120000;i++){const x=VX+rnd()*VW,y=VY+rnd()*(VH+20),g=regAt(x,y),f=fbm(x/38+7,y/SIN/38+3,3),dens={n:.515,w:.51,s:.5,e:.52,c:.57,ne:.585}[g];const wood=f>dens,s=R(.8,1.25)*(wood?1:.95);
  if(!wood&&rnd()>.028)continue;const pal=rnd(),kind=g==="n"||g==="w"?(pal<.36?"p1":pal<.6?"p2":pal<.7?"p3":pal<.8?"r1":pal<.88?"r3":pal<.99?"y1":"o1"):g==="s"?(pal<.42?"pa":pal<.62?"r1":pal<.8?"r3":pal<.95?"r2":"y1"):g==="e"?(pal<.3?"pa":pal<.6?"r2":pal<.82?"r1":pal<.92?"r3":"y1"):g==="ne"?(pal<.4?"r2":pal<.7?"r1":pal<.82?"y1":pal<.83?"o1":pal<.92?"pa":"p3"):(pal<.4?"r2":pal<.62?"r1":pal<.8?"pa":pal<.93?"y1":"p3");
  if(!treeOK(x,y,7*s)||near(x,y,1.3*s))continue;if(H(x,y)>26)continue;plant(kind,x,y,s,1.3*s);}
for(let i=0;i<9000;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH;if(rnd()>.35||!treeOK(x,y,2)||near(x,y,1))continue;plant(rnd()<.5?"b1":"b2",x,y,R(.5,.9),.9);}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);let trees=0;
const addInst=(g,list,mat=vmat,tint=.16)=>{if(!list.length)return;const m=new THREE.InstancedMesh(g,mat,list.length);list.forEach(([x,y,s,a,h],i)=>{M4.compose(new THREE.Vector3(x,h??H(x,y)-.2,y/SIN),Q.setFromAxisAngle(UP,a),new THREE.Vector3(s,s*R(.9,1.15),s));m.setMatrixAt(i,M4);const v=1+(rnd()-.5)*tint*2;m.setColorAt(i,new THREE.Color(v,v,v*R(.92,1.05)));});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);trees+=list.length;};
for(const k in KIND)addInst(KIND[k],inst[k]);
// ---------- หมู่บ้าน เรือ เขาหินปูนในทะเล ----------
const roofG=(w,h,d,c)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(0,h);s.lineTo(w/2,0);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});return at(paint(flat(g),c,.12),0,0,-d/2);};
const hut=(c,w)=>join([at(box(4,2.4,3.2,w),0,2,0),at(box(.35,1,.35,"#6b4524"),-1.6,.4,1.2),at(box(.35,1,.35,"#6b4524"),1.6,.4,1.2),at(roofG(5.4,2.4,4.4,c),0,3.1,0),at(box(1,1.5,.2,"#6b4524"),0,1.7,1.65)]);
const huts=[[],[],[]];
for(let i=0,v=0;i<6000&&v<34;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH;if(!treeOK(x,y,8)||near(x,y,7)||H(x,y)>13)continue;v++;const n=2+Math.floor(rnd()*3);for(let k=0;k<n;k++){const a=k/n*6.28+rnd(),hx=x+Math.cos(a)*4.2,hy=y+Math.sin(a)*3.4;if(!treeOK(hx,hy,5)||near(hx,hy,2))continue;huts[Math.floor(rnd()*3)].push([hx,hy,R(.85,1.1),R(-.6,.6)]);}}
[["#d9573c","#f0d6a8"],["#e08a3a","#f7ead0"],["#b9483a","#e6c08e"]].forEach(([a,b],i)=>addInst(hut(a,b),huts[i],vmat,.06));
const boatG=join([at(paint(flat(new THREE.CylinderGeometry(1.6,.7,8,6,1,false,0,Math.PI)),"#a9552c"),0,.4,0,Math.PI/2,0,Math.PI/2+Math.PI/2),at(box(8.4,.35,1.6,"#c8743e"),0,.7,0),at(box(3.4,.25,2,"#fff3d6"),-.4,2.5,0),at(box(.2,1.8,.2,"#6e3319"),-1.8,1.6,.7),at(box(.2,1.8,.2,"#6e3319"),1.1,1.6,.7),at(box(.35,1.8,.35,"#ff5c8a"),4.1,1.4,0)]);
const sailG=join([at(box(6,1,2,"#ffffff"),0,.7,0),at(box(.25,8,.25,"#8a5a2e"),0,4.6,0),at(paint(flat(new THREE.ConeGeometry(2.6,6.6,3)),"#ff8a5c"),.2,4.8,0,0,.5,0,1,1,.25)]);
const karstG=()=>{const g=new THREE.CylinderGeometry(2.6,4,11,14,9),p=g.attributes.position,s=rnd()*60;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.7*(vn(Math.atan2(z,x)*2+s+20,y*.45+s)-.5)-(y>4.5?.25:0);p.setXYZ(i,x*f,y+(y>4?vn(x+s,z+9)*2.4:0),z*f);}const k=paint(flat(g),"#cdbd9f",.25);return join([at(k,0,5,0),at(lumpy(2.7,"#4c9a4a",2,.25),0,10.4,0,0,0,0,1,.55,1),at(lumpy(1.6,"#3f8d46",2,.25),1.9,6.4,1.4,0,0,0,1,.6,1)]);};
const seaOK=(x,y,m)=>S2(dLand,x,y)>m&&x>VX+8&&x<VX+VW-8&&y>VY+14&&y<VY+VH-6&&!SEA_LBL.some(([a,b])=>Math.abs(a-x)<52&&Math.abs(b-y)<16)&&!SEA_LANES.some(([a,b])=>{const [mx,my]=laneMid(a,b),A=NODES[a],B=NODES[b];for(let t=0;t<=1;t+=.02)if(Math.hypot((1-t)*(1-t)*A.x+2*t*(1-t)*mx+t*t*B.x-x,(1-t)*(1-t)*A.y+2*t*(1-t)*my+t*t*B.y-y)<13)return true;return false;})&&!isl.some(n=>Math.hypot(n.x-x,n.y-y)<34)&&Math.hypot(COMPASS[0]-x,COMPASS[1]-y)>42;
const bo=[[],[]],ka=[[],[],[]];
for(let i=0;i<4000&&bo[0].length+bo[1].length<26;i++){const x=VX+rnd()*VW,y=VY+rnd()*VH;if(!seaOK(x,y,14)||[...bo[0],...bo[1]].some(q=>Math.hypot(q[0]-x,q[1]-y)<58))continue;bo[rnd()<.6?0:1].push([x,y,R(1,1.3),R(-.6,.6),1.3]);}
for(let i=0;i<4000&&ka.flat().length<15;i++){const x=NODES.PNA.x+R(-95,95),y=NODES.KBI.y+R(-95,80);if(!seaOK(x,y,9)||ka.flat().some(q=>Math.hypot(q[0]-x,q[1]-y)<17)||[...bo[0],...bo[1]].some(q=>Math.hypot(q[0]-x,q[1]-y)<16))continue;ka[i%3].push([x,y,R(.65,1.3),rnd()*6,1]);}
addInst(boatG,bo[0],vmat,.05);addInst(sailG,bo[1],vmat,.05);ka.forEach(l=>addInst(karstG(),l,vmat,.08));
// ---------- แลนด์มาร์ก ----------
const chedi=(a,b="#f6ead0")=>join([at(box(15,1.6,15,b),0,.8,0),at(box(12,1.6,12,b),0,2.4,0),lathe([[5.4,3.2],[5.6,4],[5,4.4],[4.9,6],[4.3,8.6],[3,10.6],[1.9,11.4],[1.9,12.6],[1.4,12.8],[1.2,14],[.95,14.2],[.8,16],[.55,16.2],[.4,19],[0,23]],a,24)]);
const prang=(a,b,small=true)=>{const one=(s)=>lathe([[3.8,0],[3.9,4],[3.4,4.3],[3.7,6],[3.1,6.4],[3.4,8.4],[2.7,8.8],[2.9,10.8],[2.1,11.2],[2.2,13],[1.4,13.4],[1.2,15],[.4,16.6],[0,18.5]].map(p=>[p[0]*s,p[1]*s]),a,10);const g=[at(box(17,1.8,17,b),0,.9,0),at(box(13,1.6,13,b),0,2.6,0),at(one(1.08),0,3,0),at(box(2,3.4,1,"#5c3222"),0,4.6,4)];if(small)for(const [x,z] of [[-6,-6],[6,-6],[-6,6],[6,6]])g.push(at(one(.48),x,1.8,z));return join(g);};
const el=(r,c,x,y,z,sx,sy,sz,rz=0)=>at(sph(r,c,14),x,y,z,0,0,rz,sx,sy,sz);
const LM3={
  goldhill:()=>chedi("#ffc632","#fff3d6"), whitechedi:()=>chedi("#fdfdf8","#e4e7ea"), bigchedi:()=>chedi("#f08a34","#f7dcae"),
  arun:()=>prang("#f3e3c3","#d9bd8d"), ruin:()=>prang("#e59a68","#cc7f52"), khmer:()=>prang("#e8b79c","#c98f74"),
  lotus:()=>join([at(box(14,1.8,14,"#e2c79c"),0,.9,0),at(box(10,2,10,"#ecd6b0"),0,2.8,0),at(box(6,6,6,"#f3e3c3"),0,6.6,0),lathe([[3.4,9.6],[4.2,11],[3.8,13],[2.2,15.4],[.8,18],[0,21]],"#f2c79a",16),...[[-6,-6],[6,-6],[-6,6],[6,6]].map(([x,z])=>at(cyl(.8,.9,7,"#d9b98a"),x,4,z))]),
  tallchedi:()=>join([at(box(13,2,13,"#ffffff"),0,1,0),at(box(8,4,8,"#ffffff"),0,4,0),at(paint(flat(new THREE.CylinderGeometry(1.4,4.6,12,4)),"#ffffff"),0,12,0,0,Math.PI/4),at(paint(flat(new THREE.CylinderGeometry(1.2,3.5,9,4)),"#ffc632"),0,12.2,0,0,Math.PI/4,0,1.12,1,1.12),at(cone(1.5,8,"#ffc632",4),0,21.5,0,0,Math.PI/4)]),
  white:()=>join([at(box(18,1.2,13,"#e6eef6"),0,.6,0),at(box(11,5,8,"#ffffff"),0,3.6,0),at(roofG(15,4.4,10.5,"#f3f8ff"),0,6,0),at(roofG(10.5,4.6,8.4,"#ffffff"),0,8.6,0),at(cone(.6,5,"#dfe9f5"),0,15.2,3.4),at(cone(.5,4,"#dfe9f5"),-7.4,7.6,4.6,0,0,.5),at(cone(.5,4,"#dfe9f5"),7.4,7.6,4.6,0,0,-.5),at(box(2.4,3.4,.4,"#9db4cc"),0,2.9,4.1)]),
  bridge:()=>{const a=[at(box(30,1,3.4,"#5d6470"),0,4,0)];for(const x of [-9,0,9])a.push(at(cyl(1.6,1.9,4.4,"#cfc3ab"),x,2,0));for(const c of [-9.5,0,9.5])for(const z of [-1.6,1.6]){a.push(tube([[c-4.6,4.4,z],[c-2.6,7.6,z],[c,8.8,z],[c+2.6,7.6,z],[c+4.6,4.4,z]],.38,"#3f4650",16));for(const u of [-2.6,0,2.6])a.push(at(box(.35,4,.35,"#3f4650"),c+u,6.2,z));}return join(a);},
  elephant:()=>{const g="#93a5b8",a=[el(4.4,g,0,6.4,0,1.25,1,.95),el(2.9,g,6.4,8.4,0,1,1.05,1),el(2.4,"#a9b8c8",5.2,8.6,2.5,.7,1.1,.25),el(2.4,"#a9b8c8",5.2,8.6,-2.5,.7,1.1,.25),tube([[8.4,8,0],[10.2,6,0],[10.2,3,0],[11.8,2,0]],.85,g,14),tube([[8,6.6,1.2],[9.6,5.6,1.5],[11,6.2,1.5]],.35,"#fffbe8",8)];for(const [x,z] of [[-3.4,2],[-3.4,-2],[3.2,2],[3.2,-2]])a.push(at(cyl(1.3,1.4,4.4,g),x,2.2,z));a.push(at(box(5.4,.7,7.6,"#e0405e"),-.4,10.5,0),at(box(5.4,3.6,.4,"#e0405e"),-.4,8.6,4),at(box(5.4,.5,.5,"#ffd34d"),-.4,7,4.1),el(.4,"#1d1d1f",8,9.4,2.3,1,1,1));return join(a);},
  dino:()=>{const g="#58b865",a=[el(4,g,-1,6.4,0,1.4,1,.9),tube([[2.6,7.4,0],[5.6,9.4,0],[7.4,13,0],[8.4,16.4,0]],1.5,g,18),el(2,g,9.6,17,0,1.4,.85,.9),tube([[-5,6.4,0],[-9,5,0],[-12.6,2.8,0],[-15,2.6,0]],1.05,g,16),el(.42,"#1d1d1f",10.2,17.6,1.6,1,1,1)];for(const [x,z] of [[-4,2],[-4,-2],[2,2],[2,-2]])a.push(at(cyl(1.15,1.35,4.8,g),x,2.4,z));for(let i=0;i<6;i++)a.push(at(cone(.8,1.8,"#f2b24a",4),-5+i*1.7,10.2-Math.abs(i-2.4)*.45,0));return join(a);},
  candle:()=>{const a=[at(box(15,2,9,"#cf4531"),0,1,0),at(box(12.6,1.4,7.4,"#ffc632"),0,2.7,0),at(cyl(2,2.2,14,"#ffdc78",16),0,10,0),at(sph(1.2,"#ff7a2e",10),0,18.6,0,0,0,0,.9,1.8,.9)];for(let i=0;i<4;i++)a.push(at(paint(new THREE.TorusGeometry(2.15,.4,6,18),"#e59a17"),0,5+i*3.2,0,1.35));for(const s of [-1,1])a.push(at(cone(1.6,8,"#ffc632",6),s*4.6,7,0,0,0,s*.12));return join(a);},
  naga:()=>{const g="#2aa06a",a=[tube([[-13,1,0],[-9,4.6,0],[-5.4,1.4,0],[-1.8,4,0],[1.4,2,0],[3.4,7,0],[2.6,12,0],[5,15.4,0]],1.6,g,50),el(2.3,"#ffc632",6.8,15.6,0,1.4,.8,.9),at(cone(1.1,5.6,"#ffc632",5),4.8,19,0,0,0,.35),at(cone(.8,3.4,"#e8542f",5),3.2,17,0,0,0,.9),el(.45,"#1d1d1f",7.6,16.6,1.5,1,1,1)];for(let i=0;i<4;i++)a.push(at(cone(.7,1.8,"#ffc632",4),-12+i*3.8,[4,5.2,3.6,5.6][i],0));return join(a);},
  turbine:()=>{const a=[];for(const [x,z,s] of [[-5,2,.85],[5,-1,1.05]]){a.push(at(cyl(.4,.8,17*s,"#ffffff"),x,8.5*s,z),at(sph(1,"#e04a3a",8),x,17*s,z+.6));for(let i=0;i<3;i++){const t=i*2.094+.4;a.push(at(box(1.1,8*s,.3,"#ffffff"),x-Math.sin(t)*4*s,17*s+Math.cos(t)*4*s,z+1,0,0,t));}}return join(a);},
  buddha:()=>{const w="#f7f7f2";return join([lathe([[7,0],[7.6,1.4],[6.2,2.6],[0,2.6]],"#f2b7c6",16),el(3,w,-3.6,4,1.4,1.5,.6,1),el(3,w,3.6,4,1.4,1.5,.6,1),el(3.6,w,0,7.6,0,1.05,1.25,.8),el(1.3,w,-3.8,7.2,.8,.7,2.2,.8,-.25),el(1.3,w,3.8,7.2,.8,.7,2.2,.8,.25),el(2.3,w,0,13.6,.2,1,1.1,1),at(cone(1,2.6,"#e8ebe6",8),0,17,0)]);},
  durian:()=>{const a=[at(sph(6,"#9db33a",16),0,6.4,0,0,0,0,1,1.08,1),at(cyl(.6,.8,3.4,"#8a5a2e"),0,14,0,0,0,.2)];for(let i=0;i<90;i++){const y=1-2*(i+.5)/90,r=Math.sqrt(1-y*y),t=i*2.4,n=new THREE.Vector3(r*Math.cos(t),y,r*Math.sin(t)),g=cone(.95,1.9,i%2?"#b7c44a":"#86992c",4);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,n));a.push(g.translate(n.x*6.5,6.4+n.y*7,n.z*6.5));}return join(a);},
  beach:()=>{const a=[at(cyl(9.6,10.4,.8,"#f5dc9c",20),0,.3,0),at(cyl(.3,.3,11,"#8a5a2e"),0,5.6,0,0,0,.12)];for(let i=0;i<8;i++){const g=new THREE.ConeGeometry(6.6,3.4,3,1,true,i*Math.PI/4,Math.PI/4);a.push(at(paint(flat(g),i%2?"#ffffff":"#f2574a"),-.7,11.4,0,0,0,.12));}a.push(at(box(5,.5,2.2,"#3e9be0"),5,1.4,3.4,0,.3,.12));return join(a);},
  bowl:()=>join([lathe([[3.4,0],[3.2,2],[5.4,3],[8.6,6.4],[10,11],[9.4,11],[8,6.8],[4.6,4],[0,3.6]],"#fbfcfb",28),at(paint(new THREE.TorusGeometry(9.75,.35,6,30),"#3f7fc0"),0,11,0,Math.PI/2),el(1.9,"#d9402e",.2,6.6,8.1,1.2,1,.45),el(1.1,"#d9402e",2.2,8.4,8.8,1,1,.45),at(cone(1.2,3.4,"#1f6b4a",6),-2.4,8,8.2,.3,0,.9),el(.5,"#ffc632",3.4,8.2,9.2,1.4,.7,.6)]),
  mask:()=>{const a=[el(5,"#f25555",0,7.4,0,1,1.3,.55),at(cone(.9,5.4,"#ffd34d",6),0,7.2,3.4,.9),el(1.3,"#ffffff",-2,9,2.6,1.1,.7,.5),el(1.3,"#ffffff",2,9,2.6,1.1,.7,.5),el(.55,"#1d1d1f",-2,9,3.3,1,1,.5),el(.55,"#1d1d1f",2,9,3.3,1,1,.5),at(box(4.6,1.1,.6,"#ffffff"),0,4.2,2.6)];for(let i=0;i<5;i++)a.push(at(cone(1.3,7,"#f2b24a",5),(i-2)*2.1,15.4-Math.abs(i-2)*.8,0,0,0,-(i-2)*.2));return join(a);}
};
for(const l of lmk){const g=LM3[l.k]();const m=new THREE.Mesh(g,vmat);m.scale.setScalar(l.s*1.05);m.position.set(l.x,H(l.x,l.y)-.3,l.y/SIN);m.rotation.y=["elephant","dino","naga","bridge","white"].includes(l.k)?-.15:.35;m.castShadow=m.receiveShadow=true;scene.add(m);}
// ---------- แสงและกล้อง ----------
scene.add(new THREE.HemisphereLight("#e6f1ff","#cdbf90",1.95));
const sun=new THREE.DirectionalLight("#ffedcf",3.3);sun.castShadow=true;scene.add(sun,sun.target);
const ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(1);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.NoToneMapping;
window.info={trees,peaks:peaks.length,lmk:lmk.length,paddies:paddies.length};
// เรนเดอร์ช่วงหนึ่งของกระดาน คืนเป็น data URL
window.shoot=(x,y,w,h,px,type="image/png",q=.92)=>{
  ren.setSize(Math.round(w*px),Math.round(h*px),false);
  const cx=x+w/2,cz=(y+h/2)/SIN,cam=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,4000);
  const dir=new THREE.Vector3(0,SIN,COS);cam.position.set(cx,BASE,cz).addScaledVector(dir,1500);cam.up.set(0,1,0);cam.lookAt(cx,BASE,cz);
  const r=Math.hypot(w,h/SIN)/2+70,sc=sun.shadow.camera;sun.position.set(cx-620,BASE+430,cz-300);sun.target.position.set(cx,BASE,cz);sun.target.updateMatrixWorld();sc.left=sc.bottom=-r;sc.right=sc.top=r;sc.near=50;sc.far=2200;sc.updateProjectionMatrix();
  const ms=Math.min(8192,ren.capabilities.maxTextureSize);if(sun.shadow.mapSize.x!==ms)sun.shadow.mapSize.set(ms,ms);sun.shadow.bias=-.0004;sun.shadow.normalBias=.35;sun.shadow.radius=2.4;
  ren.render(scene,cam);return ren.domElement.toDataURL(type,q);};
window.ready=true;
