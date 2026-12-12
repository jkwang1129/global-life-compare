/* Social integration: explicit personal scenario ratings. */
const GLCSocial=(function model(){
 const weights=[20,15,15,15,10,10,10,5];
 function evaluate(r,w,b){
 if(!Array.isArray(r)||r.length!==8||!r.every(x=>x===null||(Number.isFinite(x)&&x>=1&&x<=5))||!Array.isArray(w)||w.length!==8||!w.every(x=>Number.isFinite(x)&&x>=0&&x<=100)||!w.some(Boolean)||!Number.isFinite(b)||b<1||b>5)throw Error('社会融入参数无效');
 const sum=w.reduce((a,b)=>a+b,0),complete=w.every((v,i)=>v===0||r[i]!==null);
 return {score:complete?r.reduce((a,x,i)=>a+(x??0)*w[i],0)/sum:b,complete,coverage:100*w.reduce((a,x,i)=>a+(r[i]===null?0:x),0)/sum,normalized:w.map(x=>x/sum*100)};
 }
 return {weights,evaluate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCSocial;
if(typeof document!=='undefined')(function ui(){
 const root=document.getElementById('socialPanel'),db=evidenceData.socialIntegration,codes=evidenceData.countryCodes,initial=d.map(x=>x[3][13]);
 const $=id=>root.querySelector('#'+id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:2});
 let ratings=Object.fromEntries(codes.map(c=>[c,Array(8).fill(null)])),weights=GLCSocial.weights.slice();
 const name=c=>d[codes.indexOf(c)][0],evaluate=c=>GLCSocial.evaluate(ratings[c],weights,initial[codes.indexOf(c)]);
 $('socCountry').innerHTML=codes.map(c=>'<option value="'+c+'">'+esc(name(c))+'</option>').join('');$('socCountry').value='AUS';
 function refresh(){const r=evaluate($('socCountry').value);$('socSummary').textContent='当前 '+fmt(r.score)+' /5 · '+(r.complete?'个人自评（全部正权重项已填写）':'沿用旧版初评；已填写权重覆盖 '+fmt(r.coverage)+'%，不推算缺失项');root.querySelectorAll('[data-soc-w]').forEach((e,i)=>e.textContent=fmt(r.normalized[i])+'%');$('socRank').innerHTML=codes.map(c=>({c,r:evaluate(c)})).sort((a,b)=>b.r.score-a.r.score).map(({c,r})=>'<div class="v2-row"><span>'+esc(name(c))+'</span><div class="track"><div class="fill" style="width:'+r.score*20+'%"></div></div><strong>'+fmt(r.score)+'/5</strong><span class="small muted" style="grid-column:1/-1">'+(r.complete?'个人自评':'旧版初评')+'</span></div>').join('')}
 function apply(){codes.forEach((c,i)=>d[i][3][13]=evaluate(c).score);render();refresh()}
 function form(){const c=$('socCountry').value;
 $('socWeights').innerHTML=db.dimensions.map((m,i)=>'<label class="glweight"><span>'+esc(m[0])+'</span><input type="range" min="0" max="100" data-soc-weight="'+i+'" value="'+weights[i]+'"><span data-soc-w></span></label>').join('');
 $('socRatings').innerHTML=db.dimensions.map((m,i)=>'<label style="display:block;margin:10px 0">'+esc(m[0])+'<select style="display:block;width:100%" data-soc-rating="'+i+'"><option value="">未评价</option>'+[1,2,3,4,5].map(v=>'<option value="'+v+'"'+(ratings[c][i]===v?' selected':'')+'>'+v+' · '+['','很不利','偏不利','中等','较有利','很有利'][v]+'</option>').join('')+'</select><span class="small muted">'+esc(m[2])+'</span></label>').join('');
 $('socEvidence').innerHTML=db.evidence.filter(x=>x[0]===c).map(x=>'<div class="ev-source"><strong>'+esc(x[1]+' · '+x[3])+'</strong><div class="small muted">'+esc(x[2])+'</div><a href="'+esc(x[5])+'" target="_blank" rel="noopener noreferrer">'+esc(x[4])+'</a></div>').join('')||'<p class="ev-gap">此地暂未录入核验调查，不代表没有歧视或相关研究。</p>';refresh()}
 $('socCountry').addEventListener('change',form);
 $('socWeights').addEventListener('input',e=>{if(e.target.dataset.socWeight===undefined)return;const i=+e.target.dataset.socWeight;weights[i]=+e.target.value;if(!weights.some(Boolean)){weights[i]=1;e.target.value=1}apply()});
 $('socRatings').addEventListener('change',e=>{if(e.target.dataset.socRating===undefined)return;ratings[$('socCountry').value][+e.target.dataset.socRating]=e.target.value===''?null:+e.target.value;apply()});
 $('socResetWeights').addEventListener('click',()=>{weights=GLCSocial.weights.slice();apply();form()});
 $('socResetRatings').addEventListener('click',()=>{ratings[$('socCountry').value]=Array(8).fill(null);apply();form()});
 window.GLCSocialSnapshot=()=>({weights:weights.slice(),ratings:Object.fromEntries(codes.map(c=>[c,ratings[c].slice()]))});
 window.GLCSocialRestore=s=>{if(!s?.ratings||Object.keys(s.ratings).length!==codes.length)throw Error('社会融入快照无效');codes.forEach((c,i)=>GLCSocial.evaluate(s.ratings[c],s.weights,initial[i]));weights=s.weights.slice();ratings=Object.fromEntries(codes.map(c=>[c,s.ratings[c].slice()]));apply();form()};
 form();
})();
