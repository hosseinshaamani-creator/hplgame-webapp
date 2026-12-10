import {escapeHTML as esc} from './model.js';

export function accountMenu({name,photo,user,demo}){
  if(!user&&!demo)return '';
  let source='';
  try{const url=new URL(photo||'',location.origin);if(photo&&(url.protocol==='https:'||url.origin===location.origin&&url.protocol==='http:'))source=url.href;}catch{}
  const portrait=source?`<img class="avatar" src="${esc(source)}" alt="عکس پروفایل ${esc(name)}" referrerpolicy="no-referrer">`:`<span class="avatar" aria-hidden="true">${esc(Array.from(name||'')[0]||'●')}</span>`;
  return `<details class="profile-menu account-menu"><summary aria-label="منوی حساب کاربری" aria-expanded="false">${portrait}</summary><div><strong>${esc(name)}${demo?.premium?' · پرو آزمایشی':''}</strong><a href="#/projects">بازی‌های من</a><a href="#/${user||demo?'dashboard':'login'}">حساب من</a>${user?'<button class="btn ghost" data-action="logout">خروج از حساب</button>':demo?'<button class="btn ghost" data-proto="logout">خروج</button>':'<button class="btn secondary" data-proto-auth="login">ورود</button>'}</div></details>`;
}
export function bindAccountMenu(){
  const menu=document.querySelector('.account-menu');if(!menu)return;
  const summary=menu.querySelector('summary');
  menu.addEventListener('toggle',()=>summary.setAttribute('aria-expanded',String(menu.open)));
  menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();menu.open=false;summary.focus();}});
  const outside=event=>{if(menu.isConnected&&!menu.contains(event.target))menu.open=false;};
  document.addEventListener('click',outside);removeOutside=()=>document.removeEventListener('click',outside);
  menu.querySelector('img')?.addEventListener('error',event=>{const fallback=document.createElement('span');fallback.className='avatar';fallback.textContent='●';fallback.setAttribute('aria-hidden','true');event.target.replaceWith(fallback);});
}
let removeOutside=()=>{};
export function resetAccountMenu(){removeOutside();}
