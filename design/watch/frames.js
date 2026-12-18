// Direction studies, 1920 x 1200. Everything here is drawn locally, including the drafting exercise.
const W = 1920, H = 1200, TAU = Math.PI * 2
const orange = '#ff7118', paper = '#f8f6f0'
const sans = '"Helvetica Neue", Arial, "PingFang SC", sans-serif'
const mono = 'Menlo, monospace'
const frame = document.querySelector('canvas')
const ctx = frame.getContext('2d', { willReadFrequently: true })
function fill(color, x=0, y=0, w=W, h=H) {
  ctx.fillStyle = color
  ctx.fillRect(x,y,w,h)
}
function stroke(color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function path(points, color, width=1, background) {
  ctx.beginPath()
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
  if (background) {
    ctx.closePath()
    ctx.fillStyle = background
    ctx.fill()
  }
  if (color) stroke(color, width)
}
function ring(x,y,r,color,width=1,bg) {
  ctx.beginPath()
  ctx.arc(x,y,r,0,TAU)
  if (bg) {
    ctx.fillStyle = bg
    ctx.fill()
  }
  if (color) stroke(color,width)
}
function label(str,x,y,size,color=paper,weight=500,font=sans,spacing=0,align='left') {
  ctx.save()
  ctx.fillStyle=color
  ctx.font=weight+' '+size+'px '+font
  ctx.textAlign=align
  ctx.letterSpacing=spacing+'px'
  ctx.fillText(str,x,y)
  ctx.restore()
}
function gradient(g,stops) {
  stops.forEach(([p,c])=>g.addColorStop(p,c))
  return g
}
function glow(x,y,r,c) {
  fill(gradient(ctx.createRadialGradient(x,y,0,x,y,r),[[0,c],[1,c.slice(0,7)+'00']]),x-r,y-r,r*2,r*2)
}
function logo(x,y,r) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(-Math.PI/4)
  ctx.lineCap='round'
  for (let rad of [r,.565*r]) {
    ctx.beginPath()
    ctx.arc(0,0,rad,.49,TAU-.49)
    stroke(orange,.199*r)
  }
  path([[0,0],[1.08*r,0]],orange,.199*r)
  ring(0,0,.22*r,null,0,orange)
  ctx.restore()
}
function grain() {
  const image=ctx.getImageData(0,0,W,H)
  let seed=17
  for (let i=0;i<image.data.length;i+=4) {
    seed=Math.imul(seed,1664525)+1013904223 | 0
    const v=seed/2147483648*(image.data[i]<30?4:7)
    for(let j=i;j<i+3;j++) image.data[j]+=v
  }
  ctx.putImageData(image,0,0)
}
function beacon(x,y) {
  glow(x,y,215,'#ff410023')
  glow(x,y,95,'#ff540079')
  glow(x,y,49,'#ff5500dd')
  for (const [r,a] of [[115,'4a'],[70,'99'],[34,'ef']]) ring(x,y,r,orange+a,2)
  ring(x,y,17,orange,7,'#fff7c3')
}
function cover() {
  fill('#08090a')
  glow(1360,150,1200,'#58565588')
  ctx.save()
  ctx.translate(1540,675)
  // Lathed bezel, recessed glass and engraved bearing scale.
  const bevel=gradient(ctx.createConicGradient(-Math.PI,0,0),[
    [0,'#161616'],[.07,'#565452'],[.114,'#a3a19c'],[.18,'#393838'],
    [.235,'#1a1b1b'],[.36,'#737575'],[.65,'#0a0b0c'],[.87,'#53514e'],[1,'#161616']])
  for(const [r,c] of [[807,'#070707'],[799,bevel],[789,'#0b0b0b'],[766,'#272624'],[757,bevel],[747,'#101111'],[726,bevel],[723,'#151515'],[638,'#000'],[633,bevel],[628,'#030405']]) {
    ring(0,0,r,null,0,c)
  }
  for(let r=642;r<=796;r+=3) ring(0,0,r,'#eeeeee0b')
  for(let i=0;i<480;i++) {
    ctx.rotate(TAU/480)
    path([[770,0],[787,0]],'#0009',6)
    path([[770,3],[787,3]],'#fff3',1.8)
    const major=i%20===19
    const bright=i>=288 && i<340
    path([[major?659:i%5===4?676:692,0],[709,0]],bright?orange:major?'#e3e1dc':'#868683',major?5:2)
  }
  ctx.beginPath()
  ctx.arc(0,0,617,0,TAU)
  ctx.clip()
  fill('#0b0e10',-620,-620,1240,1240)
  glow(-270,-365,720,'#3a393479')
  for(let x=-600;x<=600;x+=30) for(let y=-600;y<=600;y+=30) ring(x,y,1.35,null,0,'#bbb7ab45')
  for(let i=0;i<24;i++) {
    ctx.rotate(TAU/24)
    path([[0,0],[615,0]],'#e9ceb622',1.4)
  }
  for(let r=100;r<=600;r+=100) ring(0,0,r,'#d7c7b641',1.7)
  const angle=-2.17
  const sweep=gradient(ctx.createConicGradient(angle,0,0),[[0,'#ff510000'],[.71,'#ff510000'],[.94,'#fb59004a'],[.99,'#ff6400a0'],[1,'#ff8000e8']])
  fill(sweep,-620,-620,1240,1240)
  ctx.save()
  ctx.rotate(angle)
  path([[0,0],[620,0]],'#ff5700',10)
  path([[0,0],[620,0]],'#ffcb83',3)
  ctx.restore()
  for(let i=0;i<180;i++){
    ctx.rotate(TAU/180)
    path([[i%5===0?576:589,0],[600,0]],'#e0d5c688',2)
  }
  ring(0,0,22,'#ff841f',4,'#42200b')
  ring(0,0,9,null,0,orange)
  beacon(445*Math.cos(angle),445*Math.sin(angle))
  ctx.restore()
  fill(gradient(ctx.createLinearGradient(0,0,1190,0),[[0,'#070809'],[.4,'#090a0b'],[.65,'#08090be8'],[1,'#090a0b00']]))
  logo(180,427,55)
  label('PulseRadar',115,674,167,paper,650,sans,-8)
  label('自选股自动盯盘',126,790,65,'#e7e5df',500,sans,6)
}
function crossing(progress=1) {
  fill('#0c0d0f')
  glow(1480,490,1050,'#80320044')
  for(let x=0;x<W;x+=80) path([[x,0],[x,H]],'#e0dacf10',1)
  for(let y=0;y<H;y+=80) path([[0,y],[W,y]],'#e0dacf10',1)
  for(let x=0;x<W;x+=16) {
    const h=x%160===0?47:x%80===0?31:15
    path([[x,1100],[x,1100-h]],'#a6a298aa',2)
  }
  label('招商银行',113,172,71,paper,600)
  label('600036   /   模拟行情',480,169,49,'#a4a4a0',500)
  if(progress===1) {
    label('量比',116,409,65,'#b2b1aa')
    label('4.12',312,419,190,orange,600,sans,-8)
    label('倍',690,409,68,orange)
  } else label('量比监测中',113,405,95,paper,550,sans,-3)
  const points=[[0,962],[120,914],[170,922],[270,867],[350,900],[480,817],[600,833],[680,801],[750,814],[860,715],[907,732],[978,675],[1050,709],[1120,662],[1210,669],[1320,530],[1360,554],[1510,310]]
  const area=gradient(ctx.createLinearGradient(0,300,0,1040),[[0,'#ff7e19ac'],[.5,'#ff550038'],[1,'#ff550000']])
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,progress===1?W:progress*1510,1200)
  ctx.clip()
  path([...points,[1510,1040],[0,1040]],null,0,area)
  ctx.restore()
  ctx.setLineDash([17,15])
  path([[0,600],[W,600]],'#e5ddd5aa',3)
  if(progress===1) path([[1510,310],[1510,1100]],'#ff762883',2)
  ctx.setLineDash([])
  fill('#eceae4',110,545,510,107)
  label('提醒线  3.75 倍',149,620,61,'#131313',600)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,progress===1?W:progress*1510,1200)
  ctx.clip()
  ctx.lineJoin='round'
  ctx.shadowColor=orange
  ctx.shadowBlur=26
  path(points,orange,10)
  ctx.shadowBlur=0
  path(points,'#ffae63',3)
  ctx.restore()
  if(progress<1) return
  beacon(1510,310)
  label('14:36',1510,176,73,paper,550,mono,-3,'center')
}

