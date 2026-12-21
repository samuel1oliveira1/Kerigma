const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+path.resolve(__dirname,'scene.html'));
 const jobs=process.argv[2]?JSON.parse(process.argv[2]):[
  ['sozinho',2.0,{},'1-jaco-sozinho'],['luta',1.3,{},'2-luta-na-agua'],['freeze',1,{frozen:true},'3-freeze-final'],['freeze',1,{cover:true},'capa'],
  ['freeze',1,{frozen:true,guides:true},'guia-zonas-instagram']];
 for(const [s,t,o,n] of jobs){await p.evaluate(([s,t,o])=>render(s,t,o),[s,t,o]);await p.waitForTimeout(150);
  await p.screenshot({path:path.resolve(__dirname,'../frames',n+'.png')});console.log(n)}
 await b.close();})();
