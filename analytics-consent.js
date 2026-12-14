(() => {
'use strict';
const KEY='km-optional-analytics-consent-v1';
const allowedEvents=new Set(['plan_enquiry_click','enquiry_email_prepare']);
const send=name=>{if(!allowedEvents.has(name)||localStorage.getItem(KEY)!=='granted')return;fetch('/api/analytics',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',keepalive:true,body:JSON.stringify({event:name})}).catch(()=>{});};
document.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(link&&/\/contact\.html\?topic=/.test(link.getAttribute('href')||''))send('plan_enquiry_click');});
const form=document.getElementById('enquiry');if(form)form.addEventListener('submit',()=>send('enquiry_email_prepare'));
const render=()=>{
 if(localStorage.getItem(KEY)==='granted'||localStorage.getItem(KEY)==='denied')return;
 const panel=document.createElement('aside');panel.setAttribute('aria-label','Optional analytics choice');panel.setAttribute('role','region');
 panel.style.cssText='position:fixed;z-index:10000;left:16px;right:16px;bottom:16px;max-width:760px;margin:auto;padding:16px;border:1px solid #45617d;border-radius:14px;background:#101d2e;color:#edf6ff;box-shadow:0 12px 40px #0009;font:14px/1.5 system-ui,sans-serif';
 const copy=document.createElement('p');copy.textContent='Help improve KavisMart? Optional anonymous conversion counts are sent only if you allow them. No name, email, message or account details are collected.';copy.style.margin='0 0 12px';
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:10px;flex-wrap:wrap';
 const button=(label,value)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:42px;padding:9px 14px;border:1px solid #55d9ef;border-radius:9px;background:#122943;color:#fff;font:inherit;font-weight:700;cursor:pointer';b.addEventListener('click',()=>{localStorage.setItem(KEY,value);panel.remove();});return b;};
 actions.append(button('Allow anonymous analytics','granted'),button('Decline','denied'));panel.append(copy,actions);document.body.append(panel);
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();
