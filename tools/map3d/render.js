// เรนเดอร์ฉาก 3 มิติเป็นภาพพื้นหลังแผนที่ · ต้องมี playwright และ three@0.160 (npm i three@0.160.0)
//   node tools/map3d/render.js <โฟลเดอร์ three> <โฟลเดอร์ผลลัพธ์> [พิกเซลต่อหน่วย=3] [x,y,w,h ถ้าจะลองแค่ส่วนเดียว]
const {chromium}=require("playwright"),fs=require("fs"),path=require("path");
const [,,THREE_DIR,OUT,PX="3",CROP]=process.argv, ROOT=path.join(__dirname,"../..");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}), p=await b.newPage();
  p.on("pageerror",e=>console.log("ERR",e.message)); p.on("console",m=>{if(!/ERR_|Failed to load|GPU stall/.test(m.text()))console.log(m.text().slice(0,400));});
  await p.route("**/*",r=>{ const u=new URL(r.request().url()); let f=null;
    if(u.host==="cdn.jsdelivr.net") f=path.join(THREE_DIR,u.pathname.replace(/^\/npm\/three@[^/]+/,""));
    else if(u.host==="map.local") f=path.join(ROOT,u.pathname==="/"?"index.html":u.pathname);
    if(!f||!fs.existsSync(f)||/\.(mp3|webp)$/.test(f)) return r.abort();
    r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith(".html")?"text/html":"text/javascript"}); });
  await p.goto("http://map.local/"); await p.waitForTimeout(600); const t=Date.now();
  await p.addScriptTag({type:"module",url:"http://map.local/tools/map3d/scene.js"});
  await p.waitForFunction(()=>window.ready,null,{timeout:240000}); console.log("scene",Date.now()-t,"ms",JSON.stringify(await p.evaluate(()=>window.info)));
  const save=async(n,a,type)=>{ const d=await p.evaluate(([a,t])=>shoot(...a,t,.88),[a,type]); fs.writeFileSync(path.join(OUT,n),Buffer.from(d.split(",")[1],"base64")); console.log(n,Date.now()-t,"ms"); };
  fs.mkdirSync(OUT,{recursive:true});
  if(CROP) await save("crop.png",[...CROP.split(",").map(Number),+PX],"image/png");
  else { const [x,y,w,h]=await p.evaluate(()=>VB), N=6; for(let i=0;i<N;i++){ const a=Math.round(h*i/N),c=Math.round(h*(i+1)/N); await save(`land_${i}.webp`,[x,y+a,w,c-a,+PX],"image/webp"); } }
  await b.close();
})();
