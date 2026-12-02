const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"}});
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed."},405);
 const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,SUPABASE_SERVICE_ROLE_KEY,OPENAI_API_KEY}=env;
 if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY||!SUPABASE_SERVICE_ROLE_KEY||!OPENAI_API_KEY)return json({error:"PDF Studio preview server is not configured."},503);
 const token=(request.headers.get("authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1];if(!token)return json({error:"Authentication required."},401);
 const auth=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/auth/v1/user",{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,authorization:"Bearer "+token}});
 if(!auth.ok)return json({error:"Invalid session."},401);const user=await auth.json();let body;try{body=await request.json()}catch{return json({error:"Invalid JSON."},400)}
 const operation=body.operation,documentText=String(body.documentText||"").slice(0,45000),question=String(body.question||"").slice(0,1000);
 if(!["summarize","ask"].includes(operation)||documentText.length<20||(operation==="ask"&&!question))return json({error:"Valid document text and operation required."},400);
 const cost=operation==="summarize"?2:1,model="gpt-4.1-mini";
 const debit=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/rpc/pdf_studio_consume_credits",{method:"POST",headers:{apikey:SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json"},body:JSON.stringify({p_user_id:user.id,p_amount:cost,p_operation:operation,p_model:model})});
 if(!debit.ok){const detail=await debit.text();return json({error:detail.includes("Insufficient credits")?"Not enough AI credits.":"PDF Studio migration is not installed in this preview database."},402)}
 const creditsRemaining=await debit.json();const prompt=operation==="summarize"?"Summarize this PDF text with an executive summary, key points, dates, figures and action items. State uncertainty.\n\n"+documentText:"Answer only from this PDF text. Cite page labels when available; say if the answer is absent.\nQuestion: "+question+"\n\nPDF text:\n"+documentText;
 const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{authorization:"Bearer "+OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({model,input:prompt,max_output_tokens:1200})});
 if(!response.ok)return json({error:"AI provider failed after credit reservation. Reconcile reserved credits before retrying."},502);
 const result=await response.json(),answer=(result.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");return json({answer,creditsRemaining});
}
