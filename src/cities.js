(() => {
  'use strict';
  const root=document.getElementById('citySection'), $=id=>root.querySelector('#'+id);
  const db=JSON.parse(document.getElementById('cityData').textContent), {cities,dimensions,metrics,sources,presets}=db;
  const codes=evidenceData.countryCodes, countryNames=Object.fromEntries(codes.map((c,i)=>[c,d[i][0]]));
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
  const byId=id=>cities.find(c=>c.id===id), nobs=m=>Object.values(m.observations).filter(v=>v!==null).length;
  const eligible=(m,c)=>m.applicableCountries.includes(c.country);
  const nEligible=m=>cities.filter(c=>eligible(m,c)).length;
  const observations=metrics.reduce((a,m)=>a+nobs(m),0), observedCities=cities.filter(c=>metrics.some(m=>m.observations[c.id])).length;
  const sourceLink=id=>id?`<a href="${esc(sources[id].url)}" target="_blank" rel="noopener noreferrer">${esc(sources[id].name)}</a>`:'待采集';
  const cityLabel=c=>`${c.name} · ${countryNames[c.country]}`;
  const option=(v,l)=>`<option value="${esc(v)}">${esc(l)}</option>`;
  const cityOptions=codes.map(code=>`<optgroup label="${esc(countryNames[code])}">${cities.filter(c=>c.country===code).map(c=>option(c.id,c.name+' / '+c.en)).join('')}</optgroup>`).join('');
  let weights=presets.personal.slice(), page=0, selected='melbourne';
  const legacyScore=c=>c.scores.reduce((s,v,i)=>s+v*weights[i],0)/weights.reduce((a,b)=>a+b,0)*20;
  const unified=()=>$('ctModel').value==='unified';
  const result=c=>GLCScore.evaluate(d[codes.indexOf(c.country)][3],c.scores,w);
  const score=c=>unified()?result(c).score:legacyScore(c);
  const label=()=>unified()?'18维终身宜居情景分':'6维城市就业与便利度';
  const dimensionsNow=()=>unified()?names.map(label=>({label})):dimensions;
  const value=(c,i)=>unified()?result(c).rows[i].score:c.scores[i];
  const refreshSort=()=>{$('ctSort').innerHTML=option('score',label())+dimensionsNow().map((x,i)=>option(String(i),x.label)).join('');};
  function syncMode(){const is=unified();$('ctShared').hidden=!is;$('ctLegacy').hidden=is;$('ctLegacyPreset').hidden=is;$('ctSharedPreset').hidden=!is;$('ctSharedMode').value=document.getElementById('glMode').value;refreshSort();page=0;draw();}
  function explanation(c){const r=result(c),n=evidenceData.metrics.filter(m=>m.observations[c.country]).length,l=metrics.filter(m=>m.observations[c.id]).length;return '<div class="notice"><strong>国别基线 '+fmt(r.nationalScore)+' /100 · 城市综合 '+fmt(r.score)+' /100</strong><br>城市修正 '+(r.delta>=0?'+':'')+fmt(r.delta)+' 分；13维继承国别初评，5维以国家分和城市代理分各50%融合。<br>国家指标记录 '+n+' / '+evidenceData.metrics.length+'；城市原始记录 '+l+' 条。覆盖不等于评分已验证。</div>';}
  function breakdown(a,b){const A=result(a),B=result(b),cell=r=>fmt(r.score)+'<small>国 '+fmt(r.national)+(r.local===null?'':' / 城 '+fmt(r.local))+'</small>';return '<details open><summary>18维评分构成 · 权重、来源及分差贡献</summary><p class="small muted">贡献 = 维度分 ÷ 5 × 归一化权重；B−A 为该维度对总分差的贡献。全部为人工情景初评。</p><div class="v2-table-wrap"><table class="score-table"><thead><tr><th>维度 / 城市代理</th><th>权重</th><th>'+esc(a.name)+' 分</th><th>贡献</th><th>'+esc(b.name)+' 分</th><th>贡献</th><th>B−A</th></tr></thead><tbody>'+A.rows.map((r,j)=>{const s=B.rows[j],src=r.localIndex===null?'国别继承':'国别＋'+dimensions[r.localIndex].label+'（各半）';return '<tr><td>'+esc(names[j])+'<small>'+esc(src)+'</small></td><td>'+fmt(r.weight)+'%</td><td>'+cell(r)+'</td><td>'+fmt(r.contribution)+'</td><td>'+cell(s)+'</td><td>'+fmt(s.contribution)+'</td><td>'+fmt(s.contribution-r.contribution)+'</td></tr>'}).join('')+'<tr><th>合计</th><th>100%</th><th>—</th><th>'+fmt(A.score)+'</th><th>—</th><th>'+fmt(B.score)+'</th><th>'+fmt(B.score-A.score)+'</th></tr></tbody></table></div></details>';}

  $('ctStats').innerHTML=[[cities.length,'候选城市'],[codes.length,'国家及地区'],[observations,`城市数值 · ${observedCities}城`]].map(([v,l])=>`<div class="panel"><div class="big">${v}</div><div class="small">${l}</div></div>`).join('');
  $('ctCountry').innerHTML=option('all','全部19地')+codes.map(c=>option(c,countryNames[c])).join('');
  refreshSort();
  $('ctA').innerHTML=$('ctB').innerHTML=cityOptions; $('ctA').value='melbourne'; $('ctB').value='auckland';
  $('ctMetric').innerHTML=metrics.map(m=>option(m.id,`${m.label} · ${nobs(m)}/${nEligible(m)}`)).join('');
  $('ctMetric').value='au_unit_rent';
  $('ctWeights').innerHTML=dimensions.map((x,i)=>`<label class="glweight"><span>${esc(x.label)}</span><input type="range" min="0" max="60" value="${weights[i]}" data-i="${i}"><span id="ctW${i}">${weights[i]}%</span></label><div class="small muted">${esc(x.definition)}</div>`).join('');
  const sliders=Array.from($('ctWeights').querySelectorAll('input'));
  function getFiltered(){let term=$('ctSearch').value.trim().toLowerCase(), code=$('ctCountry').value, lang=$('ctLanguage').value;return cities.filter(c=>(code==='all'||code===c.country)&&(lang==='all'||c.scores[3]>=Number(lang))&&(!term||[c.name,c.en,c.industry,c.advantage,c.tradeoff,countryNames[c.country]].join(' ').toLowerCase().includes(term)));}
  function showRanking(){let idx=$('ctSort').value, list=getFiltered().map(c=>({c,v:idx==='score'?score(c):value(c,Number(idx))*20})).sort((a,b)=>b.v-a.v);let count=list.length, maxPage=Math.max(0,Math.ceil(count/12)-1);page=Math.min(page,maxPage);$('ctCount').textContent=`${count} 个匹配城市${count?` · 第 ${page+1}/${maxPage+1} 页`:''}`;$('ctPrev').disabled=page===0;$('ctNext').disabled=page>=maxPage;
    $('ctRanking').innerHTML=list.slice(page*12,page*12+12).map((o,i)=>`<div class="ct-rank"><span class="muted small">${page*12+i+1}</span><button type="button" data-city="${o.c.id}" aria-pressed="${selected===o.c.id}"><strong>${esc(o.c.name)}</strong><small>${esc(countryNames[o.c.country])}</small></button><div class="glbar"><div class="glfill" style="width:${o.v}%"></div></div><strong class="ct-val">${idx==='score'?fmt(o.v):`${fmt(o.v/20)}/5`}</strong></div>`).join('')||'<p class="muted">没有符合条件的城市；可清空搜索或调整筛选。</p>';
    sliders.forEach((x,i)=>$('ctW'+i).textContent=(100*weights[i]/weights.reduce((a,b)=>a+b,0)).toFixed(1)+'%');
  }
  function showDetail(){let c=byId(selected),countryIndex=codes.indexOf(c.country), rows=metrics.filter(m=>m.observations[c.id]);$('ctDetail').innerHTML=`<div class="ct-profile"><div class="ct-profile-head"><div><div class="small muted">${esc(countryNames[c.country])} · ${esc(c.en)}</div><h3>${esc(c.name)}</h3></div><div class="ct-profile-score"><div class="big">${fmt(score(c))}<span class="small"> /100</span></div><span class="small muted">${label()}</span></div></div>${unified()?explanation(c):'<p class="small muted">仅比较城市便利与就业条件，不含国家层面的保障。</p>'}<div class="ct-profile-item"><strong>技术产业</strong><p>${esc(c.industry)}</p></div><div class="ct-profile-item"><strong>生活优势</strong><p>${esc(c.advantage)}</p></div><div class="ct-profile-item"><strong>重点核查</strong><p>${esc(c.tradeoff)}</p></div><div class="ev-tools"><button type="button" data-use="A">作为对比 A</button><button type="button" data-use="B">作为对比 B</button><button type="button" data-national="${countryIndex}">查看所属国家及地区 →</button></div></div><h3 class="divider">该城市已有的原始数值 · ${rows.length} 条</h3>${rows.length?rows.map(m=>{let o=m.observations[c.id];return `<div class="ev-source"><strong>${esc(m.label)}：${fmt(o.value)} ${esc(m.unit)}</strong><div class="small muted">${esc(o.period)} · ${esc(o.scope)} · ${esc(o.reference)}</div>${sourceLink(o.source)}</div>`}).join(''):'<p class="ev-gap">该城市尚无已录入的定量记录。上方为初步情景画像，不代表已用实测数据校准。</p>'}`;}
  function showCompare(){let a=byId($('ctA').value),b=byId($('ctB').value);let same=a.country===b.country;let cards=[a,b].map(c=>`<div class="panel"><strong>${esc(c.name)}</strong><div class="big">${fmt(score(c))}<span class="small"> /100</span></div><div class="small muted">${esc(countryNames[c.country])}</div></div>`).join('');
    $('ctCompare').innerHTML=`<div class="grid2">${cards}</div><div class="legend"><span style="color:#638f80">● ${esc(a.name)}</span><span style="color:#8c90bb">● ${esc(b.name)}</span></div>`+dimensionsNow().map((x,i)=>`<div class="comparison"><div class="small">${esc(x.label)}</div>${[a,b].map((c,j)=>`<div class="comp-row"><div class="glbar"><div class="glfill" style="width:${value(c,i)*20}%;background:${j?'#8c90bb':'#638f80'}"></div></div><span>${fmt(value(c,i))}/5</span></div>`).join('')}</div>`).join('')+`<div class="notice">${unified()?'与国家评价共用18维权重；仅五项对应城市代理修正国别初评，其余继承，不叠加第二套总分。':'六维城市便利度不含国别劳动、医疗与养老保障，不能与18维总分直接比较。'}</div>`;
    if(unified())$('ctCompare').innerHTML+=breakdown(a,b);
    const rows=metrics.filter(m=>m.observations[a.id]||m.observations[b.id]);$('ctCompareEvidence').innerHTML=rows.length?rows.map(m=>{let oa=m.observations[a.id],ob=m.observations[b.id];return `<div class="ct-evidence-compare"><div class="small">${esc(m.label)} · ${esc(m.unit)}</div><div class="grid2">${[oa,ob].map((o,i)=>`<div class="panel"><strong>${o?fmt(o.value):(eligible(m,[a,b][i])?'待采集':'不适用')}</strong><div class="small muted">${o?esc(o.period)+' · '+esc(o.scope):'不做推算'}</div>${o?`<div class="small">${sourceLink(o.source)}</div>`:''}</div>`).join('')}</div><div class="small muted">${oa&&ob?(oa.scope!==ob.scope?'地理范围不同，不计算差值。':'同一指标系列；可参考差异，但不代表个人预算。'):'无共同有效口径，不计算差值。'}</div></div>`}).join(''):'<p class="muted small">两地当前均缺少可展示的城市数值。</p>';}
  function showMetric(){let m=metrics.find(x=>x.id===$('ctMetric').value), all=cities.filter(c=>eligible(m,c)).map(c=>({c,o:m.observations[c.id]})), vals=all.filter(x=>x.o), sort=$('ctMetricSort').value;vals.sort((a,b)=>sort==='low'?a.o.value-b.o.value:b.o.value-a.o.value);let max=Math.max(1,...vals.map(x=>x.o.value));let missing=all.filter(x=>!x.o);$('ctMetricDetail').innerHTML=`<div class="notice"><strong>${esc(m.label)}</strong><br>${esc(m.period)} · ${esc(m.unit)} · ${vals.length}/${all.length} 城有记录（适用范围）<br>${esc(m.scope)}<br>${m.source?sourceLink(m.source):'尚未采集到统一口径数据。'}</div>`+vals.map(({c,o})=>`<div class="ev-obs"><span>${esc(c.name)}</span><div class="track"><i style="width:${o.value/max*100}%"></i></div><strong>${fmt(o.value)}</strong><div class="meta">${esc(o.scope)} · ${esc(o.reference)} · ${sourceLink(o.source)}</div></div>`).join('')+`<details><summary>适用范围内未录入 · ${missing.length} 城</summary><p class="small muted">${missing.map(x=>esc(x.c.name)).join('、')}</p></details>`;}
  function draw(){showRanking();showDetail();showCompare();}
  function preset(k){if(!presets[k])return;weights=presets[k].slice();sliders.forEach((x,i)=>x.value=weights[i]);page=0;draw();}
  for(const id of ['ctCountry','ctLanguage','ctSort']) $(id).addEventListener('change',()=>{page=0;showRanking();});
  $('ctSearch').addEventListener('input',()=>{page=0;showRanking();});
  $('ctPreset').addEventListener('change',e=>preset(e.target.value));
  sliders.forEach(x=>x.addEventListener('input',()=>{weights=sliders.map(x=>Number(x.value));if(!weights.some(Boolean)){x.value=1;weights[Number(x.dataset.i)]=1;}$('ctPreset').value='custom';page=0;draw();}));
  $('ctReset').addEventListener('click',()=>{$('ctPreset').value='personal';preset('personal');});
  $('ctPrev').addEventListener('click',()=>{page--;showRanking();});$('ctNext').addEventListener('click',()=>{page++;showRanking();});
  $('ctRanking').addEventListener('click',e=>{let b=e.target.closest('button[data-city]');if(!b)return;selected=b.dataset.city;showRanking();showDetail();$('ctDetail').scrollIntoView({block:'nearest'});});
  $('ctDetail').addEventListener('click',e=>{let b=e.target.closest('button[data-use],button[data-national]');if(!b)return;if(b.dataset.use){$('ct'+b.dataset.use).value=selected;showCompare();$('ctCompareHead').scrollIntoView({block:'start'});}else{document.getElementById('glA').value=b.dataset.national;document.getElementById('glA').dispatchEvent(new Event('change'));window.GLCReveal?.('globalLife19');document.getElementById('globalLife19').scrollIntoView({block:'start'});}});
  $('ctA').addEventListener('change',showCompare);$('ctB').addEventListener('change',showCompare);
  $('ctSwap').addEventListener('click',()=>{let a=$('ctA').value;$('ctA').value=$('ctB').value;$('ctB').value=a;showCompare();});
  $('ctMetric').addEventListener('change',()=>{let m=metrics.find(x=>x.id===$('ctMetric').value);$('ctMetricSort').value=m.direction==='low'?'low':'high';showMetric();});$('ctMetricSort').addEventListener('change',showMetric);
  $('ctSources').innerHTML=Object.entries(sources).map(([id,s])=>`<div class="ev-source">${sourceLink(id)}<div class="small muted">${esc(s.note)}</div></div>`).join('');
  function download(name,data,type){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  $('ctExport').addEventListener('click',()=>download('cities-v1.2.json',JSON.stringify(db,null,2),'application/json;charset=utf-8'));
  $('ctCsv').addEventListener('click',()=>{let rows=[['city_id','city','country','metric','value','unit','period','scope','source_url','reference']];metrics.forEach(m=>cities.forEach(c=>{let o=m.observations[c.id];if(o)rows.push([c.id,c.name,c.country,m.label,o.value,m.unit,o.period,o.scope,sources[o.source].url,o.reference]);}));download('city-observations-v1.2.csv','\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');});
  $('ctModel').addEventListener('change',syncMode);
  $('ctSharedMode').addEventListener('change',()=>{const el=document.getElementById('glMode');el.value=$('ctSharedMode').value;el.dispatchEvent(new Event('change'));});
  $('ctSharedReset').addEventListener('click',()=>document.getElementById('glReset').click());
  document.addEventListener('glc:weights',()=>{ $('ctSharedMode').value=document.getElementById('glMode').value;if(unified()){page=0;draw();}});
  $('ctMetricSort').value='low';syncMode();showMetric();
})();
