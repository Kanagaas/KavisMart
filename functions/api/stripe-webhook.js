const PRODUCT_LABELS={v2:"KavisMart Advanced V2 Handbook + Workbook",v3:"KavisMart Advanced V3 Developer Edition",bundle:"KavisMart V2 + V3 Complete Bundle"};
const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");
async function hmac(secret,message){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message)));}
function safeEqual(a,b){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
async function supabase(env,path,init={}){const response=await fetch(env.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/"+path,{...init,headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",...(init.headers||{})}});if(!response.ok)throw new Error("Order storage failed: "+response.status);if(response.status===204)return null;return response.json();}
export async function onRequestPost({request,env}){
 if(!env.STRIPE_WEBHOOK_SECRET||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY||!env.DOWNLOAD_TOKEN_SECRET||!env.RESEND_API_KEY||!env.SITE_URL)return new Response("Webhook environment is incomplete.",{status:500});
 const raw=await request.text(),signature=request.headers.get("stripe-signature")||"",parts=Object.fromEntries(signature.split(",").map(x=>x.split("=").map(y=>y.trim())));
 const timestamp=parts.t,signatures=signature.split(",").filter(x=>x.startsWith("v1=")).map(x=>x.slice(3));
 if(!timestamp||!Number.isFinite(Number(timestamp))||Math.abs(Date.now()/1000-Number(timestamp))>300)return new Response("Invalid signature timestamp.",{status:400});
 const expected=await hmac(env.STRIPE_WEBHOOK_SECRET,timestamp+"."+raw);
 if(!signatures.some(s=>safeEqual(s,expected)))return new Response("Invalid signature.",{status:400});
 let event;try{event=JSON.parse(raw)}catch{return new Response("Invalid JSON.",{status:400})}
 if(!["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type))return new Response("Ignored.",{status:200});
 const session=event.data?.object,productId=session?.metadata?.product_id;
 if(session?.payment_status!=="paid"||session?.mode!=="payment")return new Response("Payment not complete.",{status:200});
 if(!PRODUCT_LABELS[productId]||!/^cs_(test|live)_/.test(session.id||""))return new Response("Unknown product or checkout session.",{status:400});
 const email=session.customer_details?.email||session.customer_email;
 if(!email||typeof email!=="string"||!email.includes("@"))return new Response("Checkout email missing.",{status:400});
 const tokenSig=await hmac(env.DOWNLOAD_TOKEN_SECRET,session.id),downloadUrl=env.SITE_URL.replace(/\/$/,"")+"/download?token="+encodeURIComponent(session.id+"."+tokenSig);
 const payload={stripe_session_id:session.id,product_id:productId,customer_email:email,amount_total:session.amount_total,currency:session.currency,payment_intent:typeof session.payment_intent==="string"?session.payment_intent:null,paid_at:new Date().toISOString(),expires_at:new Date(Date.now()+7*86400000).toISOString()};
 await supabase(env,"digital_orders?on_conflict=stripe_session_id",{method:"POST",headers:{"Prefer":"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(payload)});
 // Claim delivery atomically. Only one concurrent webhook can claim an unsent order.
 const cutoff=new Date(Date.now()-5*60*1000).toISOString(),claim=await supabase(env,"digital_orders?stripe_session_id=eq."+encodeURIComponent(session.id)+"&delivery_email_sent=eq.false&or=(delivery_claimed_at.is.null,delivery_claimed_at.lt."+encodeURIComponent(cutoff)+")",{method:"PATCH",headers:{"Prefer":"return=representation"},body:JSON.stringify({delivery_claimed_at:new Date().toISOString()})});
 if(!Array.isArray(claim)||claim.length===0)return new Response("Delivery already sent or currently processing.",{status:200});
 const emailResponse=await fetch("https://api.resend.com/emails",{method:"POST",headers:{authorization:"Bearer "+env.RESEND_API_KEY,"content-type":"application/json"},body:JSON.stringify({from:env.RESEND_FROM||"KavisMart <orders@kavismart.com>",to:[email],subject:"Your KavisMart digital download is ready",html:"<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172536'><h2>Your KavisMart order is confirmed</h2><p>Thank you for purchasing <b>"+PRODUCT_LABELS[productId]+"</b>.</p><p><a href='"+downloadUrl+"' style='display:inline-block;padding:13px 18px;background:#55d9ef;color:#061321;text-decoration:none;border-radius:8px;font-weight:bold'>Download your product</a></p><p>This private link expires in 7 days. Please keep it private. If you need help, email admin@kavismart.com.</p></div>"})});
 if(!emailResponse.ok){await supabase(env,"digital_orders?stripe_session_id=eq."+encodeURIComponent(session.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({delivery_claimed_at:null})});return new Response("Payment saved; email delivery can be retried.",{status:500});}
 await supabase(env,"digital_orders?stripe_session_id=eq."+encodeURIComponent(session.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({delivery_email_sent:true,delivery_claimed_at:null})});
 return new Response("Order recorded and delivery email sent.",{status:200});
}