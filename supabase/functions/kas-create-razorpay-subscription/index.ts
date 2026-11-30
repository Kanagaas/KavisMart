import { createClient } from "npm:@supabase/supabase-js@2";
const ORIGIN = "https://automation.kavismart.com";
const headers = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), {status,headers:{...headers,"Content-Type":"application/json"}});
Deno.serve(async req => {
 if(req.headers.get("origin")!==ORIGIN)return json({error:"Origin not allowed."},403);
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 const url=Deno.env.get("SUPABASE_URL"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 const keyId=Deno.env.get("RAZORPAY_KEY_ID"), keySecret=Deno.env.get("RAZORPAY_KEY_SECRET");
 if(!url||!service||!keyId||!keySecret)return json({error:"Razorpay test credentials are not configured."},503);
 const token=(req.headers.get("authorization")||"").replace(/^Bearer\\s+/i,"");
 if(!token)return json({error:"Sign in before checkout."},401);
 const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:auth,error:authErr}=await sb.auth.getUser(token);
 if(authErr||!auth.user)return json({error:"Invalid session."},401);
 const {data:plan,error}=await sb.from("kas_plans").select("id,razorpay_plan_id,active").eq("id","pro_monthly").eq("active",true).single();
 if(error||!plan?.razorpay_plan_id)return json({error:"Razorpay monthly plan is not configured."},409);
 const basic=btoa(keyId+":"+keySecret);
 const response=await fetch("https://api.razorpay.com/v1/subscriptions",{method:"POST",headers:{Authorization:"Basic "+basic,"Content-Type":"application/json"},body:JSON.stringify({plan_id:plan.razorpay_plan_id,total_count:120,quantity:1,customer_notify:1,notes:{user_id:auth.user.id,plan_id:plan.id,app:"kavismart-automation-studio"}})});
 const data=await response.json();
 if(!response.ok||!data.id||!data.short_url){console.error("Razorpay subscription create failed",response.status);return json({error:"Unable to create Razorpay subscription."},502)}
 const {error:saveErr}=await sb.from("kas_subscriptions").upsert({user_id:auth.user.id,plan_id:plan.id,provider:"razorpay",provider_customer_id:data.customer_id||null,provider_subscription_id:data.id,status:"incomplete",updated_at:new Date().toISOString()},{onConflict:"provider,provider_subscription_id"});
 if(saveErr){console.error("Subscription persistence failed",saveErr.code);return json({error:"Subscription was created but could not be recorded. Contact support before retrying."},500)}
 return json({url:data.short_url,subscription_id:data.id,mode:"test"});
});