// Synthetic fixtures only. No fake listings saved or published.
const assert=require('node:assert/strict'),A=require('../advisor.js');
const cv='Legal research, contract review, English';
const known=A.terms(cv).map(x=>x.i);
const start=Date.now(),jobs=Array.from({length:30000},(_,i)=>({id:i,title:'Synthetic '+i,jd:'Contract review, AML, legal research, English, project management, data analysis.'}));
for(const j of jobs){const ids=A.terms(j.jd).map(x=>x.i);j.score=Math.round(100*ids.filter(i=>known.includes(i)).length/ids.length)}
assert.equal(jobs.length,30000);assert(jobs.every(j=>j.score===50));assert.equal(jobs.filter(j=>j.title==='Synthetic 29999').length,1);assert.equal(jobs.slice(0,30).length,30);
console.log('PASS: 30,000 synthetic records keyword scored, searched, and sliced in '+(Date.now()-start)+' ms (Node, not browser nor real jobs)');
