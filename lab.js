const $=s=>document.querySelector(s),f=n=>n.toFixed(2),pct=n=>(n>0?'+':'')+f(n)+'%',tone=n=>n>0?'up':n<0?'down':''
const time=t=>new Date(t).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const names={learner:'یادگیرنده',strict:'یادگیرندهٔ سخت‌گیر',baseline:'مدل پایه',adaptive:'تطبیقی ثابت',breakout:'شکست',pullback:'پولبک',reversion:'بازگشت به میانگین',momentum:'مومنتوم',multi:'تأیید چندبازه‌ای',volatility:'انبساط قیمت',support:'بازگشت از سطح',channel:'شکست کانال',cash:'انتظار',range:'بازگشت',trend:'روند'}
const regimes={up:'صعودی',down:'نزولی',range:'خنثی',volatile:'پرنوسان'}
let data,asset='BTC',kind='replay',model='learner',rows=[],curve,base,end
const canvas=$('canvas'),ctx=canvas.getContext('2d')
function draw(at){
 if(!curve)return
 const w=canvas.clientWidth,h=canvas.clientHeight,r=devicePixelRatio
 canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r)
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
  ctx.fillText(time(date(i)).split('،')[0],Math.max(0,x(i)-16),h-6)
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
function render(){
 const m=data.markets[asset],tr=m.trials,o=tr[model][kind],live=kind==='fwd'
 curve=o.curve;base=tr.baseline[kind].curve;end=m.end
 document.querySelectorAll('[data-coin],[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.coin===asset||b.dataset.kind===kind)))
 $('#strategy').value=model
 $('#scope').textContent=live?'آزمون مستقل از '+time(data.first)+' تهران · ارزش فعلی با احتساب پوزیشن باز':'بازپخش '+m.length+' ساعت گذشته · آموزش با داده‌های قبل از هر روز · خروج در پایان دوره'
 $('#title').textContent=names[model]+' · '+asset
 $('#market').textContent='آخرین قیمت '+f(m.price)+' تتر · بازار '+regimes[m.regime]
 $('#stats').innerHTML=[['حساب مجازی',f(curve.at(-1))+' $'],['بازده',pct(gain(o)),tone(gain(o))],['بیشترین افت',f(o.drawdown)+'%'],['معاملات بسته',o.count],['نرخ برد',win(o)]].map(([l,v,c])=>'<span>'+l+'<b dir="ltr" class="'+(c||'')+'">'+v+'</b></span>').join('')
 const net=curve.length===721?100*(curve.at(-1)/curve[0]-1):null
 $('#target').textContent=net===null?'مقایسه با هدف ۱۰٪ پس از ۳۰ روز کامل فعال می‌شود.':'بازده ۳۰ روز اخیر ‎'+pct(net)+' · '+f(Math.abs(10-net))+' واحد درصد '+(net>=10?'بالاتر':'پایین‌تر')+' از هدف ۱۰٪'
 const p=o.pos
 $('#position').textContent=(o.halt?'ورود جدید متوقف است. ':'')+(p?((p.side===1?'خرید':'فروش')+' باز · ورود '+f(p.entry)+' · حد ضرر '+f(p.stop)+' · هدف '+f(p.target)+' · نسبت موقعیت '+p.exposure.toFixed(3)+'×'):live?'پوزیشن باز ندارد.':'این بازپخش در انتهای دوره تسویه شده است.')
 const key=model==='strict'?'strict':'learner',choice=m.current[key]
 $('#training').textContent=names[key]+' · آموزش '+time(m.modelTime)+' تهران · حداقل '+(key==='strict'?10:5)+' نمونه برای هر روش در هر وضعیت'
 $('#decisions').innerHTML=Object.entries(choice).map(([k,s])=>'<div class="choice '+(k===m.regime?'active':'')+'"><span>'+regimes[k]+(k===m.regime?' • اکنون':'')+'</span><span>'+names[s.name]+'</span><small>'+(s.name==='cash'?'هیچ روش واجد شرایطی پیدا نشد':s.n+' معامله · امتیاز تعدیل‌شده '+s.score.toFixed(3))+'</small></div>').join('')
 $('#explain').textContent='امتیاز از سود و زیان به نسبت ریسک اولیه به دست می‌آید. برای نمونه‌های کم یا پراکندگی زیاد، امتیاز کاهش می‌یابد. انتخاب روش به معنی ورود قطعی نیست.'
 $('#review').textContent={collecting:'بررسی روزانه · هنوز دادهٔ کافی برای مقایسهٔ نهایی نداریم.',retain:'بررسی روزانه · تغییر مدل پیشنهاد نشد.','review-strict':'بررسی روزانه · نسخهٔ سخت‌گیر نیاز به ارزیابی بیشتر دارد.'}[m.review]
 $('#rank').innerHTML=Object.keys(tr).sort((a,b)=>gain(tr[b][kind])-gain(tr[a][kind])).map(k=>{
  const r=tr[k][kind]
  return '<tr class="'+(k===model?'selected':'')+'"><td><button data-model="'+k+'">'+names[k]+'</button></td><td dir="ltr" class="'+tone(gain(r))+'">'+pct(gain(r))+'</td><td dir="ltr">'+f(r.drawdown)+'%</td><td>'+r.count+'</td><td dir="ltr">'+win(r)+'</td><td>'+(r.halt?'توقف ورود':r.pos?(r.pos.side===1?'خرید باز':'فروش باز'):live?'بدون پوزیشن':'تسویه')+'</td></tr>'
 }).join('')
 rows=o.trades.slice().reverse()
 $('#journal').textContent='دفتر معاملات · '+names[model]
 $('#csv').disabled=!rows.length
 $('#rows').innerHTML=rows.map(t=>'<tr>'+[time(t.time),t.side===1?'Long':'Short',names[t.mode],...[t.entry,t.stop,t.target,t.price].map(f),{end:'پایان دوره',gap:'شکاف',target:'هدف',stop:'حد ضرر'}[t.reason],t.exposure.toFixed(3)+"×",f(t.pnl)].map((s,i)=>'<td dir="ltr" class="'+(i===9?tone(t.pnl):'')+'">'+s+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="10">هنوز معامله‌ای بسته نشده است.</td></tr>'
 const lab=data.patterns?.[asset]
 const title={engulf:'پوشای بدنه',inside:'شکست کندل درونی',break4h:'شکست محدودهٔ ۴ساعته'}
 $('#ptest').textContent=lab?'تا '+time(lab.end)+' تهران · '+(end-lab.end>=86400000?'داده قدیمی است · ':'')+'انتخاب پیش از آزمون '+(lab.selection==='cash'?'انتظار':title[lab.selection.split('-')[0]]+' · '+lab.selection.split('-')[1]+' دقیقه'):'در انتظار دادهٔ معتبر'
 $('#prows').innerHTML=(lab?.result||[]).map(({method,minutes,train,test})=>'<tr class="'+(method+'-'+minutes===lab.selection?'selected':'')+'"><td>'+title[method]+'</td><td>'+minutes+'</td><td dir="ltr">'+pct(train.net)+'</td><td dir="ltr" class="'+tone(test.net)+'">'+pct(test.net)+'</td><td dir="ltr">'+f(test.dd)+'%</td><td>'+test.count+(test.halt?' · توقف':'')+'</td><td>'+f(test.fees)+'</td><td dir="ltr">'+test.maxExposure+'×</td></tr>').join('')
 $('#version').textContent=data.version+' · Toobit · 1h · زمان پردازش '+time(data.updated)+' تهران'
 draw()
}
$('#strategy').onchange=e=>{model=e.target.value;render()}
$('#lab').onclick=e=>{
 const b=e.target.dataset
 if(b.model||b.kind||b.coin){model=b.model||model;asset=b.coin||asset;kind=b.kind||kind;render();if(b.model)$('#period').scrollIntoView()}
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
  if(!data)for(const k of Object.keys(next.markets.BTC.trials))$('#strategy').add(new Option(names[k],k))
  data=next;$('#lab').hidden=false;render()
  const stale=Date.now()-end>7200000
  $('#health').className=stale?'warning':''
  $('#health').textContent=(stale?'⚠ بیش از دو ساعت تأخیر · ':'')+'آخرین کندل تا '+time(end)+' تهران'
 }catch{$('#health').className='warning';$('#health').textContent='دریافت گزارش تازه ممکن نشد. '+(data?'گزارش قبلی نمایش داده می‌شود.':'دوباره تلاش کن.')}
 finally{$('#refresh').disabled=false}
}
$('#refresh').onclick=refresh
refresh();setInterval(refresh,300000)