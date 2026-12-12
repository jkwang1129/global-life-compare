/* V1.3 cash-flow calculator. No external runtime. */
const GLCFinance=(function core(){
 const valid=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 function progressive(g,brackets){let t=0,lo=0;for(const [cap,rate] of brackets){t+=Math.max(0,Math.min(g,cap??g)-lo)*rate;if(cap===null||g<=cap)break;lo=cap;}return t}
 function calc(p,m){
  const keys=['salary','bonus','extra','rent','food','utilities','transport','health','leisure','other'];
  if(keys.some(k=>!valid(p[k],0,1e12)))throw Error('请填写全部金额；无支出可明确填写0。');
  if(!valid(p.hours,1,100)||!valid(p.weeks,1,52)||!valid(p.days,0,7)||!valid(p.commute,0,12))throw Error('工作及通勤时间超出范围。');
  const gross=p.salary+p.bonus;if(gross<=0)throw Error('现金年薪须大于0。');
  let tax,levy=0;
  if(p.mode==='auto'){if(!m||gross<m.minGross)throw Error('自动税率模型不适用该收入；请使用手动有效税率。');tax=progressive(gross,m.brackets);levy=Math.min(gross,m.levyCap??gross)*m.levyRate;}
  else{if(p.mode!=='manual'||!valid(p.rate,0,100))throw Error('请输入0–100%的综合有效税率。');tax=gross*p.rate/100;}
  const net=gross-tax-levy-p.extra;if(net<=0)throw Error('到手收入须大于0，请核对扣款。');
  if(!['week','month'].includes(p.period))throw Error('租金周期无效。');
  const rent=p.rent*(p.period==='week'?52:12),cost=[rent,...keys.slice(4).map(k=>p[k]*12)],expenses=cost.reduce((a,b)=>a+b,0),savings=net-expenses,work=p.hours*p.weeks,committed=work+p.days*p.weeks*p.commute;
  return {gross,tax,levy,net,rent,cost,expenses,savings,work,committed,savingsRate:100*savings/net,rentRate:100*rent/net,taxRate:100*(tax+levy)/gross,netHourly:net/work,savingsHourly:savings/committed};
 }
 return {calc,progressive};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCFinance;
if(typeof document!=='undefined')(function ui(){
 const root=document.getElementById('financeSection');if(!root)return;
 const db=JSON.parse(document.getElementById('financeData').textContent),ct=JSON.parse(document.getElementById('cityData').textContent),countries=JSON.parse(document.getElementById('indicatorData').textContent).countryCodes;
 const $=s=>root.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:1});
 const labels={salary:'税前基本年薪',bonus:'年度现金奖金',extra:'额外年度现金扣款',rate:'综合有效税率 %',rent:'个人承担租金',food:'食品餐饮 / 月',utilities:'水电网 / 月',transport:'交通 / 月',health:'医疗保险 / 月',leisure:'娱乐购物 / 月',other:'其他 / 月',hours:'每周实际工时',weeks:'年实际工作周',days:'每周通勤天数',commute:'每日往返通勤小时',fx:'1 本币 = 人民币'};
 const costKeys=['food','utilities','transport','health','leisure','other'],keys=['salary','bonus','extra','rate','rent',...costKeys,'hours','weeks','days','commute','fx'];
 const colors=['#648f80','#849cbb','#c1a36c','#ad8aaf','#7c9b9a','#b98c79','#9a9da7'];
 const opts=countries.map(c=>'<optgroup label="'+c+' · '+db.currency[c]+'">'+ct.cities.filter(x=>x.country===c).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name+' / '+x.en)+'</option>').join('')+'</optgroup>').join('');
 const input=(k,v='',max=1e12,min=0)=>'<label>'+labels[k]+'<input type="number" data-k="'+k+'" value="'+v+'" min="'+min+'" max="'+max+'" step="any" inputmode="decimal"></label>';
 const grid=s=>'<div class="grid2">'+s+'</div>';
 function form(s){return '<article class="fc-card"><h3>方案 '+s+'</h3><label>城市<select data-k="city">'+opts+'</select></label><p class="small muted" data-note="currency"></p>'+grid('<label>薪资级别<select data-k="level"><option value="0">Junior</option><option value="1" selected>Mid-level</option><option value="2">Senior</option></select></label><label>招聘分位<select data-k="pct"><option value="0">P25</option><option value="1" selected>P50</option><option value="2">P75</option></select></label>')+'<button type="button" data-action="salary">载入招聘薪资</button><p class="small muted" data-note="salary"></p>'+grid(input('salary')+input('bonus',0))+'<label>税费模型<select data-k="mode"></select></label><p class="small muted" data-note="tax"></p>'+grid(input('rate','',100)+input('extra',0))+'<details open><summary>住房与生活预算</summary>'+grid(input('rent')+'<label>租金周期<select data-k="period"><option value="week">每周</option><option value="month">每月</option></select></label>')+'<label>V1.2 市场租金参考<select data-k="ref"></select></label><button type="button" data-action="rent">使用该市场租金</button><p class="small muted" data-note="rent"></p>'+grid(costKeys.map(k=>input(k)).join(''))+'<button type="button" data-action="budget">载入示例预算</button><p class="small muted">个人承担的费用；示例是情景假设，不是调查均值。</p></details><details><summary>工作、通勤与汇率</summary>'+grid(input('hours',40,100,1)+input('weeks',46,52,1)+input('days',5,7)+input('commute',1.5,12)+input('fx','',1e6))+'<p class="small muted">实际工作周已扣除休假；汇率为用户输入，并非实时行情或PPP。</p></details><div data-result aria-live="polite"></div></article>';}
 $('#fcForms').innerHTML=form('A')+form('B');
 const cards=[...root.querySelectorAll('.fc-card')],state=[{},{}];
 const el=(c,k)=>c.querySelector('[data-k="'+k+'"]'),set=(c,k,v)=>{el(c,k).value=v??''},get=(c,k)=>{const e=el(c,k);return e.type==='number'?(e.value.trim()===''?null:e.valueAsNumber):e.value};
 const note=(c,k,s)=>{c.querySelector('[data-note="'+k+'"]').innerHTML=s;},city=c=>ct.cities.find(x=>x.id===get(c,'city')),currency=c=>db.currency[city(c).country],btn=(c,k)=>c.querySelector('[data-action="'+k+'"]');
 const refs=c=>ct.metrics.filter(m=>db.rentIds.includes(m.id)&&m.observations[city(c).id]&&[currency(c)+'/周',currency(c)+'/月'].includes(m.unit));
 const link=(u,n)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(n)+'</a>';
 function notes(c,i){const x=city(c),s=db.salary[x.id],l=Number(get(c,'level')),p=Number(get(c,'pct')),t=db.tax[x.country],st=state[i];
  note(c,'currency',esc(currency(c)+' · 所有金额均为本币现金'));
  note(c,'salary',s?link(s.source,'Robert Half '+s.year)+' · '+esc(s.roles[l])+' P25/P50/P75：'+s.values[l].map(fmt).join(' / ')+'。'+esc(s.scope)+(st.salary?' 已载入 '+esc(st.salary.label)+(get(c,'salary')!==st.salary.value?'（已手动调整）':''):''):'暂无该城市薪资参考；请填写实际 offer 或自行设定。');
  el(c,'rate').disabled=get(c,'mode')==='auto';
  note(c,'tax',get(c,'mode')==='auto'&&t?esc(t.year+' · '+t.scope)+' '+t.sources.map((u,j)=>link(u,'官方来源 '+(j+1))).join(' '):'输入含个人所得税及强制税费的综合有效税率；额外扣款只填尚未计入的现金扣款，避免重复。');
  const m=refs(c).find(x=>x.id===get(c,'ref')),v=m?.observations[x.id];note(c,'rent',v?esc(fmt(v.value)+' '+m.unit+' · '+v.period+' · '+v.scope)+' '+link(ct.sources[v.source].url,ct.sources[v.source].name)+(st.rent?' 已载入 '+esc(st.rent.label)+(get(c,'rent')!==st.rent.value||get(c,'period')!==st.rent.period?'（已调整）':''):''):'暂无可用市场租金参考；请手动填租金。');
 }
 function changeCity(c,i){const x=city(c),t=db.tax[x.country];state[i]={};keys.forEach(k=>set(c,k,''));Object.entries({bonus:0,extra:0,hours:40,weeks:46,days:5,commute:1.5,period:'week',fx:currency(c)==='CNY'?1:''}).forEach(([k,v])=>set(c,k,v));el(c,'mode').innerHTML='<option value="manual">手动综合有效税率</option>'+(t?'<option value="auto">居民税率模型 2026/27</option>':'');set(c,'mode',t?'auto':'manual');const r=refs(c);el(c,'ref').innerHTML=r.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.label)+'</option>').join('')||'<option value="">暂无同币种参考</option>';btn(c,'rent').disabled=!r.length;btn(c,'salary').disabled=!db.salary[x.id];btn(c,'budget').disabled=!db.examples[x.id];notes(c,i);}
 function apply(c,i,a){const x=city(c),s=state[i];if(a==='salary'){const d=db.salary[x.id];if(!d)return;const l=Number(get(c,'level')),p=Number(get(c,'pct')),v=d.values[l][p];set(c,'salary',v);s.salary={label:d.roles[l]+' P'+[25,50,75][p],value:v,source:d.source,year:d.year};}if(a==='rent'){const m=refs(c).find(x=>x.id===get(c,'ref'));if(!m)return;const v=m.observations[x.id],period=m.unit.endsWith('/周')?'week':'month';set(c,'rent',v.value);set(c,'period',period);s.rent={label:m.label,value:v.value,period,source:ct.sources[v.source].url,asOf:v.period,scope:v.scope};}if(a==='budget'){const ex=db.examples[x.id];if(!ex)return;Object.entries(ex).forEach(([k,v])=>set(c,k,v));set(c,'period','week');s.rent=null;s.budget='示例假设，非统计数据';}notes(c,i);}
 function scenario(c,i){const p=Object.fromEntries([...keys,'city','mode','period','level','pct'].map(k=>[k,get(c,k)])),x=city(c),base={city:x.name,currency:currency(c),input:p,provenance:state[i]};try{return {...base,result:GLCFinance.calc(p,db.tax[x.country])}}catch(e){return {...base,error:e.message}}}
 const bar=(v,color)=>'<div class="track"><div class="fill" style="width:'+Math.max(0,Math.min(100,v))+'%;background:'+color+'"></div></div>';
 function render(c,o){const t=c.querySelector('[data-result]'),r=o.result;if(!r){t.innerHTML='<p class="notice">'+esc(o.error)+'</p>';return;}const money=v=>o.currency+' '+fmt(v),stats=[['月均到手',money(r.net/12)],['年现金储蓄',money(r.savings)],['月均支出',money(r.expenses/12)],['税后时薪',money(r.netHourly)],['储蓄率',fmt(r.savingsRate)+'%'],['租金负担率',fmt(r.rentRate)+'%']];
  const parts=[['税费',r.tax+r.levy],['额外扣款',o.input.extra],['租金',r.rent],['其他支出',r.expenses-r.rent],['现金储蓄',Math.max(0,r.savings)]],sum=parts.reduce((s,x)=>s+x[1],0);
  t.innerHTML='<h3>年度现金流</h3>'+grid(stats.map(([k,v])=>'<div class="panel"><span class="small muted">'+k+'</span><strong class="fc-value">'+v+'</strong></div>').join(''))+'<div class="fc-stack" role="img" aria-label="年度现金流分配">'+parts.map((x,j)=>'<div title="'+esc(x[0]+' '+money(x[1]))+'" style="width:'+100*x[1]/sum+'%;background:'+colors[j]+'"></div>').join('')+'</div><div class="fc-legend">'+parts.map((x,j)=>'<div><span style="color:'+colors[j]+'">●</span> '+x[0]+' '+money(x[1])+'</div>').join('')+'</div>'+(r.savings<0?'<p class="notice">年度赤字 '+money(-r.savings)+'。分配条按现金流出绘制。</p>':'')+'<p class="small muted">税费率 '+fmt(r.taxRate)+'% · 工作 '+fmt(r.work)+'h · 工作及通勤 '+fmt(r.committed)+'h · 每投入一小时可储蓄 '+money(r.savingsHourly)+'。不含退休账户累积。</p><h3>每月生活成本构成</h3>'+r.cost.map((v,j)=>'<div class="fc-cost"><span>'+['租金','食品','水电网','交通','医疗','娱乐','其他'][j]+'</span>'+bar(r.expenses?100*v/r.expenses:0,colors[j])+'<span>'+money(v/12)+'</span></div>').join('');
 }
 function draw(){const all=cards.map(scenario);all.forEach((o,i)=>render(cards[i],o));const t=$('#fcComparison');if(all.some(o=>!o.result)){t.textContent='两侧输入完整后显示对比。';return all;}const [a,b]=all,same=a.currency===b.currency,fxOK=all.every(o=>Number.isFinite(o.input.fx)&&o.input.fx>0&&o.input.fx<=1e6),unit=same?a.currency:fxOK?'CNY':null;
  const row=(label,key,mon)=>{const vals=all.map(o=>o.result[key]*(mon&&unit&&!same?o.input.fx:1)),comparable=!mon||!!unit,suffix=mon?(unit||''):(key==='committed'?'h':'%'),mx=Math.max(1,...vals.map(Math.abs));return '<div class="fc-row"><strong>'+label+'</strong>'+grid(vals.map((v,i)=>'<div>'+esc(mon&&!unit?all[i].currency+' '+fmt(v):fmt(v)+' '+suffix)+(comparable?bar(Math.abs(v)/mx*100,v<0?'#b97869':i?'#849cbb':'#648f80'):'')+'</div>').join(''))+(comparable?'<span class="small muted">B − A：'+fmt(vals[1]-vals[0])+' '+suffix+'</span>':'')+'</div>';};
  t.innerHTML='<p class="notice">'+(same?'同币种比较。':fxOK?'按自填汇率换算 CNY，不代表购买力平价。':'币种不同且汇率未完整输入：金额分别列示，不计算差值。')+'</p>'+grid('<strong>A · '+esc(a.city)+'</strong><strong>B · '+esc(b.city)+'</strong>')+[['税前年薪','gross'],['年到手','net'],['年生活成本','expenses'],['年现金储蓄','savings'],['税后时薪','netHourly'],['每小时工作及通勤后储蓄','savingsHourly']].map(x=>row(...x,true)).join('')+[['储蓄率','savingsRate'],['租金负担率','rentRate'],['年工作与通勤','committed']].map(x=>row(...x,false)).join('');return all;
 }
 function reset(){cards.forEach((c,i)=>{set(c,'city',i?'auckland':'melbourne');set(c,'level',1);set(c,'pct',1);changeCity(c,i);apply(c,i,'salary');apply(c,i,'budget');});draw();}
 cards.forEach((c,i)=>{c.addEventListener('change',e=>{if(e.target.dataset.k==='city')changeCity(c,i);notes(c,i);draw()});c.addEventListener('input',e=>{if(e.target.type==='number'){notes(c,i);draw()}});c.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled){apply(c,i,b.dataset.action);draw()}})});
 $('#fcReset').addEventListener('click',reset);
 $('#fcUseCities').addEventListener('click',()=>{cards.forEach((c,i)=>{const id=document.getElementById(i?'ctB':'ctA').value;if(ct.cities.some(x=>x.id===id)){set(c,'city',id);changeCity(c,i);}});draw()});
 $('#fcExport').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:db.version,scenarios:draw()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='finance-scenarios.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 reset();
})();
