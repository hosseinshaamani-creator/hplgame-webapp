import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
import {createApp,wait} from './support/auth-fixture.mjs';
import {sampleHTML,sampleConfig} from '../lib/playable.js';

test('week 8: login to first standalone playable, approval gate, recovery and updated design',{timeout:20000},async t=>{
  const {w,q,login,navigate,state,click,errors}=await createApp(t,{onboarding:true});
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
  await login();q('#game-idea').value='دوز برای دو دوست';q('#idea-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(600);
  await navigate('studio/preview');assert.equal(q('#build-sample'),null);assert.match(q('main').textContent,/اول طرح/);
  await navigate('studio/design');q('#design-title').value='رقابت دوستان';
  const submit=intent=>q('#game-design-form').dispatchEvent(new w.SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:q(`[name=intent][value=${intent}]`)}));
  submit('approve');await wait(600);assert.ok(q('.design-approved a[href="#/studio/preview"]'));
  await navigate('studio/preview');q('#build-sample').click();assert.match(q('#output-status').textContent,/آماده‌سازی/);await wait(220);
  assert.match(q('iframe').src,/sample-frame.html/);assert.match(q('iframe').title,/رقابت دوستان/);
  const html=sampleHTML(sampleConfig(state.learning[0]));assert.match(html,/رقابت دوستان/);
  const runtimeErrors=[],console=new VirtualConsole();console.on('jsdomError',error=>runtimeErrors.push(error.message));
  const output=new JSDOM(html,{runScripts:'dangerously',virtualConsole:console,beforeParse(window){window.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});}});t.after(()=>output.window.close());
  const canvas=output.window.document.querySelector('canvas');
  for(const key of ['1','4','2','5','3'])canvas.dispatchEvent(new output.window.KeyboardEvent('keydown',{key}));
  assert.match(output.window.document.querySelector('#sample-status').textContent,/X برنده/);
  output.window.document.querySelector('#sample-restart').click();assert.match(output.window.document.querySelector('#sample-status').textContent,/آماده/);
  click('logout');await wait(100);await login();await navigate('studio/preview');q('#build-sample').click();await wait(220);assert.match(q('iframe').title,/رقابت دوستان/);
  await navigate('studio/design');q('#design-title').value='نام جدید بازی';submit('save');await wait(600);await navigate('studio/preview');assert.equal(q('#build-sample'),null);
  await navigate('studio/design');submit('approve');await wait(600);await navigate('studio/preview');q('#build-sample').click();await wait(220);assert.match(q('iframe').title,/نام جدید بازی/);
  assert.equal(state.learning.length,1);assert.deepEqual(errors,[]);assert.deepEqual(runtimeErrors,[]);
  await navigate('');
});
