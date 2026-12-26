(() => {
  'use strict';
  const root=document.getElementById('evidence');
  const e=id=>root.querySelector('#'+id);
  const {metrics,sources,countryCodes}=evidenceData;
  const countries=countryCodes.map((code,i)=>({code,name:d[i][0]}));
  const has=(m,c)=>m.observations[c]!==null;
  const count=m=>countries.filter(c=>has(m,c.code)).length;
  const direction={high:'通常越高越好',low:'通常越低越好',context:'结合情景判断'};
  const status={verified:'已核对原表',derived:'原表计算'};
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const fmt=v=>v.toLocaleString('zh-CN',{maximumFractionDigits:2});
  const allCount=metrics.reduce((n,m)=>n+count(m),0), total=metrics.length*countries.length;
  const progress=(n,t)=>t?`${(100*n/t).toFixed(1)}%`:'0%';
  const sourceLink=id=>`<a href="${esc(sources[id].url)}" target="_blank" rel="noopener noreferrer">${esc(sources[id].name)}</a>`;
  let dim=3, selected='hours';
  e('evStats').innerHTML=`<div class="panel"><div class="big">${metrics.length}</div><div class="small">细分指标定义</div></div><div class="panel"><div class="big">${allCount}</div><div class="small">已有数值记录</div></div><div class="panel"><div class="big">${progress(allCount,total)}</div><div class="small">${allCount}/${total} 数据覆盖</div></div>`;
  e('evSources').innerHTML=Object.keys(sources).map(id=>`<div class="ev-source">${sourceLink(id)}<div class="small muted">${esc(sources[id].note)}</div></div>`).join('');
  e('evA').innerHTML=e('evB').innerHTML=countries.map(c=>`<option value="${c.code}">${esc(c.name)}</option>`).join('');
  e('evA').value='AUS'; e('evB').value='NZL';
  function drawDims(){
    e('evDims').innerHTML=names.map((name,i)=>{let ms=metrics.filter(m=>m.dimension===i),n=ms.reduce((a,m)=>a+count(m),0),t=ms.length*countries.length;return `<button type="button" data-dim="${i}" aria-pressed="${dim===i}">${i+1}. ${esc(name)}<small>${ms.length}项 · ${n}/${t} 条</small><div class="ev-coverage"><i style="width:${n/t*100}%"></i></div></button>`}).join('');
  }
  function filtered(){
    const term=e('evSearch').value.trim().toLowerCase(),f=e('evStatus').value;
    return metrics.filter(m=>(term?`${m.label} ${m.id} ${m.definition} ${names[m.dimension]}`.toLowerCase().includes(term):m.dimension===dim)&&(f==='all'||(f==='has'?count(m)>0:count(m)===0)));
  }
  function drawMetrics(){
    let list=filtered();
    if(!list.some(m=>m.id===selected)) selected=list[0]?.id??null;
    e('evMetrics').innerHTML=`<div class="ev-summary">${e('evSearch').value.trim()?'全库搜索结果':esc(names[dim])} · ${list.length}项</div>`+list.map(m=>`<button type="button" class="ev-metric" data-metric="${m.id}" aria-pressed="${selected===m.id}"><span class="ev-label">${esc(m.label)}</span><span class="muted">${esc(m.unit)} · ${esc(m.scope)} · ${count(m)}/19 已有数值</span></button>`).join('');
    if(!list.length)e('evMetrics').innerHTML+='<p class="muted small">没有符合条件的指标。可清空搜索或切换筛选。</p>';
    drawDetail();
  }
  function metric(){return metrics.find(m=>m.id===selected)}
  function drawDetail(){
    let m=metric(); e('evControls').hidden=!m;
    if(!m){e('evDetail').innerHTML='';return}
    let n=count(m); let gaps=countries.length-n;
    e('evDetail').innerHTML=`<h3>${esc(m.label)}</h3><div class="legend"><span class="ev-tag">${esc(names[m.dimension])}</span><span class="ev-tag">${esc(m.unit)}</span><span class="ev-tag">${esc(direction[m.direction])}</span><span class="ev-tag ${n?'ok':''}">${n?`${n}/19 已有数值`:'待采集'}</span></div><p>${esc(m.definition)}</p><p class="small muted">统计范围：${esc(m.scope)} · 缺失 ${gaps} 地 · 不参与 V1.0 主观综合分计算。</p><div class="small">${n?'实际数据来源（见逐条表号）及补充检索入口':'建议检索入口（尚未采集，不代表该数据库一定有此指标）'}：</div>${m.sources.map(id=>`<div class="ev-source">${sourceLink(id)}<div class="muted small">${esc(sources[id].note)}</div></div>`).join('')}${n===0?'<div class="ev-gap">尚无可核验的统一口径数值。此项暂不排序或估算，后续可补入本地统计、调查及制度资料。</div>':''}`;
    drawRows();drawPair();
  }
  function drawRows(){
    const m=metric();if(!m)return;
    let list=countries.map(c=>({...c,o:m.observations[c.code]}));
    if(e('evRange').value==='known')list=list.filter(c=>c.o);
    let sort=e('evOrder').value;if(sort!=='original')list.sort((a,b)=>a.o===null?b.o===null?0:1:b.o===null?-1:(sort==='asc'?a.o.value-b.o.value:b.o.value-a.o.value));
    const signed=list.some(c=>c.o&&c.o.value<0),max=Math.max(1,...list.filter(c=>c.o).map(c=>Math.abs(c.o.value)));
    const bar=v=>signed?'margin-left:'+(v<0?50-50*Math.abs(v)/max:50)+'%;width:'+50*Math.abs(v)/max+'%;'+(v<0?'background:#c46d57;':''):'width:'+v/max*100+'%';
    e('evRows').innerHTML=list.map(c=>`<div class="ev-obs"><span>${esc(c.name)}</span>${c.o?`<div class="track" role="img" aria-label="${esc(c.name)} ${fmt(c.o.value)} ${esc(m.unit)}"><i style="${bar(c.o.value)}"></i></div><strong>${fmt(c.o.value)}</strong><div class="meta">${esc(c.o.year)} · ${status[c.o.status]} · ${sourceLink(c.o.source)} · ${esc(c.o.reference)}${c.o.note?' · '+esc(c.o.note):''}</div>`:`<span class="muted small">—</span><strong class="muted small">待采集</strong>`}</div>`).join('')||'<p class="muted small">当前指标没有已采集数值。切回全部19地可见缺失情况。</p>';
  }
  function drawPair(){
    const m=metric();if(!m)return;
    const pair=[e('evA').value,e('evB').value].map(code=>({name:countries.find(c=>c.code===code).name,o:m.observations[code]}));
    e('evPair').innerHTML=pair.map(c=>`<div class="panel"><p>${esc(c.name)}</p><strong>${c.o?fmt(c.o.value):'—'}</strong><p class="small muted">${c.o?`${esc(m.unit)} · ${esc(c.o.year)}`:'待采集，不作推断'}</p></div>`).join('');
    if(pair.every(c=>c.o))e('evPair').innerHTML+=`<p class="small muted" style="grid-column:1/-1">${pair[0].o.year===pair[1].o.year&&pair[0].o.source===pair[1].o.source?'数值差（A − B）：'+fmt(pair[0].o.value-pair[1].o.value)+' '+esc(m.unit):'参考期或数据来源不同，不直接计算差值。'}</p>`;
  }
  function saveFile(name,type,data){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function selectDim(i){dim=i;selected=null;e('evSearch').value='';e('evStatus').value='all';drawDims();drawMetrics();}
  e('evDims').addEventListener('click',event=>{const b=event.target.closest('button[data-dim]');if(!b)return;selectDim(Number(b.dataset.dim));e('evDims').querySelector(`[data-dim="${dim}"]`).focus()});
  document.getElementById('glCompare').addEventListener('click',event=>{const b=event.target.closest('button[data-evidence-dim]');if(!b)return;selectDim(Number(b.dataset.evidenceDim));e('evA').value=countryCodes[Number(document.getElementById('glA').value)];e('evB').value=countryCodes[Number(document.getElementById('glB').value)];drawPair();window.GLCReveal?.('evidence');root.scrollIntoView({block:'start'});e('evDims').querySelector(`[data-dim="${dim}"]`).focus({preventScroll:true});});
  e('evMetrics').addEventListener('click',event=>{const b=event.target.closest('button[data-metric]');if(!b)return;selected=b.dataset.metric;drawMetrics();e('evMetrics').querySelector(`[data-metric="${selected}"]`)?.focus()});
  e('evStatus').addEventListener('change',drawMetrics);e('evSearch').addEventListener('input',drawMetrics);
  e('evRange').addEventListener('change',drawRows);e('evOrder').addEventListener('change',drawRows);
  e('evA').addEventListener('change',drawPair);e('evB').addEventListener('change',drawPair);
  e('evJSON').addEventListener('click',()=>saveFile('indicators-v2.3.json','application/json;charset=utf-8',JSON.stringify(evidenceData,null,2)));
  e('evCSV').addEventListener('click',()=>{const rows=[['dimension','indicator_id','indicator','definition','country_code','country','unit','scope','direction','value','reference_year','status','source','source_url','table_reference','observation_note','research_sources']];for(let m of metrics)for(let c of countries){const o=m.observations[c.code];rows.push([names[m.dimension],m.id,m.label,m.definition,c.code,c.name,m.unit,m.scope,m.direction,o?.value??'',o?.year??'',o?.status??'missing',o?sources[o.source].name:'',o?sources[o.source].url:'',o?.reference??'',o?.note??'',m.sources.map(id=>sources[id].url).join(' | ')])}const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');saveFile('indicators-v2.3.csv','text/csv;charset=utf-8','\ufeff'+csv)});
  drawDims();drawMetrics();
})();
