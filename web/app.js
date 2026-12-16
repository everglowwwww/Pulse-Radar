'use strict'

const $ = (selector, root = document) => root.querySelector(selector)
const app = $('#app'), sheet = $('#sheet'), notice = $('#notice')
const paths = {
  radar:'<circle cx="12" cy="12" r="2"/><path d="M16.4 7.6a6.2 6.2 0 0 1 0 8.8m-8.8 0a6.2 6.2 0 0 1 0-8.8m11.5-2.7a10 10 0 0 1 0 14.2m-14.2 0a10 10 0 0 1 0-14.2"/>',
  wave:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  history:'<path d="M3 11a9 9 0 1 1 2.3 7M3 5v6h6M12 7v5l3.5 2"/>',
  bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  bell:'<path d="M5.6 9a6.4 6.4 0 0 1 12.8 0c0 6.5 2.6 5.6 2.6 7.5 0 .6-.5 1-1.2 1H4.2c-.7 0-1.2-.4-1.2-1C3 14.6 5.6 15.5 5.6 9ZM10 21a3 3 0 0 0 4 0"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  bolt:'<path d="M14 2 4.5 13H11l-1 9 9.5-12H13Z"/>',
  edit:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  volume:'<path d="M4 20v-5m5 5V9m5 11V5m5 15V2" stroke-width="2.6"/>',
  speed:'<path d="m2 17 6.5-7 4.5 4 8.5-9M15 5h6.5v6.5"/>',
  above:'<circle cx="12" cy="12" r="8.7"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  below:'<path d="m2 7 6.5 7 4.5-4 8.5 9M15 19h6.5v-6.5"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  good:'<path d="M6 10H3v11h3m0-11 5-7a2 2 0 0 1 3 1l-1 5h6a2 2 0 0 1 2 2l-2 8a2.5 2.5 0 0 1-2 2H6Z"/>',
  bad:'<g transform="rotate(180,12,12)"><path d="M6 10H3v11h3m0-11 5-7a2 2 0 0 1 3 1l-1 5h6a2 2 0 0 1 2 2l-2 8a2.5 2.5 0 0 1-2 2H6Z"/></g>',
  reset:'<path d="M3 11a9 9 0 1 1 2.3 7M3 5v6h6"/>',
  done:'<path d="m2 12 5 5L17 7m-7 8 2 2L22 7"/>'
}
function icon(name,size=19,filled=false) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${paths[name]}</svg>`
}
function escapeText(str) {
  return String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
const tabs = {monitor:['radar','监控台'], alerts:['wave','异动记录'], review:['bookmark','我的复盘']}
const portfolio = document.documentElement.hasAttribute('data-portfolio') ||
  new URLSearchParams(location.search).get('portfolio') === '1'
const storageKey = portfolio ? 'pulse-radar.portfolio.v1' : 'pulse-radar.demo.v1'
let persistent = true
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (data && Array.isArray(data.stocks) && Array.isArray(data.alerts) && data.alerts.length) return data
  } catch { persistent = false }
  return Market.initial()
}
let live=false, state
let range = 0, filter = 'all', toastTimeout
const current = () => state.stocks.find(s=>s.code === state.selected)
const eventById = id => state.alerts.find(e=>String(e.id) === String(id))
const activeTab = () => Object.hasOwn(tabs,location.hash.slice(1)) ? location.hash.slice(1) : 'monitor'
const money = n => Number.isFinite(n) ? n.toFixed(2) : '—'
const signed = n => (n>=0 ? '+' : '') + money(n)
const percent = (price,close) => (price/close-1)*100
const direction = n => n>=0 ? 'rise' : 'fall'
const timeLabel = e => e.displayTime || ((e.day===state.day ? '' : `${state.day-e.day} 天前 · `) + Market.time(e.at))
const eventTitle = e => e.label || Market.types[e.type]
const codeLabel = code => `${Market.exchange(code)} ${code}`

function persist() {
  try {
    if(live) Live.save()
    else localStorage.setItem(storageKey,JSON.stringify(state))
  }
  catch { persistent = false }
}
function shell() {
  document.body.classList.toggle('live',live)
  document.querySelectorAll('.mode button').forEach(button=>
    button.setAttribute('aria-pressed',String(button.dataset.id===(live?'live':'demo'))))
  const tab = activeTab()
  $('#tabs').innerHTML = Object.entries(tabs).map(([key,[glyph,title]]) =>
    `<a href="#${key}" ${key===tab?'aria-current="page"':''}>${icon(glyph,18)}${title}</a>`).join('')
  const unread = state.alerts.filter(e=>!e.read).length
  $('#bell').innerHTML = icon('bell',21)+(unread ? '<i></i>' : '')
  $('#bell').setAttribute('aria-label',`未读提醒 ${unread} 条`)
  document.title = 'PulseRadar · ' + tabs[tab][1]
}
function showNotice(title, body='', action='', label='', id='') {
  clearTimeout(toastTimeout)
  notice.innerHTML = `<div class="toast">
    <span class="event-icon">${icon(action==='detail'?'bell':'check',20)}</span>
    <div><strong>${title}</strong>${body?`<p>${body}</p>`:''}</div>
    ${action?`<button class="link" data-do="${action}" data-id="${id}">${label}</button>`:''}
    <button data-do="dismiss" class="icon-button" aria-label="关闭通知">${icon('close',16)}</button></div>`
  toastTimeout = setTimeout(()=>notice.replaceChildren(),action ? 8500 : 3000)
}

function spark(s) {
  if(!s.prices.length) return `<span data-spark="${s.code}"></span>`
  const data = s.prices.filter((_,i)=>i%3===0)
  data.push(s.prices.at(-1))
  const low = Math.min(...data), spread = Math.max(...data)-low || 1
  const points = data.map((v,i)=>`${(i/(data.length-1)*90).toFixed(1)},${(28-(v-low)/spread*24).toFixed(1)}`)
  return `<svg class="spark ${direction(data.at(-1)-s.close)}" viewBox="0 0 90 32" preserveAspectRatio="none" aria-hidden="true">
    <polyline fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" points="${points.join(' ')}"/></svg>`
}
function watchlist() {
  return `<section class="panel watch">
    <div class="section-title"><h2>我的关注 <small>${state.stocks.length}</small></h2>
      <button class="icon-button" data-do="manage" title="管理关注" aria-label="管理关注">${icon('edit',20)}</button>
    </div>
    <div class="stocks">${state.stocks.map(s=>{
      const price = live ? s.last : s.prices.at(-1)
      return `<button class="stock" data-do="select" data-id="${s.code}" aria-pressed="${s===current()}">
        <span class="stack"><strong>${s.name}</strong><small>${s.code}</small></span>
        ${spark(s)}
        <span class="stack numeric"><strong>${price?money(price):"—"}</strong>
        ${price?`<small class="${direction(price-s.close)}">${signed(percent(price,s.close))}%</small>`:'<small>暂无报价</small>'}</span>
      </button>`
    }).join('')}</div></section>`
}
function chartPanel(s) {
  const prices = live ? null : Market.series(s,range)
  const price = live ? s.last : prices.at(-1), ref = !live && range ? prices[0] : s.close
  const metrics = live ? [
    ['今开',s.open?money(s.open):'—'],['最高',s.high?money(s.high):'—'],['最低',s.low?money(s.low):'—'],
    ['量比',money(s.ratio)],['换手率',money(s.turnover)+'%'],['成交额',money(s.amount)+' 亿']
  ] : [
    ['今开',money(s.prices[0])],['最高',money(Math.max(...s.prices))],
    ['最低',money(Math.min(...s.prices))],['量比',money(s.ratio)],
    ['换手率',money(s.turnover)+'%'],['成交额',money(s.amount)+' 亿']
  ]
  return `<section class="panel hero">
    <div class="stock-head">
      <div class="hero-name"><h2>${s.name}</h2><span>${codeLabel(s.code)}</span>
        <button class="icon-button" data-do="edit" data-id="${s.code}" title="设置提醒" aria-label="设置${s.name}提醒">${icon('bell',17)}</button>
      </div>
      <div class="period">${['分时','5日','1月','3月'].map((label,index)=>
        `<button data-do="period" data-id="${index}" aria-pressed="${index===range}">${label}</button>`).join('')}</div>
      <div class="quote"><b>${money(price)}</b><span class="${direction(price-ref)}">${signed(price-ref)}<span>${signed(percent(price,ref))}%</span></span></div>
    </div>
    ${live?Live.meta(s):''}
    <div id="chart"><canvas aria-label="${s.name}${live?'':'模拟'}价格走势"></canvas><div id="cross" hidden></div></div>
    <dl class="metrics">${metrics.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  </section>`
}

