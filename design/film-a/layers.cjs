// Extract the independently animated artwork from the approved 1920 × 1200 layout.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const out='build/film-a/layers/'
fs.mkdirSync(out,{recursive:true})
const local=f=>pathToFileURL(path.resolve(f)).href
async function main(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const ui=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:3,reducedMotion:'reduce'})
 await ui.route('http://**/*',r=>r.abort())
 await ui.route('https://**/*',r=>r.abort())
 await ui.goto(local('web/index.html')+'?portfolio=1&demo=1')
 ui.setDefaultTimeout(5000)
 await ui.locator('[data-do=add]').first().click()
 await ui.fill('#query','600036')
 await ui.locator('[data-do=choose][data-id="600036"]').first().click()
 await ui.locator('#limit').click()
 await ui.addStyleTag({content:'*{caret-color:transparent!important;transition:none!important;animation:none!important}'})
 for (const [id,value] of [['before','3'],['decimal','3.7'],['after','3.75']]){
  await ui.fill('#limit',value)
  await ui.waitForTimeout(100)
  const rect=await ui.locator('dialog').boundingBox()
  const clip={x:rect.x-26,y:rect.y-26,width:rect.width+52,height:rect.height+52}
  const box=sel=>ui.locator(sel).boundingBox().then(b=>[b.x-clip.x,b.y-clip.y,b.width,b.height])
  if(id==='after')console.log({clip,input:await box('#limit'),button:await box('#rule-form .primary')})
  await ui.screenshot({path:out+id+'.png',clip})
 }
 await ui.click('#rule-form .primary')
 await ui.click('.simulate');await ui.click('#notice .link')
 assert.match(await ui.innerText('dialog'),/4.12/)
 const p=await b.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1.5})
 await p.goto(local('design/watch-v2/art.html'))
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 const data=await p.evaluate(()=>{
  // Encode the three exact paths as height by x, recording the local gradient for antialiasing.
  const sample=(d,k=1)=>{
   const el=document.createElementNS('http://www.w3.org/2000/svg','path')
   el.setAttribute('d',d)
   const n=el.getTotalLength(),h=new Float32Array(1922)
   const start=el.getPointAtLength(0),end=el.getPointAtLength(n)
   const l=start.x<end.x?0:n,r=n-l
   for(let i=0;i<1922;i++){
    let a=l,b=r
    for(let j=0;j<15;j++){const mid=(a+b)*.5;if(el.getPointAtLength(mid).x*k<i)a=mid;else b=mid}
    h[i]=el.getPointAtLength((a+b)*.5).y*k
   }
   return h
  }
  const a=sample(document.querySelector('#paper svg path').getAttribute('d')+' C784 340 808 318 808 286',1920/1586)
  const c=sample('M808 286 C804 229 701 202 595 201 C487 197 263 167 0 136',1920/1586)
  const e=sample('M0 820 C270 854 522 793 744 781 Q927 760 1018 780 L1061 787')
  const s=sample(document.querySelector('#signal').getAttribute('d'))
  let arr=[]
  for(let i=0;i<1920;i++)arr.push(a[i],c[i],e[i],s[i])
  return arr
 })
 fs.writeFileSync(out+'curves.bin',Buffer.from(new Float32Array(data).buffer))
 const shoot=async(id,target,css)=>{
  const style=await p.addStyleTag({content:'html,body{background:transparent}'+css})
  await p.locator(target).screenshot({path:out+id+'.png',omitBackground:true})
  await style.evaluate(el=>el.remove())
 }
 await shoot('dial','#dial','#dial header{opacity:0}')
 await shoot('brand','#dial','#dial{background:none}#dial:before{display:none}')
 await shoot('notice','#paper','#paper{background:none}#paper>svg,.mark,.spark{visibility:hidden}.notice{backdrop-filter:none}')
 await shoot('mark','#paper','#paper{background:none}#paper>svg,.notice{visibility:hidden}')
 await shoot('axes','#edge','#edge{background:none}#edge .reading,#edge>svg>g:not([mask]),#under,#edge>svg>path:first-of-type{visibility:hidden}')
 await shoot('value','#edge','#edge{background:none}#edge svg,.mark,.stock{visibility:hidden}')
 await shoot('time','#edge','#edge{background:none}#edge svg>g:not([transform]),#edge svg>path,#edge svg>text,#edge circle,.mark,header{visibility:hidden}')
 await p.evaluate(()=>document.querySelector('#dial p').textContent='你忙你的，我来盯盘。')
 await shoot('end','#dial','#dial{background:none}#dial:before{display:none}#dial p{letter-spacing:2px}')
 await p.evaluate(()=>console.log(document.title))
 console.log(await p.locator('.spark').evaluate(el=>[el.offsetLeft,el.offsetTop,el.getBoundingClientRect().x,el.closest('section').getBoundingClientRect().y-el.getBoundingClientRect().y]))
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
