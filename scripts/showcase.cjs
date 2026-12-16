// Run against a static copy of web/. Each page uses an isolated, empty profile.
const { chromium }=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const { pathToFileURL }=require('node:url')
const { spawn,execFileSync }=require('node:child_process')
const { once }=require('node:events')
const sharp=require('sharp')
const assert=require('node:assert/strict')
const base=process.env.SHOWCASE_URL || 'http://127.0.0.1:4174/showcase/'
const output='展示素材/图片/'
const errors=[]
const verify=process.argv.includes("--check-only")
fs.mkdirSync(output,{recursive:true})
fs.mkdirSync('build',{recursive:true})
async function check(browser,width,height) {
  const phone=width<768
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:phone,hasTouch:phone})
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('response',r=>{ if(r.status()>=400 || r.url().includes('/api/')) errors.push(r.url()) })
  p.setDefaultTimeout(verify ? 20000 : 5000)
  const click=q=>p.locator(q).first().click()
  const shot=(name,fullPage=false)=>p.screenshot({path:output+name+'.jpg',type:'jpeg',quality:95,fullPage})
  await p.goto(base)
  await p.evaluate(()=>document.fonts.ready)
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  assert.equal(overflow,0,'overflow at '+width)
  const gap=await p.locator('.outro').evaluate(el=>document.documentElement.scrollHeight-(el.getBoundingClientRect().bottom+scrollY))
  assert(Math.abs(gap)<=1,'The animated outro must reach the end of the page at '+width)
  await p.waitForFunction(()=>document.querySelector('.player video').readyState>=1)
  if(!verify && width===1440) {
    await shot('产品介绍页-桌面')
    await shot('介绍页全览',true)
  }
  if(!verify && width===390) {
    await shot('产品介绍页-手机')
    await shot('介绍页全览-手机',true)
  }
  await click('#motion')
  assert.equal(await p.locator('#motion').getAttribute('aria-label'),'暂停动效')
  await click('#motion')
  for(const step of ['alert','reason','feedback','rule']) {
    await click(`[data-slide="${step}"]`)
    await click('#expand')
    assert((await p.locator('dialog[open] img').getAttribute('src')).endsWith(step+'.jpg'))
    await click('dialog button')
  }
  const range=p.locator('#threshold')
  for(const [value,text] of [['4.12','● 触发提醒'],['4.13','未触发']]) {
    await range.fill(value)
    assert.equal(await p.locator('#result').innerText(),text)
  }
  await click('#reset')
  assert.equal(await range.inputValue(),'3.75')
  await click('summary')
  assert.equal(await p.locator('details[open]').count(),1)
  if([1440,390].includes(width)) {
    await click('#preview-toggle')
    await p.waitForFunction(()=>document.querySelector('#preview').currentTime>0)
    await click('#preview-toggle')
    assert(await p.locator('#preview').evaluate(v=>v.paused))
    for(const [id,length] of [['motion-reel',12],['walkthrough',42]]) {
      await click(`[data-film="${id}"]`)
      await p.waitForFunction(()=>document.querySelector('.player video').currentTime>0)
      const duration=await p.locator('.player video').evaluate(v=>{v.pause();return v.duration})
      assert(Math.abs(duration-length)<.1,'duration '+duration)
    }
    await p.waitForFunction(()=>document.querySelector('.player video').textTracks[0]?.cues?.length===10)
  }
  await click('.intro .pill')
  await p.waitForSelector('.marker')
  assert.equal(await p.locator('.mode').count(),0)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  await click('[data-do=add]')
  await p.fill('#query','600036')
  await click('[data-do=choose][data-id="600036"]')
  await p.fill('#limit','3.75')
  await click('#rule-form .primary')
  await click('.simulate')
  await click('#notice .link')
  assert.match(await p.innerText('dialog'),/招商银行[\s\S]*4\.12[\s\S]*3\.75/)
  await click('dialog [data-do=feedback]')
  await click('input[value="有用"]')
  await p.fill('textarea','模拟复盘')
  await click('#feedback-form .primary')
  await p.reload()
  await click('a[href="#review"]')
  await p.getByText('模拟复盘',{exact:false}).waitFor()
  await click('.portfolio-back')
  await p.waitForSelector('.dial')
  console.log('Passed',width)
  await p.close()
}
async function checkMotion(browser,width,height) {
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',
    isMobile:width<768,hasTouch:width<768})
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('response',r=>{if(r.status()>=400 || r.url().includes('/api/')) errors.push(r.url())})
  const scroll=selector=>p.locator(selector).evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
  // Clicking a sticky element via locator.click() can scroll a mobile page
  // to its original document position. Tap the actual visible button instead.
  const toggleMotion=async()=>{
    const box=await p.locator('#motion').boundingBox()
    const pointer=width<768?p.touchscreen.tap.bind(p.touchscreen):p.mouse.click.bind(p.mouse)
    await pointer(box.x+box.width/2,box.y+box.height/2)
  }
  const waitForPlay=selector=>p.waitForFunction(s=>{
    const v=document.querySelector(s)
    return !v.paused && v.currentTime>.15 && v.muted && v.playsInline && v.loop
  },selector)
  const shot=async name=>{
    if(!process.argv.includes('--motion-shots')) return
    await p.waitForTimeout(1200)
    await p.screenshot({path:'build/'+name+'-'+width+'.jpg',quality:91})
  }
  try {
    await p.goto(base)
    assert(await p.evaluate(()=>[...document.querySelectorAll('video')].every(v=>v.paused)))
    await scroll('.tour')
    await waitForPlay('#preview')
    await shot('tour')
    await p.waitForFunction(()=>document.querySelector('[data-slide="alert"]').getAttribute('aria-pressed')==='true')
    await toggleMotion()
    await p.waitForFunction(()=>document.body.classList.contains('paused') && document.querySelector('#preview').paused)
    await toggleMotion()
    await waitForPlay('#preview')
    await p.locator('[data-slide="reason"]').click()
    await p.waitForFunction(()=>document.querySelector('#preview').paused && document.querySelector('.work-screen img.showing')?.src.endsWith('reason.jpg'))
    await p.locator('#preview-toggle').click()
    await waitForPlay('#preview')
    await scroll('.experiment')
    await p.waitForFunction(()=>document.querySelector('#preview').paused && document.querySelector('.experiment').classList.contains('quiet'))
    await shot('meter')
    await p.waitForFunction(()=>document.querySelector('#ratio').textContent==='4.12')
    assert.match(await p.innerText('#result'),/触发提醒/)
    await p.locator('#threshold').fill('4.13')
    assert.equal(await p.innerText('#result'),'未触发')
    assert.equal(await p.locator('.replaying').count(),0)
    await scroll('.player')
    await waitForPlay('.player video')
    await shot('player')
    await scroll('.outro')
    await p.waitForFunction(()=>document.querySelector('.player video').paused)
    await shot('outro')
    await scroll('.player')
    await waitForPlay('.player video')
    await p.locator('.player video').evaluate(v=>v.pause())
    await p.waitForTimeout(150)
    await scroll('#overview')
    await p.waitForTimeout(300)
    await scroll('.player')
    await p.waitForTimeout(450)
    assert(await p.locator('.player video').evaluate(v=>v.paused),'user pause lost on scroll')
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
    console.log('Motion passed',width)
  } finally { await p.close() }
}
async function devices(browser) {
  const p=await browser.newPage({viewport:{width:1600,height:1000},reducedMotion:'reduce'})
  await p.goto(pathToFileURL(path.resolve('web/showcase/index.html')).href)
  await p.evaluate(()=>{
    const shell=document.querySelector('.apparatus')
    document.body.replaceChildren(shell)
    document.body.style.cssText='display:grid;place-items:center;container-type:inline-size;height:100vh;background:radial-gradient(ellipse at 35% 25%,#f5f2ea,#e5e0d6)'
  })
  for(const [name,w,src] of [['项目封面',1600,'alert'],['样机-监控台',1230,'monitor'],['样机-异动原因',1230,'reason'],['样机-首屏',1230,'cover']]) {
    await p.setViewportSize({width:w,height:1000})
    await p.locator('.work-screen img').evaluate(async(img,url)=>{img.src=url;await img.decode()},'media/'+src+'.jpg')
    await p.locator('.apparatus').evaluate((el,width)=>{
      // Scale the whole instrument and its internal cqw dimensions together.
      el.style.width='87cqw'
      el.style.transform=width===1600?'translateY(-1cqw) scale(.815)':'translateY(-1cqw)'
    },w)
    await p.screenshot({path:output+name+'.jpg',quality:96})
  }
  if (process.argv.includes('--movie')) await recordDevice(p)
  await p.close()
}
async function recordDevice(p) {
  fs.mkdirSync('展示素材/视频',{recursive:true})
  const ff=process.env.FFMPEG || execFileSync('.venv/bin/python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
  const encoder=spawn(ff,['-v','error','-y','-f','image2pipe','-framerate','20','-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','16','-movflags','+faststart','展示素材/视频/样机演示-12秒.mp4'],
    {stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'close')
  try {
    await p.setViewportSize({width:1440,height:1080})
    await p.evaluate(()=>{
      document.querySelector('.work-screen img').remove()
      const video=document.querySelector('#preview')
      video.className='showing'
      video.load()
    })
    await p.waitForFunction(()=>document.querySelector('#preview').readyState>=2)
    for(let i=0;i<240;i++) {
      await p.locator('#preview').evaluate((v,t)=>new Promise(resolve=>{
        v.onseeked=()=>resolve()
        v.currentTime=t
      }),i/20+.01)
      const frame=await p.screenshot({type:'jpeg',quality:94})
      if(!encoder.stdin.write(frame)) await once(encoder.stdin,'drain')
    }
  } finally { encoder.stdin.end() }
  assert.equal((await done)[0],0)
}
async function main() {
  const browser=await chromium.launch({channel:'chrome'})
  try {
    if(verify) await Promise.all([checkMotion(browser,1440,900),checkMotion(browser,390,844)])
    if(process.argv.includes('--motion-only')) {
      assert.deepEqual(errors,[])
      return
    }
    for (const size of [[1440,900],[390,844],[320,640],[768,900],[1024,768],[1920,1080]]) await check(browser,...size)
    assert.deepEqual(errors,[])
    if (verify) {
      const p=await browser.newPage()
      p.on('request',r=>{ if(r.url().includes('/api/')) errors.push(r.url()) })
      await p.goto(new URL('../index.html?demo=0',base).href)
      await p.waitForSelector('.simulate')
      assert.equal(await p.locator('.mode').count(),0)
      assert.equal(await p.evaluate(()=>typeof Live),'undefined')
      assert.deepEqual(errors,[])
      return
    }
    fs.copyFileSync(output+'产品介绍页-桌面.jpg','web/showcase/media/cover.jpg')
    const destination='展示素材/作品集接入/pulse/'
    fs.mkdirSync(destination,{recursive:true})
    for(const [i,image] of ['cover','monitor','rule','alert','reason','feedback','review'].entries()){
      await sharp('web/showcase/media/'+image+'.jpg').webp({quality:92}).toFile(destination+(i+1)+'.webp')
    }
    await devices(browser)
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
