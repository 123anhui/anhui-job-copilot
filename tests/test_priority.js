const assert=require('node:assert/strict'),P=require('../priority');
assert(P.priority({id:'aifod-remote',cat:[],req:[]})>=90);
assert(P.priority({title:'Legal Intern',jd:'Contract review',cat:[],req:[]})>0);
assert.equal(P.priority({title:'Senior Legal Manager',jd:'contracts'}),-1);
assert.equal(P.priority({title:'Software Engineer Intern',jd:'data privacy'}),-1);
assert.equal(P.priority({id:'eucc-ipr',cat:['closed']}),-1);
assert.equal(P.priority({id:'ecoflow-legal',cat:[],req:[['资格','不符合','bad']]}),-1);
console.log('PASS: prioritized relevant junior roles; closed, senior, unrelated and blocked excluded');