// Chart coordinates stay in CSS pixels, including the HTML alert marker.
function drawChart() {
  const host = $('#chart')
  if (!host || !host.clientWidth) return
  const canvas = $('canvas',host), ctx = canvas.getContext('2d')
  const w = host.clientWidth, h = host.clientHeight, dpr = window.devicePixelRatio || 1
  const s = current()
  const points = live ? Live.chart(s,range) : null
  const values = live ? points.map(p=>p[1]) : Market.series(s,range)
  $('.chart-state',host)?.remove()
  if(live && !values.length) {
    const note=document.createElement('span')
    note.className='chart-state'
    note.textContent=(range?s.dailyError:s.pointsError) || '正在获取走势…'
    host.append(note)
    return
  }
  canvas.width = w*dpr
  canvas.height = h*dpr
  ctx.scale(dpr,dpr)
  const compact = w<520
  const left = 2, right = w-(compact ? 48 : 57), top = 24, bottom = h-49
  const min = Math.min(...values), max = Math.max(...values)
  const tick = Math.max(.01,(max-min)/3.8)
  const unit = 10**Math.floor(Math.log10(tick))
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n=>n*unit>=tick) * unit
  const ceiling = Math.ceil(max/step)*step
  const count = Math.max(4,Math.ceil((ceiling-min)/step))
  const total = range ? Math.max(1,values.length-1) : 240
  const minuteIndex = time=>{
    const [hour,minute]=time.split(':').map(Number)
    return hour*60+minute-570-(hour>=13?90:0)
  }
  const x = i => left + (right-left)*i/total
  const liveEvent=live && !range && state.alerts.find(e=>e.code===s.code && e.stamp.slice(0,10)===s.chartDate)
  const pointIndex=liveEvent ? points.findIndex(p=>p[0]===liveEvent.stamp.slice(11,16)) : -1
  const alert = live ? (pointIndex<0 ? null : {...liveEvent,at:pointIndex,price:values[pointIndex]}) :
    !range && state.alerts.find(a=>a.code===s.code && a.day===state.day && values[a.at]===a.price)
  const plotTop = alert && (ceiling-alert.price)/(step*count)<.14 ? 47 : top
  const y = v => plotTop+(bottom-plotTop)*(ceiling-v)/(step*count)
  const line = (x1,y1,x2,y2,color) => {
    ctx.beginPath()
    ctx.moveTo(x1,y1)
    ctx.lineTo(x2,y2)
    ctx.strokeStyle=color
    ctx.stroke()
  }
  ctx.font = `${compact?11:12}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`
  ctx.textAlign='right'
  ctx.textBaseline='middle'
  ctx.fillStyle='#949499'
  ctx.setLineDash([3,5])
  for(let i=0;i<=count;i++) {
    const value = ceiling-step*i
    const py = Math.round(y(value))+.5
    line(left,py,right,py,'#303033')
    ctx.fillText(money(value),w,py)
  }
  const labels = live && range ?
    Array.from({length:Math.min(compact?3:5,points.length)},(_,i)=>
      points[Math.round(i*total/(Math.min(compact?3:5,points.length)-1 || 1))][0].slice(5)) : [
    ['09:30','10:30','11:30 / 13:00','14:00','15:00'],
    ['5 日前','4 日前','3 日前','2 日前','今天'],
    ['1 个月前','3 周前','2 周前','1 周前','今天'],
    ['3 个月前','2 个月前','1 个月前','今天']
  ][range]
  labels.forEach((label,i)=>{
    if(compact && labels.length===5 && i%2) return
    ctx.textAlign = i===0?'left':i===labels.length-1?'right':'center'
    ctx.fillText(label,x(total*i/(labels.length-1 || 1)),h-8)
  })
  ctx.setLineDash([])
  ctx.lineJoin='round'
  ctx.lineCap='round'
  const pointX=i=>x(live && !range?minuteIndex(points[i][0]):i)
  const path = new Path2D()
  values.forEach((p,i)=>i ? path.lineTo(pointX(i),y(p)) : path.moveTo(pointX(i),y(p)))
  const fill = ctx.createLinearGradient(0,top,0,bottom+18)
  fill.addColorStop(0,'rgba(255,114,15,.32)')
  fill.addColorStop(.6,'rgba(255,114,15,.10)')
  fill.addColorStop(1,'rgba(255,114,15,0)')
  const end = values.length-1
  const area = new Path2D(path)
  area.lineTo(pointX(end),bottom+20)
  area.lineTo(pointX(0),bottom+20)
  ctx.fillStyle=fill
  ctx.fill(area)
  const rnd = !live && Market.random(Number(s.code))
  const peakVolume = live && Math.max(1,...points.map(p=>p[2]))
  for(let i=0;i<=end;i+=compact && !range?2:1) {
    const r = !live && rnd()
    const burst = Math.abs(i-alert?.at)<4 || i<8
    ctx.fillStyle = burst ? '#af591f' : '#704224'
    const height = live ? points[i][2]/peakVolume*22 : 2+r*r*(burst?21:13)
    const barWidth = Math.min(8,Math.max(1,(right-left)/total*(compact && !range?1.38:.65)))
    ctx.fillRect(pointX(i)-barWidth/2,h-26,barWidth,-height)
  }
  ctx.lineWidth = compact ? 1.8 : 2.25
  ctx.strokeStyle='#ff7919'
  ctx.stroke(path)
  const dot = (i,r,c) => {
    ctx.beginPath()
    ctx.arc(pointX(i),y(values[i]),r,0,Math.PI*2)
    ctx.fillStyle=c
    ctx.fill()
  }
  dot(end,9,'#ff79192e')
  dot(end,4.5,'#ff7b18')
  $('.marker',host)?.remove()
  if(alert) {
    const marker = document.createElement('button')
    marker.className='marker'
    marker.dataset.do='detail'
    marker.dataset.id=alert.id
    marker.innerHTML=icon('bolt',14,true)+eventTitle(alert)
    marker.setAttribute('aria-label',timeLabel(alert)+' '+eventTitle(alert)+'，查看原因')
    host.append(marker)
    const px=pointX(alert.at), py=y(values[alert.at])
    const mw = marker.offsetWidth, mh = marker.offsetHeight
    const mx = Math.max(0,Math.min(px-mw*.65,right-mw))
    // Allow for neighbouring peaks beneath the entire label, not just the trigger point.
    const underLabel = values.filter((_,i)=>pointX(i)>=mx-3 && pointX(i)<=mx+mw+3)
    const my = Math.max(0,Math.min(py-mh-24, y(Math.max(...underLabel))-mh-10))
    marker.style.left=mx+'px'
    marker.style.top=my+'px'
    ctx.lineWidth=1
    ctx.setLineDash([2,3])
    line(px,my+mh,px,py,'#ff7b18')
    dot(alert.at,4.7,'#ff7919')
    dot(alert.at,2.4,'#171719')
  }
  const cross = $('#cross')
  cross.hidden=true
  canvas.onpointermove = ev => {
    const i = values.reduce((best,_,j)=>Math.abs(ev.offsetX-pointX(j))<Math.abs(ev.offsetX-pointX(best))?j:best,0)
    const p = values[i]
    const stamp = live ? escapeText(points[i][0]) : range ? '区间涨跌 '+signed(percent(p,values[0]))+'%' : Market.time(i)
    cross.innerHTML=`<span>${stamp}　<b>${money(p)}</b></span>`
    cross.hidden=false
    cross.style.left=pointX(i)+'px'
    cross.firstChild.style.left= Math.min(w-pointX(i)-cross.firstChild.offsetWidth,Math.max(-pointX(i),-64))+'px'
  }
  canvas.onpointerleave = canvas.onpointercancel = ()=> cross.hidden=true
}
const observer = new ResizeObserver(drawChart)

