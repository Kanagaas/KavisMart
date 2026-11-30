import { createClient } from "npm:@supabase/supabase-js@2";
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{"Content-Type":"application/json"}});
async function hmac(secret:string,raw:string){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const d=new Uint8Array(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(raw)));return Array.from(d).map(x=>x.toString(16).padStart(2,"0")).join("")}
async function hash(raw:string){const d=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw)));return Array.from(d).map(x=>x.toString(16).padStart(2,"0")).join("")}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 const secret=Deno.env.get("RAZORPAY_WEBHOOK_SECRET"),url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!secret||!url||!service)return json({error:"Webhook not configured."},503);
 const raw=await req.text(),sig=req.headers.get("x-razorpay-signature")||"",expected=await hmac(secret,raw);if(!sig||sig.length!==expected.length||sig!==expected)return json({error:"Invalid signature."},400);
 let event:any;try{event=JSON.parse(raw)}catch{return json({error:"Invalid JSON."},400)}
 const name=event.event||"unknown",sub=event.payload?.subscription?.entity,eventId=req.headers.get("x-razorpay-event-id")||await hash(raw);
 const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {error:ins}=await sb.from("kas_payment_events").insert({provider:"razorpay",provider_event_id:eventId,event_type:name});
 if(ins&&ins.code!=="23505")return json({error:"Could not record event."},500);
 if(ins?.code==="23505"){const {data:old}=await sb.from("kas_payment_events").select("processed_at").eq("provider","razorpay").eq("provider_event_id",eventId).maybeSingle();if(old?.processed_at)return json({received:true,duplicate:true})}
 try{
  if(sub?.id){const userId=sub.notes?.user_id;if(!userId)throw new Error("Missing user_id in subscription notes.");
   const map:any={authenticated:"incomplete",created:"incomplete",pending:"incomplete",active:"active",halted:"past_due",cancelled:"canceled",completed:"expired",paused:"incomplete"};
   const stamp=(v:number|null)=>v?new Date(v*1000).toISOString():null;
   const {error}=await sb.from("kas_subscriptions").upsert({user_id:userId,plan_id:sub.notes?.plan_id||"pro_monthly",provider:"razorpay",provider_customer_id:sub.customer_id||null,provider_subscription_id:sub.id,status:map[sub.status]||"incomplete",current_period_start:stamp(sub.current_start),current_period_end:stamp(sub.current_end),updated_at:new Date().toISOString()},{onConflict:"provider,provider_subscription_id"});if(error)throw error;
  }
  const {error:mark}=await sb.from("kas_payment_events").update({processed_at:new Date().toISOString()}).eq("provider","razorpay").eq("provider_event_id",eventId);if(mark)throw mark;
  return json({received:true});
 }catch(e){console.error("Razorpay webhook processing failed",eventId,String(e));return json({error:"Processing failed; provider may retry."},500)}
});