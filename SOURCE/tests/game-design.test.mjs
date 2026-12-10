import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestDesign,initialDesign,reviseDesign,cleanDesign,currentDesign,validateDesign,designPage} from '../lib/game-design.js';

test('game design: five curricula, original custom ideas, audiences and HTML escaping',()=>{
  for(const idea of ['دوز برای دو دوست','مار برای کودکان','فلپی برد','پازل اعداد','فوتبال برای بزرگسالان']){
    const spec=suggestDesign(idea);assert.deepEqual(validateDesign(spec),{});
    assert.ok(spec.genre&&spec.goal&&spec.mechanics&&spec.audience);
    assert.equal(currentDesign(initialDesign(idea)).status,'draft');
  }
  assert.match(suggestDesign('بازی ماهیگیر در فضا').goal,/ماهیگیر در فضا/);
  assert.match(suggestDesign('بازی ماهیگیر در فضا').scope,/نمونهٔ آموزشی/);
  assert.match(suggestDesign('مار برای کودکان').audience,/کودکان/);
  const idea='دوز <img src=x onerror=alert(1)>';
  assert.equal(designPage({idea,design:initialDesign(idea)}).includes('<img'),false);
});

test('design validation, immutable revisions, bounded history and invalid stored data',()=>{
  const idea='مار گرسنه',first=initialDesign(idea),spec=suggestDesign(idea);
  assert.ok(validateDesign({...spec,goal:' '}).goal);
  assert.ok(validateDesign({...spec,mechanics:'x'.repeat(601)}).mechanics);
  assert.throws(()=>reviseDesign(first,{idea,spec:{...spec,title:''}}),/invalid_design/);
  let next=reviseDesign(first,{idea,spec:{...spec,title:'مار تازه'},status:'approved'});
  assert.equal(first.revisions.length,1);assert.equal(first.revisions[0].spec.title,'مار گرسنه');
  assert.equal(currentDesign(next).status,'approved');
  for(let count=0;count<25;count++)next=reviseDesign(next,{idea,spec});
  assert.equal(next.revisions.length,20);assert.equal(currentDesign(next).version,27);
  assert.equal(cleanDesign({revisions:[{...first.revisions[0],status:'fake'}]}),null);
  assert.equal(cleanDesign({revisions:[first.revisions[0],first.revisions[0]]}),null);
  assert.equal(cleanDesign({revisions:[{...first.revisions[0],createdAt:'bad'}]}),null);
});
