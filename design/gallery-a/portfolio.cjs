// Mount an existing portfolio checkout read-only, overlay PulseRadar in memory.
// No external requests and no writes to the portfolio checkout.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const root=path.resolve(process.argv[2])
const base='http://portfolio.test/'
const project=JSON.parse(fs.readFileSync('展示素材/05-作品集接入/pulse.json','utf8'))
const media='素材/网页图/04-作品/pulse/'
const out='build/gallery-a/portfolio/'
const {note,en,category}=project
const preview={note,en,category,chapters:['自动盯盘','设定提醒','专心画图','量比越线','收到提醒','继续工作'].map((title,i)=>({title,file:'pulse/'+(i+1),width:1920,height:1200}))}
const errors=[]
fs.mkdirSync(out,{recursive:true})
async function main() {
  const browser=await chromium.launch({channel:'chrome'})
  try {
    const page=await browser.newPage({viewport:{width:1440,height:980},reducedMotion:'reduce',serviceWorkers:'block'})
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>{
      const url=route.request().url()
      if(!url.startsWith(base)) return route.abort()
      const file=decodeURIComponent(new URL(url).pathname.slice(1)) || 'index.html'
      if(file.split('/').includes('..')) return route.abort()
      if(file==='scripts/content.js') {
        const js=fs.readFileSync(path.join(root,file),'utf8')
        const needle='const projects = workGroups.flatMap'
        assert(js.includes(needle))
        return route.fulfill({contentType:'text/javascript',body:js.replace(needle,
          "Object.assign(workGroups.flatMap(g=>g.items).find(p=>p.slug==='pulse'),"+JSON.stringify(preview)+');\n'+needle)})
      }
      let local=path.join(root,file)
      if(file.startsWith(media)) {
        const name=file.slice(media.length)
        local=(name.endsWith('.webp')?'output/图集/看一眼-v1/WebP/':'web/showcase/media/')+name
      }
      if(file.startsWith('pulse/')) local='dist/'+file
      return fs.existsSync(local) ? route.fulfill({path:local}) : route.fulfill({status:404})
    })
    for(const [width,height] of [[1440,960],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.goto(base+'#works')
      const link=page.locator('.work-tile a[href="#case/pulse"]')
      await link.scrollIntoViewIfNeeded()
      await link.locator('img').evaluate(img=>img.decode())
      await page.evaluate(()=>document.fonts.ready)
      const capture=async name=>{
        await page.waitForTimeout(600)
        await page.screenshot({path:out+width+'-'+name+'.jpg',quality:92})
      }
      await capture('list')
      await link.click()
      await page.waitForSelector('.gallery .pulse')
      const images=page.locator('.gallery .pulse img')
      await images.evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
      assert.equal(await images.count(),preview.chapters.length)
      assert.equal(await images.first().evaluate(i=>i.naturalWidth),1920)
      for(let i=0;i<preview.chapters.length;i++){
        await page.locator('.chapters button').nth(i).click()
        await page.locator('.gallery .pulse').scrollIntoViewIfNeeded()
        await capture('detail'+(i+1))
        assert.equal(await page.locator('.gallery .pulse img.showing').getAttribute('alt'),preview.chapters[i].title)
      }
    }
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
