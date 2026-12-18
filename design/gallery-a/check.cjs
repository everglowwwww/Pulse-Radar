const {chromium}=require('playwright'), assert=require('node:assert/strict'), {pathToFileURL}=require('node:url')
const fs=require('node:fs'),sharp=require('sharp')
const folder='output/图集/看一眼-v1/'
async function main(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const fmt of ['PNG','WebP']){
  const files=fs.readdirSync(folder+fmt).filter(f=>!f.startsWith('.'))
  assert.equal(files.length,6)
  for (const file of files){
   const im=sharp(folder+fmt+'/'+file)
   const {width,height}=await im.metadata()
   assert.deepEqual([width,height],[1920,1200])
   await im.raw().toBuffer()
  }
 }
 await Promise.all([[1440,980],[390,844],[320,640],[844,390]].map(async([width,height])=>{
  const p=await b.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url()))
  await p.goto(pathToFileURL(folder+'看一眼.html').href)
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await fits()
  const buttons=p.locator('#grid button')
  assert.equal(await buttons.count(),6)
  await buttons.first().click()
  for(let i=1;i<=6;i++){
   await p.locator('#hero').evaluate(im=>im.decode())
   assert((await p.locator('#hero').getAttribute('src')).endsWith('WebP/'+i+'.webp'))
   assert((await p.locator('#original').getAttribute('href')).endsWith('PNG/'+i+'.png'))
   const box=await p.locator('#hero').boundingBox()
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1)
   if(i===5)await p.screenshot({path:'build/gallery-a/review-'+width+'.jpg',quality:91})
   await fits()
   await p.click('#next')
  }
  await p.keyboard.press('ArrowLeft')
  assert((await p.locator('#hero').getAttribute('src')).endsWith('6.webp'))
  await p.keyboard.press('Escape')
  assert(await buttons.first().isVisible())
  await p.click('#single')
  await p.click('#prev')
  assert((await p.locator('#hero').getAttribute('src')).endsWith('5.webp'))
  await p.click('#all')
  assert.deepEqual(errors,[])
  console.log('review',width,height,'ok')
 }))
 } finally {await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