function drawing(progress=1) {
  fill('#e5e1d6')
  const iso=([x,y,z])=>[630+x-y,800+(x+y)*.47-z]
  const ink='#5b574f'
  function prism(x,y,z,w,d,h) {
    const u=x+w,v=y+d,t=z+h
    for(let [points,side] of [
      [[[x,v,z],[u,v,z],[u,v,t],[x,v,t]],'#c0bcae'],
      [[[u,y,z],[u,v,z],[u,v,t],[u,y,t]],'#99958a'],
      [[[x,y,t],[u,y,t],[u,v,t],[x,v,t]],'#f6f4eb']
    ]) path(points.map(iso),ink,2,side)
  }
  for(let n=-2000;n<2600;n+=80) {
    for(let v of [-1,1]) path([[0,n],[W,n+v*W*.47]],'#70645825',1)
  }
  for (let [x,y] of [[-430,-320],[350,-320],[-430,240],[350,240],[-340,-200],[250,-200],[-340,142],[250,142]]) {
    const left=iso([x,y,0])[0]
    ctx.setLineDash([11,7])
    path([[left,0],[left,H]],'#645d4b99',1.5)
    ctx.setLineDash([])
  }
  prism(-430,-320,-80,780,560,60)
  for (let z of [0,350,700]) {
    prism(-430,-320,z,780,560,24)
    if (z===700) break
    prism(-320,-180,z+24,370,301,210)
    prism(85,-180,z+24,180,170,210)
    for(let i=0;i<20;i++) prism(-360+i*31,147,z+24,7,38,212)
    for(let i=0;i<12;i++) prism(275,-205+i*31,z+24,31,7,212)
    prism(-380,-250,z+236,700,465,10)
  }
  for (let i=0;i<14;i++) prism(185,240+20*i,-48-i*8,165,20,50)
  path([[0,290],[1000,760],[1936,320]],'#71695f99',1)
  path([[0,1014],[505,1251]],'#71695f99',1)
  path([[1207,1024],[1920,689]],'#71695f99',1)
  label('A  —  03',1434,1048,86,'#7a766d',400,sans,-3)
  label('AXONOMETRIC STUDY',1438,1099,27,'#7a766d',400,mono,2)
  // Selected edge and drafting cursor.
  const corner=iso([350,240,24]), q=iso([350,-320,24])
  const p=progress<=1 ? iso([350,-320+560*progress,24]) : iso([350-780*(progress-1),240,24])
  path(progress<=1 ? [p,q] : [p,corner,q],'#ee5617',6)
  for(const [x,y] of [p,q])fill('#fb6b13',x-9,y-9,18,18)
  ctx.save()
  ctx.translate(p[0]+4,p[1]+5)
  path([[0,0],[12,75],[27,55],[46,88],[61,79],[42,48],[69,46]],paper,4,'#191918')
  ctx.restore()
}
function result() {
  drawing()
  ctx.save()
  ctx.translate(670,235)
  ctx.shadowColor='#160f0954'
  ctx.shadowBlur=78
  ctx.shadowOffsetY=44
  ctx.beginPath()
  ctx.roundRect(0,0,1130,548,55)
  ctx.fillStyle=gradient(ctx.createLinearGradient(0,0,980,570),[[0,'#26272a'],[1,'#0c0d10']])
  ctx.fill()
  ctx.shadowColor='transparent'
  stroke('#ffffff50',2)
  logo(102,98,37)
  label('PulseRadar',170,116,52,paper,600,sans,-2)
  label('14:36',1052,116,53,'#d0d0cc',450,mono,-2,'right')
  path([[71,182],[1052,182]],'#ffffff2e',2)
  label('招商银行',66,320,100,paper,600,sans,-3)
  label('量比突变',522,315,77,orange,550,sans,1)
  label('量比 4.12 倍',70,454,72,paper,500)
  label('提醒线 3.75 倍',544,454,72,'#bebebb',500)
  ctx.restore()
  fill('#e5e1d6ee',1230,66,570,87)
  label('模拟提醒  /  画面演绎',1770,128,50,'#4d493e',500,sans,1,'right')
}
function draw(index) {
  ctx.save()
  const scene = [cover, crossing, result, drawing][index]
  scene()
  ctx.restore()
  grain()
}

// Only the timed study uses these intermediate frames. Gallery exports stay static.
function sketch(i,t) {
  ctx.save()
  if(i===1) {
    drawing(Math.min(1,(t-2)/3.7))
    if(t<4.4) {
      ctx.globalAlpha=Math.min(1,(4.4-t)/.3)
      fill('#111214',918,180,1002,155)
      label('招商银行   /   量比 ≥ 3.75 倍',978,279,63,paper,500)
    }
  } else if(i===2) {
    crossing(Math.min(1,.18+.82*(t-6)/2.65))
  } else if(i===4) {
    drawing(1+Math.max(0,t-13.35)*.52)
  }
  ctx.restore()
}
