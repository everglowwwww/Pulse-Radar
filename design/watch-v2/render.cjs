const {chromium}=require('playwright')
const sharp=require('sharp')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const out='build/watch-v2/'
fs.mkdirSync(out,{recursive:true})
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:2})
  page.on('pageerror',e=>{throw e})
  await page.goto(pathToFileURL(path.join(__dirname,'art.html')).href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  for(const [i,key] of ['dial','edge','paper'].entries()){
   const png=await page.locator('#'+key).screenshot()
   const img=sharp(png).resize(1920,1200)
   const name=out+(i+1)
   await Promise.all([img.clone().png().toFile(name+'.png'),img.clone().webp({quality:94}).toFile(name+'.webp'),sharp(png).resize(896,560).jpeg({quality:94}).toFile(name+'-s.jpg')])
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
