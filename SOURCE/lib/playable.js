import {escapeHTML as esc,fa} from './model.js';
import {currentDesign} from './game-design.js';

export function sampleConfig(game){
  const revision=currentDesign(game?.design);
  if(revision?.status!=='approved')throw new Error('طرح بازی را ابتدا تأیید کن.');
  const idea=game.idea;
  const type=/دوز|tic.?tac.?toe/i.test(idea)?'tic':/مار|snake/i.test(idea)?'snake':/فلپی|flappy|پرنده/i.test(idea)?'flappy':/پازل|اعداد|عدد|number|math/i.test(idea)?'numbers':'stars';
  return {type,title:revision.spec.title,goal:revision.spec.goal,version:revision.version,scope:type==='stars'?'این خروجی، نمونهٔ آموزشی جمع‌آوری ستاره است؛ اجرای همهٔ جزئیات ایدهٔ اختصاصی در این نسخه پشتیبانی نمی‌شود.':'این نسخهٔ کوتاه، مکانیک اصلی الگوی انتخاب‌شده را اجرا می‌کند؛ متن طرح به معنی پشتیبانی از همهٔ قوانین دلخواه نیست.'};
}

export function newSample(type){
  if(!['tic','snake','flappy','numbers','stars'].includes(type))throw new Error('الگوی بازی پشتیبانی نمی‌شود.');
  return {type,x:type==='snake'?1:0,y:type==='snake'?1:type==='stars'?0:2,snake:[{x:1,y:1}],score:0,cells:Array(9).fill(''),turn:'X',remaining:['5,0','5,3','0,3'],ended:false,won:false,message:'بازی آماده است؛ کنترل‌ها را امتحان کن.'};
}

export function sampleStep(previous,action){
  const state=JSON.parse(JSON.stringify(previous));
  if(state.ended)return state;
  const finish=(won,message)=>Object.assign(state,{ended:true,won,message});
  if(state.type==='tic'){
    const index=action.index;
    if(!Number.isInteger(index)||index<0||index>8)return state;
    if(state.cells[index]){state.message='این خانه پر است؛ یک خانهٔ خالی انتخاب کن.';return state;}
    state.cells[index]=state.turn;
    const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    if(lines.some(line=>line.every(index=>state.cells[index]===state.turn)))finish(true,`${state.turn} برنده شد!`);
    else if(state.cells.every(Boolean))finish(false,'مساوی شد؛ دوباره امتحان کن.');
    else {state.turn=state.turn==='X'?'O':'X';state.message=`نوبت ${state.turn} است.`;}
    return state;
  }
  if(state.type==='numbers'){
    if(!Number.isInteger(action.number)||action.number<1||action.number>6)return state;
    if(action.number!==state.score+1){state.message=`عدد ${state.score+1} را پیدا کن.`;return state;}
    state.score++;state.message=`${state.score} از ۶ عدد انتخاب شد.`;
    if(state.score===6)finish(true,'آفرین! همهٔ اعداد را به ترتیب پیدا کردی.');
    return state;
  }
  const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[action.direction];
  if(!delta)return state;
  let nextX=state.x+delta[0],nextY=state.y+delta[1];
  if(state.type==='snake'){
    const food=[{x:3,y:1},{x:3,y:3},{x:0,y:3}][state.score],eating=nextX===food.x&&nextY===food.y;
    const body=eating?state.snake:state.snake.slice(0,-1);
    if(nextX<0||nextX>5||nextY<0||nextY>3||body.some(cell=>cell.x===nextX&&cell.y===nextY)){finish(false,'با دیوار یا بدن مار برخورد کردی.');return state;}
    state.snake.unshift({x:nextX,y:nextY});if(eating)state.score++;else state.snake.pop();
  }else {nextX=Math.max(0,Math.min(5,nextX));nextY=Math.max(0,Math.min(3,nextY));}
  state.x=nextX;state.y=nextY;
  if(state.type==='stars'){state.remaining=state.remaining.filter(cell=>cell!==`${nextX},${nextY}`);state.score=3-state.remaining.length;}
  state.message=state.type==='flappy'?'با راست پیش برو؛ بالا یا Space برای بال‌زدن.':`${state.score} از ۳ هدف`;
  if(state.type==='flappy'&&['2,0','2,3','4,0','4,1'].includes(`${nextX},${nextY}`))finish(false,'با مانع برخورد کردی.');
  else if(state.type==='flappy'&&nextX===5||state.type==='snake'&&state.score===3||state.type==='stars'&&state.score===3)finish(true,'آفرین! این نمونه را بردی.');
  return state;
}

