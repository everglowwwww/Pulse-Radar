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
const out='output/排版预览/'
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
          "Object.assign(workGroups.flatMap(g=>g.items).find(p=>p.slug==='pulse'),"+JSON.stringify(project)+');\n'+needle)})
      }
      if(file==='styles/mockups.css') {
        const original=fs.readFileSync(path.join(root,file),'utf8')
        const pulse=fs.readFileSync('web/showcase/pulse.css','utf8')
        return route.fulfill({contentType:'text/css',body:original+'\n'+pulse})
      }
      let local=path.join(root,file)
      if(file.startsWith(media)) {
        const name=file.slice(media.length)
        local='展示素材/05-作品集接入/pulse/'+name
      }
      if(file.startsWith('pulse/')) local='dist/'+file
      return fs.existsSync(local) ? route.fulfill({path:local}) : route.fulfill({status:404})
    })
    await page.goto(base+'#works')
    await page.waitForSelector('.work-mount .pulse')
    await page.evaluate(()=>document.fonts.ready)
    const capture=async name=>{
      await page.waitForTimeout(650)
      await page.screenshot({path:out+name+'.jpg',quality:94})
    }
    await page.locator('.work-mount .pulse img').evaluate(img=>img.decode())
    await capture('01-作品列表')
    await page.addStyleTag({path:'展示素材/05-作品集接入/product-grid.css'})
    await capture('01B-作品列表-四列')
    await page.click('.work-tile a[href="#case/pulse"]')
    await page.waitForSelector('.gallery .pulse')
    await page.locator('.gallery .pulse img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
    assert.equal(await page.locator('.gallery .pulse img').count(),project.chapters.length)
    await capture('02-作品详情')
    await page.locator('.chapters button').nth(3).click()
    await capture('03-操作章节')
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
