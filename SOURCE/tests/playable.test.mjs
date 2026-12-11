import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
import {sampleConfig,newSample,sampleStep,sampleHTML,playablePage,bindPlayable} from '../lib/playable.js';
import {initialDesign,reviseDesign,suggestDesign} from '../lib/game-design.js';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const approved=idea=>({idea,design:reviseDesign(initialDesign(idea),{idea,spec:suggestDesign(idea),status:'approved'})});
const walk=(state,directions)=>directions.reduce((next,direction)=>sampleStep(next,{direction}),state);

test('playable models: five templates, actual wins/losses, occupied cells, tie and immutable state',()=>{
  const first=newSample('tic');let tic=first;
  for(const index of [0,3,1,4,2])tic=sampleStep(tic,{index});
  assert.equal(tic.won,true);assert.equal(first.cells[0],'');assert.deepEqual(sampleStep(tic,{index:6}),tic);
  const filled=sampleStep(first,{index:0});assert.equal(sampleStep(filled,{index:0}).turn,'O');
  let tie=newSample('tic');for(const index of [0,1,2,4,3,5,7,6,8])tie=sampleStep(tie,{index});assert.equal(tie.ended,true);assert.equal(tie.won,false);
  let numbers=newSample('numbers');numbers=sampleStep(numbers,{number:3});assert.equal(numbers.score,0);assert.match(numbers.message,/1/);
  for(let number=1;number<=6;number++)numbers=sampleStep(numbers,{number});assert.equal(numbers.won,true);
  const snake=walk(newSample('snake'),['right','right','down','down','left','left','left']);assert.equal(snake.won,true);assert.equal(snake.score,3);
  assert.equal(walk(newSample('snake'),['up','up']).ended,true);
  assert.equal(walk(newSample('flappy'),['up','right','right','down','right','right','right']).won,true);
  assert.equal(walk(newSample('flappy'),['down','right','right']).won,false);assert.equal(walk(newSample('flappy'),['down','right','right']).ended,true);
  assert.equal(walk(newSample('stars'),[...Array(5).fill('right'),...Array(3).fill('down'),...Array(5).fill('left')]).won,true);
  assert.throws(()=>newSample('unknown'));
});

test('standalone HTML runs all templates, escapes untrusted designs and supports keyboard/touch restart',t=>{
  for(const idea of ['دوز','مار','فلپی برد','پازل اعداد','ماهیگیری فضایی']){
    const config=sampleConfig(approved(idea));config.title='</script><img src=x onerror="alert(1)">';
    const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error.message));
    const dom=new JSDOM(sampleHTML(config,{dark:true}),{runScripts:'dangerously',virtualConsole:console,beforeParse(window){window.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});}});t.after(()=>dom.window.close());
    const document=dom.window.document,canvas=document.querySelector('canvas');
    assert.equal(document.querySelector('img'),null);assert.equal(document.querySelector('h1').textContent,config.title);assert.equal(document.querySelectorAll('script').length,1);
    assert.ok(document.querySelector('#sample-pad button'));assert.match(document.querySelector('#sample-status').textContent,/آماده/);
    if(config.type==='numbers'){
      canvas.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'۱',cancelable:true}));
      assert.match(document.querySelector('#sample-status').textContent,/1 از/);
      document.querySelectorAll('#sample-pad button')[5].click();assert.match(document.querySelector('#sample-status').textContent,/2 از/);
    }else if(config.type==='tic'){
      canvas.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'1'}));assert.match(document.querySelector('#sample-status').textContent,/O/);
    }else canvas.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight'}));
    document.querySelector('#sample-restart').click();assert.match(document.querySelector('#sample-status').textContent,/آماده/);assert.deepEqual(errors,[]);
  }
  assert.throws(()=>sampleConfig({idea:'مار',design:initialDesign('مار')}),/تأیید/);
  assert.match(sampleConfig(approved('شهر فضایی')).scope,/اختصاصی/);
});

