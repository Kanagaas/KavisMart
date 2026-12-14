const EVENTS=new Set(['plan_enquiry_click','enquiry_email_prepare']);
const ALLOWED_ORIGINS=new Set(['https://kavismart.com','https://www.kavismart.com','https://kavismart-preview.pages.dev']);
function allowedOrigin(origin){if(ALLOWED_ORIGINS.has(origin))return true;try{const url=new URL(origin);return url.protocol==='https:'&&url.hostname.endsWith('.kavismart-preview.pages.dev');}catch{return false;}}
function json(body,status,origin){
 const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','vary':'Origin'};
 if(origin&&allowedOrigin(origin)){headers['access-control-allow-origin']=origin;headers['access-control-allow-methods']='POST, OPTIONS';headers['access-control-allow-headers']='content-type';}
 return new Response(JSON.stringify(body),{status,headers});
}
export async function onRequest({request,env}){
 const origin=request.headers.get('origin')||'';
 if(!origin||!allowedOrigin(origin))return json({error:'Origin not allowed.'},403,'');
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type','access-control-max-age':'600','vary':'Origin'}});
 if(request.method!=='POST')return json({error:'Method not allowed.'},405,origin);
 if(!env.ANALYTICS_KV)return json({error:'Optional analytics is not enabled.'},503,origin);
 const length=Number(request.headers.get('content-length')||0);
 if(length>512)return json({error:'Request too large.'},413,origin);
 let body;try{body=await request.json();}catch{return json({error:'Invalid JSON.'},400,origin);}
 if(!body||Object.keys(body).length!==1||typeof body.event!=='string'||!EVENTS.has(body.event))return json({error:'Unsupported event.'},400,origin);
 const day=new Date().toISOString().slice(0,10),key='aggregate:'+day+':'+body.event;
 try{const previous=Number(await env.ANALYTICS_KV.get(key)||0);await env.ANALYTICS_KV.put(key,String(Math.min(previous+1,1000000)),{expirationTtl:7776000});return new Response(null,{status:204,headers:{'cache-control':'no-store, private','access-control-allow-origin':origin,'vary':'Origin'}});
 }catch{return json({error:'Analytics storage unavailable.'},503,origin);}
}