function evidence(e) {
  if(e.info) return e.info
  const threshold = money(e.limit)
  switch(e.type) {
    case 'volume':
      return {summary:`量比达 ${money(e.ratio)} 倍，超过 ${threshold} 倍阈值`,
        short:`量比 ${money(e.ratio)} 倍 · 阈值 ${threshold} 倍`,
        metric:'量比', value:money(e.ratio)+' 倍', rule:`量比 ≥ ${threshold} 倍`,
        why:`成交活跃度超过了你设置的提醒线。量比反映成交速度相对近期平均水平的变化，单靠它无法判断涨跌方向。`}
    case 'speed': {
      const move = signed(percent(e.price,e.base))
      return {summary:`5 分钟上涨 ${move.slice(1)}%，超过 ${threshold}% 阈值`,
        short:`5 分钟 ${move} · 阈值 ${threshold}%`,
        metric:'5 分钟涨幅', value:move+'%',rule:`5 分钟涨幅 ≥ ${threshold}%`,
        why:`5 分钟内，价格从 ${money(e.base)} 元升至 ${money(e.price)} 元。这里比较的是两次采样价格，和相对昨收的日涨跌幅口径不同。`}
    }
    default: {
      const up = e.type==='above'
      return {summary:`股价 ${money(e.price)} 元，${up?'达到目标价':'跌破提醒价'} ${threshold} 元`,
        short:`${money(e.price)} 元 · ${up?'目标价':'提醒价'} ${threshold} 元`,
        metric:'触发时价格', value:money(e.price)+' 元',rule:`股价 ${up?'≥':'≤'} ${threshold} 元`,
        why:`价格已${up?'高于':'低于'}设定价位 ${money(Math.abs(e.price-e.limit))} 元。这条提醒只检查你关注的价格，和成交量、当日涨跌幅无关。`}
    }
  }
}

