// Recompose the editable film layers in Chrome and export the gallery at 2x sampling.
const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const build='build/gallery-a/',out='output/图集/看一眼-v1/'
for(const sub of [build,out+'PNG/',out+'WebP/'])fs.mkdirSync(sub,{recursive:true})
const read=f=>fs.readFileSync(f,'utf8')
const base=pathToFileURL(__dirname+'/').href
const html=read('design/watch-v2/art.html').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="'+base+'">')
 .replaceAll('url(plates/','url(../watch-v2/plates/')
 .replace('</html>','<link href="stills.css" rel="stylesheet">'+read(__dirname+'/layout.html')+'</html>')
const keys=['dial','limit','draft','edge','paper','finish']
async function main(){
 const b=await chromium.launch({channel:'chrome'})
 try {
 const p=await b.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:2})
 p.on('pageerror',e=>{throw e})
 p.on('requestfailed',r=>{throw Error(r.url())})
 fs.writeFileSync(build+'art.html',html)
 await p.goto(pathToFileURL(path.resolve(build+'art.html')).href)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 assert.deepEqual(await p.locator('section').evaluateAll(els=>els.map(el=>el.id)),keys)
 for(const [i,key] of keys.entries()){
  if(process.argv.length>2&&!process.argv.includes(key))continue
  const buf=await p.locator('#'+key).screenshot()
  const img=sharp(buf).resize(1920,1200)
  await Promise.all([img.clone().png().toFile(out+'PNG/'+(i+1)+'.png'),img.clone().webp({quality:94,smartSubsample:true}).toFile(out+'WebP/'+(i+1)+'.webp')])
 }
 }finally{await b.close()}
 const grid=async(w,space,border,f)=>{
  const h=w*5/8
  const inputs=await Promise.all(keys.map((k,i)=>sharp(out+'PNG/'+(i+1)+'.png').resize(w,h).png().toBuffer()))
  await sharp({create:{width:w*2+space+2*border,height:h*3+2*space+2*border,channels:3,background:'#28282a'}})
   .composite(inputs.map((input,i)=>({input,left:border+i%2*(w+space),top:border+Math.floor(i/2)*(h+space)}))).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(f)
 }
 await grid(960,12,18,out+'总览.jpg')
 await grid(568,6,8,build+'proof.jpg')
 fs.copyFileSync(__dirname+'/index.html',out+'看一眼.html')
}
main().catch(e=>{console.error(e);process.exitCode=1})
