const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"}});
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed."},405);
 const {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,SUPABASE_SERVICE_ROLE_KEY,PDF_BUCKET}=env;
 if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY||!SUPABASE_SERVICE_ROLE_KEY||!PDF_BUCKET)return json({error:"Private R2 storage is not configured for preview."},503);
 const token=(request.headers.get("authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1];if(!token)return json({error:"Authentication required."},401);
 const auth=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/auth/v1/user",{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,authorization:"Bearer "+token}});if(!auth.ok)return json({error:"Invalid session."},401);const user=await auth.json();
 const form=await request.formData(),file=form.get("file");if(!(file instanceof File)||file.size<1||file.size>20971520)return json({error:"Choose a PDF smaller than 20 MB."},400);if(file.type!=="application/pdf")return json({error:"Only PDF files can be saved."},415);
 const key=user.id+"/"+crypto.randomUUID()+".pdf";await PDF_BUCKET.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:"application/pdf",contentDisposition:"attachment"}});
 const saved=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/pdf_studio_files",{method:"POST",headers:{apikey:SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"return=representation"},body:JSON.stringify({user_id:user.id,object_key:key,original_name:file.name.slice(0,240),mime_type:file.type,byte_size:file.size})});
 if(!saved.ok){await PDF_BUCKET.delete(key);return json({error:"Unable to register private file metadata."},502)}return json({saved:true,name:file.name,size:file.size});
}