export function mountSample(config,newSample,sampleStep){
  const canvas=document.querySelector('canvas'),context=canvas.getContext('2d'),status=document.querySelector('#sample-status'),pad=document.querySelector('#sample-pad');
  if(!context)throw new Error('مرورگر از بوم بازی پشتیبانی نمی‌کند.');
  let state=newSample(config.type);
  const numbers=[4,1,6,3,5,2];
  function draw(){
    status.textContent=state.message;
    context.fillStyle='#24151f';context.fillRect(0,0,480,320);context.textAlign='center';context.font='bold 36px sans-serif';
    const columns=config.type==='tic'||config.type==='numbers'?3:6,rows=config.type==='tic'?3:config.type==='numbers'?2:4;
    for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){context.strokeStyle='#754052';context.strokeRect(column*480/columns+1,row*320/rows+1,480/columns-2,320/rows-2);}
    if(config.type==='tic'||config.type==='numbers'){
      const values=config.type==='tic'?state.cells:numbers;
      values.forEach((value,index)=>{context.fillStyle=config.type==='numbers'&&value<=state.score?'#aaa':'#ffd58a';context.fillText(value,(index%3+.5)*160,(Math.floor(index/3)+.5)*320/rows+12);});
    }else {
      if(config.type==='stars'){context.fillStyle='#ffd58a';state.remaining.forEach(cell=>{const [column,row]=cell.split(',').map(Number);context.fillText('★',column*80+40,row*80+53);});}
      if(config.type==='flappy'){context.fillStyle='#872341';['2,0','2,3','4,0','4,1'].forEach(cell=>{const [column,row]=cell.split(',').map(Number);context.fillRect(column*80+7,row*80+7,66,66);});}
      if(config.type==='snake'&&!state.won){const food=[{x:3,y:1},{x:3,y:3},{x:0,y:3}][state.score];context.fillStyle='#ffd58a';context.fillText('●',food.x*80+40,food.y*80+53);}
      context.fillStyle='#be3144';(config.type==='snake'?state.snake:[{x:state.x,y:state.y}]).forEach(cell=>context.fillRect(cell.x*80+12,cell.y*80+12,56,56));
    }
  }
  function move(action){state=sampleStep(state,action);draw();}
  const labels=config.type==='tic'?Array.from({length:9},(_,index)=>({label:String(index+1),action:{index}})):config.type==='numbers'?numbers.map(number=>({label:String(number),action:{number}})):[{label:'↑',direction:'up'},{label:'→',direction:'right'},{label:'↓',direction:'down'},{label:'←',direction:'left'}].map(item=>({label:item.label,action:{direction:item.direction}}));
  labels.forEach(item=>{const button=document.createElement('button');button.textContent=item.label;button.setAttribute('aria-label',item.action.direction?`حرکت ${{up:'بالا',right:'راست',down:'پایین',left:'چپ'}[item.action.direction]}`:`انتخاب ${item.label}`);button.onclick=()=>move(item.action);pad.append(button);});
  canvas.onkeydown=event=>{
    const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
    const digit='۱۲۳۴۵۶۷۸۹'.includes(event.key)?'۱۲۳۴۵۶۷۸۹'.indexOf(event.key)+1:Number(event.key);
    if(direction||config.type==='flappy'&&event.code==='Space'){event.preventDefault();move({direction:direction||'up'});}
    else if(Number.isInteger(digit)&&digit>=1&&digit<=9){event.preventDefault();move(config.type==='tic'?{index:digit-1}:{number:digit});}
  };
  canvas.onclick=event=>{
    canvas.focus();if(config.type==='flappy'){move({direction:'up'});return;}
    if(!['tic','numbers'].includes(config.type))return;
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const column=Math.floor((event.clientX-rect.left)/rect.width*3),row=Math.floor((event.clientY-rect.top)/rect.height*(config.type==='tic'?3:2));
    if(column<0||column>2||row<0||row>=(config.type==='tic'?3:2))return;
    const index=row*3+column;move(config.type==='tic'?{index}:{number:numbers[index]});
  };
  document.querySelector('#sample-restart').onclick=()=>{state=newSample(config.type);draw();canvas.focus();};
  draw();
}

