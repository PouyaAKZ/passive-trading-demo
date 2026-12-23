const $=s=>document.querySelector(s),f=n=>n.toFixed(2),pct=n=>(n>0?'+':'')+f(n)+'%',tone=n=>n>0?'up':n<0?'down':''
const time=t=>new Date(t).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const names={blend:'ترکیبی',price:'مدل قیمت',experts:'انتخاب‌گر روش',frozen:'ترکیبی ثابت',learner:'یادگیرنده',strict:'یادگیرندهٔ سخت‌گیر',baseline:'مدل پایه',adaptive:'تطبیقی ثابت',breakout:'شکست',pullback:'پولبک',reversion:'بازگشت به میانگین',momentum:'مومنتوم',multi:'تأیید چندبازه‌ای',volatility:'انبساط قیمت',support:'بازگشت از سطح',channel:'شکست کانال',cash:'انتظار',range:'بازگشت',trend:'روند'}
const regimes={up:'صعودی',down:'نزولی',range:'خنثی',volatile:'پرنوسان'}
let data,asset='BTC',kind='fwd',model='blend',suite='ml',rows=[],curve,base,end
const canvas=$('canvas'),ctx=canvas.getContext('2d')
function draw(at){
 if(!curve)return
 const w=canvas.clientWidth,h=canvas.clientHeight,r=devicePixelRatio
 canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r)
 if(curve.length===1){
  ctx.fillStyle='#aab8bc';ctx.textAlign='center';ctx.font='14px Tahoma'
  ctx.fillText('در انتظار اولین کندل کامل',w/2,h/2)
  ctx.fillStyle='#90ebcd';ctx.font='22px Consolas';ctx.fillText('100.00 USDT',w/2,h/2-34)
  $('#hover').textContent=time(end)
  return
 }
 const min=Math.min(...curve,...base)-.25,max=Math.max(...curve,...base)+.25
 const x=i=>9+(w-68)*i/Math.max(1,curve.length-1),y=v=>15+(h-47)*(max-v)/(max-min)
 ctx.direction='ltr';ctx.font='11px monospace';ctx.fillStyle='#a5babc'
 for(let i=0;i<5;i++){
  const v=min+(max-min)*i/4
  ctx.fillText(f(v),w-49,y(v)+4);ctx.fillRect(8,y(v),w-64,.17)
 }
 const date=i=>end-(curve.length-1-i)*3600000
 for(let k=0;k<=Math.min(3,curve.length-1);k++){
  const i=Math.round((curve.length-1)*k/Math.min(3,Math.max(1,curve.length-1)))
  ctx.fillText((curve.length<=24?time(date(i)).split('،').at(-1):time(date(i)).split('،')[0]),Math.max(0,x(i)-16),h-6)
 }
 for(const [a,color] of [[base,'#f5c27c'],[curve,'#90ebcd']]){
  ctx.beginPath();ctx.setLineDash(a===base?[4,4]:[]);ctx.strokeStyle=color;ctx.lineWidth=a===curve?2:1.3
  a.forEach((v,i)=>ctx.lineTo(x(i),y(v)));ctx.stroke()
  if(a===curve){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#90ebcd33');g.addColorStop(1,'#90ebcd00')
  ctx.lineTo(x(a.length-1),h-30);ctx.lineTo(9,h-30);ctx.fillStyle=g;ctx.fill()}
 }
 const i=at??curve.length-1;ctx.fillStyle='#90ebcd';ctx.fillRect(x(i),12,1,h-40)
 ctx.beginPath();ctx.arc(x(i),y(curve[i]),4,0,7);ctx.fill()
 $('#hover').textContent=f(curve[i])+' USDT · '+time(date(i))
}
canvas.onpointermove=e=>draw(Math.max(0,Math.min(curve.length-1,Math.round((e.offsetX-9)/(canvas.clientWidth-68)*(curve.length-1)))))
canvas.onpointerleave=window.onresize=()=>draw()
const gain=o=>o.curve.at(-1)-100
const win=o=>o.count?f(100*o.wins/o.count)+'%':'—'
function progress(m){
 const history=m.history,last=history.at(-1),now=m.trials.blend.fwd,fixed=m.trials.frozen.fwd
 const gap=gain(now)-gain(fixed)
 $('#asof').textContent='شروع آزمون '+time(data.ml.first)+' تهران · مستقل از بازپخش'
 $('#delta').innerHTML='اختلاف بازده ترکیبی با نسخهٔ ثابت &nbsp;<b dir="ltr" class="'+tone(gap)+'">'+(gap>0?'+':'')+f(gap)+'</b> واحد درصد'
 $('#enough').textContent=m.ready?'از حداقل نمونه عبور کرده‌ایم. پایداری عملکرد نیاز به بررسی دارد.':'برای ارزیابی، حداقل ۳۰ روز و ۳۰ خروج برای هر دو مدل لازم است. خروج‌ها '+now.count+' و '+fixed.count+' مورد است.'
 $('#track').innerHTML=m.progress.slice().reverse().map(r=>'<div><small>'+time(r.time)+'</small><span class="up">ترکیبی '+f(r.blend)+'</span><em>ثابت '+f(r.frozen)+'</em></div>').join('')
 const complete=history.filter(d=>d.full&&d.labels)
 const avg=k=>complete.reduce((s,d)=>s+d[k]*d.labels,0)/complete.reduce((s,d)=>s+d.labels,0)
 $('#mae').innerHTML=complete.length?'<span class="up">مدل '+avg('mae').toFixed(3)+'</span><span class="warning">معیار ساده '+avg('naive').toFixed(3)+'</span> · '+complete.length+' روز کامل':'هنوز روز کامل نداریم'
 const max=Math.max(.01,...complete.flatMap(r=>[r.mae,r.naive]))*1.07
 const points=k=>complete.map((d,i)=>(44+420*i/Math.max(1,complete.length-1))+','+(90-80*d[k]/max)).join(' ')
 $('#trend').innerHTML='<g stroke="#324248"><path d="M44 10H464 M44 50H464 M44 90H464"/></g><g fill="#aab8bc" font-size="11"><text x="5" y="13">'+f(max)+'</text><text x="5" y="54">'+f(max/2)+'</text><text x="24" y="94">0</text><text x="44" y="108">قدیمی‌تر</text><text x="428" y="108">جدیدتر</text></g><polyline fill="none" stroke="#f5c27c" stroke-dasharray="4 3" stroke-width="1.7" points="'+points('naive')+'"/><polyline fill="none" stroke="#90ebcd" stroke-width="2.3" points="'+points('mae')+'"/>'
 $('#versions').innerHTML=history.slice().reverse().map(d=>'<tr><td>'+time(d.cut)+'</td><td>'+(d.cut<data.ml.first?'بازسازی':'پس از شروع')+'</td><td>'+d.n+'</td><td>'+d.labels+'</td><td>'+ (d.mae?.toFixed(3)??'—')+'</td><td>'+(d.naive?.toFixed(3)??'—')+'</td><td>'+(d.full?'کامل':'در حال ارزیابی')+'</td></tr>').join('')
 $('#training').textContent='آخرین نسخهٔ روزانه · '+time(last.cut)+' تهران · '+last.n+' ساعت آموزش'
 $('#decisions').innerHTML=Object.entries(m.signals).map(([id,s])=>'<div class="choice '+(model===id?'active':'')+'"><span>'+names[id]+'</span><strong class="'+tone(s.side)+'">'+(s.side===1?'خرید فرضی':s.side===-1?'فروش فرضی':'انتظار')+'</strong><small>'+(s.side?names[s.name]:'شرایط ورود فراهم نیست')+'</small></div>').join('')
 $('#explain').textContent='این‌ها ارزیابی آخرین کندل‌اند. مدل ترکیبی فقط وقتی وارد می‌شود که مدل قیمت و انتخاب‌گر روش هم‌جهت باشند و امتیاز کافی بگیرند. موقعیت باز یا توقف ریسک می‌تواند مانع ورود شود.'
 $('#review').textContent=model==='frozen'?'نسخهٔ ثابت در هر آزمون، وزن‌های اولین روز همان دوره را حفظ می‌کند.':'روزانه یک نسخه ذخیره می‌شود. سود و زیان با بستن آزمایشی موقعیت حداکثر پس از ۱۲ ساعت محاسبه می‌شود.'
}
function render(){
 const m=data.markets[asset],learning=suite==='ml'&&!!data.ml, mode=learning?data.ml.markets[asset]:m
 const tr=mode.trials,live=kind==='fwd'
 if(!tr[model])model=learning?'blend':'learner'
 const o=tr[model][kind],reference=learning?(model==='frozen'?'blend':'frozen'):'baseline'
 const start=learning?data.ml.first:data.first
 $('#strategy').replaceChildren(...Object.keys(tr).map(k=>new Option(names[k],k)))
 $('#progress').hidden=!learning
 $('#rankTitle').textContent=learning?'مقایسهٔ چهار مدل':'مقایسهٔ ۱۲ روش قبلی'
 $('#legend').innerHTML='━ '+names[model]+' &nbsp; <em>┄ '+names[reference]+'</em>'
 document.querySelectorAll('[data-suite],[data-market]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.suite===suite||b.dataset.market===asset)))
 curve=o.curve;base=tr[reference][kind].curve;end=Math.max(live?start:0,m.end)
 document.querySelectorAll('[data-coin],[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.coin===asset||b.dataset.kind===kind)))
 $('#strategy').value=model
 $('#scope').textContent=live?'آزمون مستقل از '+time(start)+' تهران · ارزش فعلی با احتساب پوزیشن باز':'بازپخش '+mode.length+' ساعت گذشته · آموزش با داده‌های قبل از هر روز · خروج در پایان دوره'
 $('#title').textContent=names[model]+' · '+asset
 $('#market').textContent='آخرین قیمت '+f(m.price)+' تتر · بازار '+regimes[m.regime]
 $('#stats').innerHTML=[['حساب مجازی',f(curve.at(-1))+' USDT'],['بازده',pct(gain(o)),tone(gain(o))],['بیشترین افت',f(o.drawdown)+'%'],['معاملات بسته',o.count],['نرخ برد',win(o)]].map(([l,v,c])=>'<span>'+l+'<b dir="ltr" class="'+(c||'')+'">'+v+'</b></span>').join('')
 const net=curve.length===721?100*(curve.at(-1)/curve[0]-1):null
 $('#target').textContent=curve.length===1?'آزمون تازه شروع شده است. نمودار با ثبت اولین ساعت کامل شکل می‌گیرد.':net===null?'مقایسه با هدف ۱۰٪ پس از ۳۰ روز کامل فعال می‌شود.':'بازده ۳۰ روز اخیر ‎'+pct(net)+' · '+f(Math.abs(10-net))+' واحد درصد '+(net>=10?'بالاتر':'پایین‌تر')+' از هدف ۱۰٪'
 const p=o.pos
 $('#position').textContent=(o.halt?'ورود جدید متوقف است. ':'')+(p?((p.side===1?'خرید':'فروش')+' باز · ورود '+f(p.entry)+' · حد ضرر '+f(p.stop)+' · هدف '+f(p.target)+' · نسبت موقعیت '+p.exposure.toFixed(3)+'×'):live?'پوزیشن باز ندارد.':'این بازپخش در انتهای دوره تسویه شده است.')
 if(learning)progress(mode)
 else{
 const key=model==='strict'?'strict':'learner',choice=m.current[key]
 $('#training').textContent=names[key]+' · آموزش '+time(m.modelTime)+' تهران · حداقل '+(key==='strict'?10:5)+' نمونه برای هر روش در هر وضعیت'
 $('#decisions').innerHTML=Object.entries(choice).map(([k,s])=>'<div class="choice '+(k===m.regime?'active':'')+'"><span>'+regimes[k]+(k===m.regime?' • اکنون':'')+'</span><span>'+names[s.name]+'</span><small>'+(s.name==='cash'?'هیچ روش واجد شرایطی پیدا نشد':s.n+' معامله · امتیاز تعدیل‌شده '+s.score.toFixed(3))+'</small></div>').join('')
 $('#explain').textContent='امتیاز از سود و زیان به نسبت ریسک اولیه به دست می‌آید. برای نمونه‌های کم یا پراکندگی زیاد، امتیاز کاهش می‌یابد. انتخاب روش به معنی ورود قطعی نیست.'
 $('#review').textContent={collecting:'بررسی روزانه · هنوز دادهٔ کافی برای مقایسهٔ نهایی نداریم.',retain:'بررسی روزانه · تغییر مدل پیشنهاد نشد.','review-strict':'بررسی روزانه · نسخهٔ سخت‌گیر نیاز به ارزیابی بیشتر دارد.'}[m.review]
 }
 $('#rank').innerHTML=Object.keys(tr).sort((a,b)=>gain(tr[b][kind])-gain(tr[a][kind])).map(k=>{
  const r=tr[k][kind]
  return '<tr class="'+(k===model?'selected':'')+'"><td><button data-model="'+k+'">'+names[k]+'</button></td><td dir="ltr" class="'+tone(gain(r))+'">'+pct(gain(r))+'</td><td dir="ltr">'+f(r.drawdown)+'%</td><td>'+r.count+'</td><td dir="ltr">'+win(r)+'</td><td>'+(r.halt?'توقف ورود':r.pos?(r.pos.side===1?'خرید باز':'فروش باز'):live?'بدون پوزیشن':'تسویه')+'</td></tr>'
 }).join('')
 rows=o.trades.slice().reverse()
 $('#journal').textContent='دفتر معاملات · '+names[model]
 $('#csv').disabled=!rows.length
 $('#rows').innerHTML=rows.map(t=>'<tr>'+[time(t.time),t.side===1?'Long':'Short',names[t.mode],...[t.entry,t.stop,t.target,t.price].map(f),{end:'پایان دوره',gap:'شکاف',timeout:'۱۲ ساعت',target:'هدف',stop:'حد ضرر'}[t.reason],t.exposure.toFixed(3)+"×",f(t.pnl)].map((s,i)=>'<td dir="ltr" class="'+(i===9?tone(t.pnl):'')+'">'+s+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="10">هنوز معامله‌ای بسته نشده است.</td></tr>'
 const lab=data.patterns?.[asset]
 const title={engulf:'پوشای بدنه',inside:'شکست کندل درونی',break4h:'شکست محدودهٔ ۴ساعته'}
 $('#ptest').textContent=lab?'تا '+time(lab.end)+' تهران · '+(end-lab.end>=86400000?'داده قدیمی است · ':'')+'انتخاب پیش از آزمون '+(lab.selection==='cash'?'انتظار':title[lab.selection.split('-')[0]]+' · '+lab.selection.split('-')[1]+' دقیقه'):'در انتظار دادهٔ معتبر'
 $('#prows').innerHTML=(lab?.result||[]).map(({method,minutes,train,test})=>'<tr class="'+(method+'-'+minutes===lab.selection?'selected':'')+'"><td>'+title[method]+'</td><td>'+minutes+'</td><td dir="ltr">'+pct(train.net)+'</td><td dir="ltr" class="'+tone(test.net)+'">'+pct(test.net)+'</td><td dir="ltr">'+f(test.dd)+'%</td><td>'+test.count+(test.halt?' · توقف':'')+'</td><td>'+f(test.fees)+'</td><td dir="ltr">'+test.maxExposure+'×</td></tr>').join('')
 $('#version').textContent=data.version+' · Toobit · 1h · زمان پردازش '+time(data.updated)+' تهران'
 draw()
 renderResearch(data.research,asset,kind)
}
$('#strategy').onchange=e=>{model=e.target.value;render()}
$('#lab').onclick=e=>{
 const b=e.target.dataset
 if(b.suite||b.model||b.kind||b.market){suite=b.suite||suite;model=b.model||model;asset=b.market||asset;kind=b.kind||kind;render();if(b.model)$('#period').scrollIntoView()}
}
$('#csv').onclick=()=>{
 if(!rows.length)return
 const keys=Object.keys(rows[0]),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([[keys,...rows.map(t=>keys.map(k=>t[k]))].map(x=>x.join(',')).join('\n')],{type:'text/csv'}))
 a.download=[asset,model,kind].join('-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function refresh(){
 $('#refresh').disabled=true
 try{
  const res=await fetch('snapshot.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(18000)})
  if(!res.ok)throw Error()
  const next=await res.json()
  if(!next.ml){suite='classic';$('[data-suite=ml]').disabled=true}else $('[data-suite=ml]').disabled=false
  data=next;$('#lab').hidden=false;render()
  const stale=Date.now()-data.markets[asset].end>7200000
  $('#health').className=stale?'warning':''
  $('#health').textContent=(stale?'⚠ بیش از دو ساعت تأخیر · ':'')+'آخرین کندل تا '+time(data.markets[asset].end)+' تهران'
 }catch{$('#health').className='warning';$('#health').textContent='دریافت گزارش تازه ممکن نشد. '+(data?'گزارش قبلی نمایش داده می‌شود.':'دوباره تلاش کن.')}
 finally{$('#refresh').disabled=false}
}
$('#refresh').onclick=refresh


const researchNames = {
  base:'خروج ۱۲ ساعته',hold72:'خروج ۷۲ ساعته',barriers:'فقط حد سود یا ضرر',
  trail:'حد ضرر متحرک',scale:'خروج پله‌ای',adaptive:'ریسک و خروج بر اساس وضعیت بازار',
  chart:'شکست محدوده و برگشت از حمایت یا مقاومت', 'funding-filter':'فیلتر فاندینگ',
  'news-pause':'مکث خبری',ml72:'مدل آموزش‌دیده با افق ۷۲ ساعت'
}
let researchChoice = 'hold72'
const rValue = x => Number.isFinite(x)?f(x):'—'
function rRows(selector, rows) {
  $(selector).replaceChildren(...rows.map(values=>{
    const row=document.createElement('tr')
    for(const value of values){
      const cell=row.insertCell()
      if (value instanceof Node) cell.append(value)
      else cell.textContent=value
    }
    return row
  }))
}
function renderResearch(report, coin, period) {
  const market=report?.markets[coin]
  $('#research-status').textContent='در انتظار انتشار اولین گزارش موتور پژوهش از گیت‌هاب'
  const window=market?.[period==='replay'?'replay':'forward']
  if(!window)return
  const forward=period!=='replay'
  document.querySelectorAll('#research details').forEach(x=>x.hidden=false)
  $('#research-status').textContent=(forward?'آزمون رو‌به‌جلو':'بازپخش تاریخی')+' · '+(window.hours?'از '+time(window.from)+' تا '+time(window.end):'در انتظار اولین کندل')+' · فاندینگ '+(window.fundingComplete?'پوشش کامل':'پوشش ناقص')+' · قیمت مارک '+window.markHours+' از '+window.hours+' ساعت'
  const rows=Object.entries(window.results)
  const label=id=>researchNames[id]??('آزمون فشار '+id.split('-')[1]+'×')
  const select=$('#research-model')
  select.replaceChildren(...rows.map(([id])=>new Option(label(id),id)))
  if(!window.results[researchChoice])researchChoice='hold72'
  select.value=researchChoice
  select.onchange=()=>{researchChoice=select.value;paint()}
  rRows('#research-rows',rows.map(([id,x])=>{
    const incomplete=id.startsWith('margin-')&&x.missingMarks>0
    return [label(id)+(incomplete?' · مارک ناقص':''),incomplete?'—':rValue(x.net),incomplete?'—':rValue(x.dd),
      x.count,x.blocked,rValue(x.totals.fees),rValue(x.totals.slip),rValue(x.totals.funding),
      id.startsWith('margin-')?(incomplete?'—':x.totals.liquidations):'—']
  }))
  const baseline=window.results.base
  const comparisons=['hold72','barriers'].map(id=>{
    const x=window.results[id]
    const paired=(x.paired??[]).flatMap((t,i)=>{
      const b=baseline.paired?.[i]
      return Number.isFinite(t.pnl)&&Number.isFinite(b?.pnl)?[t.pnl-b.pnl]:[]
    })
    return label(id)+' '+paired.length+' از ۳۰ جفت بسته · اختلاف خالص '+rValue(paired.length?paired.reduce((a,b)=>a+b,0):null)+' تتر'
  })
  $('#research-decision').textContent=forward?comparisons.join(' | '):'این دوره برای بازپخش تاریخی است. انتخاب مدل به شواهد آزمون رو‌به‌جلو نیاز دارد.'
  function paint(){
    const canvas=$('#research-curve'),ctx=canvas.getContext('2d')
    const width=canvas.width,height=canvas.height
    ctx.clearRect(0,0,width,height)
    const result=window.results[researchChoice]
    const points=result.progress.map(p=>p.equity)
    const incomplete=researchChoice.startsWith('margin-')&&result.missingMarks>0
    if(incomplete||points.length<2)return
    const min=Math.min(...points)-.01,max=Math.max(...points)+.01
    ctx.strokeStyle='#8ce5c8';ctx.lineWidth=2;ctx.beginPath()
    points.forEach((v,i)=>{const x=8+i*(width-68)/(points.length-1),y=8+(max-v)*(height-30)/(max-min);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})
    ctx.stroke()
    ctx.fillStyle='#acbdc0';ctx.font='13px monospace'
    ctx.fillText(rValue(max),width-52,16);ctx.fillText(rValue(min),width-52,height-18)
  }
  paint()
  const c=market.context
  $('#research-market').textContent='تغییر ۲۴ ساعته '+rValue(c.change24)+'٪ · حمایت '+rValue(c.support)+' · مقاومت '+rValue(c.resistance)+' · موقعیت باز بازار (واحد دارایی) '+rValue(c.interest)+' · آخرین فاندینگ '+(c.rate===null?'—':(100*c.rate).toFixed(4)+'٪')+(report.newsAvailable?'':' · دریافت تازهٔ خبر ناموفق بود')
  rRows('#research-train',market.longerHistory.slice(-14).reverse().map(x=>[new Date(x.cut).toISOString().slice(0,10),x.n,x.labels,rValue(x.mae),rValue(x.naive)]))
  rRows('#research-forecasts',[...c.forecasts].reverse().map(x=>[time(x.time),x.side===1?'صعود':x.side===-1?'نزول':'باقی‌ماندن در محدوده',rValue(x.price),rValue(x.actual),x.pass===null?'در انتظار':x.pass?'درست':'خطا']))
  rRows('#research-news',[...c.reaction].reverse().map(x=>{
    const link=document.createElement('a')
    link.textContent=x.title
    if(/^https:\/\/www\.federalreserve\.gov\//.test(x.link))link.href=x.link
    return [link,time(x.time),rValue(x.h1),rValue(x.h24)]
  }))
}

refresh();setInterval(refresh,300000)
