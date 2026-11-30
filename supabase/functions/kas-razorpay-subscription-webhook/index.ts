import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
async function hmacHex(secret:string,message:string){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const out=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message)));return Array.from(out).map(x=>x.toString(16).padStart(2,"0")).join("")}
async function sha256(message:string){const out=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(message)));return Array.from(out).map(x=>x.toString(16).padStart(2,"0")).join("")}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 const secret=Deno.env.get("RAZORPAY_WEBHOOK_SECRET"),url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!secret||!url||!service)return json({error:"Webhook not configured."},503);
 const raw=await req.text(),signature=req.headers.get("x-razorpay-signature")||"";
 const expected=await hmacHex(secret,raw);
 if(!signature||signature.length!==expected.length||signature!==expected)return json({error:"Invalid signature."},400);
 let event:any;try{event=JSON.parse(raw)}catch{return json({error:"Invalid JSON."},400)}
 const eventName=event.event||"unknown",sub=event.payload?.subscription?.entity;
 const eventId=req.headers.get("x-razorpay-event-id")||await sha256(raw);
 const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {error:insertErr}=await sb.from("kas_payment_events").insert({provider:"razorpay",provider_event_id:eventId,event_type:eventName});
 if(insertErr&&insertErr.code!=="23505")return json({error:"Could not record event."},500);
 if(insertErr?.code==="23505"){const {data:old}=await sb.from("kas_payment_events").select("processed_at").eq("provider","razorpay").eq("provider_event_id",eventId).maybeSingle();if(old?.processed_at)return json({received:true,duplicate:true})}
 try{
  if(sub?.id){
   const userId=sub.notes?.user_id,planId=sub.notes?.plan_id||"pro_monthly";
   if(!userId)throw new Error("Missing user_id in Razorpay subscription notes.");
   const map:any={authenticated:"incomplete",created:"incomplete",pending:"incomplete",active:"active",halted:"past_due",cancelled:"canceled",completed:"expired",paused:"incomplete"};
   const status=map[sub.status]||"incomplete";
   const iso=(v:number|null)=>v?new Date(v*1000).toISOString():null;
   const {error}=await sb.from("kas_subscriptions").upsert({user_id:userId,plan_id:planId,provider:"razorpay",provider_customer_id:sub.customer_id||null,provider_subscription_id:sub.id,status,current_period_start:iso(sub.current_start),current_period_end:iso(sub.current_end),cancel_at_period_end:false,updated_at:new Date().toISOString()},{onConflict:"provider,provider_subscription_id"});
   if(error)throw error;
  }
  const {error:markErr}=await sb.from("kas_payment_events").update({processed_at:new Date().toISOString()}).eq("provider","razorpay").eq("provider_event_id",eventId);
  if(markErr)throw markErr;
  return json({received:true});
 }catch(e){console.error("Razorpay webhook processing failed",eventId,String(e));return json({error:"Event processing failed; provider may retry."},500)}
});