export function sampleHTML(config,{dark=false,fontURL=''}={}){
  if(!['tic','snake','flappy','numbers','stars'].includes(config?.type))throw new Error('ساخت نمونه ممکن نشد؛ الگوی بازی معتبر نیست.');
  const data=JSON.stringify(config).replace(/</g,'\\u003c');
  const font=/^https?:\/\//.test(fontURL)?`@font-face{font-family:Vazirmatn;src:url(${JSON.stringify(fontURL)})}`:'';
  const hint=config.type==='tic'?'دو بازیکن به نوبت خانه‌ها را انتخاب کنند؛ کلیک، دکمه‌ها یا کلیدهای ۱ تا ۹.':config.type==='numbers'?'اعداد ۱ تا ۶ را به ترتیب انتخاب کن؛ با کلیک، دکمه‌ها یا صفحه‌کلید.':config.type==='flappy'?'نمونهٔ شبکه‌ای: با راست جلو برو؛ با بالا، Space یا کلیک بال بزن؛ پایین برای فرود.':'با جهت‌های صفحه‌کلید یا دکمه‌های زیر حرکت کن؛ سه هدف را جمع کن.';
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src https:; connect-src 'none'; form-action 'none'; base-uri 'none'"><title>${esc(config.title)}</title><style>${font}*{box-sizing:border-box}body{margin:0;padding:20px;font:16px Vazirmatn,Tahoma,sans-serif;background:${dark?'#24151f':'#fff'};color:${dark?'#fff1f5':'#3c041f'}}h1{font-size:1.4rem}p{line-height:1.9;overflow-wrap:anywhere}canvas{display:block;width:100%;max-width:600px;height:auto;margin:16px auto;border-radius:12px;touch-action:manipulation}button{font:inherit;background:#be3144;color:white;border:0;border-radius:9px;padding:12px;min-width:48px;min-height:48px;cursor:pointer}#sample-pad{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;direction:ltr}#sample-status{min-height:2em;font-weight:bold}button:focus-visible,canvas:focus-visible{outline:3px solid ${dark?'#ffd58a':'#872341'};outline-offset:3px}.scope{font-size:.8rem;opacity:.8}#sample-restart{display:block;margin:16px auto}h1{overflow-wrap:anywhere}</style></head><body><h1>${esc(config.title)}</h1><p>${esc(config.goal)}</p><p id="sample-help">${hint}</p><canvas width="480" height="320" tabindex="0" role="application" aria-label="بازی ${esc(config.title)}" aria-describedby="sample-help">برای بازی از کنترل‌های پایین استفاده کن.</canvas><p id="sample-status" role="status" aria-live="polite"></p><div id="sample-pad"></div><button id="sample-restart">شروع دوباره</button><p class="scope">${esc(config.scope)}</p><script>try{(${mountSample.toString()})(${data},${newSample.toString()},${sampleStep.toString()});}catch(error){document.querySelector('#sample-status').textContent='اجرای بوم ممکن نشد. مرورگر را به‌روز کن یا نمونه را دوباره باز کن.';}</script></body></html>`;
}

