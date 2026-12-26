/* V2.0.1 hash-based views; no re-mounting of existing calculators. */
(function(){
 const routes={"overview":{"group":"概览","title":"决策总览","short":"总览","desc":"从候选地筛选，到现金流、长期定居和风险测试。"},"globalLife19":{"group":"地区比较","title":"国家与地区","short":"国家","desc":"按个人权重比较19个候选国家及地区。"},"reliabilitySection":{"group":"地区比较","title":"评分可信度与稳健性","short":"评分分析","desc":"核查当前权重下的排名稳定性与同口径原始证据。"},"citySection":{"group":"地区比较","title":"城市对比","short":"城市","desc":"查看63座城市的画像、评分和观测数据。"},"migrationSection":{"group":"地区比较","title":"移民与身份","short":"移民","desc":"比较长期居留路径、申请限制及身份规划。"},"financeSection":{"group":"财务与人生","title":"收入与生活成本","short":"现金流","desc":"对比税后收入、生活成本与单位时间储蓄。"},"lifetimeSection":{"group":"财务与人生","title":"终身财富与时间","short":"终身规划","desc":"模拟职业生涯、退休、财富及自由时间。"},"stressSection":{"group":"财务与人生","title":"极端风险测试","short":"压力测试","desc":"测试失业、疾病、市场下跌与其他冲击。"},"evidence":{"group":"研究与数据","title":"指标与来源","short":"指标","desc":"核查统计口径、参考年份及来源。"},"hoursSection":{"group":"研究与数据","title":"实际工作时间","short":"工时","desc":"比较已有的年度实际工时观测。"},"incomeSection":{"group":"研究与数据","title":"税后购买力","short":"购买力","desc":"比较平均工资劳动者的税后购买力。"},"lifeheat19":{"group":"研究与数据","title":"人生阶段","short":"人生阶段","desc":"查看不同人生阶段的适合度情景。"},"positionSection":{"group":"研究与数据","title":"定居方向","short":"定居定位","desc":"查看定居方向的概念性定位。"},"historySection":{"group":"研究与数据","title":"历史趋势","short":"趋势","desc":"浏览官方年度数据及历史趋势。"},"marketSection":{"group":"研究与数据","title":"职业工资调查","short":"工资调查","desc":"浏览调查工资分位并导入现金流。"},"platformSection":{"group":"研究与数据","title":"数据质量","short":"数据质量","desc":"核查数据覆盖、缺失及更新时间。"},"profileSection":{"group":"设置","title":"我的个人档案","short":"个人档案","desc":"本地保存偏好、权重及模拟参数。"}};
 const aliases={profileSection:'platformSection',historySection:'platformSection',marketSection:'platformSection'};
 const main=document.getElementById('appContent'),title=document.getElementById('appTitle'),select=document.getElementById('appNavSelect'),sections=[...main.querySelectorAll(':scope > section.section')],subpanels=[...document.querySelectorAll('#platformSection > .app-subpanel')];
 let active='';
 const resolve=id=>Object.hasOwn(routes,id)||id==='all'?id:sections.find(s=>s.id!=='overview'&&s.contains(document.getElementById(id)))?.id||'overview';
 function render(id,focus=false){
   id=resolve(id);active=id;const all=id==='all',route=routes[id]||{group:'完整页面',title:'全部功能',desc:'完整浏览及打印；建议平时使用分模块视图。'};
   const parent=aliases[id]||id;
   sections.forEach(s=>s.hidden=!all&&s.id!==parent);
   subpanels.forEach(p=>p.hidden=!all&&p.dataset.subview!==id);
   document.querySelectorAll('.app-nav a[data-route]').forEach(a=>{if(a.dataset.route===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
   if(route.group==='研究与数据')document.querySelector('.app-nav-research').open=true;select.value=id;document.getElementById('appGroup').textContent=route.group;title.textContent=route.title;document.getElementById('appDesc').textContent=route.desc;document.getElementById('appCrumb').textContent=route.group+' / '+route.title;
   document.title=route.title+' · Global Life Compare';
   if(focus){title.focus({preventScroll:true});window.scrollTo(0,0)}
 }
 function hash(){try{return decodeURIComponent(location.hash.slice(1))||'overview'}catch{return 'overview'}}
 function navigate(id,focus=true){id=resolve(id);if(hash()!==id)try{history.pushState(null,'','#'+id)}catch{location.hash=id}render(id,focus)}
 window.GLCNavigate=navigate;
 window.GLCReveal=function(id){if(active!=='all')navigate(id,false)};
 window.addEventListener('hashchange',()=>render(hash(),true));window.addEventListener('popstate',()=>render(hash(),true));
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const id=a.getAttribute('href').slice(1);if(Object.hasOwn(routes,id)||id==='all'){e.preventDefault();navigate(id)}});
 select.addEventListener('change',()=>navigate(select.value));
 try{const db=JSON.parse(document.getElementById('indicatorData').textContent),coverage=GLCV2.coverage(db),h=JSON.parse(document.getElementById('historyData').textContent);document.getElementById('appDataStatus').textContent='国家指标：'+coverage.filled+' / '+coverage.total+'（'+coverage.percent.toFixed(1)+'%） · '+(h.lastRefresh?'API 最近成功更新 '+h.lastRefresh.slice(0,10):'自动采集尚无成功记录');}catch{}
 render(hash());
})();
