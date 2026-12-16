/* Re-record the real demo UI in an isolated Chrome profile. No quote server required. */
const { chromium } = require('playwright')
const { spawnSync, execFileSync } = require('node:child_process')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const media = 'web/showcase/media'
const tmp = 'build/capture'
const images = '展示素材/图片'
const fps = 20
const seconds = 42
const entry = pathToFileURL(path.resolve('web/index.html')).href+'?demo=1&portfolio=1#monitor'
const note = '放量提醒有用，下次一起看五分钟涨幅。'
const errors = []
for (const folder of [media,tmp,images,'展示素材/动图']) fs.mkdirSync(folder,{recursive:true})

async function capture(browser, mode) {
  const movie = mode === 'film', phone = mode === 'phone'
  const page = await browser.newPage({
    viewport: phone ? {width:390,height:844} : {width:1280,height:movie ? 800 : 720},
    deviceScaleFactor:phone ? 2 : 1.25, reducedMotion:'reduce', locale:'zh-CN',
    hasTouch:phone, isMobile:phone
  })
  page.setDefaultTimeout(4500)
  page.on('pageerror', e=>errors.push(String(e)))
  page.on('request', r=>{ if(!r.url().startsWith('file:') && !r.url().startsWith('data:')) errors.push(r.url()) })
  await page.goto(entry)
  await page.waitForSelector('.marker')
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('.mode').count(),0)
  const jpeg = {type:'jpeg',quality:96,caret:'hide'}
  async function still(name) {
    if(movie) return
    await page.waitForTimeout(225)
    await page.screenshot({...jpeg,path:phone ? images+'/手机-'+name+'.jpg' : media+'/'+name+'.jpg'})
  }
  let frame = 0, x=810, y=474
  async function until(t,ring=0) {
    if(!movie) return
    const end = Math.round(t*fps)
    assert(end>frame, 'Timeline overlap at '+t)
    await page.evaluate(({x,y,ring})=>{
      const parent=document.querySelector('dialog[open]') || document.body
      const container=document.getElementById('demo-pointer') || document.createElement('div')
      container.id='demo-pointer'
      if(container.parentNode!==parent) parent.appendChild(container)
      container.style.cssText=`position:fixed;left:${x}px;top:${y}px;z-index:9999;pointer-events:none`
      container.innerHTML=`<svg width="23" height="29" viewBox="0 0 23 29" style="filter:drop-shadow(0 1px 3px #0009)"><path fill="white" stroke="#222" stroke-width="1.4" d="M1 1L21 15 12.6 16 17 25 12 27 8 18 1 24Z"/></svg>`
      if(ring) container.innerHTML+=`<i style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);border:2px solid #ff8024;border-radius:50%;width:${ring}px;height:${ring}px;background:#ff80242e"></i>`
    },{x,y,ring})
    const file=tmp+'/'+frame+'.jpg'
    fs.rmSync(file,{force:true})
    await page.screenshot({...jpeg,path:file})
    for(let i=frame+1;i<end;i++) {
      const ref=tmp+'/'+i+'.jpg'
      fs.rmSync(ref,{force:true})
      fs.linkSync(file,ref)
    }
    frame=end
  }
  async function press(sel,t) {
    const target=page.locator(sel).first()
    if(movie) {
      const box=await target.boundingBox()
      assert(box,sel)
      const startX=x,startY=y
      await until(t-.8)
      for(let k=1;k<=13;k++) {
        const f=(1-Math.cos(Math.PI*k/13))/2
        x=startX+(box.x+box.width/2-startX)*f
        y=startY+(box.y+box.height/2-startY)*f
        await until(t-.8+k/fps)
      }
      await until(t-.05,28)
      await until(t,43)
    }
    await target.click()
  }
  async function type(sel,str,from,to) {
    if(!movie) return page.fill(sel,str)
    await until(from)
    for(let i=1;i<=str.length;i++) {
      await page.fill(sel,str.slice(0,i))
      await until(from+(to-from)*i/str.length)
    }
  }
  await still('monitor')
  await press('[data-do=add]',3)
  await type('#query','600036',4,5.2)
  await press('[data-do=choose][data-id="600036"]',6.7)
  await press('#limit',8.2)
  await type('#limit','3.75',8.55,9.55)
  await still('rule')
  await press('#rule-form .primary',11.7)
  await press('.simulate',15)
  await page.waitForSelector('.marker')
  await still('alert')
  await press('#notice .link',20)
  const detail=await page.innerText('dialog')
  console.log(mode,detail)
  assert.match(detail,/招商银行/)
  assert.match(detail,/3\.75/)
  await still('reason')
  await press('dialog [data-do=save]',25.5)
  await press('a[href="#review"]',27.5)
  await press('.reviewing .row-main',29.5)
  await press('input[value="有用"]',31.5)
  await press('textarea',32.8)
  await type('textarea',note,33,36)
  await still('feedback')
  await press('#feedback-form .primary',38)
  await press('#notice [data-do=dismiss]',39.7)
  await until(seconds)
  await page.reload()
  await page.getByText(note,{exact:false}).waitFor()
  await still('review')
  await page.close()
}
function render() {
  const ff=process.env.FFMPEG || execFileSync('.venv/bin/python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
  function run(...args) {
    const res=spawnSync(ff,['-v','error','-y',...args],{stdio:'inherit'})
    if(res.error) throw res.error
    assert.equal(res.status,0)
  }
  const film=media+'/walkthrough.mp4'
  const reel=media+'/motion-reel.mp4'
  const h264=['-an','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart']
  run('-framerate',String(fps),'-i',tmp+'/%d.jpg','-frames:v',String(seconds*fps),...h264,film)
  // Keep the scene readable. Jump over pauses, retain real clicks and the final result.
  const cuts=[1,5.3,8.5,14.2,19,31,35.8,38.3]
  const clips=cuts.map((t,i)=>`[0:v]trim=start=${t}:duration=1.5,setpts=PTS-STARTPTS[v${i}]`).join(';')
  run('-i',film,'-filter_complex',clips+';'+cuts.map((_,i)=>`[v${i}]`).join('')+'concat=n=8:v=1:a=0,scale=1280:800:flags=lanczos',...h264,reel)
  run('-ss','2.5','-t','4','-i',reel,'-filter_complex','fps=10,scale=560:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer','-loop','0','展示素材/动图/项目预览.gif')
}
async function main() {
  if(!process.argv.includes('--encode-only')) {
    const browser=await chromium.launch({channel:'chrome'})
    try {
      await capture(browser,'desktop')
      await capture(browser,'phone')
      await capture(browser,'film')
      assert.deepEqual(errors,[])
    } finally { await browser.close() }
  }
  render()
}
main().catch(e=>{console.error(e);process.exitCode=1})