function empty(title, body, action, label, ic='bookmark') {
  return `<div class="empty">${icon(ic,35)}<h3>${title}</h3><p>${body}</p>
    <button class="btn" data-do="${action}">${label}</button></div>`
}
function row(e,review=false) {
  const action = review ? 'feedback' : 'detail'
  const title = review ? (e.feedback || e.note ? '查看复盘':'写复盘') : '查看原因'
  const info=evidence(e)
  return `<div class="record ${review?'reviewing':''}">
    <button class="row-main" data-do="${action}" data-id="${e.id}">
      <span class="event-icon ${e.type}">${icon(e.type,19)}${!e.read && !review?'<i></i>':''}</span>
      <span class="row-name"><strong>${e.name}</strong><small>${e.code}</small></span>
      <span class="event-type">${eventTitle(e)}</span>
      <span class="row-text"><span>${info.summary}</span><span>${info.short}</span></span>
      <time>${timeLabel(e)}</time>
      <span class="row-action">${title} ${icon('arrow',15)}</span>
    </button>
    <button class="icon-button save" data-do="save" data-id="${e.id}" aria-pressed="${e.saved}" aria-label="${e.name}${e.saved?'移出复盘':'加入复盘'}" title="${e.saved?'移出复盘':'加入复盘'}">${icon('bookmark',19,e.saved)}</button>
    ${review?`<div class="review-summary"><span>${e.feedback || '待评价'}</span>${e.note?escapeText(e.note):'暂无笔记'}</div>`:''}
  </div>`
}

