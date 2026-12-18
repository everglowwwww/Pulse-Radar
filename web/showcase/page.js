const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]

// Static engraving. Only the translucent sweep and three echoes animate.
function drawFace() {
  const canvas = $('.dial canvas')
  const g = canvas.getContext('2d')
  const tau = Math.PI*2
  let seed = 72
  const rand = () => (seed=seed*16807%2147483647)/2147483647
  g.translate(900,900)
  const face = g.createRadialGradient(0,0,0,0,0,890)
  for(const [d,c] of [[0,'#090909'],[.32,'#0a0909'],[.65,'#23130c'],[.835,'#321d0d'],[.84,'#0e0d0c'],[.92,'#171615'],[.923,'#030303'],[1,'#060606']]) face.addColorStop(d,c)
  g.fillStyle=face
  g.fillRect(-900,-900,1800,1800)
  function arc(r,color,lineWidth=1,a=0,b=tau) {
    g.strokeStyle=color
    g.lineWidth=lineWidth
    g.beginPath()
    g.arc(0,0,r,a,b)
    g.stroke()
  }
  for(let r=385;r<875;r+=2.6) arc(r,`rgba(0,0,0,${rand()*.45})`)
  for(let j=0;j<720;j++) {
    g.rotate(tau/720)
    const major=j%60===0, mid=j%10===0
    if(mid) {
      g.fillStyle=major?'#ff79254f':'#ff9f4718'
      g.fillRect(0,345,1,405)
    }
    g.fillStyle=major?'#ffa452':mid?'#bd8352':'#ffffff50'
    g.fillRect(0,760,major?3:mid?2:1,major?33:mid?21:11)
    if(major) {
      g.fillStyle='#dbd5c4b0'
      g.font='15px ui-monospace, monospace'
      g.textAlign='center'
      g.fillText(String((j/2+180)%360).padStart(3,'0'),0,817)
    }
    // A ring of small volume bars echoes the stock chart.
    const u=j*tau/720
    const size=5+(rand()*.82+.18)*(14+65*Math.pow(Math.cos(9*u+.4),8)+30*Math.sin(4*u)**2)
    g.fillStyle=`rgba(255,106,22,${rand()*.38+.18})`
    g.fillRect(0,744,2,-size)
  }
  for(let r=345;r<740;r+=45) {
    if((r-345)%135===0) arc(r,'#ff8a354a',1.5)
    else { g.setLineDash([2,6]);arc(r,'#ff943b55');g.setLineDash([]) }
  }
  arc(749,'#ff6215bf',2)
  arc(753,'#0c0904',4)
  arc(830,'#b5aea240',1.5)
  arc(837,'#181512',2)
  const img=g.getImageData(0,0,1800,1800)
  for(let k=0;k<img.data.length;k+=4) {
    const f=(rand()-.5)*Math.min(16,img.data[k]*.65)
    for(let i=0;i<3;i++) img.data[k+i]+=f
  }
  g.putImageData(img,0,0)
}
drawFace()

const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const lightbox=$('dialog')
const effects=[]
let paused=reduced.matches
function active() {
  return !paused && !document.hidden && !lightbox.open
}

// Keep the previous state between the two thresholds to avoid flapping at the edge.
function inView(el,update) {
  let visible=false
  const observer=new IntersectionObserver(([entry])=>{
    const next=entry.intersectionRatio >= (visible ? .1 : .32)
    if(next!==visible) {
      visible=next
      update(visible)
    }
  },{rootMargin:'-60px 0px 0px',threshold:[0,.1,.32]})
  observer.observe(el)
  effects.push(()=>update(visible))
}
function sync() {
  document.body.classList.toggle('paused',paused)
  if(paused) $$('.arrive').forEach(el=>el.classList.remove('arrive'))
  document.body.classList.toggle('inactive',document.hidden || lightbox.open)
  $('#motion').setAttribute('aria-label',paused?'播放动效':'暂停动效')
  $('#motion').title=paused?'恢复自动演示':'暂停全页动效和视频'
  effects.forEach(update=>update())
}
$('#motion').onclick=()=>{ paused=!paused;sync() }
reduced.addEventListener('change',()=>{ paused=reduced.matches;sync() })
document.addEventListener('visibilitychange',sync)
lightbox.onclose=sync
lightbox.onclick=e=>{
  if(e.target===lightbox || e.target.closest('.close')) lightbox.close()
}

