// The demo advances only when the user requests a new event. All values are synthetic.
const Market = (() => {
  const catalog = [
    // code, name, previous close, latest, volume ratio, turnover %, amount (亿元)
    ['603986', '兆易创新', 132.80, 138.62, 3.86, 4.26, 38.59],
    ['300750', '宁德时代', 268.70, 265.32, 1.18, 1.42, 72.86],
    ['002738', '中矿资源', 48.60, 49.88, 2.67, 3.82, 12.57],
    ['600519', '贵州茅台', 1562.60, 1554.78, 0.93, 0.29, 43.65],
    ['002594', '比亚迪', 112.05, 113.72, 1.65, 2.19, 58.71],
    ['600036', '招商银行', 43.94, 44.32, 1.26, 0.42, 30.10],
    ['000001', '平安银行', 11.32, 11.27, 0.89, 0.75, 18.22],
    ['002475', '立讯精密', 41.50, 42.18, 1.03, 1.43, 34.15],
    ['000858', '五粮液', 142.87, 145.20, 1.23, 1.12, 25.49],
    ['601318', '中国平安', 52.66, 52.48, 1.23, 0.96, 19.82],
    ['688981', '中芯国际', 91.80, 93.62, 1.38, 2.41, 47.32],
    ['300059', '东方财富', 25.71, 26.33, 1.30, 2.64, 52.45],
    ['002497', '雅化集团', 16.67, 16.98, 2.10, 3.27, 8.62],
    ['002240', '盛新锂能', 23.41, 23.75, 1.16, 2.03, 8.76],
    ['000333', '美的集团', 72.47, 71.04, 1.13, 1.82, 17.84],
    ['600900', '长江电力', 29.25, 29.40, 1.11, 0.46, 18.25],
    ['601899', '紫金矿业', 25.50, 26.01, 1.39, 1.70, 25.59],
    ['300308', '中际旭创', 223.50, 225.05, 1.42, 1.94, 49.28],
    ['688256', '寒武纪', 863.72, 870.14, 1.65, 2.47, 66.83],
    ['601012', '隆基绿能', 21.98, 21.76, 1.45, 2.06, 32.88]
  ]
  const symbols = Object.fromEntries(catalog.map(([code, name, close, last, ratio, turnover, amount]) =>
    [code, {code, name, close, last, ratio, turnover, amount}]))
  const types = {volume: '量比突变', speed: '快速拉升', above: '到达目标价', below: '跌破提醒价'}
  const round = n => Math.round(n * 100) / 100
  const exchange = code => code.startsWith('6') ? 'SH' : 'SZ'
  function time(t) {
    const minutes = 570 + t + (t > 120 ? 90 : 0)
    return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2,'0')).join(':')
  }
  function random(seed) {
    let x = seed
    return () => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0
      return x / 4294967296
    }
  }

  // Interpolate between authored turning points with small, repeatable price moves.
  function interpolate(points, rnd, noise) {
    const out = [points[0][1]]
    for (let i = 1; i < points.length; i++) {
      const [a, v] = points[i-1], [b, w] = points[i]
      let drift = 0
      for (let j = a+1; j < b; j++) {
        drift = drift * .48 + (rnd() - .5) * noise
        out.push(round(v + (w-v) * (j-a) / (b-a) + drift))
      }
      out.push(w)
    }
    return out
  }

  const firstDay = [
    [0,133.42],[5,133.88],[11,133.20],[14,133.51],[20,132.93],[24,133.80],
    [34,134.39],[40,134.03],[47,135.54],[51,135.24],[57,135.92],[61,135.28],
    [66,135.45],[69,134.84],[74,135.22],[79,134.51],[85,134.72],[89,134.11],
    [97,133.83],[102,134.47],[108,134.20],[113,135.10],[120,135.23],
    [125,135.72],[131,135.48],[141,136.98],[145,136.48],[151,137.21],
    [157,136.72],[163,136.84],[169,136.22],[173,136.55],[178,136.16],
    [186,137.22],[191,137.12],[198,138.48],[202,138.91],[208,138.04],[215,138.62]
  ]

  function createStock(raw, minute, day) {
    const {code, close, last} = raw
    const rnd = random(Number(code) + day)
    let prices
    if (code === '603986' && minute === 215 && !day) {
      prices = interpolate(firstDay, rnd, .49)
    } else {
      const points = [[0,round(close*(1 + (rnd()-.5)*.009))]]
      for (let i = 1; i < 15; i++) {
        const t = Math.round(minute * i / 15)
        if (t > points.at(-1)[0] && t < minute) {
          const value = close + (last-close)*t/minute + (rnd()-.5)*close*.018
          points.push([t,round(value)])
        }
      }
      points.push([minute,last])
      prices = interpolate(points, rnd, close*.0038)
    }
    return {...raw, prices, rule: {type:'volume', value:3}}
  }

  function initial() {
    const minute = 215
    const stocks = catalog.slice(0,5).map(([code]) => createStock(symbols[code], minute, 0))
    const [first, second, third, fourth, fifth] = stocks
    third.rule = {type:'above', value:49.5}
    second.rule = {type:'below', value:266}
    fifth.rule = {type:'speed', value:2}
    const seeds = [
      [first,198,'volume',3,138.48,4.30],
      [third,176,'above',49.5,49.52,2.45],
      [second,152,'below',266,265.86,1.24],
      [fifth,110,'speed',2,113.01,2.51,110.58],
      [fourth,63,'volume',3,1559.24,3.19],
      [first,36,'volume',3,134.30,3.28]
    ]
    const alerts = seeds.map(([stock,at,type,limit,price,ratio,base], i) => {
      stock.prices[at] = price
      if (base) stock.prices[at-5] = base
      return {id:seeds.length-i, day:0, at, code:stock.code, name:stock.name, price,
        ratio, base, type, limit, read:i>1, saved:false, feedback:'', note:''}
    })
    return {day:0, minute, stocks, alerts, selected:first.code}
  }

  function nextAlert(state) {
    const {stocks,selected} = state
    const stock = stocks.find(s=>s.code === selected)
    const {type,value:limit} = stock.rule
    const step = type === 'speed' ? 5 : 1
    if (state.minute + step > 240 || (type === 'speed' && state.minute <= 120 && state.minute+step > 120)) {
      if (state.minute+step > 240) {
        state.day++
        state.minute = 10
        for (const s of stocks) {
          s.close = s.prices.at(-1)
          Object.assign(s, {prices:createStock({...s, last:s.close}, 10, state.day).prices})
        }
      } else {
        for (const s of stocks) while (s.prices.length < 122) s.prices.push(s.prices.at(-1))
        state.minute = 121
      }
    }
    const id = state.alerts[0].id+1
    const rnd = random(id * 983)
    const base = stock.prices.at(-1)
    let price = round(base*(1+.002*rnd()))
    stock.ratio = round(1.6+rnd())
    if (type === 'volume') stock.ratio = round(limit+.15+rnd()*.74)
    if (type === 'speed') price = round(base*(1+(limit+.22+rnd()*.4)/100))
    if (type === 'above') price = round(limit+.01)
    if (type === 'below') price = round(limit-.01)
    for (let j=1; j<=step; j++) {
      for (const s of stocks) {
        const val = s === stock ? base+(price-base)*j/step : s.prices.at(-1)*(1+(rnd()-.5)*.003)
        s.prices.push(round(val))
        s.amount = round(s.amount + rnd()*.25)
        s.turnover = round(s.turnover + rnd()*.02)
      }
    }
    state.minute+=step
    const alert = {id,day:state.day,at:state.minute,code:stock.code,name:stock.name,price,
      type,limit,ratio:stock.ratio,base,read:false,saved:false,feedback:'',note:''}
    state.alerts.unshift(alert)
    return alert
  }

  function series(stock, range) {
    if (!range) return stock.prices
    const rnd = random(Number(stock.code) * range)
    const points = [[0,round(stock.close*(.94 + .12*rnd()))]]
    for (let t=10; t<110; t+=10) points.push([t,round(stock.close*(.93+.14*rnd()))])
    points.push([110, stock.close],[120, stock.prices.at(-1)])
    return interpolate(points, rnd, stock.close*.022)
  }

  return {symbols,types,exchange,time,round,initial,createStock,nextAlert,series,random}
})()
