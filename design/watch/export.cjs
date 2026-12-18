// Run from project root, using the same Chrome, Playwright and sharp as scripts/showcase.cjs.
const {chromium}=require('playwright')
const sharp=require('sharp')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const out='build/watch/'
fs.mkdirSync(out,{recursive:true})
async function main() {
  const browser=await chromium.launch({channel:'chrome'})
  try {
    const p=await browser.newPage({viewport:{width:1440,height:900}})
    p.on('pageerror',e=>{throw e})
    await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
    await p.evaluate(()=>document.fonts.ready)
    for(const i of [0,1,2]) {
      await p.locator('nav button').nth(i).click()
      const data=await p.locator('canvas').evaluate(c=>c.toDataURL())
      const png=Buffer.from(data.split(',')[1],'base64')
      fs.writeFileSync(out+(i+1)+'.png',png)
      await sharp(png).webp({quality:92}).toFile(out+(i+1)+'.webp')
    }
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
