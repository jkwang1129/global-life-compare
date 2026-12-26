/* V2.2: structural evidence audit and deterministic, non-probabilistic sensitivity. */
const GLCReliability=(()=>{
 const EPS=1e-9;
 const model=typeof module!=='undefined'&&module.exports?require('./scoring.js'):GLCScore;
 const validWeights=a=>Array.isArray(a)&&a.length===18&&a.every(x=>Number.isFinite(x)&&x>=0)&&a.some(x=>x>0);
 const normalize=a=>{if(!validWeights(a))throw Error('Invalid weights');const sum=a.reduce((s,x)=>s+x,0);return a.map(x=>x/sum)};
 const signed=x=>x>EPS?1:x< -EPS?-1:0;
 function weighted(values,weights){return values.reduce((s,x,i)=>s+x*weights[i],0)*20}
 function rank(rows){return rows.slice().sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id))).map((x,i,a)=>({...x,rank:1+a.filter(y=>y.score>x.score+EPS).length}))}
 function scenarios(weights,delta,city){
  if(!Number.isFinite(delta)||delta<0||delta>1)throw Error('Invalid perturbation');
  const base=normalize(weights), variants=[{label:'基线',weights:base}];
  if(delta>0)base.forEach((v,i)=>{if(v===0||v===1)return;for(const sign of [-1,1]){const copy=base.slice();copy[i]*=1+sign*delta;variants.push({label:(i+1)+' '+(sign<0?'−':'+')+Math.round(delta*100)+'%',weights:normalize(copy)})}});
  const shares=city?[.5,0,.25,.75,1]:[null];
  return variants.flatMap(v=>shares.map(share=>({...v,share})));
 }
 function sensitivity(entries,weights,delta=.25,city=false){
  if(!entries.length||new Set(entries.map(e=>e.id)).size!==entries.length)throw Error('Invalid candidates');
  const sc=scenarios(weights,delta,city), outcomes=sc.map(s=>rank(entries.map(e=>{
    if(!Array.isArray(e.national)||e.national.length!==18||!e.national.every(x=>Number.isFinite(x)&&x>=1&&x<=5))throw Error('Invalid national score');
    if(city&&(!Array.isArray(e.local)||e.local.length!==6||!e.local.every(x=>Number.isFinite(x)&&x>=1&&x<=5)))throw Error('Invalid city score');
    return {id:e.id,score:city?model.evaluate(e.national,e.local,s.weights,s.share).score:weighted(e.national,s.weights)};
  })));
  const records=outcomes[0].map(b=>{const all=outcomes.map(o=>o.find(x=>x.id===b.id));return {...b,best:Math.min(...all.map(x=>x.rank)),worst:Math.max(...all.map(x=>x.rank)),first:all.filter(x=>x.rank===1).length,top3:all.filter(x=>x.rank<=3).length,min:Math.min(...all.map(x=>x.score)),max:Math.max(...all.map(x=>x.score))}});
  return {scenarios:sc,records,outcomes};
 }
 function pair(result,a,b){
  const diffs=result.outcomes.map(o=>o.find(x=>x.id===a).score-o.find(x=>x.id===b).score);
  return {base:diffs[0],min:Math.min(...diffs),max:Math.max(...diffs),a:diffs.filter(x=>signed(x)>0).length,b:diffs.filter(x=>signed(x)<0).length,tie:diffs.filter(x=>signed(x)===0).length,
   lowScenario:result.scenarios[diffs.indexOf(Math.min(...diffs))],highScenario:result.scenarios[diffs.indexOf(Math.max(...diffs))]};
 }
 // Explicit proxy allowlist, not an assertion that the corresponding dimension is measured in full.
 const proxies={unemployment:'总体劳动市场代理，非SWE就业率',net_ppp:'单身无孩平均工资模型；不重复计入税前收入',internet:'普及率是基础设施的局部代理',care_satisfaction:'调查满意度，不等同临床质量',care_finance:'医疗融资代理，不等同个人实际费用',care_coverage:'资格覆盖，不代表新移民资格',unmet_care:'可及性代理',pm25:'空气污染代理，历史年份可能较早',life_expectancy:'人群健康结果',diabetes:'慢病代理',homicide:'极端暴力风险代理，不代表所有治安风险',older_employment:'55–64岁总体就业，非SWE职业韧性',long_hours:'实际每周49小时以上的已知工时就业者比例',price_level:'同年消费PPP/汇率，非负担能力',water:'安全管理饮水覆盖，不等于自来水口感',healthy_life:'WHO健康寿命模型估计',night_safety:'居民主观安全感，不等同犯罪概率',support:'一般社会支持调查，非移民专属',rule_of_law:'独立感知及专家调查，非法治客观事实',oldage_poverty:'老年相对收入贫困，非养老金资格'};
 function evidence(db,codes,weights){
  if(codes.length<2||new Set(codes).size!==codes.length||!codes.every(c=>db.countryCodes.includes(c)))throw Error('Select at least two distinct countries');
  const w=normalize(weights), audit=db.metrics.map(m=>{
   const obs=codes.map(c=>m.observations[c]),filled=obs.filter(Boolean),missing=codes.filter((c,i)=>!obs[i]),years=[...new Set(filled.map(o=>String(o.year)))],sources=[...new Set(filled.map(o=>o.source))];
   const reasons=[];
   if(!Object.hasOwn(proxies,m.id))reasons.push('不在审慎代理白名单');
   if(!['low','high'].includes(m.direction))reasons.push('没有统一优劣方向');
   if(missing.length)reasons.push('候选地存在缺失');
   if(years.length!==1||!/^\d{4}$/.test(years[0]))reasons.push('非同一明确年度');
   if(sources.length!==1)reasons.push('非同一来源系列');
   if(filled.some(o=>!Number.isFinite(o.value)||!['verified','derived'].includes(o.status)||!o.reference||!db.sources[o.source]))reasons.push('记录元数据不完整');
   const eligible=reasons.length===0,min=eligible?Math.min(...obs.map(o=>o.value)):null,max=eligible?Math.max(...obs.map(o=>o.value)):null;
   const scores=eligible?obs.map(o=>max===min?50:(m.direction==='high'?(o.value-min):(max-o.value))/(max-min)*100):null;
   return {metric:m,obs,missing,years,sources,eligible,reasons,scores,min,max};
  });
  const group=Array.from({length:18},(_,i)=>audit.filter(a=>a.eligible&&a.metric.dimension===i));
  const present=group.map((g,i)=>g.length&&w[i]>0?i:null).filter(i=>i!==null),coverage=present.reduce((s,i)=>s+w[i],0);
  const enough=present.length>=3&&coverage>=.25-EPS;
  const rows=codes.map((id,j)=>{const dimensions=group.map(g=>g.length?g.reduce((s,a)=>s+a.scores[j],0)/g.length:null);
   return {id,dimensions,score:enough?present.reduce((s,i)=>s+dimensions[i]*w[i],0)/coverage:null};
  });
  return {audit,group,present,coverage,rows:enough?rank(rows):rows,enough};
 }
 return {normalize,rank,scenarios,sensitivity,pair,evidence,proxies};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCReliability;
