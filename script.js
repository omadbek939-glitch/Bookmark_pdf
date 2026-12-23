const $=id=>document.getElementById(id);
const KEY="c639b302a0d94f3be46991f058f24f959cb7199f6486204f4e2de7986bfaf852";
const DEF={name:"Bookmark_library",tag:"Kitoblarni toping, o‘qing va qolgan joyingizga xatcho‘p qo‘ying.",enter:"Saytga kirish",lib:"Kutubxona",tgT:"Telegram kanal",tg:"https://t.me/bookmark_pdf",admT:"Admin bilan bog‘lanish",adm:"https://t.me/orifjonovvv_o",igT:"Instagram",ig:"https://www.instagram.com/bookmark_pdf?jplx=bnN2cHVndGp6ZHhp",c1:"#0a1a4a",c2:"#4d74ff",logo:""};
const FIELDS=[["name","Sayt nomi"],["tag","Shior"],["enter","Kirish tugmasi"],["lib","Kutubxona sarlavhasi"],["tgT","Telegram tugmasi"],["tg","Telegram havolasi","url"],["admT","Admin tugmasi"],["adm","Admin havolasi","url"],["igT","Instagram tugmasi"],["ig","Instagram havolasi","url"],["c1","Fon rangi","color"],["c2","Tugma rangi","color"]];
let db=null,cfg={...DEF},books=[],authed=false,ready=false,dirty=false,logo="",editId=null;
const say=t=>$("msg").textContent=t;
for(const [k,name,type] of FIELDS){
  const l=document.createElement("label"),i=document.createElement("input");
  i.id="f_"+k;i.type=type||"text";i.required=true;l.append(name,i);$("fields").append(l);
}
function apply(){
  document.title=cfg.name;
  document.querySelectorAll("[data-k]").forEach(e=>e.textContent=cfg[e.dataset.k]);
  document.querySelectorAll("[data-h]").forEach(e=>{const u=String(cfg[e.dataset.h]);if(u.startsWith("https://"))e.href=u});
  const root=document.documentElement.style,hex=/^#[0-9a-f]{6}$/i;
  if(hex.test(cfg.c1))root.setProperty("--navy",cfg.c1);
  if(hex.test(cfg.c2))root.setProperty("--mark",cfg.c2);
  const own=String(cfg.logo).startsWith("data:image/");
  if(own)$("pic").src=cfg.logo;
  $("pic").hidden=!own;$("mark").style.display=own?"none":"";
  if(!dirty){logo=cfg.logo;FIELDS.forEach(([k])=>$("f_"+k).value=cfg[k])}
}
function route(){
  const h=location.hash.slice(1),v=["kutubxona","admin"].includes(h)?h:"home";
  ["home","kutubxona","admin"].forEach(id=>$(id).hidden=id!==v);
  $("login").hidden=authed;$("panel").hidden=!authed;scrollTo(0,0);
}
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function card(b,admin){
  const c=el("article","");c.className="book";
  c.append(el("h3",b.title||""),el("p",b.author||""));
  if(admin){
    const ed=el("button","Tahrirlash"),x=el("button","O‘chirish");
    ed.onclick=()=>{editId=b.id;$("t").value=b.title||"";$("a").value=b.author||"";$("u").value=b.url||"";$("t").focus()};
    x.onclick=async()=>{
      if(x.textContent==="O‘chirish"){x.textContent="Tasdiqlash";return}
      try{await db.doc("books/"+b.id).delete();say("Kitob o‘chirildi.")}
      catch(e){say("O‘chirilmadi. Brauzer xotirasini tekshiring.")}
    };
    c.append(ed,x);
  }else if(String(b.url).startsWith("https://")){
    const l=el("a","O‘qish");l.href=b.url;l.target="_blank";l.rel="noopener";c.append(l);
  }
  return c;
}
function draw(){
  const q=$("q").value.toLowerCase();
  const found=books.filter(b=>(b.title+" "+b.author).toLowerCase().includes(q));
  $("shelf").replaceChildren(...found.map(b=>card(b)));
  $("list").replaceChildren(...books.map(b=>card(b,true)));
  $("state").textContent=found.length?"":books.length?"Bunday kitob topilmadi.":"Hozircha kitob qo‘shilmagan.";
}
const reset=el("button","Asliga qaytarish");
reset.type="button";reset.style.marginBottom="22px";
reset.onclick=async()=>{
  if(!authed||!db)return;
  if(reset.textContent==="Asliga qaytarish"){reset.textContent="Tasdiqlash uchun yana bosing";return}
  try{await db.doc("site/config").set({...DEF});dirty=false;apply();say("Rang, yozuv, havola va logo asliga qaytdi.")}
  catch(e){say("Qaytarilmadi. Brauzer xotirasini tekshiring.")}
  reset.textContent="Asliga qaytarish";
};
$("msg").after(reset);
$("q").oninput=draw;
$("export").onclick=()=>{
  if(!db)return;
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(db.dump())],{type:"application/json"}));
  a.download="data.json";a.click();
};
$("login").onsubmit=async e=>{
  e.preventDefault();
  const s=$("em").value.trim().toLowerCase()+":"+$("pw").value.trim();
  const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));
  authed=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("")===KEY;
  $("lmsg").textContent=authed?"":"Login yoki kod noto‘g‘ri.";
  if(authed){$("pw").value="";route()}
};
$("out").onclick=()=>{authed=false;route()};
$("form").onsubmit=async e=>{
  e.preventDefault();
  const url=$("u").value.trim();
  if(!db)return say("Baza ulanmagan.");
  if(!url.startsWith("https://"))return say("Havola https:// bilan boshlanishi kerak.");
  try{
    await db.collection("books").doc(editId||Date.now().toString(36)).set({title:$("t").value.trim(),author:$("a").value.trim(),url});
    editId=null;e.target.reset();say("Kitob saqlandi.");
  }catch(err){say("Saqlanmadi. Brauzer xotirasini tekshiring.")}
};
$("set").oninput=()=>dirty=true;
$("file").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const img=await createImageBitmap(f),k=Math.min(1,240/Math.max(img.width,img.height)),c=document.createElement("canvas");
    c.width=img.width*k;c.height=img.height*k;c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    logo=c.toDataURL("image/webp",.85);dirty=true;say("Logo tanlandi. Endi sozlamalarni saqlang.");
  }catch(err){say("Rasm o‘qilmadi. PNG yoki JPG tanlang.")}
};
$("nologo").onclick=()=>{logo="";dirty=true;say("Asl logo tanlandi. Endi sozlamalarni saqlang.")};
$("set").onsubmit=async e=>{
  e.preventDefault();
  if(!db||!ready)return say("Baza hali ulanmagan.");
  const next={logo};FIELDS.forEach(([k])=>next[k]=$("f_"+k).value.trim());
  if([next.tg,next.adm,next.ig].some(u=>!u.startsWith("https://")))return say("Havolalar https:// bilan boshlanishi kerak.");
  try{await db.doc("site/config").set(next);dirty=false;say("Sozlamalar saqlandi.")}
  catch(err){say("Saqlanmadi. Brauzer xotirasini tekshiring.")}
};
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
addEventListener("pointermove",e=>{
  if(calm)return;
  $("vol").style.setProperty("--rx",(.5-e.clientY/innerHeight)*30+"deg");
  $("vol").style.setProperty("--ry",-28+(e.clientX/innerWidth-.5)*90+"deg");
});
addEventListener("hashchange",route);apply();route();
function localDb(base){
  let data=base;try{data=JSON.parse(localStorage.getItem("bookmark_library"))||base}catch(e){}
  const subs=[];
  const save=next=>{localStorage.setItem("bookmark_library",JSON.stringify(next));data=next;subs.forEach(f=>f())};
  const watch=f=>{subs.push(f);f()};
  const doc=path=>({
    set:async v=>save({...data,[path]:v}),
    delete:async()=>{const n={...data};delete n[path];save(n)},
    onSnapshot:cb=>watch(()=>cb({exists:path in data,data:()=>data[path],metadata:{}}))
  });
  const collection=name=>({
    doc:id=>doc(name+"/"+id),
    onSnapshot:cb=>watch(()=>cb({docs:Object.keys(data).filter(k=>k.startsWith(name+"/")).map(k=>({id:k.slice(name.length+1),data:()=>data[k]}))}))
  });
  return {doc,collection,dump:()=>data};
}
(async()=>{
  const fail=t=>$("state").textContent=t;
  let base={};
  try{const r=await fetch("data.json",{cache:"no-store"});if(r.ok)base=await r.json()}catch(e){}
  db=localDb(base);
  db.doc("site/config").onSnapshot(s=>{
    if(s.exists)cfg={...DEF,...s.data()};
    ready=s.exists||!s.metadata?.fromCache;apply();
  },()=>say("Sozlamalar yuklanmadi. Sahifani yangilang."));
  db.collection("books").onSnapshot(s=>{books=s.docs.map(d=>({...d.data(),id:d.id}));draw()},()=>fail("Kitoblar yuklanmadi. Sahifani yangilang."));
})();