// Both films start muted when visible. Remember an explicit pause across scrolling.
// Manual play remains available with automatic motion disabled.
function playback(video) {
  let onScreen=false, held=false
  function play() {
    held=false
    video.play().catch(error=>{
      if(error.name!=='AbortError') held=true // Keep the poster and play control.
    })
  }
  video.addEventListener('pause',()=>{
    if(onScreen && active() && video.paused && !video.ended) held=true
  })
  video.addEventListener('play',()=>{ if(!video.paused) held=false })
  inView(video,visible=>{
    const entering=visible && !onScreen
    onScreen=visible
    // A user click can precede the observer's first report by a frame.
    // Reduced motion prevents autoplay, but must not cancel that click.
    if(!visible || (!active() && !entering)) video.pause()
    else if(active() && !held && video.paused) play()
  })
  return {play, pause(){ held=true;video.pause() }}
}

const screenImage=$('.work-screen img')
const preview=$('#preview')
const reel=playback(preview)
const toggle=$('#preview-toggle')
const steps=$$('.steps button')
const starts=steps.map((step,i)=>{
  step.style.setProperty('--index', i)
  return Number(step.dataset.start)
})
let current=0, reelFrame
function selectStep(index) {
  steps[current].style.removeProperty('--progress')
  steps[current].setAttribute('aria-pressed','false')
  current=index
  const step=steps[index]
  step.setAttribute('aria-pressed','true')
  screenImage.src='media/watch/'+step.dataset.slide+'.webp'
  screenImage.alt=step.querySelector('span').textContent
}
function followReel() {
  const t=preview.currentTime
  const i=starts.findLastIndex(start=>t>=start)
  if(i!==current) selectStep(i)
  const end=starts[i+1] ?? preview.duration
  steps[i].style.setProperty('--progress',(t-starts[i])/(end-starts[i]))
  reelFrame=requestAnimationFrame(followReel)
}
preview.onplaying=()=>{
  if(preview.paused) return
  preview.classList.add('showing')
  screenImage.classList.remove('showing')
  $('.tour').classList.add('playing')
  toggle.textContent='暂停预览'
  cancelAnimationFrame(reelFrame)
  followReel()
}
preview.onpause=()=>{
  cancelAnimationFrame(reelFrame)
  $('.tour').classList.remove('playing')
  toggle.textContent='播放预览'
}
toggle.onclick=()=>{
  if(!preview.paused) return reel.pause()
  if(!preview.classList.contains('showing')) preview.currentTime=starts[current]
  reel.play()
}
steps.forEach((step,i)=>step.onclick=()=>{
  reel.pause()
  selectStep(i)
  step.style.removeProperty('--progress')
  preview.classList.remove('showing')
  screenImage.classList.add('showing')
})
function showLarge(i) {
  const step=steps[(i+steps.length)%steps.length]
  $('dialog img').src='media/watch/'+step.dataset.slide+'.webp'
  $('dialog img').alt=step.querySelector('span').textContent
  $('.pager span').textContent=step.dataset.slide+' / '+steps.length
  return Number(step.dataset.slide)-1
}
let enlarged=0
$('#expand').onclick=()=>{
  enlarged=showLarge(current)
  lightbox.showModal()
  sync()
}
function advance(delta) {
  enlarged=showLarge(enlarged+delta)
  steps[enlarged].click()
}
$('.pager button:first-child').onclick=()=>advance(-1)
$('.pager button:last-child').onclick=()=>advance(1)
lightbox.onkeydown=e=>{
  if(e.key==='ArrowLeft') advance(-1)
  if(e.key==='ArrowRight') advance(1)
}