test('output loading/error/retry, sandbox, download and teardown prevent stale rendering',async t=>{
  const game=approved('مار'),dom=new JSDOM(playablePage(game),{url:'https://example.test/hplgame-webapp/'});t.after(()=>dom.window.close());
  const previous=globalThis.document,previousWindow=globalThis.window;globalThis.document=dom.window.document;globalThis.window=dom.window;t.after(()=>{globalThis.document=previous;globalThis.window=previousWindow;});
  let fail=true;const q=selector=>document.querySelector(selector),dispose=bindPlayable(game,{build:()=>{if(fail)throw Error('fail');return sampleHTML(sampleConfig(game));}});
  q('#build-sample').click();assert.equal(q('#build-sample').disabled,true);assert.equal(q('#output-container').getAttribute('aria-busy'),'true');
  await new Promise(resolve=>setTimeout(resolve,180));assert.match(q('#output-status').textContent,/انجام نشد/);assert.equal(q('#build-sample').disabled,false);
  fail=false;q('#build-sample').click();await new Promise(resolve=>setTimeout(resolve,180));
  assert.equal(q('iframe').getAttribute('sandbox'),'allow-scripts');assert.match(q('iframe').src,/sample-frame.html/);assert.equal(q('#download-sample').hidden,true);
  window.dispatchEvent(new dom.window.MessageEvent('message',{data:{type:'hplgame-sample-ready'},source:window}));assert.equal(q('#download-sample').hidden,true);
  window.dispatchEvent(new dom.window.MessageEvent('message',{data:{type:'hplgame-sample-ready'},source:q('iframe').contentWindow}));assert.equal(q('#download-sample').hidden,false);
  const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL;let downloaded;
  URL.createObjectURL=()=> 'blob:sample';URL.revokeObjectURL=()=>{};dom.window.HTMLAnchorElement.prototype.click=function(){downloaded=this.download;};
  q('#download-sample').click();assert.equal(downloaded,'hplgame-sample.html');URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;
  q('#build-sample').click();dispose();await new Promise(resolve=>setTimeout(resolve,180));assert.equal(q('iframe'),null);
});

test('bundled sandbox runtime accepts only its parent and runs keyboard games without inline scripts',async t=>{
  const result=await build({entryPoints:[fileURLToPath(new URL('../sample-runtime.js',import.meta.url))],bundle:true,format:'iife',write:false,minify:true,target:'es2022'});
  const frame=await readFile(new URL('../sample-frame.html',import.meta.url),'utf8'),errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error.message));
  assert.match(frame,/script-src 'self'/);assert.doesNotMatch(frame,/script-src 'unsafe-inline'/);
  const dom=new JSDOM(frame.replace('<script src="sample-runtime.js"></script>',`<script>${result.outputFiles[0].text}</script>`),{runScripts:'dangerously',virtualConsole:console,beforeParse(window){window.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});}});t.after(()=>dom.window.close());
  const config=sampleConfig(approved('پازل اعداد')),w=dom.window;
  w.dispatchEvent(new w.MessageEvent('message',{data:{type:'hplgame-sample-init',config},source:null}));assert.equal(w.document.querySelector('#sample-pad button'),null);
  w.dispatchEvent(new w.MessageEvent('message',{data:{type:'hplgame-sample-init',config,dark:true},source:w.parent}));
  assert.equal(w.document.documentElement.dataset.theme,'dark');assert.match(w.document.querySelector('h1').textContent,/پازل/);
  for(const key of ['۱','۲','۳','۴','۵','۶'])w.document.querySelector('canvas').dispatchEvent(new w.KeyboardEvent('keydown',{key}));
  assert.match(w.document.querySelector('#sample-status').textContent,/آفرین/);assert.deepEqual(errors,[]);
});

test('a missing sandbox load times out and enables an explicit retry',async t=>{
  const dom=new JSDOM(playablePage(approved('مار')),{url:'https://example.test/hplgame-webapp/'}),previous=globalThis.document,previousWindow=globalThis.window;
  globalThis.document=dom.window.document;globalThis.window=dom.window;
  const dispose=bindPlayable(approved('مار'),{timeout:30});t.after(()=>{dispose();dom.window.close();globalThis.document=previous;globalThis.window=previousWindow;});
  document.querySelector('#build-sample').click();
  const deadline=Date.now()+3000;while(document.querySelector('#build-sample').disabled&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,20));
  assert.match(document.querySelector('#output-status').textContent,/انجام نشد/);assert.equal(document.querySelector('#build-sample').disabled,false);assert.equal(document.querySelector('iframe'),null);
});