function render() {
  const tab = activeTab()
  const saved = state.alerts.filter(e=>e.saved)
  observer.disconnect()
  shell()
  if(tab==='monitor') {
    const selected = current()
    app.innerHTML=`<div class="page-title">
      <div class="headline"><h1>盘中雷达</h1>
      ${live?`<span class="status ${Live.status()==='交易中'?'':'idle'}"><i></i>${Live.status()}</span>`:selected?`<span class="status"><i></i>模拟中<span>${Market.time(state.minute)}</span></span>`:''}</div>
      <div class="actions">
        ${live?`<button class="btn refresh" data-do="refresh" ${state.loading?'disabled':''}>${icon('reset',17)}${state.loading?'刷新中':'刷新行情'}</button>`:selected?`<button class="btn simulate" data-do="simulate" title="触发${selected.name}的提醒条件">${icon('bolt',17)}模拟异动</button>`:''}
        <button class="btn primary" data-do="add">${icon('plus',19)}添加关注</button>
      </div>
    </div>
    ${live?Live.messages():''}
    ${selected?`<div class="dashboard">${live && !selected.last?
      `<section class="panel">${empty(selected.name+' · 暂无报价','可能停牌或数据暂不可用','refresh','刷新行情','wave')}</section>`:
      chartPanel(selected)}${watchlist()}</div>`:live && (state.error || state.loading)?'':
      `<section class="panel">${empty('还没有关注股票','选择一只股票，设置第一次提醒。','add','添加关注','radar')}</section>`}
    <section class="panel feed">
      <div class="section-title"><h2>最新异动</h2>
        <a class="secondary-link" href="#alerts">查看全部 ${icon('arrow',15)}</a></div>
      ${state.alerts.slice(0,3).map(e=>row(e)).join('') || '<p class="quiet">暂无异动记录</p>'}
    </section>`
    if(selected) {
      if($('#chart')) observer.observe($('#chart'))
      const list = $('.stocks'), active = $('.stock[aria-pressed="true"]')
      list.scrollTop = Math.max(0,active.offsetTop+active.offsetHeight-list.clientHeight)
    }
  } else {
    const review = tab==='review'
    const options = review ? {all:'全部',pending:'待评价',yes:'有用',no:'无用'} : {all:'全部', unread:'未读', saved:'已加入复盘'}
    const matches = {pending:e=>!e.feedback,yes:e=>e.feedback==='有用',no:e=>e.feedback==='无用', unread:e=>!e.read,saved:e=>e.saved}
    const records = review?saved:state.alerts
    const entries = records.filter(matches[filter] || (()=>true))
    app.innerHTML=`<div class="page-title">
      <div class="headline"><h1>${tabs[tab][1]}</h1><span class="count">${records.length} 条</span></div>
      ${!review && state.alerts.some(e=>!e.read)?`<button class="btn" data-do="read">${icon('done',18)}全部已读</button>`:''}
    </div>
    ${live?Live.messages():''}
    <section class="panel feed archive">
      <div class="filters">${Object.entries(options).map(([key,label])=>
        `<button data-do="filter" data-id="${key}" aria-pressed="${key===filter}">${label}</button>`).join('')}</div>
      ${entries.length ? entries.map(e=>row(e,review)).join('') :
        (review && !saved.length ? empty('还没有复盘记录','在异动记录里点击书签，把想回看的提醒放到这里。','all','浏览异动记录') :
          !records.length?empty('暂无异动记录','检测到异动后，提醒会出现在这里。','monitor','返回监控台','wave'):empty('暂无匹配的记录','换个筛选条件，看看其他提醒。','clear','显示全部','history'))}
    </section>`
  }
  app.insertAdjacentHTML('beforeend',`<footer>${persistent?(live?'腾讯财经 · 真实行情可能延迟':'模拟数据仅供体验'):'本次体验无法保存到本地'}<span>·</span>不构成投资建议</footer>`)
}
function navigate(tab,nextFilter='all') {
  filter=nextFilter
  notice.replaceChildren()
  if(activeTab()===tab) {
    render()
    window.scrollTo(0,0)
  } else location.hash=tab
}
window.addEventListener('hashchange',()=>{
  if(sheet.open) sheet.close()
  notice.replaceChildren()
  if(filter!=='unread' || activeTab()!=='alerts') filter='all'
  render()
  window.scrollTo(0,0)
})

