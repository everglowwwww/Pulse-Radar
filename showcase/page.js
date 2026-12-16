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
function motion(stop) {
  document.body.classList.toggle('paused',stop)
  $('#motion').setAttribute('aria-label',stop?'播放动效':'暂停动效')
}
motion(matchMedia('(prefers-reduced-motion:reduce)').matches)
$('#motion').onclick=()=>motion(!document.body.classList.contains('paused'))
drawFace()

const screenImage=$('.work-screen img')
const preview=$('#preview')
function stopPreview() {
  preview.pause()
  preview.classList.remove('showing')
  screenImage.classList.add('showing')
  $('#preview-toggle').textContent='▶ 播放 12 秒预览'
}
preview.onended=stopPreview
$('#preview-toggle').onclick=()=>{
  if(!preview.paused) return stopPreview()
  player.pause()
  screenImage.classList.remove('showing')
  preview.classList.add('showing')
  $('#preview-toggle').textContent='■ 停止预览'
  preview.currentTime=0
  preview.play().catch(stopPreview)
}
const steps=$$('.steps button')
for(const step of steps) step.onclick=()=>{
  stopPreview()
  steps.forEach(el=>el.setAttribute('aria-pressed',String(el===step)))
  screenImage.src='media/'+step.dataset.slide+'.jpg'
  screenImage.alt=step.querySelector('span').textContent
}
const lightbox=$('dialog')
$('#expand').onclick=()=>{
  stopPreview()
  $('dialog img').src=screenImage.src
  $('dialog img').alt=screenImage.alt
  lightbox.showModal()
}
lightbox.onclick=()=>lightbox.close()

const slider=$('#threshold')
function compare() {
  const above=slider.valueAsNumber<=4.12
  $('.experiment').classList.toggle('quiet',!above)
  $('#result').textContent=above?'● 触发提醒':'未触发'
  $('output').value=slider.valueAsNumber.toFixed(2)
  $('.scale').style.setProperty('--limit',(slider.valueAsNumber-2)*25+'%')
}
slider.oninput=compare
$('#reset').onclick=()=>{ slider.value=3.75;compare() }
compare()

const player=$('.player video')
player.onplay=stopPreview
const films=$$('.versions button')
for(const option of films) option.onclick=()=>{
  if(option.getAttribute('aria-pressed')==='false') {
    films.forEach(el=>el.setAttribute('aria-pressed',String(el===option)))
    const film=option.dataset.film
    player.querySelector('source').src='media/'+film+'.mp4'
    player.querySelector('track')?.remove()
    if(film==='walkthrough') {
      const track=document.createElement('track')
      Object.assign(track,{kind:'captions',src:'media/walkthrough.zh.vtt',srclang:'zh',label:'简体中文',default:true})
      player.appendChild(track)
    }
    player.load()
  }
  player.play().catch(()=>{}) // Native controls remain available.
}
$('.watch').onclick=()=>player.play().catch(()=>{})
