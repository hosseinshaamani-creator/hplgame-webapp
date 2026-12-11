import {escapeHTML as esc,fa} from './model.js';

export const designFields=[
  {key:'title',label:'نام بازی',min:2,max:80},
  {key:'genre',label:'ژانر',min:2,max:80},
  {key:'goal',label:'هدف بازیکن',min:5,max:400},
  {key:'mechanics',label:'مکانیک و کنترل‌ها',min:5,max:600},
  {key:'audience',label:'مخاطب بازی',min:2,max:160},
  {key:'scope',label:'محدودهٔ نسخهٔ اول',min:5,max:400}
];

export function suggestDesign(idea){
  const text=String(idea).trim();
  const common={audience:/کودک|بچه/.test(text)?'کودکان؛ با کنترل ساده و راهنمای کوتاه':/بزرگسال/.test(text)?'بزرگسالان':/دوست|دو نفر|دو بازیکن/.test(text)?'دو دوست برای رقابت کوتاه':'بازیکنان تازه‌کار؛ مناسب یک تمرین کوتاه',scope:'یک مرحلهٔ کوتاه، کنترل ساده، نمایش نتیجه و امکان شروع دوباره.'};
  if(/دوز|tic.?tac.?toe/i.test(text))return {...common,title:'دوز دوستانه',genre:'فکری و نوبتی',goal:'سه علامت همسان را در یک سطر، ستون یا قطر قرار بده.',mechanics:'دو بازیکن به نوبت X و O را در خانه‌های خالی جدول ۳×۳ می‌گذارند؛ کلیک یا کلیدهای ۱ تا ۹.'};
  if(/مار|snake/i.test(text))return {...common,title:'مار گرسنه',genre:'آرکید و مهارتی',goal:'سه غذا جمع کن و بدون برخورد با دیوار یا بدن مار ادامه بده.',mechanics:'با کلیدهای جهت یا کنترل لمسی حرکت کن؛ غذا طول مار را زیاد می‌کند و برخورد پایان بازی است.'};
  if(/فلپی|flappy|پرنده/i.test(text))return {...common,title:'پرواز کوچک',genre:'آرکید و عبور از مانع',goal:'پرنده را از شکاف مانع‌ها عبور بده و به انتهای مسیر برس.',mechanics:'با کلیک، Space یا جهت بالا بال بزن؛ در نمونهٔ آموزشی با راست پیش برو و از مانع دور بمان.'};
  if(/پازل|اعداد|عدد|number|math/i.test(text))return {...common,title:'پازل اعداد',genre:'فکری و آموزشی',goal:'اعداد ۱ تا ۶ را به ترتیب درست پیدا و انتخاب کن.',mechanics:'روی عدد کلیک کن یا کلید همان عدد را بزن؛ انتخاب اشتباه راهنما نشان می‌دهد و آخرین عدد شرط برد است.'};
  return {...common,title:text.length>60?text.slice(0,57)+'…':text,genre:/فوتبال|توپ|ورزش/.test(text)?'ورزشی':/پرش|سکو/.test(text)?'سکوبازی':/معما|فکر/.test(text)?'فکری':'ماجراجویی و جمع‌آوری',goal:`هدف پیشنهادی بر اساس ایدهٔ تو: ${text.slice(0,300)}؛ برای شروع یک هدف کوچک و قابل بردن تعریف کن.`,mechanics:'پیشنهاد شروع: بازیکن با جهت‌ها حرکت کند، سه آیتم بگیرد و با جمع‌کردن آخرین آیتم برنده شود.',scope:'بوم فعلی، نمونهٔ آموزشی جمع‌آوری ستاره است. اجرای کامل ایدهٔ اختصاصی به مراحل بعدی توسعه نیاز دارد.'};
}

export function validateDesign(spec){
  const errors={};
  for(const field of designFields){const value=spec?.[field.key];if(typeof value!=='string'||value.trim().length<field.min||value.trim().length>field.max)errors[field.key]=`${field.label} باید بین ${fa(field.min)} تا ${fa(field.max)} نویسه باشد.`;}
  return errors;
}

export function cleanDesign(value){
  if(!value||!Array.isArray(value.revisions))return null;
  let previous=0;
  const revisions=[];
  for(const revision of value.revisions.slice(-20)){
    if(!revision||!Number.isInteger(revision.version)||revision.version<=previous||!['draft','approved'].includes(revision.status)||typeof revision.idea!=='string'||revision.idea.trim().length<2||revision.idea.length>600||typeof revision.createdAt!=='string'||!Number.isFinite(Date.parse(revision.createdAt))||Object.keys(validateDesign(revision.spec)).length)return null;
    revisions.push({version:revision.version,status:revision.status,idea:revision.idea,createdAt:revision.createdAt,spec:Object.fromEntries(designFields.map(field=>[field.key,revision.spec[field.key].trim()]))});previous=revision.version;
  }
  return revisions.length?{revisions}:null;
}

export const currentDesign=design=>cleanDesign(design)?.revisions.at(-1)||null;
export function reviseDesign(design,{idea,spec,status='draft'}){
  if(!['draft','approved'].includes(status)||typeof idea!=='string'||idea.trim().length<2||idea.trim().length>600||Object.keys(validateDesign(spec)).length)throw new Error('invalid_design');
  const revisions=cleanDesign(design)?.revisions||[];
  return {revisions:[...revisions,{version:(revisions.at(-1)?.version||0)+1,status,idea:idea.trim(),createdAt:new Date().toISOString(),spec:Object.fromEntries(designFields.map(field=>[field.key,spec[field.key].trim()]))}].slice(-20)};
}
export const initialDesign=idea=>reviseDesign(null,{idea,spec:suggestDesign(idea)});

