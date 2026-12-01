import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.MNW_SUPABASE||{},client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get("id"),box=$("productDetail"),status=$("productStatus");
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function price(p){if(p.price_minor==null)return "Price on enquiry";try{return new Intl.NumberFormat(undefined,{style:"currency",currency:p.currency||"USD"}).format(p.price_minor/100)}catch{return (p.currency||"USD")+" "+(p.price_minor/100).toFixed(2)}}
async function init(){
 if(!client||!id){status.textContent="Product could not be loaded.";return;}
 try{
  const {data:p,error}=await client.from("mnw_products").select("id,title,description,short_description,category,product_type,price_minor,currency,cover_image_url,tags").eq("id",id).eq("is_published",true).maybeSingle();
  if(error)throw error;if(!p){status.textContent="This product is not available.";return;}
  document.title=p.title+" — My New Website";status.textContent=p.category||"Digital product";
  const wrap=el("div","product-detail-grid"),visual=el("div","product-detail-visual","✦"),body=el("div","product-detail-copy"),title=el("h1","",p.title),desc=el("p","",p.description||p.short_description||"");if(p.cover_image_url){const img=el("img","");img.src=p.cover_image_url;img.alt=p.title;visual.replaceChildren(img);}
  const category=el("span","category-pill",p.category||"Digital resource"),cost=el("div","product-detail-price",price(p)),save=el("button","button button-primary","Save to my dashboard"),contact=el("a","button button-quiet","Ask a question");contact.href="/#contact";save.type="button";
  save.addEventListener("click",async()=>{const {data:{session}}=await client.auth.getSession();if(!session){location.href="/dashboard.html?return="+encodeURIComponent(location.pathname+location.search);return;}save.disabled=true;try{const {error}=await client.from("mnw_saved_products").insert({user_id:session.user.id,product_id:p.id});if(error&&error.code!=="23505")throw error;save.textContent="Saved to dashboard ✓";}catch(e){save.textContent=e.message||"Could not save";}finally{save.disabled=false;}});
  const actions=el("div","hero-actions");actions.append(save,contact);body.append(category,title,desc,cost,actions,el("p","muted","Purchases are not enabled on this preview. Contact the marketplace team for availability and purchase information."));wrap.append(visual,body);box.replaceChildren(wrap);
 }catch(e){status.textContent="Unable to load this product. "+(e.message||"");}
}
init();