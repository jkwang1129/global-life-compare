/* V1.5 migration route catalog and scenario planner. */
const GLCMigration=(function migrationCore(){
 const types=['home','direct','residence','queue','discretion','restricted'];
 function validate(db,codes){
  if(db.version!=='1.5.0'||db.routes.length!==codes.length||new Set(db.routes.map(x=>x.code)).size!==codes.length||codes.some(c=>!db.routes.some(x=>x.code===c)))throw Error('地区映射错误');
  for(const r of db.routes){if(!types.includes(r.type)||!r.name||!r.entry||!r.target||!r.duration||!r.clock||!r.summary||!r.risk||!r.checks.length||!r.links.length||(r.months!==null&&(!Number.isInteger(r.months)||r.months<=0)))throw Error('路线数据错误：'+r.code);for(const s of r.links)if(!s.title||!s.url.startsWith('https://'))throw Error('来源错误');}
  return true;
 }
 function plan(p){
  const bounds={study:[1,120],job:[0,120],rvWait:[0,120],prWait:[0,60],citizenWait:[0,60],moveWait:[0,60],permitWait:[0,60]};
  for(const [k,[min,max]] of Object.entries(bounds))if(!Number.isInteger(p[k])||p[k]<min||p[k]>max)throw Error('请填写有效的整数月份。');
  const graduate=p.study,pswv=graduate+p.permitWait,offer=pswv+p.job,rv=offer+p.rvWait,prApply=rv+24,citizenApply=rv+60,pr=prApply+p.prWait,citizen=citizenApply+p.citizenWait,move=citizen+p.moveWait;
  return {graduate,pswv,offer,rv,prApply,pr,citizenApply,citizen,move,pswvExpiry:pswv+36,gap:Math.max(0,rv-(pswv+36)),offerAfterExpiry:offer>pswv+36,rvAfterExpiry:rv>pswv+36};
 }
 return {validate,plan};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCMigration;
if(typeof document!=='undefined')(function migrationUI(){
 const root=document.getElementById('migrationSection');if(!root)return;
 const $=s=>root.querySelector(s),db=JSON.parse(document.getElementById('migrationData').textContent),countries=JSON.parse(document.getElementById('indicatorData').textContent).countryCodes;
 GLCMigration.validate(db,countries);
 const types={home:'本国身份',direct:'直接永久居留申请',residence:'先工作/居留再申请',queue:'名额与排期',discretion:'综合或独立审批',restricted:'普通路径受限'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const link=s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>';
 const links=a=>'<div class="mg-links">'+a.map(link).join('')+'</div>';
 const byCode=c=>db.routes.find(x=>x.code===c),opts=db.routes.map(r=>'<option value="'+r.code+'">'+esc(r.name)+'</option>').join('');
 const selections={};let active='NZL';
 $('#mgType').innerHTML='<option value="all">全部路线类型</option>'+Object.entries(types).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
 $('#mgA').innerHTML=$('#mgB').innerHTML=opts;$('#mgA').value='NZL';$('#mgB').value='AUS';
 const counts=Object.fromEntries(Object.keys(types).map(t=>[t,db.routes.filter(r=>r.type===t).length]));
 $('#mgStats').innerHTML='<div class="panel"><div class="big">19</div><span class="small muted">候选地</span></div><div class="panel"><div class="big">'+db.routes.reduce((a,r)=>a+r.links.length,0)+'</div><span class="small muted">路线官方来源入口</span></div><div class="panel"><div class="big">'+db.routes.filter(r=>r.months!==null).length+'</div><span class="small muted">已标注合格期</span></div>';
 function checklist(r){return selections[r.code]??(selections[r.code]=r.checks.map(()=> 'unknown'));}
 const summary=r=>{const s=checklist(r);return {confirmed:s.filter(x=>x==='yes').length,blocked:s.filter(x=>x==='no').length,total:s.length};};
 function filter(){const term=$('#mgSearch').value.trim().toLowerCase(),t=$('#mgType').value;return db.routes.filter(r=>(t==='all'||r.type===t)&&(!term||[r.name,r.code,r.entry,r.target,r.summary,r.risk].join(' ').toLowerCase().includes(term)));}
 function drawList(){const rows=filter();$('#mgCount').textContent=rows.length+' 个匹配地区';$('#mgList').innerHTML=rows.map(r=>{const s=summary(r);return '<button type="button" class="mg-route" data-code="'+r.code+'" aria-pressed="'+(r.code===active)+'"><span><strong>'+esc(r.name)+'</strong><span class="small muted">'+esc(r.entry)+'</span></span><span class="mg-tag">'+esc(types[r.type])+'</span><span class="small">'+esc(r.duration)+'<br><span class="muted">'+s.confirmed+'/'+s.total+' 自查</span></span></button>';}).join('')||'<p class="muted">无匹配地区。</p>';}
 function detail(){const r=byCode(active),s=summary(r),a=checklist(r);
 $('#mgDetail').innerHTML='<div class="mg-detail"><h3>'+esc(r.name)+' · '+esc(r.entry)+'</h3><span class="mg-tag">'+esc(types[r.type])+'</span><p><strong>目标身份：</strong>'+esc(r.target)+'</p><p><strong>法定/规则合格期：</strong>'+esc(r.duration)+'；'+esc(r.clock)+'</p><p>'+esc(r.summary)+'</p><p class="notice"><strong>主要限制：</strong>'+esc(r.risk)+'</p><h3>个人准备清单</h3><div class="small muted">'+s.confirmed+' / '+s.total+' 自述已核对 · '+s.blocked+' 项尚不满足；仅为准备记录，不判定移民资格。</div><div class="track"><div class="fill" style="width:'+100*s.confirmed/s.total+'%"></div></div>'+r.checks.map((k,i)=>'<label class="mg-check"><span>'+esc(k)+'</span><select data-check="'+i+'"><option value="unknown"'+(a[i]==='unknown'?' selected':'')+'>待核查</option><option value="yes"'+(a[i]==='yes'?' selected':'')+'>已自述核对</option><option value="no"'+(a[i]==='no'?' selected':'')+'>尚不满足</option></select></label>').join('')+'<div class="ev-tools"><button type="button" data-side="A">设为对比 A</button><button type="button" data-side="B">设为对比 B</button><button type="button" id="mgClearChecks">清空该地自查</button></div><h3>官方来源 · 检索日 '+db.checked+'</h3>'+links(r.links)+'</div>';}
 function compare(){const a=byCode($('#mgA').value),b=byCode($('#mgB').value);const fields=[['进入路线','entry'],['目标身份（性质不同）','target'],['路径类型','type'],['条件合格期','duration'],['起算口径','clock'],['主要限制','risk']];$('#mgCompare').innerHTML='<div class="grid2"><div class="panel"><strong>A · '+esc(a.name)+'</strong></div><div class="panel"><strong>B · '+esc(b.name)+'</strong></div></div>'+fields.map(([l,k])=>'<div class="mg-row"><strong class="small">'+l+'</strong><div class="grid2">'+[a,b].map(r=>'<div>'+esc(k==='type'?types[r[k]]:r[k])+'</div>').join('')+'</div></div>').join('')+'<p class="notice">合格期不含求职、签证审理或邀请等待；不同身份及起算口径不作速度排名。无固定期限不等于零年。</p><div class="grid2">'+[a,b].map(r=>links(r.links)).join('')+'</div>';}
 const inputs=[['study','学习月数',18,1,120],['permitWait','毕业至工签获批（月）',1,0,60],['job','工签后至合格工作/月',6,0,120],['rvWait','合格工作至RV获批/月',6,0,120],['prWait','PRV申请至获批/月',1,0,60],['citizenWait','入籍申请至获批并取得可用护照/月',6,0,60],['moveWait','取得护照至赴澳/月',1,0,60]];
 $('#mgPlanInputs').innerHTML=inputs.map(([k,label,v,min,max])=>'<label>'+label+'<input type="number" id="mgp-'+k+'" min="'+min+'" max="'+max+'" step="1" value="'+v+'"></label>').join('');
 $('#mgPlanLinks').innerHTML=links(db.nzAu.sources.concat(byCode('NZL').links));
 function planner(){let p=Object.fromEntries(inputs.map(([k])=>[k,$('#mgp-'+k).valueAsNumber]));let out=$('#mgTimeline');try{let r=GLCMigration.plan(p);const stages=[['入学',0],['毕业',r.graduate],['PSWV获批（情景）',r.pswv],['取得合格工作',r.offer],['RV获批（情景）',r.rv],['PRV最早申请',r.prApply],['PRV获批（情景）',r.pr],['入籍最早满足5年居住期',r.citizenApply],['入籍及护照完成（情景）',r.citizen],['以NZ公民身份赴澳申请SCV（情景）',r.move]].sort((a,b)=>a[1]-b[1]);const max=Math.max(r.move,r.pr,1);
 out.innerHTML='<div class="grid2"><div class="panel"><div class="small muted">入学至RV（情景）</div><div class="big">'+r.rv+' 月</div></div><div class="panel"><div class="small muted">入学至赴澳（情景）</div><div class="big">'+(r.move/12).toFixed(1)+' 年</div></div></div>'+stages.map(([n,m])=>'<div class="mg-step"><span>'+esc(n)+'</span><strong>'+m+' 月</strong><div class="track"><div class="fill" style="width:'+m/max*100+'%"></div></div></div>').join('')+'<p class="small muted">PRV与入籍时钟都从符合条件的RV居民身份开始估算，不能将2年和5年串联相加；入籍还需满足实际在境天数及其他要求。时间线不是获批日期预测。</p>'+(r.rvAfterExpiry?'<p class="notice">警告：预计RV晚于36个月PSWV期满 '+r.gap+' 个月。须另核查合法过渡签证和工作权；提交申请本身不保证可继续工作。'+(r.offerAfterExpiry?' 合格工作也预计在PSWV期满之后。':'')+'</p>':'<p class="small muted">情景中RV早于或等于假设的PSWV期满；实际工签签发、到期及持续工作权仍须核查。</p>');return {input:p,result:r};}catch(e){out.innerHTML='<p class="notice">'+esc(e.message)+'</p>';return {input:p,error:e.message};}}
 $('#mgSearch').addEventListener('input',drawList);$('#mgType').addEventListener('change',drawList);
 $('#mgList').addEventListener('click',e=>{const b=e.target.closest('[data-code]');if(b){active=b.dataset.code;drawList();detail();}});
 $('#mgDetail').addEventListener('change',e=>{if(e.target.dataset.check!==undefined){checklist(byCode(active))[Number(e.target.dataset.check)]=e.target.value;drawList();detail();const focus=$('#mgDetail [data-check="'+e.target.dataset.check+'"]');focus?.focus();}});
 $('#mgDetail').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.side){$('#mg'+b.dataset.side).value=active;compare();}if(b.id==='mgClearChecks'){delete selections[active];detail();drawList();}});
 ['mgA','mgB'].forEach(id=>$('#'+id).addEventListener('change',compare));$('#mgSwap').addEventListener('click',()=>{const a=$('#mgA').value;$('#mgA').value=$('#mgB').value;$('#mgB').value=a;compare();});
 $('#mgPlanInputs').addEventListener('input',planner);$('#mgPlanReset').addEventListener('click',()=>{inputs.forEach(([k,,v])=>$('#mgp-'+k).value=v);planner();});
 $('#mgExport').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({version:db.version,checked:db.checked,scope:db.scope,comparison:[$('#mgA').value,$('#mgB').value],selfCheck:selections,planner:planner(),routes:db.routes,bridgeSources:db.nzAu.sources},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='migration-pathways.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
 drawList();detail();compare();planner();
})();