export function playablePage(game){
  const revision=currentDesign(game.design);
  if(revision?.status!=='approved')return '<section class="panel"><h2>اول طرح بازی را تأیید کن</h2><p>نمونهٔ قابل بازی از آخرین طرح تأییدشده ساخته می‌شود.</p><a class="btn primary" href="#/studio/design">بررسی و تأیید طرح</a></section>';
  return `<section class="panel playable-output" aria-labelledby="output-heading"><h2 id="output-heading">اولین نمونهٔ قابل بازی</h2><p>${esc(revision.spec.title)} · نسخهٔ طرح ${fa(revision.version)}</p><p>یک نمونهٔ کوتاه از الگوی ایده‌ات بساز، بازی کن و فایل مستقل آن را دانلود کن.</p><div class="design-actions"><button class="btn primary" id="build-sample">ساخت و اجرای نمونه</button><button class="btn secondary" id="download-sample" hidden>دانلود بازی HTML</button><a class="text-link" href="#/studio/design">ویرایش طرح</a></div><p id="output-status" role="status" aria-live="polite"></p><div id="output-container" aria-busy="false"></div></section>`;
}

export function bindPlayable(game,{build=sampleHTML,timeout=10000}={}){
  const button=document.querySelector('#build-sample');if(!button)return ()=>{};
  const container=document.querySelector('#output-container'),status=document.querySelector('#output-status'),download=document.querySelector('#download-sample');
  let disposed=false,html='',timer,watchdog,frame;
  function failed(){if(disposed)return;clearTimeout(watchdog);container.replaceChildren();status.textContent='ساخت یا اجرای نمونه انجام نشد. اتصال را بررسی کن و دوباره تلاش کن.';button.textContent='تلاش دوباره';button.disabled=false;download.hidden=true;container.setAttribute('aria-busy','false');frame=null;}
  function receive(event){
    if(disposed||!frame||event.source!==frame.contentWindow)return;
    if(event.data?.type==='hplgame-sample-error'){failed();return;}
    if(event.data?.type!=='hplgame-sample-ready')return;
    clearTimeout(watchdog);status.textContent='نمونه آماده است؛ روی بوم یا کنترل‌های آن بازی کن.';download.hidden=false;button.textContent='ساخت دوبارهٔ نمونه';button.disabled=false;container.setAttribute('aria-busy','false');
  }
  window.addEventListener('message',receive);
  button.onclick=async()=>{
    clearTimeout(watchdog);frame=null;
    button.disabled=true;download.hidden=true;html='';container.replaceChildren();container.setAttribute('aria-busy','true');status.textContent='در حال آماده‌سازی نمونهٔ بازی…';
    try{
      await new Promise(resolve=>{timer=setTimeout(resolve,120);});
      if(disposed)return;
      const dark=document.documentElement.dataset.theme==='dark';
      html=await build(sampleConfig(game),{dark,fontURL:new URL('Vazirmatn-Regular.ttf',document.baseURI).href});
      if(disposed)return;
      frame=document.createElement('iframe');frame.title='نمونهٔ قابل بازی '+currentDesign(game.design).spec.title;frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('referrerpolicy','no-referrer');frame.src=new URL('sample-frame.html',document.baseURI).href;
      const config=sampleConfig(game);frame.onload=()=>frame?.contentWindow.postMessage({type:'hplgame-sample-init',config,dark},'*');frame.onerror=failed;container.append(frame);watchdog=setTimeout(failed,timeout);
    }catch(error){failed();}
  };
  download.onclick=()=>{
    if(!html)return;
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='hplgame-sample.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return ()=>{disposed=true;clearTimeout(timer);clearTimeout(watchdog);window.removeEventListener('message',receive);};
}
