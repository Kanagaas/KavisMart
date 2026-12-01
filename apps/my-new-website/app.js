import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.MNW_SUPABASE||{};
const client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const $=id=>document.getElementById(id);
const grid=$("productGrid"),status=$("catalogStatus");
let products=[];
const safe=(value)=>String(value??"");
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
function money(amount,currency){if(amount===null||amount===undefined)return "Price on enquiry";try{return new Intl.NumberFormat(undefined,{style:"currency",currency:currency||"USD"}).format(amount/100)}catch{return (currency||"USD")+" "+(amount/100).toFixed(2)}}
function renderProducts(){
 const q=$("productSearch").value.trim().toLowerCase(),cat=$("categoryFilter").value,sort=$("sortFilter").value;
 let rows=products.filter(p=>(!cat||p.category===cat)&&[p.title,p.short_description,p.description,p.category,(p.tags||[]).join(" ")].join(" ").toLowerCase().includes(q));
 rows=[...rows].sort((a,b)=>sort==="price-low"?(a.price_minor??Infinity)-(b.price_minor??Infinity):sort==="price-high"?(b.price_minor??-1)-(a.price_minor??-1):new Date(b.created_at)-new Date(a.created_at));
 grid.replaceChildren();
 if(!rows.length){const empty=node("div","empty-state");empty.append(node("h3","",products.length?"No products match those filters":"The collection is being prepared"),node("p","",products.length?"Try another search or category.":"New digital products will appear here as soon as they are published. You can send us a request using the contact form below."));grid.append(empty);return;}
 rows.forEach(p=>{
  const card=node("article","product-card"),cover=node("div","product-cover","✦"),meta=node("div","product-meta"),category=node("span","category-pill",p.category||"Digital resource"),tier=node("span","tier-pill",p.product_type||"Download"),title=node("h3","",p.title),desc=node("p","",p.short_description||p.description||"Explore this digital resource."),bottom=node("div","product-bottom"),price=node("span","product-price",money(p.price_minor,p.currency)),link=node("a","small-link","View details ↗");
  if(p.cover_image_url){const img=node("img","product-cover-image");img.src=p.cover_image_url;img.alt="";img.loading="lazy";cover.replaceChildren(img);}
  meta.append(category,tier);link.href="/product.html?id="+encodeURIComponent(p.id);bottom.append(price,link);card.append(cover,meta,title,desc,bottom);grid.append(card);
 });
}
async function loadCatalog(){
 if(!client){status.textContent="Marketplace catalog is not configured. Check the Supabase browser configuration.";return;}
 try{
  const {data,error}=await client.from("mnw_products").select("id,slug,title,short_description,description,category,product_type,price_minor,currency,cover_image_url,tags,created_at").eq("is_published",true).order("created_at",{ascending:false});
  if(error)throw error;products=data||[];
  const categories=[...new Set(products.map(p=>p.category).filter(Boolean))].sort();
  const select=$("categoryFilter");select.replaceChildren(new Option("All categories",""));categories.forEach(c=>select.add(new Option(c,c)));
  status.textContent=products.length?products.length+" product"+(products.length===1?"":"s")+" available":"Catalog connected · awaiting published products";
  renderProducts();
 }catch(error){status.textContent="Could not load the catalog. "+(error.message||"Please try again later.");grid.replaceChildren();}
}
$("productSearch").addEventListener("input",renderProducts);$("categoryFilter").addEventListener("change",renderProducts);$("sortFilter").addEventListener("change",renderProducts);
$("menuToggle").addEventListener("click",()=>{const nav=$("mainNav"),open=nav.classList.toggle("open");$("menuToggle").setAttribute("aria-expanded",String(open));});
$("mainNav").addEventListener("click",e=>{if(e.target.closest("a")){$("mainNav").classList.remove("open");$("menuToggle").setAttribute("aria-expanded","false");}});
$("year").textContent=new Date().getFullYear();
$("contactForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=$("contactSubmit"),out=$("contactStatus"),fd=new FormData(form);
 if(fd.get("website")){out.textContent="Thanks. Your enquiry has been received.";form.reset();return;}
 const payload={name:safe(fd.get("name")).trim(),email:safe(fd.get("email")).trim(),subject:safe(fd.get("subject")).trim(),message:safe(fd.get("message")).trim()};
 if(!payload.name||!payload.email||!payload.subject||payload.message.length<10){out.textContent="Please complete all fields and enter a message of at least 10 characters.";return;}
 if(!client){out.textContent="The contact service is not configured yet. Please try again later.";return;}
 button.disabled=true;button.textContent="Sending…";out.textContent="Sending your enquiry securely…";
 try{const {data:{session}}=await client.auth.getSession();const {error}=await client.from("mnw_contact_messages").insert({...payload,user_id:session?.user?.id||null});if(error)throw error;form.reset();out.textContent="Thank you. Your enquiry has been received.";out.className="form-status success-text";}
 catch(error){out.textContent="We could not send your message. "+(error.message||"Please try again.");out.className="form-status error-text";}
 finally{button.disabled=false;button.innerHTML='Send enquiry <span>→</span>';}
});
loadCatalog();