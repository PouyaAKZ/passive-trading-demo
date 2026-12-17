const $=s=>document.querySelector(s), canvas=$('canvas'),ctx=canvas.getContext('2d')
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')
const fmt=x=>x.toFixed(2), color=x=>x<0?'down':'up'
let series,start,rows
function draw(idx){
  const w=canvas.clientWidth,h=canvas.clientHeight,r=devicePixelRatio
  canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r)
  const min=Math.min(...series)-.3,max=Math.max(...series)+.3
  const x=i=>8+i*(w-65)/(series.length-1),y=v=>12+(max-v)*(h-42)/(max-min)
  ctx.direction='ltr';ctx.font='12px monospace';ctx.fillStyle='#aebec1'
  for(let i=0;i<5;i++){
    const v=min+(max-min)*i/4
    ctx.fillText(fmt(v),w-49,y(v)+4)
    ctx.fillRect(8,y(v),w-65,.18)
  }
  for(let i=0;i<=4;i++){
    const n=Math.round((series.length-1)*i/4)
    ctx.fillText(stamp(start+n*3600000).slice(5,10),Math.max(0,x(n)-17),h-4)
  }
  ctx.beginPath();series.forEach((v,i)=>ctx.lineTo(x(i),y(v)))
  ctx.strokeStyle='#8ce5c8';ctx.lineWidth=2;ctx.stroke()
  const grad=ctx.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#69dfbf40');grad.addColorStop(1,'#69dfbf00')
  ctx.lineTo(x(series.length-1),h-28);ctx.lineTo(8,h-28);ctx.fillStyle=grad;ctx.fill()
  const n=idx??series.length-1
  ctx.fillStyle='#ffce85';ctx.fillRect(x(n),10,1,h-38)
  ctx.beginPath();ctx.arc(x(n),y(series[n]),4,0,7);ctx.fill()
  $('#point').textContent=stamp(start+n*3600000)+'  ·  '+fmt(series[n])+' USDT'
}
function render(){
  const market=report[$('#coin').value],days=+$('#days').value
  const {curve,trades,drawdown,halt}=market[days+'_'+$('#risk').value]
  series=curve;start=market.end-days*86400000
  $('#date').textContent='کندل‌های یک‌ساعتهٔ توبیت تا ‎'+stamp(market.end)+' UTC‎ · هر آزمون مستقل است'
  const value=curve.at(-1),net=value-100
  $('#metrics').innerHTML=[['موجودی نهایی',fmt(value)+' USDT'],['بازده خالص',fmt(net)+'%',color(net)],['بیشترین افت',fmt(drawdown)+'%'],['معاملات',trades.length],['نرخ برد',trades.length?fmt(trades.filter(t=>t.pnl>0).length*100/trades.length)+'%':'—']].map(([label,v,c])=>'<div>'+label+'<b dir="ltr" class="'+(c||'')+'">'+v+'</b></div>').join('')
  $('#status').textContent=(halt?'ورود جدید به دلیل افت ۱۰٪ متوقف شد. ':'آستانهٔ توقف ۱۰٪ فعال نشد. ')+(days===30?'فاصله تا هدف فرضی ماهانه به واحد درصد ‎'+fmt(10-net):'')
  rows=trades.slice().reverse()
  $('tbody').innerHTML=rows.map(t=>'<tr>'+[stamp(t.time),t.side===1?'Long':'Short',t.mode==='trend'?'روند':'بازگشت',...[t.entry,t.stop,t.target,t.price].map(fmt),{gap:'شکاف',stop:'ضرر',target:'هدف',end:'پایان آزمون'}[t.reason],fmt(t.pnl)].map((s,i)=>'<td dir="ltr" class="'+(i===8?color(t.pnl):'')+'">'+s+'</td>').join('')+'</tr>').join('')
  draw()
}
canvas.onpointermove=e=>draw(Math.max(0,Math.min(series.length-1,Math.round((e.offsetX-8)/(canvas.clientWidth-65)*(series.length-1)))))
canvas.onpointerleave=window.onresize=()=>draw()
document.querySelectorAll('select').forEach(el=>el.onchange=render)
$('#download').onclick=()=>{
  if(!rows.length)return
  const data=[Object.keys(rows[0]),...rows.map(Object.values)].map(r=>r.join(',')).join('\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}))
  a.download=['paper',$('#coin').value,$('#days').value,$('#risk').value].join('-')+'.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
render()