export function designPage(game,{compact=false}={}){
  const design=cleanDesign(game.design),latest=currentDesign(design),spec=latest?.spec||suggestDesign(game.idea);
  if(compact&&latest?.status==='approved')return `<section class="panel design-approved"><p>طرح «${esc(spec.title)}» را تأیید کرده‌ای · نسخهٔ ${fa(latest.version)}</p><div class="design-actions"><a class="btn primary" href="#/studio/preview">ساخت نمونهٔ قابل بازی</a><a class="text-link" href="#/studio/design">مشاهده و ویرایش طرح</a></div></section>`;
  return `<section class="panel game-design" aria-labelledby="design-heading"><div class="section-head"><div><h2 id="design-heading">${latest?.status==='approved'?'طرح بازی تو':'از ایده به طرح بازی'}</h2><p>این طرح اولیه از الگوهای آموزشی پیشنهاد می‌شود؛ آن را مطابق ایده‌ات ویرایش و تأیید کن.</p></div>${compact?'<a class="text-link" href="#/studio/design">تاریخچهٔ طرح</a>':''}</div><p class="design-original">ایدهٔ تو: ${esc(game.idea)}</p><p id="design-state">${latest?`نسخهٔ ${fa(latest.version)} · ${latest.status==='approved'?'تأییدشده':'در انتظار تأیید تو'}`:'هنوز طرحی ذخیره نشده است.'}</p><form id="game-design-form" novalidate><div class="design-grid">${designFields.map(field=>`<div class="design-field"><label for="design-${field.key}">${field.label}</label>${['title','genre','audience'].includes(field.key)?`<input id="design-${field.key}" name="${field.key}" value="${esc(spec[field.key])}"`: `<textarea id="design-${field.key}" name="${field.key}"`} minlength="${field.min}" maxlength="${field.max}" required aria-describedby="design-error-${field.key}">${['title','genre','audience'].includes(field.key)?'':esc(spec[field.key])+'</textarea>'}<p id="design-error-${field.key}" class="design-error"></p></div>`).join('')}</div><p id="design-form-status" role="status" aria-live="polite"></p><div class="design-actions"><button class="btn primary" type="submit" name="intent" value="approve">تأیید طرح و ادامه با هوپی</button><button class="btn secondary" type="submit" name="intent" value="save">ذخیرهٔ نسخهٔ جدید</button></div><p class="design-hint">۲۰ نسخهٔ آخر نگهداری می‌شوند. تأیید طرح به معنی ساخت کامل بازی نیست؛ نمونه را با هوپی قدم‌به‌قدم می‌سازی.</p></form>${!compact?`<details class="design-history"><summary>تاریخچهٔ نسخه‌ها (${fa(design?.revisions.length||0)})</summary><div>${[...(design?.revisions||[])].reverse().map(revision=>`<article><h3>نسخهٔ ${fa(revision.version)} · ${revision.status==='approved'?'تأییدشده':'پیش‌نویس'}</h3><p>${esc(new Date(revision.createdAt).toLocaleString('fa-IR'))}</p><p>${esc(revision.idea)}</p><dl>${designFields.map(field=>`<div><dt>${field.label}</dt><dd>${esc(revision.spec[field.key])}</dd></div>`).join('')}</dl><button class="btn secondary" data-restore-design="${revision.version}" type="button">استفاده از این طرح به‌عنوان نسخهٔ جدید</button></article>`).join('')||'<p>با ذخیره یا تأیید، اولین نسخه ایجاد می‌شود.</p>'}</div></details>`:''}</section>`;
}

export function bindDesign(game,{save,render,navigate,toast}){
  const form=document.querySelector('#game-design-form');
  form?.addEventListener('submit',event=>{
    event.preventDefault();
    const spec=Object.fromEntries(designFields.map(field=>[field.key,form.elements.namedItem(field.key).value.trim()])),errors=validateDesign(spec);
    for(const field of designFields){const input=form.elements.namedItem(field.key);input.setAttribute('aria-invalid',String(!!errors[field.key]));document.querySelector('#design-error-'+field.key).textContent=errors[field.key]||'';}
    if(Object.keys(errors).length){form.elements.namedItem(Object.keys(errors)[0]).focus();document.querySelector('#design-form-status').textContent='موارد مشخص‌شده را اصلاح کن.';return;}
    const approved=event.submitter?.value!=='save';
    game.design=reviseDesign(game.design,{idea:game.idea,spec,status:approved?'approved':'draft'});save();
    if(approved){navigate('studio/coach');render();document.querySelector('#proto-message')?.focus();toast('طرح تأیید شد؛ ادامهٔ ساخت با هوپی.');}else{render();document.querySelector('#design-state')?.scrollIntoView?.({block:'center'});toast('نسخهٔ جدید آماده شد؛ وضعیت ذخیره را پایین صفحه ببین.');}
  });
  document.querySelectorAll('[data-restore-design]').forEach(button=>button.addEventListener('click',()=>{
    const revision=cleanDesign(game.design)?.revisions.find(item=>item.version===Number(button.dataset.restoreDesign));if(!revision)return;
    game.design=reviseDesign(game.design,{idea:game.idea,spec:revision.spec});save();render();document.querySelector('#design-heading')?.scrollIntoView?.({block:'start'});toast('طرح قبلی در نسخهٔ تازه قرار گرفت؛ می‌توانی ویرایش و تأیید کنی.');
  }));
}