function dialog(title,content,style='') {
  notice.replaceChildren()
  sheet.className=style
  sheet.innerHTML=`<div class="dialog-head"><h2 id="sheet-title">${title}</h2>
    <button class="icon-button" data-do="close" aria-label="关闭">${icon('close',20)}</button></div>${content}`
  if(!sheet.open) sheet.showModal()
  sheet.scrollTop=0
  $('[autofocus]',sheet)?.focus()
}
function picker() {
  if(live) return Live.picker()
  dialog('添加关注',`<label class="search">${icon('search',19)}
    <input id="query" autocomplete="off" autofocus placeholder="搜索股票名称或 6 位代码" aria-label="搜索股票"></label>
    <p class="caption" id="suggest">模拟股票</p><div class="choices" id="results"></div>`)
  const query=$('#query')
  function list() {
    const term=query.value.trim()
    const candidates=Object.values(Market.symbols).filter(s=>
      s.name.includes(term) || codeLabel(s.code).toLowerCase().includes(term.toLowerCase()))
    const followed = s=>state.stocks.some(item=>item.code===s.code)
    candidates.sort((a,b)=>Number(followed(a))-Number(followed(b)))
    $('#suggest').textContent=term?'搜索结果':'模拟股票'
    $('#results').innerHTML=candidates.map(s=>
      `<button data-do="choose" data-id="${s.code}" ${followed(s)?'disabled':''}>
        <strong>${s.name}</strong><small>${codeLabel(s.code)}</small>
        ${followed(s)?'<small>已关注</small>':icon('plus',19)}</button>`).join('') ||
        '<p class="hint">模拟股票库暂无匹配，试试“招商银行”或“600036”。</p>'
  }
  query.oninput=list
  query.onkeydown=ev=>{
    if(ev.key==='Enter' && !ev.isComposing) $('#results button:not(:disabled)')?.click()
  }
  list()
}
function ruleEditor(code) {
  const watched=state.stocks.find(s=>s.code===code)
  const s = watched || Market.symbols[code]
  const last = watched ? watched.prices.at(-1) : s.last
  const options = {
    volume:['量比达到',3,'倍',.1,30], speed:['5 分钟涨幅达到',3,'%',.1,9],
    above:['价格达到',Market.round(last*1.02),'元',Market.round(last+.01),Market.round(last*1.1)],
    below:['价格跌破',Market.round(last*.98),'元',Market.round(last*.9),Market.round(last-.01)]
  }
  dialog(watched?'设置提醒':'添加关注',`<div class="profile"><div><strong>${s.name}</strong>
    <small>${codeLabel(s.code)}</small></div><b>${money(last)}</b></div>
    <form id="rule-form">
      <label>提醒条件<select id="rule">${Object.entries(options).map(([id,[label]])=>
        `<option value="${id}" ${watched?.rule.type===id?'selected':''}>${label}</option>`).join('')}</select></label>
      <label>触发阈值<span class="value-field"><input id="limit" type="number" step="0.01" inputmode="decimal" required><span id="unit"></span></span></label>
      <p class="hint" id="rule-hint"></p>
      <div class="dialog-actions">
        <button type="button" class="btn ${watched?'danger':''}" data-do="${watched?'remove':'add'}" data-id="${code}">${watched?'取消关注':'重新选择'}</button>
        <button class="btn primary">${watched?'保存提醒':'确认关注'}</button>
      </div>
    </form>`)
  const rule=$('#rule'), limit=$('#limit')
  function updateRule() {
    const [,value,unit,min,max]=options[rule.value]
    limit.min=min
    limit.max=max
    const prev=watched?.rule
    const keep=prev?.type===rule.value && prev.value>=min && prev.value<=max
    limit.value = keep ? prev.value : value
    $('#unit').textContent=unit
    const old=prev?.type===rule.value && !keep ? `原提醒价 ${money(prev.value)} 已触发，可设置新价位。` : ''
    $('#rule-hint').textContent=old+`模拟范围 ${min} – ${max} ${unit}。在监控台点击「模拟异动」可体验提醒。`
  }
  rule.onchange=updateRule
  updateRule()
  $('#rule-form').onsubmit=ev=>{
    ev.preventDefault()
    const stock=watched || Market.createStock(s,state.minute,state.day)
    stock.rule={type:rule.value,value:limit.valueAsNumber}
    if(!watched) state.stocks.unshift(stock)
    state.selected=code
    range=0
    sheet.close()
    persist()
    render()
    showNotice(watched?'已更新提醒':`已关注${s.name}`,`${options[rule.value][0]} ${limit.value} ${options[rule.value][2]}`,'simulate','模拟异动',code)
  }
}
function manage() {
  dialog('管理关注',`<div class="choices manage">${state.stocks.map(s=>
    `<button data-do="edit" data-id="${s.code}"><strong>${s.name}</strong>
    <small>${live?escapeText(Live.describe(s)):`${Market.types[s.rule.type]} · ${s.rule.value}${({volume:' 倍',speed:'%'})[s.rule.type] || ' 元'}`}</small>${icon('arrow',16)}</button>`).join('')}</div>
    <button class="btn wide" data-do="add">${icon('plus')}添加关注</button>`)
}

