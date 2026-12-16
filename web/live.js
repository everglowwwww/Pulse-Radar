// HTTP and storage for the real feed. No simulated series, events or prices are used here.
const Live = (() => {
  const prefsKey = 'pulse-radar.live.v1'
  const modeKey = 'pulse-radar.mode'
  const names = { '量比突变':'volume', '涨速异动':'speed', '目标价到达':'above', '止损预警':'below', 'VWAP突破':'wave' }
  const fields = [
    ['target_price','目标价','元'],['stop_loss','下方提醒价','元'],
    ['volume_ratio','量比达到','倍'],['five_min_gain','5 分钟涨幅达到','%']
  ]
  const hosted = ['127.0.0.1','localhost'].includes(location.hostname) && location.protocol==='http:'
  let token=0, timer, controller, notes={}, lastPick, initialized=false, seen=new Set()

  function startLive() {
    try {
      const stored=JSON.parse(localStorage.getItem(prefsKey)) || {}
      notes=stored.notes || {}
      lastPick=stored.selected
    } catch { /* Session only. */ }
    const demo=new URLSearchParams(location.search).get('demo')
    if(!hosted || demo==='1') return false
    try { return demo==='0' || localStorage.getItem(modeKey)!=='demo' }
    catch { return true }
  }
  function save() {
    lastPick=state.selected
    for(const e of state.alerts) {
      if(e.saved || e.read || e.feedback || e.note)
        notes[e.id]={read:e.read, saved:e.saved, feedback:e.feedback, note:e.note}
    }
    localStorage.setItem(prefsKey,JSON.stringify({selected:lastPick,notes}))
  }
  async function api(path, body) {
    if(!hosted) throw Error('真实行情需要启动本机服务。使用右上角的模拟模式可离线演示。')
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(14000)])
    const response = await fetch('/api/'+path, {
      method:body?'POST':'GET', signal, cache:'no-store',
      headers:{'X-PulseRadar':'web', ...(body?{'Content-Type':'application/json'}:{})},
      body:body ? JSON.stringify(body) : undefined
    })
    if(!response.headers.get('content-type')?.includes('application/json')) throw Error('请使用 PulseRadar 本机服务打开真实行情。')
    const data=await response.json()
    if(!response.ok) throw Error(data.error || '暂时无法读取行情')
    return data
  }
  const errorText = err => err.name==='TimeoutError' || err.name==='TypeError' ?
    '连接超时或本机服务不可用，请检查网络后重试。' : err.message
  function changeMode(real, remember=true) {
    clearTimeout(timer)
    controller?.abort()
    token++
    initialized=false
    seen.clear()
    if(sheet.open) sheet.close()
    notice.replaceChildren()
    range=0
    filter='all'
    live=real
    if(remember) {
      try {localStorage.setItem(modeKey,live?'live':'demo')} catch { /* Session only. */ }
    }
    state = live ? {stocks:[],alerts:[],loading:true,selected:lastPick} : load()
    render()
    if(live) refresh()
  }

  function toEvent(e,today) {
    const stamp=(e.quote_time || e.timestamp).replace('T',' ')
    const t=stamp.slice(11,16)
    const summary=escapeText(e.reasons?.join('，') || e.signal_type)
    const rule=e.condition || (e.threshold ? `异动评分 ≥ ${e.threshold} 分` : '自选股异动')
    const condition=escapeText(rule)
    return {id:e.id, code:e.stock_code, name:escapeText(e.stock_name), type:names[e.signal_type]||'wave',
      label:escapeText(e.signal_type), stamp, price:e.price, ratio:e.volume_ratio,
      displayTime:escapeText(today===stamp.slice(0,10) ? t : stamp.slice(5,16)),
      info:{summary,short:condition,rule:condition,metric:e.condition?'当时量比':'异动评分',
        value:e.condition ? money(e.volume_ratio)+' 倍' : money(e.score)+' 分',
        why:e.condition ? '此提醒来自你设置的独立条件。' : '评分反映异动强度，由当时的多项指标计算。'},
      read:false,saved:false,feedback:'',note:'',...notes[e.id]}
  }
  async function refresh(force=false) {
    clearTimeout(timer)
    const run=++token
    controller?.abort()
    controller=new AbortController()
    state.loading=true
    render()
    try {
      const data=await api('snapshot'+(force?'?refresh=1':''))
      if(run!==token) return
      const stocks=data.stocks.map(s=>{
        const old=state.stocks.find(prev=>prev.code===s.code && prev.stamp===s.stamp)
        return {...s,name:escapeText(s.name), prices:old?.prices || [], points:old?.points,
          daily:old?.daily, chartDate:old?.chartDate}
      })
      const alerts=data.alerts.map(e=>toEvent(e,data.today))
      const fresh=alerts.find(e=>!seen.has(e.id) && !e.read && e.stamp.startsWith(data.today))
      const selected=stocks.find(s=>s.code===state.selected)?.code || stocks.find(s=>s.last)?.code || stocks[0]?.code
      state={...data,stocks,alerts,selected,loading:false}
      render()
      if(initialized && fresh && !sheet.open) {
        showNotice(`${fresh.name} · ${fresh.label}`,fresh.info.summary,'detail','查看原因',fresh.id)
      }
      initialized=true
      seen=new Set(alerts.map(e=>e.id))
      const queue=stocks.filter(s=>s.last && !s.points && !data.error).sort((a,b)=>Number(b.code===selected)-Number(a.code===selected))
      async function worker() {
        while(run===token && queue.length) await loadChart(queue.shift(),false)
      }
      await Promise.all([worker(),worker(),worker()])
    } catch(err) {
      if(run!==token) return
      state.error=errorText(err)
      state.loading=false
      render()
    } finally {
      if(run===token && live && hosted) timer=setTimeout(()=>refresh(),60000)
    }
  }
  async function loadChart(s,daily) {
    const key=daily?'daily':'points'
    const errKey=key+'Error'
    if(s[key] || s[errKey] || s[key+'Loading'] || !s.last) return
    if(state.error) {
      s[errKey]='连接异常，暂时无法获取走势'
      return
    }
    s[key+'Loading']=true
    const run=token
    try {
      const result=await api(`series?code=${s.code}&period=${daily?'daily':'minute'}`)
      if(run!==token) return
      if(!daily && result.date!==s.stamp.slice(0,10)) throw Error('分时数据与报价日期不一致')
      s[key]=result.points
      if(!daily) {
        s.chartDate=result.date
        s.prices=s.points.map(p=>p[1])
      }
    } catch(err) {
      if(run!==token) return
      s[errKey]=errorText(err)
    } finally {
      s[key+'Loading']=false
      if(run===token && activeTab()==='monitor') {
        if(current()===s && Boolean(range)===daily) drawChart()
        const holder=$(`[data-spark="${s.code}"]`)
        if(holder && s.prices.length) holder.outerHTML=spark(s)
      }
    }
  }
  function chart(s,period) {
    if(period) {
      loadChart(s,true)
      return s.daily?.slice(-[0,5,22,66][period]) || []
    }
    return s.points || []
  }
  function status() {
    if(state.error) return '连接异常'
    if(!state.phase) return '连接中'
    if(state.phase!=='交易中') return state.phase
    if(!state.enabled) return '提醒已关闭'
    return state.phase
  }
  function meta(s) {
    const stale = s?.stale || state.error
    const stamp = s?.stamp?.replace('T',' ')
    const timestamp=stamp ? `${stamp} · 北京时间` : '暂无有效报价'
    return `<div class="source ${stale?'warn':''}">
      <span>腾讯财经 · ${s?.stale?'数据延迟 · ':''}${state.error?'上次报价 · ':''}${timestamp}</span>
      <span>${state.cli ? 'Skill 扫描中' : '网页监控'} · ${state.phase==='交易中' && state.enabled && !stale ?
        `每 ${state.cli?state.cliInterval:state.interval} 秒扫描` : '暂停提醒'}</span></div>`
  }
  function messages() {
    if(!state.error && state.stocks.length) return ''
    if(state.error) {
      return `<div class="error-box"><span>${escapeText(state.error)}</span>
        <button class="link" data-do="mode" data-id="demo">切换模拟</button></div>`
    }
    if(state.loading) return '<div class="panel empty loading">正在获取自选股行情…</div>'
    return ''
  }
  function picker() {
    dialog('添加关注',`<label class="search">${icon('search',19)}
      <input id="query" autocomplete="off" autofocus placeholder="股票名称、拼音或六位代码" aria-label="搜索股票"></label>
      <p class="caption">沪深 A 股 · 腾讯财经</p><div class="choices" id="results"></div>`)
    const query=$('#query'), results=$('#results')
    let debounce, version=0
    query.oninput=()=>{
      const term=query.value.trim(), request=++version
      clearTimeout(debounce)
      results.textContent=term?'正在搜索…':''
      if(!term) return
      debounce=setTimeout(async()=>{
        if(!live || !results.isConnected || !sheet.open) return
        try {
          const matches=await api('search?q='+encodeURIComponent(term))
          if(request!==version) return
          results.innerHTML=matches.map(s=>{
            const followed=state.stocks.some(stock=>stock.code===s.code)
            return `<button data-do="choose" data-id="${s.code}" data-name="${escapeText(s.name)}" ${followed?'disabled':''}>
              <strong>${escapeText(s.name)}</strong><small>${codeLabel(s.code)}</small>
              ${followed?'<small>已关注</small>':icon('plus',19)}</button>`
          }).join('') || '<p class="hint">未找到股票，试试六位沪深 A 股代码。</p>'
        } catch(err) { if(request===version) results.textContent=errorText(err) }
      },300)
    }
    query.onkeydown=ev=>{
      if(ev.key==='Enter' && !ev.isComposing) $('button:enabled',results)?.click()
    }
  }
  async function change(body,success) {
    if(state.writing) return
    const formSheet=$('#live-form')
    state.writing=true
    clearTimeout(timer)
    if(formSheet) $('button.primary',formSheet).disabled=true
    try {
      await api('watchlist',body)
      if(!live) return
      if(body.action!=='remove') state.selected=body.code
      sheet.close()
      range=0
      showNotice(success,'已同步到本机 Skill')
      refresh(true)
    } catch(err) {
      if(!live) return
      if(formSheet && sheet.open) $('#rule-error').textContent=errorText(err)
      else showNotice('保存失败',escapeText(errorText(err)))
      timer=setTimeout(()=>refresh(),60000)
    } finally {
      if(formSheet) $('button.primary',formSheet).disabled=false
      state.writing=false
    }
  }
  function editor(code,name) {
    const s=state.stocks.find(item=>item.code===code)
    dialog(s?'设置提醒':'添加关注',`<div class="profile"><div><strong>${s?.name || escapeText(name)}</strong>
      <small>${codeLabel(code)}</small></div>${s?.last?`<b>${money(s.last)}</b>`:''}</div>
      <form id="live-form">
        <div class="rule-grid">${fields.map(([key,label,unit])=>`<label>${label}
          <span class="value-field"><input type="number" step="0.01" min="0.01" max="1000000" name="${key}"
            value="${escapeText(s?.rules[key]??'')}" placeholder="未设置" inputmode="decimal"><span>${unit}</span></span></label>`).join('')}</div>
        <p class="hint">同步至本机 Skill。系统会检测综合异动，以上附加条件各自独立生效，留空即关闭该条件。</p>
        <p id="rule-error" role="alert"></p>
        <div class="dialog-actions"><button type="button" class="btn ${s?'danger':''}" data-do="${s?'remove':'add'}" data-id="${code}">${s?'取消关注':'重新选择'}</button>
          <button class="btn primary">${s?'保存提醒':'确认关注'}</button></div>
      </form>`)
    $('#live-form').onsubmit=ev=>{
      ev.preventDefault()
      const form=new FormData(ev.target)
      const rules=Object.fromEntries(fields.map(([key])=>[key,form.get(key)?Number(form.get(key)):null]))
      change({code,action:s?'edit':'add',rules},s?'已更新提醒':'已添加关注')
    }
  }
  function describe(s) {
    return fields.filter(([key])=>s.rules[key]).map(([key,label,unit])=>
      label+' '+s.rules[key]+unit).join(' · ') || '综合异动'
  }
  return {startLive,changeMode,save,refresh,chart,status,meta,messages,picker,editor,describe,change}
})()
