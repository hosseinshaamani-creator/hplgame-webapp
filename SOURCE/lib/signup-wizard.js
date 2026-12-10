import {fa} from './model.js';

let draft={},step=1;
export function clearSignupDraft(){draft={};step=1;}
export function signupFields(field){return `<ol class="signup-steps" aria-label="مراحل ثبت‌نام">${['راه ارتباطی','رمز عبور','نام و لقب'].map((title,index)=>`<li data-signup-indicator="${index+1}">${fa(index+1)}. ${title}</li>`).join('')}</ol><p id="signup-progress" role="status"></p><fieldset data-signup-step="1"><legend>ایمیل و شماره موبایل</legend>${field('email','ایمیل','email','autocomplete="email" inputmode="email" dir="ltr" required maxlength="254"')}${field('phone','شماره موبایل ایران','tel','autocomplete="tel" inputmode="numeric" dir="ltr" maxlength="11" required')}</fieldset><fieldset data-signup-step="2" hidden><legend>رمز عبور</legend>${field('password','رمز عبور','password','autocomplete="new-password" required minlength="12" maxlength="128"')}${field('confirm','تکرار رمز عبور','password','autocomplete="new-password" required maxlength="128"')}<p id="password-strength" aria-live="polite">رمز پیشنهادی: دست‌کم ۱۲ نویسه.</p></fieldset><fieldset data-signup-step="3" hidden><legend>نام و لقب تو</legend>${field('fullName','نام کامل','text','autocomplete="name" maxlength="80" required')}${field('nickname','لقب (نام نمایشی)','text','autocomplete="nickname" maxlength="40" required')}</fieldset><div class="signup-review" id="signup-review" hidden role="dialog" aria-modal="true" aria-labelledby="signup-review-title"><div class="signup-review-card"><h2 id="signup-review-title">تأیید حساب</h2><p>برای حساب زیر ۱۸ سال، ایمیل و موبایل مرحلهٔ اول باید متعلق به سرپرست باشد.</p><label for="account-kind">نوع حساب</label><select id="account-kind" name="accountKind" required><option value="">انتخاب کن</option><option value="minor">زیر ۱۸ سال، با همراهی سرپرست</option><option value="adult">۱۸ سال یا بالاتر</option><option value="guardian">والد یا سرپرست بزرگسال</option></select><span class="field-error" id="auth-error-accountKind" aria-live="polite"></span><div id="guardian-fields" hidden>${field('guardianName','نام والد یا سرپرست','text','maxlength="80" autocomplete="off"')}<label class="check-label"><input type="checkbox" name="guardianConsent" disabled><span>من سرپرست هستم و مدیریت این حساب را می‌پذیرم.</span></label><span id="auth-error-guardianConsent" class="field-error" aria-live="polite"></span></div><label class="check-label"><input type="checkbox" name="terms"><span><a href="#/terms">قوانین</a> و <a href="#/privacy">حریم خصوصی</a> را می‌پذیرم.</span></label><span class="field-error" id="auth-error-terms" aria-live="polite"></span><p id="signup-review-message" role="status"></p><button class="btn primary" type="submit">ثبت‌نام و ارسال کد تأیید</button><button class="btn secondary" type="button" data-signup-back>بازگشت به اطلاعات</button></div></div><div class="signup-controls"><button class="btn secondary" type="button" data-signup-back>مرحلهٔ قبل</button><button class="btn primary" type="submit" id="signup-next">ادامه</button></div>`;}

export function signupScope(form,errors){
  const fields={1:['email','phone'],2:['password','confirm'],3:['fullName','nickname']};
  return form.dataset.step==='review'?errors:Object.fromEntries(Object.entries(errors).filter(([name])=>fields[form.dataset.step||1].includes(name)));
}
export function advanceSignup(form){step=Math.min(4,step+1);update(form,true);}
export function revealSignupError(form,errors){for(const [index,names] of [[1,['email','phone']],[2,['password','confirm']],[3,['fullName','nickname']]])if(names.some(name=>errors[name])){step=index;update(form);return;}}
function update(form,focus=false){
  const review=step===4;form.dataset.step=review?'review':String(step);
  form.querySelectorAll('[data-signup-step]').forEach(node=>{node.hidden=Number(node.dataset.signupStep)!==Math.min(step,3);node.inert=review;});
  form.querySelectorAll('[data-signup-indicator]').forEach(node=>{if(Number(node.dataset.signupIndicator)===Math.min(step,3))node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');});
  form.querySelector('#signup-progress').textContent=`مرحلهٔ ${fa(Math.min(step,3))} از ۳`;
  form.querySelector('#signup-review').hidden=!review;
  form.querySelector('.signup-controls').inert=review;
  form.querySelector('.signup-controls [data-signup-back]').hidden=step===1;
  form.querySelector('#signup-next').textContent=step===3?'ادامه و تأیید حساب':'مرحلهٔ بعد';
  if(focus)form.querySelector(review?'#account-kind':`[data-signup-step="${step}"] input`)?.focus();
}
export function bindSignupWizard(form){
  if(form?.dataset.mode!=='signup')return;
  for(const element of form.querySelectorAll('input,select'))if(Object.hasOwn(draft,element.name)){if(element.type==='checkbox')element.checked=draft[element.name];else element.value=draft[element.name];}
  const kind=form.querySelector('#account-kind'),guardian=form.querySelector('#guardian-fields');
  const updateGuardian=()=>{const minor=kind.value==='minor';guardian.hidden=!minor;guardian.querySelectorAll('input').forEach(element=>{element.disabled=!minor;element.required=minor;});};
  updateGuardian();kind.addEventListener('change',updateGuardian);
  const remember=()=>{draft=Object.fromEntries(new FormData(form));for(const name of ['terms','guardianConsent'])draft[name]=!!form.elements.namedItem(name)?.checked;};
  form.addEventListener('input',remember);form.addEventListener('change',remember);
  form.querySelectorAll('[data-signup-back]').forEach(button=>button.addEventListener('click',()=>{if(form.dataset.busy==='true')return;step=Math.max(1,step-1);update(form,true);}));
  form.querySelector('#signup-review').addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(form.dataset.busy!=='true'){step=3;update(form,true);}}
    if(event.key==='Tab'){event.stopPropagation();const nodes=[...event.currentTarget.querySelectorAll('button:not(:disabled),select,input:not(:disabled),a[href]')].filter(node=>!node.closest('[hidden]')),first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
  });
  update(form);
}