function detail(e,writing=false) {
  if(!e.read) {
    e.read=true
    persist()
    render()
  }
  const ev=evidence(e)
  const companion = ['above','below'].includes(e.type) ? ['当时量比',money(e.ratio)+' 倍'] : ['触发时价格',money(e.price)+' 元']
  dialog(writing?'复盘反馈':'异动原因',`<div class="detail-title">
    <span class="event-icon ${e.type}">${icon(e.type,22)}</span>
    <div><strong>${e.name} · ${eventTitle(e)}</strong>
    <small>${codeLabel(e.code)}　${live?escapeText(e.stamp):timeLabel(e)+'　模拟行情'}</small></div>
  </div>
  <div class="evidence"><div><small>${ev.metric}</small><b>${ev.value}</b></div>
  <div><small>${companion[0]}</small><b>${companion[1]}</b></div></div>
  <div class="rule-line">${icon('check',16)} 触发条件　${ev.rule}</div>
  ${writing?`<form id="feedback-form">
    <fieldset><legend>这条提醒对你有用吗？</legend>
    <div class="rating">${['有用','无用'].map((val,i)=>
      `<label><input type="radio" name="rating" value="${val}" ${e.feedback===val?'checked':''} required>
      <span>${icon(i?'bad':'good',18)}${val}</span></label>`).join('')}</div>
    </fieldset>
    <label>复盘笔记 <small>选填</small><textarea maxlength="300" rows="3" name="note" placeholder="写下当时的判断，或下次想调整的提醒条件…">${escapeText(e.note)}</textarea></label>
    <div class="dialog-actions"><button class="btn" type="button" data-do="detail" data-id="${e.id}">查看原因</button>
    <button class="btn primary">保存复盘</button></div></form>`:
    `<h3>为什么提醒我？</h3><p class="why">${ev.summary}。${ev.why}</p>
    ${e.note?`<p class="note">${escapeText(e.note)}</p>`:''}
    <div class="dialog-actions"><button class="btn" data-do="save" data-id="${e.id}" aria-pressed="${e.saved}">${icon('bookmark',17,e.saved)}${e.saved?'已加入复盘':'加入复盘'}</button>
      <button class="btn primary" data-do="feedback" data-id="${e.id}">${e.feedback?'查看复盘':'复盘反馈'}</button></div>`}`)
  if(writing) {
    $('#feedback-form').onsubmit=ev=>{
      ev.preventDefault()
      const form=new FormData(ev.target)
      // A poll can replace the row while the feedback dialog stays open.
      e=eventById(e.id) || e
      e.saved=true
      e.note=form.get('note').trim()
      e.feedback=form.get('rating')
      persist()
      sheet.close()
      if(activeTab()==='review') filter='all'
      render()
      showNotice('复盘已保存',e.name+' · '+e.feedback,'review','我的复盘')
    }
  }
}

