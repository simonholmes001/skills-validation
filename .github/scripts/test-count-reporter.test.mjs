import test from 'node:test';
import assert from 'node:assert/strict';
import countTests, { isExecutedTest } from '../../scripts/test-count-reporter.mjs';
const passing = {type:'test:pass',data:{name:'valid behaviour',file:'/fixture/example.test.mjs',details:{type:'test'}}};
test('counts executed tests, not file wrappers, suites or skipped tests',()=>{
  assert.equal(isExecutedTest(passing),true);
  for(const event of [
    {...passing,type:'test:fail'},
    {...passing,data:{...passing.data,name:'/fixture/example.test.mjs'}},
    {...passing,data:{...passing.data,skip:true}},
    {...passing,data:{...passing.data,todo:true}},
    {...passing,data:{...passing.data,details:{type:'suite'}}},
    {...passing,data:{...passing.data,file:undefined}},
  ]) assert.equal(isExecutedTest(event),false);
});
test('reports zero for no tests and one for one executed test',async()=>{
  for(const [events,expected] of [[[],'Executed tests: 0\n'],[[passing],'Executed tests: 1\n']]){
    let output=''; for await(const part of countTests(events))output+=part;
    assert.equal(output,expected);
  }
});
