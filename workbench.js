/* UI integration for the original site; private material stays inside browser memory/storage. */
const baseCount=jobs.length;
const $=el;
const userCV=()=>[$('cvZh').value,$('cvEn').value].filter(x=>x.trim()).join('\n');
let currentJob='';
let customJD={};try{customJD=JSON.parse(localStorage.getItem('az-job-jd-v3')||'{}')}catch{}
function applySavedJD(){for(const j of jobs)if(typeof customJD[j.id]==='string'&&customJD[j.id].trim()){j.jd=customJD[j.id];j.keywordIds=undefined;j.manualJD=true}}
applySavedJD();
let tracker={};
try{tracker=JSON.parse(localStorage.getItem('az-progress-v3')||'{}')}catch{}
const stages=['候选','准备材料','已投递','面试','录用','拒绝','暂停'];
function storeTracker(){localStorage.setItem('az-progress-v3',JSON.stringify(tracker))}
function syncStats(){
  $('baseCount').textContent=baseCount;
  $('liveCount').textContent=jobs.filter(j=>j.state==='listed').length.toLocaleString();
  $('candidateCount').textContent=approved.length;
}
function updateScores(){
  const cv=userCV(), known=Advisor.terms(cv).map(t=>t.i);
  for(const j of jobs){
    if(!cv.trim()){j.calculatedScore=null;continue}
    // Old notes are not the original JD, so do not score them.
    if(!j.jd){j.calculatedScore=null;continue}
    const ids=j.keywordIds??=Advisor.terms(j.jd).map(t=>t.i);
    j.calculatedScore=ids.length?Math.round(ids.filter(i=>known.includes(i)).length*100/ids.length):null;
  }
  page=1;render();
}
function profileUI(){
  const cv=userCV();
  if(!cv.trim()){$('profileResults').textContent='请先录入真实简历。';updateScores();return}
  const p=Advisor.profile(cv);
  $('profileResults').innerHTML='<h3>最突出的优势（基于词条与原句）</h3><div class="evidence-grid">'+p.strengths.map(s=>'<article class="evidence-item"><h3>'+esc(s.label)+'</h3><blockquote>'+esc(s.evidence)+'</blockquote><p>适合 '+esc(s.direction)+'</p></article>').join('')+'</div>'+(p.strengths.length<3?'<p class="muted">不足三项：请补充真实简历，不自动补造。</p>':'')+'<h3>推荐岗位方向</h3><div class="evidence-grid">'+p.directions.map(r=>'<article class="evidence-item"><h3>'+esc(r.name)+'</h3><p><b>适合：</b>'+esc(r.found.map(x=>x.label).join('、'))+'</p><p><b>未找到证据：</b>'+esc(r.missing.join('、')||'未发现词条缺口')+'</p><p>'+esc(r.gap)+'</p><p><b>搜索：</b>'+esc(r.search)+'</p></article>').join('')+'</div><p class="muted">以上是基于文字证据的初筛，不等于录取概率或专业能力的完整评价。</p>';
  if($('rememberCv').checked){try{localStorage.setItem('az-cv-v3',JSON.stringify({zh:$('cvZh').value,en:$('cvEn').value}))}catch{}}else localStorage.removeItem('az-cv-v3');
  updateScores();
}
try{let p=JSON.parse(localStorage.getItem('az-cv-v3')||'null');if(p){$('cvZh').value=p.zh||'';$('cvEn').value=p.en||'';$('rememberCv').checked=true}}catch{}
$('analyzeCv').onclick=profileUI;
$('clearCv').onclick=()=>{if(!confirm('清除当前简历及本地保存副本？'))return;$('cvZh').value=$('cvEn').value=$('extraFacts').value='';$('rememberCv').checked=false;localStorage.removeItem('az-cv-v3');$('profileResults').textContent='简历已清除。';$('matchResults').textContent='';$('tailorResults').textContent='';updateScores()};
$('rememberCv').onchange=()=>{if(!$('rememberCv').checked)localStorage.removeItem('az-cv-v3')};
function matchUI(){
  const cv=userCV(),jd=$('jdText').value;
  if(!cv.trim()||!jd.trim()){$('matchResults').textContent='请先填写真实简历与完整 JD。';return null}
  const a=Advisor.analyze(cv,jd,$('extraFacts').value);
  if(currentJob){const j=jobs.find(x=>x.id===currentJob);if(j&&j.jd!==jd){j.jd=jd;j.keywordIds=undefined;j.manualJD=true;customJD[currentJob]=jd;try{localStorage.setItem('az-job-jd-v3',JSON.stringify(customJD))}catch{};updateScores()}}
  $('matchResults').innerHTML='<h3>JD 关键词证据匹配</h3><div class="score-big">'+(a.score===null?'未评分':a.score+' / 100')+'</div><p class="muted">'+(a.score===null?'词库未识别可比要求，必须人工判断。':'识别 '+a.total+' 类关键词；简历原文已覆盖 '+a.matched+' 类。每类等权；补充经历尚未入简历不计分。学历、签证、语言级别和可到岗时间需单独审查；不是录取概率。')+'</p>'+a.rows.map(r=>'<div class="match-row"><span><b>'+esc(r.label)+'</b><br><small>'+esc(r.hits.join(' / '))+'</small></span><span class="status '+(r.counts?'good':'verify')+'">'+esc(r.status)+'</span><span>'+esc(r.evidence||'未提供，不推断')+'</span></div>').join('');
  return a;
}
$('matchJd').onclick=matchUI;
function download(name,text){let u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$('tailorCv').onclick=()=>{
  const a=matchUI();if(!a)return;
  const jd=$('jdText').value;
  $('tailorResults').innerHTML='<h3>中英文岗位材料</h3><p class="muted">不虚构、不扩大职责。原简历保留，提取可直接突出原句；你可审阅后修改。未提供的语言版本不会自动编译或翻译。</p>';
  for(const [id,lang] of [['cvZh','中文'],['cvEn','English']]){
    const cv=$(id).value;const r=Advisor.tailor(cv,jd,id==='cvZh'?'zh':'en');const section=document.createElement('div');section.className='evidence-item';
    const h=document.createElement('h3');h.textContent=lang;section.append(h);
    if(!cv.trim()){const p=document.createElement('p');p.textContent='未提供该语言原稿。请粘贴已核实的版本再生成。';section.append(p);$('tailorResults').append(section);continue}
    const list=document.createElement('div');list.innerHTML=r.changes.map(c=>'<p><b>原句 → 改后：</b>'+esc(c.before)+' → '+esc(c.after)+'<br><small>'+esc(c.reason)+'</small></p>').join('')||'<p>未识别匹配原句，保留原稿。</p>';section.append(list);
    const area=document.createElement('textarea');area.rows=11;area.value=r.draft;area.setAttribute('aria-label',lang+' 可编辑简历');section.append(area);
    const button=document.createElement('button');button.className='primary';button.textContent='下载 '+lang+' TXT';button.onclick=()=>download((currentJob?'tailored-':'resume-')+id+'.txt',area.value);section.append(button);
    const pdf=document.createElement('button');pdf.className='secondary';pdf.textContent='打印 / 保存 PDF';pdf.onclick=()=>{const win=window.open('','_blank');if(!win){alert('请允许弹窗以打印');return}win.document.title='Resume';const pre=win.document.createElement('pre');pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:11pt/1.55 Arial,sans-serif;margin:1cm';pre.textContent=area.value;win.document.body.append(pre);win.print()};section.append(pdf);
    $('tailorResults').append(section);
  }
  const prompt=document.createElement('button');prompt.className='secondary';prompt.textContent='下载双语精修指令（供 ChatGPT 使用）';prompt.onclick=()=>download('resume-revision-prompt.txt','仅使用如下原始简历的真实内容，针对JD逐条给出原句→修改后，保持时间、数字、职位、职责及程度，不增添经历；生成中英文对应简历。缺失信息标记待确认；补充经历仅在我确认后使用。\n\n简历：\n'+userCV()+'\n\nJD：\n'+jd);$('tailorResults').append(prompt);
};
window.openJobJD=id=>{const j=jobs.find(x=>x.id===id);if(!j)return;currentJob=id;$('jdText').value=j.jd||'';$('jdText').placeholder=j.jd?'粘贴岗位原文':'原有记录没有完整 JD，请打开招聘原文后粘贴：'+j.title;$('matchResults').textContent='已选择 '+j.company+' · '+j.title+(j.jd?'':'（请补充完整 JD）');$('tailorResults').textContent='';$('jdStudio').scrollIntoView({behavior:'smooth'})};
function guessCats(j){let t=(j.title+' '+j.location).toLowerCase(),a=[];const pairs=[['legal',/legal|compliance|法务|合规|律师/],['policy',/policy|research|政策|研究/],['ops',/operations|project|运营|项目/],['risk',/risk|audit|风险|审计/],['tech',/software|engineer|data| ai |技术|数据/],['comms',/marketing|communications|brand|市场|传播/],['mainland',/china|shanghai|beijing|shenzhen|guangzhou|中国|上海|北京|深圳|广州/],['hongkong',/hong kong|香港/],['remote',/remote|远程/]];for(const [k,r] of pairs)if(r.test(t))a.push(k);return a}
function normalizeJob(j,state){
  if(!j||typeof j.title!=='string'||typeof j.company!=='string'||typeof j.jd!=='string'||!j.title.trim()||!j.company.trim())return null;
  let url;try{url=new URL(j.source);if(url.protocol!=='https:')return null}catch{return null}
  return {id:'feed:'+url.href.split('?')[0].replace(/\/$/,''),title:j.title,company:j.company,location:String(j.location||'地点待核验'),source:url.href,sourceName:String(j.sourceName||'用户导入'),posted:String(j.posted||'发布日期未提供'),fetchedAt:String(j.fetchedAt||''),jd:j.jd,cat:guessCats(j),state,score:'待评分',req:[['资格与工作许可','尚未人工确认','verify']],changes:[state==='listed'?'招聘方 ATS 列表收录，需复核具体要求。':state==='stale'?'上次采集失败，岗位状态可能过期。':'用户导入的岗位；来源需核实。']};
}
function mergeJobs(items,state){
  const existing=new Set(jobs.map(j=>j.source.split('?')[0].replace(/\/$/,'')));let n=0;
  for(const raw of items){const j=normalizeJob(raw,state||raw.state);if(!j)continue;const url=j.source.split('?')[0].replace(/\/$/,'');if(existing.has(url)){const old=jobs.find(x=>x.source.split('?')[0].replace(/\/$/,'')===url);if(old&&!old.jd&&j.state==='listed'){old.jd=j.jd;old.fetchedAt=j.fetchedAt;old.state=j.state;old.keywordIds=undefined}continue}existing.add(url);jobs.push(j);n++}return n;
}
$('importJobs').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const raw=JSON.parse(await f.text()),items=Array.isArray(raw)?raw:raw.jobs;if(!Array.isArray(items))throw Error('需要 JSON 数组或 jobs 数组');let added=mergeJobs(items,'imported');$('importResult').textContent='导入 '+added+' 条不重复岗位（本次会话有效）。无效记录及重复已跳过。';updateScores();syncStats()}catch(err){$('importResult').textContent='导入失败：'+err.message}e.target.value='';};
async function loadFeed(){try{const r=await fetch('data/jobs.json',{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();const n=mergeJobs(data.jobs||[]);const ok=(data.sources||[]).filter(s=>s.status==='ok').length,error=(data.sources||[]).filter(s=>s.status==='error').length;
  $('sourceState').textContent=data.generatedAt?'成功来源 '+ok+' / 失败 '+error:'尚未采集';
  $('dataReport').textContent=(data.generatedAt?'快照生成：'+data.generatedAt+'；新增不重复 '+n+' 条；成功来源 '+ok+'，失败来源 '+error+'。':'自动采集尚未运行。')+' 自动采集只保留与目标方向匹配的入门岗位，资格仍需复核。';
  if(data.sources?.length){const d=document.createElement('details');const s=document.createElement('summary');s.textContent='查看来源状态';d.append(s);for(const item of data.sources){const p=document.createElement('p');p.className='muted';p.textContent=item.company+' · '+item.provider+' · '+item.status+' · '+item.count+' 条'+(item.message?' · '+item.message:'');d.append(p)}$('dataReport').after(d)}
  applySavedJD();syncStats();updateScores()
}catch(e){$('sourceState').textContent='快照不可用';$('dataReport').textContent='自动岗位数据读取失败，保留已有岗位。'+e.message;syncStats();updateScores()}}
renderLedger=function(){
 $('approvedCount').textContent=approved.length;syncStats();
 const count=Object.fromEntries(stages.map(s=>[s,0]));for(const a of approved){const status=tracker[a.id]?.stage||(applied.has(a.id)?'已投递':'候选');count[status]=(count[status]||0)+1}
 $('ledger').innerHTML='<div class="progress-grid">'+stages.map(s=>'<span>'+esc(s)+' <b>'+count[s]+'</b></span>').join('')+'</div>'+ (approved.length?approved.map(saved=>{const a=jobs.find(j=>j.id===saved.id)||saved;const t=tracker[a.id]||{};const stage=t.stage||(applied.has(a.id)?'已投递':'候选');return '<div class="ledger-item"><div><b>'+esc(a.title)+'</b><small>'+esc(a.company)+' · '+esc(a.location)+'</small><small><a href="'+safeUrl(a.source)+'" target="_blank" rel="noopener">招聘原文</a>'+(a.pdf?' · <a href="'+safeUrl(a.pdf)+'" target="_blank">原有 PDF</a>':'')+'</small><label><small>跟进备注</small><input data-note="'+esc(a.id)+'" value="'+esc(t.note||'')+'" placeholder="面试时间 / 下一步"></label><label><small>下次跟进日期</small><input type="date" data-date="'+esc(a.id)+'" value="'+esc(t.date||'')+'"></label></div><div class="ledger-actions"><select aria-label="申请进度" data-stage="'+esc(a.id)+'">'+stages.map(s=>'<option '+(s===stage?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select><button class="secondary" data-edit="'+esc(a.id)+'">定制简历</button><button class="remove-job" data-remove-id="'+esc(a.id)+'">移除候选</button></div></div>'}).join(''):'<p class="empty">还没有入选岗位。</p>');
 document.querySelectorAll('[data-stage],[data-note],[data-date]').forEach(x=>x.onchange=()=>{const type=x.hasAttribute('data-stage')?'stage':x.hasAttribute('data-note')?'note':'date',id=x.dataset[type];tracker[id]={...tracker[id],[type]:x.value};if(type==='stage'){if(['已投递','面试','录用','拒绝'].includes(x.value))applied.add(id);else if(['候选','准备材料'].includes(x.value))applied.delete(id);localStorage.setItem('az-applied-v1',JSON.stringify([...applied]))}storeTracker();renderLedger();render()});
 document.querySelectorAll('[data-edit]').forEach(x=>x.onclick=()=>{if(!jobs.find(j=>j.id===x.dataset.edit)){const saved=approved.find(j=>j.id===x.dataset.edit);if(saved)jobs.push(saved)}window.openJobJD(x.dataset.edit)});
 document.querySelectorAll('[data-remove-id]').forEach(x=>x.onclick=()=>{approved=approved.filter(a=>a.id!==x.dataset.removeId);localStorage.setItem('az-approved-v2',JSON.stringify(approved));renderLedger()});
};
window.syncApplicationState=(id,isApplied)=>{tracker[id]={...tracker[id],stage:isApplied?'已投递':'候选'};storeTracker();renderLedger()};
syncStats();renderLedger();if(userCV().trim())profileUI();loadFeed();