// Replay the simulated ratio against a fixed line. The first user interaction
// freezes the reading at the documented event, so 4.12 is always comparable.
const slider=$('#threshold')
const meter=$('.experiment')
const result=$('#result')
const ratio=$('#ratio')
const level=$('.signal')
const ticks=Array.from({length:56},(_,i)=>{
  const bar=document.createElement('i')
  bar.style.setProperty('--delay',(-.06*i)+'s')
  bar.style.setProperty('--height',Math.round(36+42*Math.abs(Math.sin(i*.78)*Math.cos(i*.31))+18*Math.sin(i*2.3)**2)+'%')
  level.appendChild(bar)
  return bar
})
let manual=false, meterVisible=false, elapsed=0, previousTime, meterFrame
function compare(value) {
  const above=value>=slider.valueAsNumber
  const label=above?'● 触发提醒':'未触发'
  if(result.textContent!==label) {
    meter.classList.toggle('quiet',!above)
    result.textContent=label
  }
  ratio.textContent=value.toFixed(2)
  const lit=Math.round((value-2)*ticks.length/4)
  ticks.forEach((bar,i)=>bar.classList.toggle('lit',i<lit))
}
function animateMeter(time) {
  elapsed=(elapsed+time-(previousTime ?? time))%8000
  previousTime=time
  // A quiet start, a short climb, a hold at the recorded peak, then a reset.
  const t=Math.max(0,Math.min(1,(elapsed-450)/3100,(8000-elapsed)/1100))
  const reading=(2.62+1.5*t*t*(3-2*t)).toFixed(2)
  if(ratio.textContent!==reading) compare(Number(reading))
  meterFrame=requestAnimationFrame(animateMeter)
}
function updateMeter() {
  cancelAnimationFrame(meterFrame)
  previousTime=undefined
  const running=meterVisible && active() && !manual
  meter.classList.toggle('replaying',running)
  if(running) meterFrame=requestAnimationFrame(animateMeter)
}
function setLine(user) {
  manual=user
  if(!manual) elapsed=0
  result.setAttribute('aria-live',user?'polite':'off')
  $('output').value=slider.valueAsNumber.toFixed(2)
  $('.scale').style.setProperty('--limit',(slider.valueAsNumber-2)*25+'%')
  compare(4.12)
  updateMeter()
}
slider.oninput=slider.onpointerdown=slider.onfocus=()=>setLine(true)
$('#reset').onclick=()=>{ slider.value=3.75;setLine(false) }
setLine(false)
inView(meter,visible=>{ meterVisible=visible;updateMeter() })

const player=$('.player video')
const filmControl=playback(player)
const films=$$('.versions button')
const sound=$('#sound')
function chooseFilm(option) {
  if(option.getAttribute('aria-pressed')==='true') return
  films.forEach(el=>el.setAttribute('aria-pressed',String(el===option)))
  const film=option.dataset.film
  const demo=film==='walkthrough'
  $('.versions').style.setProperty('--played',0)
  $('#film-description').textContent=demo?'从设定提醒到保存复盘 · 模拟版操作实录，附中文字幕':'《看一眼》 · 模拟行情与工作场景演绎'
  sound.hidden=demo
  player.muted=true
  player.poster=demo?'media/alert.jpg':'media/watch/1.webp'
  player.setAttribute('aria-label',demo?'从关注招商银行到保存复盘，模拟操作演示':'看一眼，18 秒有声宣传片')
  player.querySelector('source').src='media/'+film+'.mp4'
  player.querySelector('track')?.remove()
  if(demo) {
    const track=document.createElement('track')
    Object.assign(track,{kind:'captions',src:'media/walkthrough.zh.vtt',srclang:'zh',label:'简体中文',default:true})
    player.appendChild(track)
  }
  player.load()
}
for(const option of films) option.onclick=()=>{
  chooseFilm(option)
  filmControl.play()
}
player.onvolumechange=()=>{sound.textContent=player.muted || !player.volume?'开启声音':'静音'}
sound.onclick=()=>{
  const enable=player.muted || !player.volume
  if(!player.volume) player.volume=1
  player.muted=!enable
  if(enable) filmControl.play()
}
$('.watch').onclick=()=>{
  chooseFilm(films[0])
  player.currentTime=0
  player.muted=false
  filmControl.play()
}
player.ontimeupdate=()=>{
  if(player.duration) $('.versions').style.setProperty('--played',player.currentTime/player.duration)
}

inView($('.outro'),visible=>$('.outro').classList.toggle('visible',visible))
inView($('#overview'),visible=>$('.dial').classList.toggle('rest',!visible))
sync()

// A single entrance per element. Content is visible by default, including
// full-page captures, reduced motion and browsers without scroll effects.
const entrances=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) {
    if(!isIntersecting) continue
    entrances.unobserve(target)
    if(active()) target.classList.add('arrive')
  }
},{rootMargin:'0px 0px -5% 0px'})
for(const el of $$('.heading, .steps, .mount, #experiment > div, .player, #faq h2, details, .outro')) entrances.observe(el)
