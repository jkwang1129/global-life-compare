/* V1.6 deterministic stress scenarios; no assumed legal/benefit eligibility. */
const GLCStress=(function stressCore(){
 const kinds=['unemployment','illness','earlyRetire','market','care','relocation'];
 const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b, int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b);
 function validate(p,events){
  if(!Array.isArray(events)||events.length>12)throw Error('最多支持12个冲击事件。');
  let early=0;const seen=new Set();
  for(const e of events){
   if(!e||!kinds.includes(e.kind)||seen.has(e.kind)||!int(e.age,p.start,p.end-1))throw Error('事件类型、重复事件或发生年龄无效。');seen.add(e.kind);
   if(e.kind==='earlyRetire'){if(++early>1||e.age>=p.retire||!num(e.pensionPct,0,100))throw Error('提前退休年龄须早于原退休年龄；提前退休收入比例须为0–100%。');continue;}
   if(e.kind==='market'){if(!num(e.marketReturn,-100,50))throw Error('冲击年份投资收益须为 −100% 至 50%。');continue;}
   if(!int(e.months,1,(p.end-e.age)*12)||!num(e.loss,0,100)||!num(e.replacement,0,100)||!num(e.extra,0,1e12))throw Error('持续月数、收入损失、替代收入或额外支出无效；事件不得超过模拟结束年龄。');
  }
 }
 function run(p,events,simulate){
  const base=simulate(p);validate(p,events);
  const early=events.find(e=>e.kind==='earlyRetire'),retire=early?early.age:p.retire,inf=1+p.inflation/100;
  let balance=p.assets,firstNegative=null,deficitYears=0,negativeYears=0,lowest=p.assets,maxGap=0,totalExtra=0,totalIncomeLoss=0,maxDrawdown=0,peak=p.assets;
  const rows=[{age:p.start,phase:'起点',income:0,cost:0,saving:0,balance,realBalance:balance,baselineReal:balance,shortfall:0,events:[],extraReal:0,incomeLossReal:0,work:0,commute:0}];
  let firstShock=null;
  for(let age=p.start;age<p.end;age++){
   const n=age-p.start,price=inf**n,b=base.rows[n+1],working=age<retire;
   let income=b.income,cost=b.cost,work=b.work,commute=b.commute;
   const applied=[];
   if(early&&age>=early.age&&age<p.retire){income=p.pension*early.pensionPct/100*price;cost=b.cost*p.retireCost/100;work=0;commute=0;applied.push('earlyRetire');}
   let incomeFactor=1,workFactor=1,extraReal=0;
   for(const e of events){
    if(['market','earlyRetire'].includes(e.kind))continue;
    const fraction=Math.min(12,Math.max(0,e.months-(age-e.age)*12))/12;
    if(age<e.age||fraction<=0)continue;
    applied.push(e.kind);
    extraReal+=e.extra*fraction;
    if(working&&e.kind!=='care'){
     incomeFactor*=1-fraction*(e.loss/100)*(1-e.replacement/100);
     workFactor*=1-fraction*e.loss/100;
    }
   }
   income*=incomeFactor;work*=workFactor;commute*=workFactor;cost+=extraReal*price;
   const market=events.find(e=>e.kind==='market'&&e.age===age);
   if(market)applied.push('market');
   const rate=balance<0?p.debtRate:market?market.marketReturn:p.returnRate;
   const beginReal=balance/price,saving=income-cost;
   balance=balance*(1+rate/100)+saving;
   const realBalance=balance/(inf**(n+1)),gap=b.realBalance-realBalance;
   if(!Number.isFinite(balance)||!Number.isFinite(realBalance))throw Error('冲击模型溢出，请缩短期限或降低增长率。');
   const lossReal=(b.income-income)/price;
   totalExtra+=extraReal;totalIncomeLoss+=lossReal;
   if(saving<0){deficitYears++;maxGap=Math.max(maxGap,-saving/price);}
   if(balance<0){negativeYears++;if(firstNegative===null)firstNegative=age+1;}
   lowest=Math.min(lowest,realBalance);peak=Math.max(peak,realBalance);
   if(peak>0)maxDrawdown=Math.max(maxDrawdown,(peak-realBalance)/peak*100);
   if(firstShock===null&&applied.length)firstShock={age,beginReal,deficitReal:Math.max(0,-saving/price),bufferMonths:saving<0?Math.max(0,beginReal)/(-saving/price)*12:null};
   rows.push({age:age+1,phase:working?'工作':'退休',income,cost,saving,balance,realBalance,baselineReal:b.realBalance,shortfall:gap,events:applied,extraReal,incomeLossReal:lossReal,work,commute});
  }
  return {base,rows,end:rows.at(-1),retirement:rows[retire-p.start],retire,firstNegative,deficitYears,negativeYears,lowest,maxGap,totalExtra,totalIncomeLoss,maxDrawdown,firstShock};
 }
 return {kinds,run,validate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCStress;
if(typeof document!=='undefined')(function stressUI(){
 const root=document.getElementById('stressSection');if(!root)return;
 const $=s=>root.querySelector(s),db=JSON.parse(document.getElementById('cityData').textContent),fin=JSON.parse(document.getElementById('financeData').textContent);
 const evidence=JSON.parse(document.getElementById('indicatorData').textContent);
 const names={unemployment:'裁员与失业',illness:'疾病及收入中断',earlyRetire:'被迫提前退休',market:'投资市场暴跌',care:'高龄长期护理',relocation:'身份中断与搬迁'};
 const desc={unemployment:'工作期收入损失；替代收入按损失部分的比例计入。',illness:'额外医疗自付费用及工作期收入损失；非医疗费用预测。',earlyRetire:'提前停止工作；原退休年龄前的退休现金收入按指定比例计入。',market:'该年正余额的名义投资收益率被替换；不冲击当年新增现金结余。',care:'持续护理净自付额，可设在任意年龄；不自动影响收入。',relocation:'搬迁额外净支出及工作期收入中断；不推断合法工作权。'};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=(x,d=0)=>x.toLocaleString('zh-CN',{maximumFractionDigits:d});
 const fields=['net','cost','assets','pension','retire','switchAge','growthEarly','growthLate','costGrowth','inflation','returnRate','debtRate','retireCost','hours','weeks','days','commute','sleep','necessary','retireNecessary','fx'];
 const kinds=GLCStress.kinds, cards=[],states=[null,null],colors=['#648f80','#849cbb'];
 function readLife(i){const card=document.querySelectorAll('#lfForms .lf-card')[i];if(!card)throw Error('V1.4尚未初始化。');
 const read=k=>{const e=card.querySelector('[data-life="'+k+'"]');return e.type==='number'?(e.value.trim()===''?null:e.valueAsNumber):e.value;};
 const p=Object.fromEntries(fields.map(k=>[k,read(k)]));p.start=document.getElementById('lfStart').valueAsNumber;p.end=document.getElementById('lfEnd').valueAsNumber;GLCLifetime.simulate(p);
 const city=db.cities.find(c=>c.id===read('city'));return {p,city:city.name,country:city.country,currency:fin.currency[city.country]};
 }
 const input=(k,label,value,min,max,step='any')=>'<label>'+label+'<input type="number" data-st="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" inputmode="decimal"></label>';
 function defaults(p,k){
  const w=Math.max(p.start,Math.min(p.retire-1,p.start+10)),r=Math.min(p.end-1,Math.max(p.start,p.retire+10)),months=(age,n)=>Math.min(n,(p.end-age)*12);
  if(k==='earlyRetire')return {kind:k,age:Math.max(p.start,p.retire-5),pensionPct:0};
  if(k==='market')return {kind:k,age:Math.max(p.start,Math.min(p.end-1,p.retire-1)),marketReturn:-35};
  const age=k==='care'?r:k==='illness'?Math.max(p.start,Math.min(p.end-1,w+5)):w;
  return {kind:k,age,months:months(age,k==='care'?60:k==='illness'?24:k==='relocation'?6:12),loss:k==='unemployment'||k==='relocation'?100:k==='illness'?50:0,replacement:k==='unemployment'?30:0,extra:k==='care'?Math.round(p.cost*.75):k==='illness'?Math.round(p.cost*.3):k==='relocation'?Math.round(p.cost*.5):0};
 }
 function eventForm(e,p){
  const age=input('age','开始年龄',e.age,p.start,p.end-1,1);
  let inputs=e.kind==='earlyRetire'?age+input('pensionPct','原退休年龄前退休收入比例 %',e.pensionPct,0,100):e.kind==='market'?age+input('marketReturn','冲击年名义投资收益 %',e.marketReturn,-100,50):age+input('months','持续月数',e.months,1,(p.end-p.start)*12,1)+(e.kind==='care'?'':input('loss','工作期收入损失 %',e.loss,0,100)+input('replacement','损失部分替代收入 %',e.replacement,0,100))+input('extra','年化额外净自付支出（起始年本币）',e.extra,0,1e12);
  return '<fieldset class="st-event" data-kind="'+e.kind+'"><legend>'+names[e.kind]+'</legend><p class="small muted">'+desc[e.kind]+'</p><div class="grid2">'+inputs+'</div></fieldset>';
 }
 function evidencePanel(s){if(!s)return '';const ids=['unemployment_benefit','reemployment','care_coverage','care_finance','catastrophic','pension_net','longterm_care'];return '<details class="st-evidence"><summary>该地区的社会保障证据（V1.1）</summary><p class="small muted">宏观覆盖率、制度模型与个人给付不等同；以下旧版数值及来源仅辅助核查，不自动填入冲击参数。</p>'+ids.map(id=>{const m=evidence.metrics.find(x=>x.id===id);if(!m)return '';const v=m.observations[s.country],src=v?[v.source]:m.sources;return '<div class="st-evidence-row"><strong>'+esc(m.label)+'</strong><div class="small">'+(v?esc(v.value+' '+m.unit+' · '+v.year+(v.reference?' · '+v.reference:'')):'尚未采集同口径数值')+'</div><div class="small">'+src.map(k=>{const x=evidence.sources[k];return x?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.name)+'</a>':'';}).join(' · ')+'</div></div>';}).join('')+'</details>';}
 function renderInput(i){
  const c=cards[i],s=states[i],body=c.querySelector('[data-st-events]');
  c.querySelector('[data-st-title]').textContent=s?'方案 '+(i?'B':'A')+' · '+s.city+' · '+s.currency:'方案 '+(i?'B':'A')+' · 未导入有效基线';
  c.querySelector('[data-st-base]').textContent=s?'年龄 '+s.p.start+'–'+s.p.end+'；原退休 '+s.p.retire+' 岁；起始净收入 '+fmt(s.p.net)+' / 年；生活费 '+fmt(s.p.cost)+' / 年。':'请先在 V1.4 补齐输入，再导入基线。';
  c.querySelector('[data-st-toggles]').innerHTML=s?kinds.map(k=>'<label class="st-toggle"><input type="checkbox" data-st-toggle="'+k+'" '+(s.events.some(e=>e.kind===k)?'checked':'')+(k==='earlyRetire'&&s.p.retire<=s.p.start?' disabled':'')+'>'+names[k]+'</label>').join(''):'';
  body.innerHTML=s?s.events.map(e=>eventForm(e,s.p)).join(''):'';c.querySelector('[data-st-evidence]').innerHTML=evidencePanel(s);
 }
 function importBase(i,initial=false){try{const b=readLife(i),old=states[i];states[i]={...b,events:initial?[defaults(b.p,'unemployment')]:old&&old.city===b.city?old.events.filter(e=>e.age>=b.p.start&&e.age<b.p.end&&(e.kind!=='earlyRetire'||e.age<b.p.retire)).map(e=>e.months?{...e,months:Math.min(e.months,(b.p.end-e.age)*12)}:e):[]};}catch(e){states[i]=null;cards[i].querySelector('[data-st-result]').textContent=e.message;}renderInput(i);}
 $('#stForms').innerHTML=['A','B'].map(a=>'<article class="st-card"><h3 data-st-title>方案 '+a+'</h3><p class="small muted" data-st-base></p><div class="st-toggles" data-st-toggles></div><div data-st-events></div><div data-st-evidence></div><div data-st-result aria-live="polite"></div></article>').join('');cards.push(...root.querySelectorAll('.st-card'));
 function stat(k,v){return '<div class="panel"><span class="small muted">'+k+'</span><strong class="st-value">'+v+'</strong></div>';}
 function evaluate(i){const s=states[i];if(!s)return {error:'未导入有效基线。'};try{return {...s,r:GLCStress.run(s.p,s.events,GLCLifetime.simulate)}}catch(e){return {...s,error:e.message}}}
 function renderResult(i,o){const t=cards[i].querySelector('[data-st-result]');if(!o.r){t.innerHTML='<p class="notice">'+esc(o.error)+'</p>';return;}
 const r=o.r,m=v=>esc(o.currency)+' '+fmt(v),shock=r.firstShock;
 t.innerHTML='<h3>压力测试结果</h3><div class="grid2">'+[stat('期末实际净资产',m(r.end.realBalance)),stat('相对基线资产损失',m(r.end.shortfall)),stat('最低实际净资产',m(r.lowest)),stat('首次年末负余额',r.firstNegative===null?'未出现':r.firstNegative+' 岁'),stat('年度赤字 / 负资产年数',r.deficitYears+' / '+r.negativeYears),stat('较基线新增赤字年数',fmt(r.deficitYears-r.base.rows.slice(1).filter(x=>x.saving<0).length)),stat('累计实际收入损失',m(r.totalIncomeLoss)),stat('最大年度实际资金缺口',m(r.maxGap)),stat('累计额外实际自付',m(r.totalExtra)),stat('峰值至谷值实际回撤',fmt(r.maxDrawdown,1)+'%')].join('')+'</div><p class="small muted">'+(shock?'首次冲击 '+shock.age+' 岁；年初净资产 '+m(shock.beginReal)+'；该年现金赤字 '+m(shock.deficitReal)+(shock.bufferMonths===null?'；无年度赤字。':'；按年度赤字匀速估算的资产覆盖 '+fmt(shock.bufferMonths,1)+' 月（非流动现金预测）。'):'未启用冲击事件；与V1.4基线一致。')+'</p>';
 }
 function chart(o,key,i){
  const r=o.r,rows=r.rows,W=640,H=240,L=90,R=16,T=18,B=32,values=rows.flatMap(x=>key==='wealth'?[x.realBalance,x.baselineReal]:key==='cash'?[x.saving/(1+o.p.inflation/100)**Math.max(0,x.age-o.p.start-1)]:[x.shortfall]);
  let lo=Math.min(0,...values),hi=Math.max(0,...values);if(hi===lo)hi=lo+1;
  const x=a=>L+(a-o.p.start)/(o.p.end-o.p.start)*(W-L-R),y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const ticks=[0,.25,.5,.75,1].map(f=>{const v=lo+(hi-lo)*f;return '<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="var(--viz-border)"/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+esc(fmt(v))+'</text>';}).join('');
  const ages=[...new Set([o.p.start,...Array.from({length:Math.floor((o.p.end-o.p.start)/10)},(_,j)=>o.p.start+(j+1)*10),o.p.end])].map(a=>'<text x="'+x(a)+'" y="'+(H-8)+'" text-anchor="middle">'+a+'</text>').join('');
  const path=(fn,color,dash='')=>'<polyline points="'+rows.map(a=>x(a.age)+','+y(fn(a))).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.5" '+dash+' vector-effect="non-scaling-stroke"/>';
  const lines=key==='wealth'?path(a=>a.baselineReal,'#9a9da7','stroke-dasharray="6 4"')+path(a=>a.realBalance,colors[i]):key==='cash'?path(a=>a.saving/(1+o.p.inflation/100)**Math.max(0,a.age-o.p.start-1),colors[i]):path(a=>a.shortfall,colors[i]);
  const marks=o.events.map(e=>'<line x1="'+x(e.age)+'" x2="'+x(e.age)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="#b98c79" opacity=".65" stroke-dasharray="2 4"><title>'+esc(names[e.kind]+' '+e.age+'岁')+'</title></line>').join('');
  return '<div class="st-chart"><strong>'+esc((i?'B · ':'A · ')+o.city)+' · '+esc(o.currency)+'</strong><div class="small muted">起始年购买力 · 独立刻度；虚线为'+(key==='wealth'?'基线及':'')+'冲击年龄</div><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.city+' 压力测试曲线')+'" style="width:100%;height:auto"><g font-size="11" fill="currentColor">'+ticks+ages+'</g>'+marks+lines+'</svg></div>';
 }
 function draw(){
  const all=cards.map((_,i)=>evaluate(i));all.forEach((o,i)=>renderResult(i,o));
  const valid=all.filter(o=>o.r),t=$('#stCompare'),key=$('#stMetric').value;
  $('#stExport').disabled=valid.length!==2;$('#stCSV').disabled=valid.length!==2;
  if(!valid.length){t.textContent='请导入有效生命周期基线并核对冲击参数。';$('#stDetails').textContent='';$('#stAge').disabled=true;$('#stAgeLabel').textContent='';return all;}$('#stAge').disabled=false;
  let compare='';if(valid.length===2){const [a,b]=all,same=a.currency===b.currency,fx=all.every(o=>Number.isFinite(o.p.fx)&&o.p.fx>0&&o.p.fx<=1e6),unit=same?a.currency:fx?'CNY':null,factor=o=>same?1:o.p.fx;
  const delta=b.r.end.shortfall*(unit?factor(b):1)-a.r.end.shortfall*(unit?factor(a):1);
  compare='<p class="notice">B−A 年末负资产年数：'+(b.r.negativeYears-a.r.negativeYears)+'；'+(unit?'期末资产损失差 '+unit+' '+fmt(delta)+(same?'':'（固定输入汇率）'):'不同币种且汇率不完整，不比较金额差值。')+' 该结果仅反映输入情景，不是地区抗风险概率。</p>';}
  t.innerHTML=compare+all.map((o,i)=>o.r?chart(o,key,i):'').join('');
  const age=$('#stAge'),lo=Math.min(...valid.map(o=>o.p.start)),hi=Math.max(...valid.map(o=>o.p.end));age.min=lo;age.max=hi;if(Number(age.value)<lo||Number(age.value)>hi)age.value=hi;
  $('#stAgeLabel').textContent=age.value+' 岁（年末）';
  $('#stDetails').innerHTML='<div class="grid2">'+all.map(o=>{const r=o.r?.rows.find(x=>x.age===Number(age.value));return r?'<div class="panel"><strong>'+esc(o.city)+'</strong><p class="small">实际资产 '+esc(o.currency)+' '+fmt(r.realBalance)+'<br>相对基线损失 '+fmt(r.shortfall)+'<br>当年冲击 '+esc(r.events.map(k=>names[k]).join('、')||'无')+'<br>当年名义收入 '+fmt(r.income)+'<br>当年名义支出 '+fmt(r.cost)+'</p></div>':'<div class="panel small muted">该年龄无有效结果</div>';}).join('')+'</div>';return all;
 }
 cards.forEach((c,i)=>{
  c.addEventListener('change',e=>{const s=states[i];if(!s)return;const k=e.target.dataset.stToggle;if(k){if(e.target.checked)s.events.push(defaults(s.p,k));else s.events=s.events.filter(x=>x.kind!==k);renderInput(i);draw();}});
  c.addEventListener('input',e=>{const k=e.target.dataset.st,kind=e.target.closest('[data-kind]')?.dataset.kind;if(k&&kind){const ev=states[i]?.events.find(x=>x.kind===kind);if(ev){ev[k]=e.target.valueAsNumber;draw();}}});
 });
 $('#stImport').addEventListener('click',()=>{cards.forEach((_,i)=>importBase(i));draw();});
 $('#stPreset').addEventListener('change',()=>{const k=$('#stPreset').value;cards.forEach((_,i)=>{const s=states[i];if(!s)return;const list=k==='none'?[]:k==='compound'?['unemployment','illness','market','care']: [k];s.events=list.filter(x=>x!=='earlyRetire'||s.p.retire>s.p.start).map(x=>defaults(s.p,x));renderInput(i);});draw();});
 ['stMetric','stAge'].forEach(id=>$('#'+id).addEventListener('input',draw));
 function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 $('#stExport').addEventListener('click',()=>{const all=draw();if(all.some(o=>!o.r))return;download('stress-scenarios.json',JSON.stringify({version:'1.6.0',scope:'deterministic scenarios; no verified benefit eligibility',scenarios:all},null,2),'application/json');});
 $('#stCSV').addEventListener('click',()=>{const all=draw();if(all.some(o=>!o.r))return;const keys=['age','phase','income','cost','saving','balance','realBalance','baselineReal','shortfall','extraReal','incomeLossReal','work','commute','events'],q=v=>'"'+String(v).replace(/"/g,'""')+'"';download('stress-years.csv','\ufeff'+['scenario,city,currency,'+keys.join(','),...all.flatMap((o,i)=>o.r.rows.map(r=>[i?'B':'A',o.city,o.currency,...keys.map(k=>Array.isArray(r[k])?r[k].join(';'):r[k])].map(q).join(',')))].join('\n'),'text/csv;charset=utf-8');});
 cards.forEach((_,i)=>importBase(i,true));$('#stAge').value=Math.max(...states.filter(Boolean).map(s=>s.p.end),85);draw();
})();
