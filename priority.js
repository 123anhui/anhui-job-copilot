/* Public career directions only; no CV contents, contacts or private details embedded. */
(function(root){
 const preferred=[
  'aifod-remote','eucc-ipr','ecoflow-legal','frad-claims','hetao-legal',
  'anker-eu-legal-ops-intern','philips-ga','ai-policy-lab-extern',
  'wef-beijing'
 ];
 const reviewed=['aifod-remote','eucc-ipr','ecoflow-legal'];
 const focus=/(?:\b(?:legal|law|compliance|regulatory|privacy|data protection|data governance|ai governance|ai policy|technology policy|government affairs|public affairs|policy|research assistant|international affairs|risk advisory|due diligence|claims|trade compliance|intellectual property|contracts?)\b|法务|法律|合规|涉外|知识产权|政策|公共事务|政府事务|研究助理|风险咨询|尽职调查|合同)/i;
 const junior=/(?:\b(?:intern(?:ship)?|trainee|graduate|entry.level|junior|research assistant|student|apprentice)\b|实习|校招|应届|培训生|研究助理|助理)/i;
 const senior=/(?:\b(?:senior|director|head of|manager|principal|staff engineer|lead counsel|vice president|vp)\b|高级|资深|总监|经理|负责人)/i;
 const domainBlocked=/(?:software engineer|machine learning engineer|data scientist|backend engineer|frontend engineer|finance analyst|sales executive|医疗医生|开发工程师|算法工程师)/i;
 function priority(job){
   if(!job||job.cat?.includes('closed')||job.state==='stale'||job.cat?.includes('blocked'))return -1;
   if(job.req?.some(r=>r[2]==='bad'))return -1;
   let i=preferred.indexOf(job.id);if(i>=0)return 100-i;
   if(!job.jd||!focus.test(job.title)||!junior.test(job.title)||senior.test(job.title)||domainBlocked.test(job.title))return -1;
   // Geography is not an eligibility decision. Unknown cross-border permission is explicitly kept unverified.
   return 20+(job.calculatedScore??0)/10;
 }
 root.Priority={preferred,reviewed,priority};
 if(typeof module!=='undefined')module.exports=root.Priority;
})(typeof window==='undefined'?globalThis:window);