function confirmChange(title,text,button,fn) {
  dialog(title,`<p class="why">${text}</p>
    <div class="dialog-actions"><button class="btn" data-do="close">取消</button><button class="btn danger" id="confirm">${button}</button></div>`)
  $('#confirm').onclick=()=>{sheet.close();fn()}
}
function saveForReview(e) {
  const update=()=>{
    e.saved=!e.saved
    persist()
    sheet.close()
    render()
    if(e.saved) showNotice('已加入我的复盘',e.name+' · '+eventTitle(e),'feedback','写复盘',e.id)
    else showNotice('已移出复盘','异动记录仍然保留')
  }
  if(e.saved && e.feedback) confirmChange('移出复盘？','笔记和评价会保留在原始异动记录里。','移出复盘',update)
  else update()
}
function settings() {
  if(live) return dialog('行情设置',`<h3>真实行情 · 腾讯财经</h3>
    <p class="why">关注列表与本机 Skill 同步，交易时网页每分钟获取一次行情。未单独启动 Skill 时，保持本页打开才能检测异动。休市只显示最近报价。</p>
    <p class="why">提醒记录来自本地日志，复盘笔记保存在当前浏览器中。切换模拟模式不会修改这些数据。</p>
    <button class="btn wide" data-do="mode" data-id="demo">切换到模拟行情</button>`)
  dialog('演示设置',`<h3>PulseRadar · 模拟模式</h3>
    <p class="why">选择一只关注的股票，点击「模拟异动」，行情时间会向前推进并触发该股票的提醒。点击通知或分时图上的标记可以查看原因。</p>
    <p class="why">股票行情与提醒均为模拟数据。${persistent?'关注、提醒和复盘只保存在此浏览器中。':'当前浏览器无法持久保存数据。'}</p>
    <button class="btn wide" data-do="reset">${icon('reset',18)}重置演示数据</button>`)
}

document.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-do]')
  if(!button) return
  const {do:action,id}=button.dataset
  const alert=eventById(id)
  switch(action) {
    case 'mode': if(!portfolio && live!==(id==='live')) Live.changeMode(id==='live'); break
    case 'refresh': if(live) Live.refresh(true); break
    case 'monitor': navigate('monitor'); break
    case 'close': sheet.close(); break
    case 'dismiss': notice.replaceChildren(); break
    case 'settings': settings(); break
    case 'reset':
      confirmChange('重置演示数据？','这会清空本地新增的关注、异动和复盘，恢复初始模拟行情。','确认重置',()=>{
        state=Market.initial()
        range=0
        persist()
        navigate('monitor')
      })
      break
    case 'unread': navigate('alerts','unread'); break
    case 'read':
      state.alerts.forEach(e=>e.read=true)
      persist()
      render()
      showNotice('所有提醒已读')
      break
    case 'all': navigate('alerts'); break
    case 'clear': filter='all'; render(); break
    case 'filter': filter=id; render(); break
    case 'review': notice.replaceChildren(); navigate('review'); break
    case 'add': picker(); break
    case 'manage': manage(); break
    case 'choose':
    case 'edit': live ? Live.editor(id,button.dataset.name) : ruleEditor(id); break
    case 'remove':
      if(live) {
        const s=state.stocks.find(item=>item.code===id)
        confirmChange('取消关注？',`这会从本机 Skill 同步移除${s.name}，保留历史提醒与复盘。`,'确认取消关注',()=>Live.change({code:id,action:'remove'},'已取消关注'))
        break
      }
      confirmChange('取消关注？',`将停止对${Market.symbols[id].name}的模拟提醒，已有记录和复盘会保留。`,'确认取消关注',()=>{
        state.stocks=state.stocks.filter(s=>s.code!==id)
        if(!current()) state.selected=state.stocks[0]?.code
        range=0
        persist()
        render()
      })
      break
    case 'select':
      notice.replaceChildren()
      state.selected=id
      range=0
      persist()
      render()
      if(matchMedia('(max-width: 800px)').matches) $('.hero').scrollIntoView({block:'nearest'})
      break
    case 'period': range=Number(id); render(); break
    case 'simulate': {
      if(live) return
      if(id && state.stocks.some(s=>s.code===id)) state.selected=id
      if(!current()) return
      range=0
      const e=Market.nextAlert(state)
      persist()
      render()
      showNotice(`${e.name} · ${eventTitle(e)}`, evidence(e).summary,'detail','查看原因',e.id)
      break
    }
    case 'detail': detail(alert); break
    case 'feedback': detail(alert,true); break
    case 'save': saveForReview(alert); break
  }
})
sheet.addEventListener('click',ev=>{
  const b=sheet.getBoundingClientRect()
  if(ev.target===sheet && (ev.clientX<b.left || ev.clientX>b.right || ev.clientY<b.top || ev.clientY>b.bottom)) sheet.close()
})
if (portfolio) {
  $('.mode').outerHTML = '<a class="portfolio-back" href="showcase/index.html">← 产品介绍</a>'
  $('#app').setAttribute('aria-label','模拟行情')
  state=load()
  render()
} else {
  Live.changeMode(Live.startLive(),false)
}
