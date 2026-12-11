import {newSample,sampleStep,mountSample} from './lib/playable.js';

let initialized=false;
window.addEventListener('message',event=>{
  if(event.source!==parent||initialized||event.data?.type!=='hplgame-sample-init')return;
  try{
    const config=event.data.config;
    if(!config||!['tic','snake','flappy','numbers','stars'].includes(config.type)||typeof config.title!=='string'||config.title.length>80||typeof config.goal!=='string'||config.goal.length>400||typeof config.scope!=='string'||config.scope.length>600)throw Error('invalid_sample');
    initialized=true;document.documentElement.dataset.theme=event.data.dark===true?'dark':'light';
    document.querySelector('h1').textContent=config.title;document.querySelector('#sample-goal').textContent=config.goal;document.querySelector('.scope').textContent=config.scope;
    document.querySelector('#sample-help').textContent=config.type==='tic'?'دو بازیکن به نوبت خانه‌ها را انتخاب کنند؛ کلیک، دکمه‌ها یا کلیدهای ۱ تا ۹.':config.type==='numbers'?'اعداد ۱ تا ۶ را به ترتیب انتخاب کن؛ با کلیک، دکمه‌ها یا صفحه‌کلید.':config.type==='flappy'?'نمونهٔ شبکه‌ای: با راست جلو برو؛ با بالا، Space یا کلیک بال بزن؛ پایین برای فرود.':'با جهت‌های صفحه‌کلید یا دکمه‌های زیر حرکت کن؛ سه هدف را جمع کن.';
    mountSample(config,newSample,sampleStep);parent.postMessage({type:'hplgame-sample-ready'},'*');
  }catch(error){document.querySelector('#sample-status').textContent='اجرای نمونه ممکن نشد؛ دوباره تلاش کن.';parent.postMessage({type:'hplgame-sample-error'},'*');}
});