if(typeof document!=='undefined')(()=>{
 const root=document.getElementById('reliabilitySection'),$=id=>root.querySelector('#'+id);
 const db=evidenceData,cityDB=JSON.parse(document.getElementById('cityData').textContent),codes=db.countryCodes;
 const country=c=>d[codes.indexOf(c)][0],cities=cityDB.cities;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:1}),pct=v=>fmt(v*100)+'%',opt=(v,n)=>'<option value="'+esc(v)+'">'+esc(n)+'</option>';
 const table=(heads,rows)=>'<div class="v2-table-wrap"><table class="score-table"><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const panel=(v,l)=>'<div class="panel"><div class="big">'+esc(v)+'</div><div class="small muted">'+esc(l)+'</div></div>';
 const source=id=>db.sources[id]?'<a href="'+esc(db.sources[id].url)+'" target="_blank" rel="noopener noreferrer">'+esc(db.sources[id].name)+'</a>':'—';
 let model,latest,empirical;
 function entries(){return $('rbModel').value==='city'?cities.map(c=>({id:c.id,name:c.name+' · '+country(c.country),national:d[codes.indexOf(c.country)][3],local:c.scores})):codes.map((id,i)=>({id,name:country(id),national:d[i][3]}))}
 function setOptions(){model=entries();const isCity=$('rbModel').value==='city';$('rbA').innerHTML=$('rbB').innerHTML=model.map(e=>opt(e.id,e.name)).join('');$('rbA').value=isCity?'melbourne':'AUS';$('rbB').value=isCity?'auckland':'NZL';drawSensitivity()}
 function scenarioLabel(s){return (s.label==='基线'?'原权重':names[Number(s.label.split(' ')[0])-1]+' '+s.label.split(' ').slice(1).join(' '))+(s.share===null?'':' · 城市代理 '+pct(s.share))}
 function drawPair(){if(!latest)return;const a=$('rbA').value,b=$('rbB').value,r=GLCReliability.pair(latest,a,b),n=latest.scenarios.length;
   $('rbPair').innerHTML='<div class="grid3">'+panel(fmt(r.base)+' 分','基线 A − B')+panel(fmt(r.min)+' 至 '+fmt(r.max),'测试分差范围')+panel(r.a+' / '+r.tie+' / '+r.b,'A领先 / 并列 / B领先')+'</div><p class="small muted">'+(r.a&&r.b?'存在方向反转：选址结论对测试假设敏感。':r.tie?'存在并列情景。':'本次测试内没有方向反转。')+' 共 '+n+' 个确定性情景，非概率。最小差：'+esc(scenarioLabel(r.lowScenario))+'；最大差：'+esc(scenarioLabel(r.highScenario))+'。</p>';
 }
 function drawSensitivity(){model=entries();latest=GLCReliability.sensitivity(model,w,Number($('rbDelta').value)/100,$('rbModel').value==='city');
   const n=latest.scenarios.length,leader=latest.records[0],name=id=>model.find(e=>e.id===id).name;
   $('rbDeltaLabel').textContent='±'+$('rbDelta').value+'%';
   $('rbStats').innerHTML=panel(n,'确定性测试情景')+panel(latest.records.filter(r=>r.first>0).length,'至少一次并列或独占第1')+panel(leader.first+'/'+n,name(leader.id)+' 保持第一的情景数');
   $('rbRanking').innerHTML=table(['候选地','基线排名 / 分数','测试排名范围','前三情景数','测试分数范围'],latest.records.map(r=>[esc(name(r.id)),r.rank+' / '+fmt(r.score),r.best+'–'+r.worst,r.top3+' / '+n,fmt(r.min)+'–'+fmt(r.max)]));
   drawPair();
 }
 function selected(){return [...root.querySelectorAll('[data-rb-country]:checked')].map(e=>e.value)}
 const defaultCountries=['AUS','NZL','CAN','GBR','USA'];
 $('rbCohort').innerHTML=codes.map(c=>'<label class="rb-country"><input type="checkbox" data-rb-country value="'+esc(c)+'" '+(defaultCountries.includes(c)?'checked':'')+'> '+esc(country(c))+'</label>').join('');
 function drawEvidence(){const cohort=selected();if(cohort.length<2){empirical=null;for(const id of ['rbEvidenceStats','rbEvidenceRanking','rbDims','rbAudit'])$(id).innerHTML='';$('rbEvidenceStatus').textContent='请选择至少两个候选地。';return}
  empirical=GLCReliability.evidence(db,cohort,w);
  const e=empirical,n=e.audit.filter(x=>x.eligible).length,filled=e.audit.reduce((s,a)=>s+a.obs.filter(Boolean).length,0);
  $('rbEvidenceStats').innerHTML=panel(filled+'/'+(db.metrics.length*cohort.length),'已有数值 / 应有记录')+panel(n,'同口径通过审慎筛选的局部代理')+panel(pct(e.coverage),'入选代理涉及的正权重');
  $('rbEvidenceStatus').textContent=e.enough?'仅展示相对于当前候选组的局部证据指数（0–100）；缺失维度权重已排除，并对现有维度重新归一。不是18维综合宜居排名。':'正权重覆盖不足25%或少于3维，不生成局部综合指数。仍可核查各有效原始值。';
  $('rbEvidenceRanking').innerHTML=e.enough?table(['候选地','局部名次','局部证据指数'],e.rows.map(r=>[esc(country(r.id)),r.rank,fmt(r.score)])):'';
  $('rbDims').innerHTML=table(['维度','已有记录 / 应有记录','入选代理','当前权重'],e.group.map((group,i)=>{const a=e.audit.filter(x=>x.metric.dimension===i);return [esc(names[i]),a.reduce((s,x)=>s+x.obs.filter(Boolean).length,0)+' / '+a.length*cohort.length,group.length?group.map(x=>esc(x.metric.label)).join('、'):'—',pct(GLCReliability.normalize(w)[i])]}));
  $('rbAudit').innerHTML=e.audit.filter(a=>a.obs.some(Boolean)||$('rbShowMissing').checked).map(a=>{
   const m=a.metric,values=cohort.map((c,i)=>{const o=a.obs[i];return '<div class="small">'+esc(country(c))+'：'+(o?esc(String(o.value)+' '+m.unit+' · '+o.year)+' · '+source(o.source)+' · '+esc(o.reference)+' · '+esc(o.status==='verified'?'原库标记已核对':'原库标记派生')+(o.note?' · '+esc(o.note):'')+(a.eligible?' · 相对分 '+fmt(a.scores[i]):''):'待采集')+'</div>'}).join('');
   return '<details class="rb-audit"><summary>'+esc(m.label)+' · '+(a.eligible?'可用代理':'不纳入')+' · '+(cohort.length-a.missing.length)+'/'+cohort.length+'</summary><p class="small muted">'+esc(m.definition)+' · '+esc(m.scope)+' · '+esc(a.eligible?GLCReliability.proxies[m.id]:a.reasons.join('；'))+'</p>'+values+'</details>';
  }).join('');
 }
 $('rbModel').addEventListener('change',setOptions);$('rbDelta').addEventListener('input',drawSensitivity);['rbA','rbB'].forEach(id=>$(id).addEventListener('change',drawPair));$('rbCohort').addEventListener('change',drawEvidence);$('rbShowMissing').addEventListener('change',drawEvidence);
 for(const [id,select] of [['rbDefault',defaultCountries],['rbAll',codes]])$(id).addEventListener('click',()=>{root.querySelectorAll('[data-rb-country]').forEach(e=>e.checked=select.includes(e.value));drawEvidence()});
 $('rbExport').addEventListener('click',()=>{const output={version:'2.3.0',weights:GLCReliability.normalize(w),model:$('rbModel').value,perturbation:Number($('rbDelta').value)/100,scenarioCount:latest.scenarios.length,scenarios:latest.scenarios,ranking:latest.records,pair:{a:$('rbA').value,b:$('rbB').value,...GLCReliability.pair(latest,$('rbA').value,$('rbB').value)},cohort:selected(),evidence:empirical};const url=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='glc-reliability-v2.2.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 document.addEventListener('glc:weights',()=>{drawSensitivity();drawEvidence()});
 setOptions();drawEvidence();
})();
