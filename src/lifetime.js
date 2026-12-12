/* V1.4 deterministic life-cycle simulation; standalone core + UI. */
const GLCLifetime=(function lifetimeCore(){
 const ok=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h, integer=(v,l,h)=>Number.isInteger(v)&&ok(v,l,h);
 function simulate(p){
  if(!integer(p.start,18,100)||!integer(p.end,p.start+1,110)||!integer(p.retire,p.start,p.end)||!integer(p.switchAge,18,110))throw Error('年龄必须为整数；起始18–100岁，结束不超过110岁，退休年龄在区间内。');
  for(const k of ['net','cost','pension','assets'])if(!ok(p[k],0,1e12))throw Error('请填写全部非负年度金额与初始资产；无收入或支出可填0。');
  for(const k of ['growthEarly','growthLate','costGrowth','returnRate'])if(!ok(p[k],-50,50))throw Error('增长率、收益率须在 −50% 至 50% 之间。');
  if(!ok(p.inflation,-5,30)||!ok(p.debtRate,0,50)||!ok(p.retireCost,0,300))throw Error('请核对通胀、债务利率或退休支出比例。');
  if(!ok(p.hours,0,100)||!ok(p.weeks,0,52)||!ok(p.days,0,7)||!ok(p.commute,0,12)||!ok(p.sleep,0,24)||!ok(p.necessary,0,24)||!ok(p.retireNecessary,0,24))throw Error('请填写有效的工作及生活时间。');
  const annualHours=365*24, work=p.hours*p.weeks,commute=p.days*p.weeks*p.commute,sleep=p.sleep*365,necess=p.necessary*365,retNec=p.retireNecessary*365;
  if(sleep+necess+work+commute>annualHours||sleep+retNec>annualHours)throw Error('时间预算超过每年8760小时，请减少工时或其他时间。');
  const inf=1+p.inflation/100,ret=1+p.returnRate/100,debt=1+p.debtRate/100;
  let balance=p.assets,netReal=p.net,costReal=p.cost,cumWork=0,cumCommute=0,cumFree=0,cumSavings=0,cumRetFree=0,firstDeficit=null,firstNegative=null;
  const rows=[{age:p.start,phase:'起点',income:0,cost:0,saving:0,balance,realBalance:balance,work:0,commute:0,sleep:0,necessary:0,free:0,cumWork,cumCommute,cumFree,cumSavings,cumRetFree}];
  for(let age=p.start;age<p.end;age++){
   const n=age-p.start,working=age<p.retire,price=inf**n;
   const income=(working?netReal:p.pension)*price,expense=costReal*(working?1:p.retireCost/100)*price,saving=income-expense;
   balance=balance*(balance>=0?ret:debt)+saving;
   const w=working?work:0,c=working?commute:0,ne=working?necess:retNec,free=annualHours-sleep-ne-w-c;
   cumWork+=w;cumCommute+=c;cumFree+=free;cumSavings+=saving/price;if(!working)cumRetFree+=free;
   if(firstDeficit===null&&saving<0)firstDeficit=age;
   if(firstNegative===null&&balance<0)firstNegative=age+1;
   const realBalance=balance/(inf**(n+1));
   if(!Number.isFinite(balance)||!Number.isFinite(realBalance))throw Error('模型溢出，请缩短预测期间或降低增长率。');
   rows.push({age:age+1,phase:working?'工作':'退休',income,cost:expense,saving,balance,realBalance,work:w,commute:c,sleep,necessary:ne,free,cumWork,cumCommute,cumFree,cumSavings,cumRetFree});
   if(working)netReal*=1+(age+1<p.switchAge?p.growthEarly:p.growthLate)/100;
   costReal*=1+p.costGrowth/100;
  }
  return {rows,retirement:rows[p.retire-p.start],end:rows[rows.length-1],firstDeficit,firstNegative,workingYears:p.retire-p.start,retirementYears:p.end-p.retire};
 }
 return {simulate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCLifetime;
if(typeof document!=='undefined')(function lifetimeUI(){
 const root=document.getElementById('lifetimeSection');if(!root)return;
 const $=s=>root.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=(v,d=0)=>v.toLocaleString('zh-CN',{maximumFractionDigits:d});
 const cityDB=JSON.parse(document.getElementById('cityData').textContent),finDB=JSON.parse(document.getElementById('financeData').textContent);
 const options=cityDB.cities.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name+' / '+c.en)+'</option>').join('');
 const defs={net:['起始税后年收入',0,1e12],cost:['起始年生活支出',0,1e12],assets:['初始可投资净资产',0,1e12],pension:['退休年现金收入（起始年购买力）',0,1e12],retire:['退休年龄',18,110,1],switchAge:['工资增速切换年龄',18,110,1],growthEarly:['前期实际税后工资增长 %',-50,50],growthLate:['后期实际税后工资增长 %',-50,50],costGrowth:['实际生活费年增长 %',-50,50],inflation:['年通胀 %',-5,30],returnRate:['年名义净投资收益 %',-50,50],debtRate:['负余额年利率 %',0,50],retireCost:['退休生活费 / 同期基准 %',0,300],hours:['每周实际工时',0,100],weeks:['每年工作周',0,52],days:['每周通勤天数',0,7],commute:['每日往返通勤小时',0,12],sleep:['每日睡眠小时',0,24],necessary:['工作期每日必要生活小时',0,24],retireNecessary:['退休期每日必要生活小时',0,24],fx:['1 本币 = CNY（选填）',0,1e6]};
 const defaults={assets:0,pension:0,retire:65,switchAge:40,growthEarly:3,growthLate:1,costGrowth:0,inflation:2.5,returnRate:5,debtRate:5,retireCost:100,hours:40,weeks:46,days:5,commute:1.5,sleep:8,necessary:3,retireNecessary:3};
 const inp=k=>{let [label,min,max,step]=defs[k];return '<label>'+label+'<input type="number" data-life="'+k+'" min="'+min+'" max="'+max+'" step="'+(step||'any')+'" inputmode="decimal"></label>';};
 const grid=s=>'<div class="grid2">'+s+'</div>',group=ks=>grid(ks.map(inp).join(''));
 function form(label){return '<article class="lf-card"><h3>方案 '+label+'</h3><label>城市<select data-life="city">'+options+'</select></label><p class="small muted" data-life-note></p>'+group(['net','cost','assets','retire'])+'<details open><summary>工资、支出与投资假设</summary>'+group(['switchAge','growthEarly','growthLate','costGrowth','inflation','returnRate','debtRate'])+'</details><details><summary>退休现金流与时间分配</summary>'+group(['pension','retireCost','hours','weeks','days','commute','sleep','necessary','retireNecessary','fx'])+'</details><div data-life-result aria-live="polite"></div></article>';}
 $('#lfForms').innerHTML=form('A')+form('B');const cards=[...root.querySelectorAll('.lf-card')];
 const el=(c,k)=>c.querySelector('[data-life="'+k+'"]'),set=(c,k,v)=>{el(c,k).value=v??''},get=(c,k)=>{let x=el(c,k);return x.type==='number'?(x.value.trim()===''?null:x.valueAsNumber):x.value};
 const city=c=>cityDB.cities.find(x=>x.id===get(c,'city')),cur=c=>finDB.currency[city(c).country];
 const notes=['',''];
 function note(c,i){c.querySelector('[data-life-note]').textContent=cur(c)+' · '+notes[i];}
 function source(i){const c=document.querySelectorAll('#fcForms .fc-card')[i];if(!c)return null;const read=k=>{const e=c.querySelector('[data-k="'+k+'"]');return e.type==='number'?(e.value.trim()===''?null:e.valueAsNumber):e.value;};const fields=['salary','bonus','extra','rate','rent','food','utilities','transport','health','leisure','other','hours','weeks','days','commute','fx','city','mode','period'];const p=Object.fromEntries(fields.map(k=>[k,read(k)]));const x=cityDB.cities.find(c=>c.id===p.city);try{return {p,r:GLCFinance.calc(p,finDB.tax[x.country])};}catch(e){return {p,error:e.message};}}
 function load(i){const c=cards[i],s=source(i);if(!s){notes[i]='无法读取 V1.3；请手动输入。';note(c,i);return;}set(c,'city',s.p.city);if(!s.r){for(const k of ['net','cost','fx'])set(c,k,'');notes[i]='V1.3 未形成有效现金流：'+s.error;note(c,i);return;}for(const k of ['hours','weeks','days','commute','fx'])set(c,k,s.p[k]);set(c,'net',s.r.net);set(c,'cost',s.r.expenses);notes[i]='已从 V1.3 导入税后收入、支出、工时与汇率快照；后续修改可重新导入。';note(c,i);}
 function reset(){ $('#lfStart').value=25;$('#lfEnd').value=85;$('#lfMetric').value='realBalance';cards.forEach((c,i)=>{set(c,'city',i?'auckland':'melbourne');for(const [k,v] of Object.entries(defaults))set(c,k,v);set(c,'net','');set(c,'cost','');set(c,'fx','');load(i);});draw(true); }
 function scenario(c){const p=Object.fromEntries(Object.keys(defs).map(k=>[k,get(c,k)]));p.start=$('#lfStart').valueAsNumber;p.end=$('#lfEnd').valueAsNumber;const o={city:city(c).name,currency:cur(c),p};try{return {...o,r:GLCLifetime.simulate(p)}}catch(e){return {...o,error:e.message}}}
 function stat(k,v){return '<div class="panel"><span class="small muted">'+k+'</span><strong class="lf-value">'+v+'</strong></div>';}
 function renderCard(c,o){let t=c.querySelector('[data-life-result]');if(!o.r){t.innerHTML='<p class="notice">'+esc(o.error)+'</p>';return;}let r=o.r,m=v=>esc(o.currency)+' '+fmt(v);t.innerHTML='<h3>生命周期结果</h3>'+grid([stat('退休时实际净资产',m(r.retirement.realBalance)),stat('期末实际净资产',m(r.end.realBalance)),stat('累计工作+通勤',fmt(r.end.cumWork+r.end.cumCommute)+' h'),stat('累计自由时间',fmt(r.end.cumFree)+' h'),stat('工作 / 退休年数',r.workingYears+' / '+r.retirementYears),stat('首次年末负余额',r.firstNegative===null?'未出现':r.firstNegative+' 岁')].join(''))+'<p class="small muted">期末自由时间折合连续 '+fmt(r.end.cumFree/8760,1)+' 年；首次年度收支赤字：'+(r.firstDeficit===null?'未出现':r.firstDeficit+' 岁起')+'。</p>';}
 const colors=['#648f80','#849cbb'];
 const metrics={realBalance:'实际净资产（起始年购买力）',balance:'名义净资产',cumWork:'累计工作时间',cumCommitted:'累计工作及通勤',cumFree:'累计自由时间',free:'年度自由时间',cumSavings:'累计实际现金结余'};
 const mon=new Set(['realBalance','balance','cumSavings']);
 function comparable(all){let same=all[0].currency===all[1].currency,fx=all.every(o=>Number.isFinite(o.p.fx)&&o.p.fx>0&&o.p.fx<=1e6);return {unit:same?all[0].currency:fx?'CNY':null,factor:o=>same?1:fx?o.p.fx:1};}
 function value(row,key){return key==='cumCommitted'?row.cumWork+row.cumCommute:row[key];}
 function lineChart(series,key,unit){const W=640,H=245,L=82,R=20,T=16,B=32;const a=series[0].rows[0].age,z=series[0].rows.at(-1).age;
 const data=series.map(s=>({...s,values:s.rows.map(r=>value(r,key)*s.factor)}));if(key==='free')data.forEach(s=>{s.values[0]=null;});
 const values=data.flatMap(s=>s.values.filter(v=>v!==null)),min=Math.min(0,...values),max=Math.max(0,...values),span=max-min||1;
 const x=age=>L+(age-a)/(z-a)*(W-L-R),y=v=>T+(max-v)/span*(H-T-B);const axis=[0,.25,.5,.75,1].map(t=>{const v=min+span*t,yy=y(v);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="var(--viz-border)"/><text x="'+(L-7)+'" y="'+(yy+4)+'" text-anchor="end">'+esc(fmt(v))+'</text>';}).join('');
 const ticks=[...new Set([a,...Array.from({length:Math.floor((z-a)/10)},(_,i)=>a+(i+1)*10),z])].map(v=>'<text x="'+x(v)+'" y="'+(H-10)+'" text-anchor="middle">'+v+'</text>').join('');
 const lines=data.map(s=>{const pts=s.rows.map((r,i)=>s.values[i]===null?null:[x(r.age),y(s.values[i])]).filter(Boolean);return '<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+s.color+'" stroke-width="2.5" vector-effect="non-scaling-stroke"/><line x1="'+x(s.retire)+'" y1="'+T+'" x2="'+x(s.retire)+'" y2="'+(H-B)+'" stroke="'+s.color+'" opacity=".65" stroke-dasharray="4 4"/>';}).join('');
 return '<div class="lf-chart"><div class="small muted">'+esc(unit)+' · 虚线表示退休年龄</div><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(metrics[key])+'" style="width:100%;height:auto"><g font-size="11" fill="currentColor">'+axis+ticks+'</g>'+lines+'</svg><div class="legend">'+series.map(s=>'<span style="color:'+s.color+'">● '+esc(s.label)+'</span>').join('')+'</div></div>';}
 function draw(resetAge=false){const all=cards.map(scenario);all.forEach((o,i)=>renderCard(cards[i],o));const target=$('#lfComparison');if(all.some(o=>!o.r)){target.textContent='请补齐两个方案后查看对比。';$('#lfAge').disabled=true;return all;}
 const c=comparable(all),key=$('#lfMetric').value,isMoney=mon.has(key),start=all[0].p.start,end=all[0].p.end,slider=$('#lfAge');slider.disabled=false;slider.min=start;slider.max=end;if(resetAge||Number(slider.value)<start||Number(slider.value)>end)slider.value=end;
 const series=all.map((o,i)=>({rows:o.r.rows,retire:o.p.retire,label:(i?'B · ':'A · ')+o.city,color:colors[i],factor:isMoney&&c.unit?c.factor(o):1}));
 const charts=isMoney&&!c.unit?series.map((s,i)=>lineChart([s],key,all[i].currency)).join(''):lineChart(series,key,isMoney?c.unit:'小时');
 const age=Number(slider.value);$('#lfAgeLabel').textContent=age+' 岁（年末；起始年龄为期初）';
 const detail=all.map((o,i)=>{const r=o.r.rows[age-start],m=v=>o.currency+' '+fmt(v);return '<div class="panel"><strong>'+esc(o.city)+' · '+esc(r.phase)+'</strong><div class="small">实际净资产 '+m(r.realBalance)+'<br>名义净资产 '+m(r.balance)+'<br>当年税后收入 '+m(r.income)+'<br>当年支出 '+m(r.cost)+'<br>当年结余 '+m(r.saving)+'<br>年度自由时间 '+fmt(r.free)+' h<br>累计自由时间 '+fmt(r.cumFree)+' h</div></div>';}).join('');
 const delta=(k)=>value(all[1].r.end,k)-value(all[0].r.end,k);
 const compareMoney=c.unit?'；B−A 期末实际净资产 '+esc(c.unit)+' '+fmt(all[1].r.end.realBalance*c.factor(all[1])-all[0].r.end.realBalance*c.factor(all[0])):'；不同币种未填完整汇率，资产使用独立刻度，不比较金额差';
 target.innerHTML='<p class="notice">B−A 累计自由时间 '+fmt(delta('cumFree'))+' h；累计工作及通勤 '+fmt(delta('cumCommitted'))+' h'+compareMoney+'。'+(c.unit==='CNY'?'按用户输入的固定展示汇率，不预测未来汇率。':'')+'</p>'+charts+grid(detail);
 return all;}
 cards.forEach((c,i)=>{c.addEventListener('input',e=>{if(e.target.type==='number')draw();});c.addEventListener('change',e=>{if(e.target===el(c,'city')){for(const k of ['net','cost','assets','pension','fx'])set(c,k,k==='assets'||k==='pension'?0:'');notes[i]='已切换城市，金额清空，请输入本币数据。';note(c,i);}draw();});});
 $('#lfImport').addEventListener('click',()=>{cards.forEach((c,i)=>{const before=get(c,'city'),s=source(i);if(s&&s.p.city!==before){set(c,'assets',0);set(c,'pension',0);}load(i);});draw();});
 $('#lfReset').addEventListener('click',reset);['lfStart','lfEnd','lfMetric','lfAge'].forEach(id=>$('#'+id).addEventListener('input',()=>draw(id==='lfStart'||id==='lfEnd')));
 function download(name,text,type){const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 $('#lfExport').addEventListener('click',()=>{const all=draw();if(all.some(o=>!o.r))return;download('lifetime-scenarios.json',JSON.stringify({version:'1.4.0',assumptions:'deterministic; not a forecast; pension manually entered',scenarios:all},null,2),'application/json');});
 $('#lfCSV').addEventListener('click',()=>{const all=draw();if(all.some(o=>!o.r))return;const keys=['age','phase','income','cost','saving','balance','realBalance','work','commute','sleep','necessary','free','cumWork','cumCommute','cumFree','cumSavings','cumRetFree'],quote=v=>'"'+String(v).replace(/"/g,'""')+'"';const rows=all.flatMap((o,i)=>o.r.rows.map(r=>[i?'B':'A',o.city,o.currency,...keys.map(k=>r[k])].map(quote).join(',')));download('lifetime-years.csv','\ufeff'+['scenario,city,currency,'+keys.join(','),...rows].join('\n'),'text/csv;charset=utf-8');});
 reset();
})();
