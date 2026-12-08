/* Evidence-only, local career advisor. Never sends CV/JD to external services. */
(function(root){
  const concepts=[
    ['合同审查','contract review','contracts','合同','contract drafting','合同起草'],
    ['企业合规','compliance','合规','corporate governance','公司治理'],
    ['法律研究','legal research','法律研究','legal analysis','法律分析','law degree','法学','ll.b.'],
    ['隐私与数据治理','privacy','data protection','data governance','数据保护','隐私','跨境数据'],
    ['政策研究','policy research','policy analysis','政策研究','政策分析','regulatory research','监管研究'],
    ['风险管理','risk management','风险管理','risk assessment','风险评估','due diligence','尽职调查'],
    ['反洗钱/KYC','aml','kyc','anti-money laundering','反洗钱','客户尽调'],
    ['双语沟通','english','英文','英语','bilingual','双语','mandarin','普通话'],
    ['写作与编辑','writing','report writing','写作','报告','editing','编辑','research reports'],
    ['项目协调','project coordination','project management','项目协调','项目管理','stakeholder','利益相关方'],
    ['数据分析','data analysis','数据分析','excel','统计','statistics','python','sql'],
    ['AI 与数字工具','artificial intelligence',' ai ','人工智能','legal tech','ai governance','法律科技','自动化'],
    ['商业与国际业务','international business','international commercial','international economic','国际商业','国际商法','国际经济法','跨境','cross-border'],
    ['知识产权','intellectual property','copyright','知识产权','版权'],
    ['财务与审计','financial analysis','accounting','audit','财务','会计','审计'],
    ['传播与市场','communications','marketing','传播','市场营销','social media','社媒'],
    ['运营支持','operations','运营','process improvement','流程优化','documentation','文档管理'],
    ['学历/在读','bachelor','undergraduate','本科','在读','degree','学位','硕士','master'],
    ['客户服务','customer service','client relations','客户服务','客户关系'],
    ['文献与档案','archive','archives','historical research','文献','档案','历史研究','史料']
  ];
  const roles=[
    {name:'法务 / 合规 / 法律科技',need:[0,1,2,3,5,6,11,12,13],search:'法务实习生 / Legal Intern / Compliance Intern / Legal Operations / Legal Tech',gap:'岗位可能要求法律职业资格、AML/KYC 实操或合同管理工具；逐项核实。'},
    {name:'政策研究 / 科技治理 / 研究助理',need:[2,3,4,7,8,10,11,19],search:'Policy Research Intern / Research Assistant / AI Governance / 政策研究 / 研究助理',gap:'补充公开研究样本、研究方法与具体领域知识，确认任职资格。'},
    {name:'项目运营 / 国际业务 / 战略传播',need:[7,8,9,10,12,15,16,18],search:'Project Intern / International Operations / Corporate Affairs / 项目助理 / 海外运营',gap:'核实执行工具、项目周期和业务领域要求；不把研究经历等同于运营业绩。'},
    {name:'风险咨询 / 尽调 / 数据运营',need:[1,5,6,8,10,14,16],search:'Risk Advisory Intern / Due Diligence / Risk Analyst / 风险咨询 / 尽调',gap:'关注金融知识、Excel/SQL 等工具的真实掌握情况及实习可用时间。'}
  ];
  const lines=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const norm=s=>(' '+String(s||'').toLowerCase().replace(/[–—]/g,'-')+' ');
  const patterns=new Map();
  function contains(s,a){let v=norm(s),t=a.trim().toLowerCase();if(/[\u3400-\u9fff]/.test(t))return v.includes(t);if(!patterns.has(t))patterns.set(t,new RegExp('(^|[^a-z0-9])'+t.replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&')+'(?=$|[^a-z0-9])','i'));return patterns.get(t).test(v)}
  function terms(text){return concepts.map((c,i)=>({i,label:c[0],hits:c.slice(1).filter(t=>contains(text,t))})).filter(x=>x.hits.length)}
  function analyze(cv,jd,extra=''){
    const want=terms(jd), facts=lines(cv), extras=lines(extra);
    const rows=want.map(w=>{let evidence=facts.find(l=>concepts[w.i].slice(1).some(t=>contains(l,t))), supplement=extras.find(l=>concepts[w.i].slice(1).some(t=>contains(l,t)));return {...w,status:evidence?'已有简历证据':supplement?'用户补充，待审阅':'未找到证据',evidence:evidence||supplement||'',counts:!!evidence}});
    const score=!cv.trim()||!jd.trim()||!rows.length?null:Math.round(100*rows.filter(x=>x.counts).length/rows.length);
    return {score,rows,matched:rows.filter(x=>x.counts).length, total:rows.length};
  }
  function profile(cv){
    const facts=lines(cv), found=terms(cv);
    const directions=roles.map(r=>({...r,found:found.filter(t=>r.need.includes(t.i)),missing:r.need.filter(i=>!found.some(t=>t.i===i)).map(i=>concepts[i][0])})).sort((a,b)=>b.found.length/b.need.length-a.found.length/a.need.length).slice(0,3);
    const strengths=[];for(const r of directions){let term=r.found.find(t=>!strengths.some(s=>s.label===t.label)); if(term){let evidence=facts.find(l=>concepts[term.i].slice(1).some(t=>contains(l,t))&&!strengths.some(s=>s.evidence===l));if(evidence)strengths.push({label:term.label,evidence,direction:r.name})}}
    for(const t of found){if(strengths.length>=3)break;let evidence=facts.find(l=>concepts[t.i].slice(1).some(a=>contains(l,a))&&!strengths.some(s=>s.evidence===l));if(evidence&&!strengths.some(s=>s.label===t.label))strengths.push({label:t.label,evidence,direction:roles.find(r=>r.need.includes(t.i))?.name||'相关岗位'})}
    return {strengths,directions:directions.filter(r=>r.found.length)};
  }
  function tailor(cv,jd,lang='en'){
    const wants=terms(jd).map(t=>t.i), original=String(cv||'').trim();
    // Extract verbatim lines instead of faking new claims or separating experience from its employer.
    const relevant=lines(original).filter(l=>terms(l).some(t=>wants.includes(t.i)));
    const changes=relevant.map(l=>({before:l,after:(lang==='zh'?'• ':'• ')+l.replace(/^[•*–-]\s*/,''),reason:lang==='zh'?'原句原样保留；在简历正文前的岗位相关经历摘要中突出':'Verbatim evidence highlighted in a role-relevant excerpt section'}));
    const draft=relevant.length?(lang==='zh'?'与岗位相关的原文摘录':'ROLE-RELEVANT EXPERIENCE EXCERPTS')+'\n'+changes.map(c=>c.after).join('\n')+'\n\n'+(lang==='zh'?'完整原始简历':'ORIGINAL CV')+'\n'+original:original;
    return {original,relevant,changes,draft};
  }
  root.Advisor={concepts,terms,analyze,profile,tailor,contains};
  if(typeof module!=='undefined')module.exports=root.Advisor;
})(typeof window==='undefined'?globalThis:window);
