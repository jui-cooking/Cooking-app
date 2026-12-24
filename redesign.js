/* redesign.js: builds the mockup layout on top of the existing app code. Load it last. */
(function(){
const CH={recipes:"ch-recipes",guides:"ch-prep",tips:"ch-tips",kitchen:"ch-kitchen",serving:"ch-serving",preservation:"ch-preservation",pickle:"ch-pickle"};
/* chapters that have no content yet */
const SOON=[{id:"preservation",title:{bn:"খাবার সংরক্ষণ",en:"Food Preservation"}},{id:"pickle",title:{bn:"আচার",en:"Pickles"}}];
const catImg=(id,k)=>"images/cat-"+id.replace("_dinner","")+k+".webp";
const img=(id,k)=>"images/"+CH[id]+"-"+k+".webp";
const TXT={
en:{nav:["Home","Recipes","Favorites","Shopping List"],chapters:"Our Chapters",search:"Search recipes...",soon:"Coming soon!"},
bn:{nav:["হোম","রেসিপি","পছন্দের","কেনাকাটার তালিকা"],chapters:"আমাদের অধ্যায়",search:"রেসিপি খুঁজুন...",soon:"শিগগিরই আসছে!"}
};
const X=()=>TXT[currentLanguage];

/* hero text from the mockup */
Object.assign(translations.en,{welcomeTitle:"Delicious Home Cooking",welcomeText:"Easy recipes, helpful guides and kitchen tips"});
Object.assign(translations.bn,{welcomeTitle:"মজাদার ঘরোয়া রান্না",welcomeText:"সহজ রেসিপি, কাজের গাইড আর রান্নাঘরের টিপস"});

/* logo */
document.querySelector(".logo").innerHTML='<span class="logo-mark">👨‍🍳</span><span class="logo-text"><b>Cooking App</b><small>Cook Smart • Live Better</small></span>';

/* home: search bar + heading */
const home=$("homeView"),grid=$("chapterCards");
const sb=document.createElement("div");
sb.className="home-search";
sb.innerHTML='<span>🔍</span><input type="search" id="homeSearch" enterkeyhint="search">';
const hs=sb.querySelector("input");
hs.addEventListener("keydown",e=>{
if(e.key==="Enter"){query=hs.value;selTime=null;selType=null;go("recipes");}
});
home.insertBefore(sb,home.firstChild);
const hd=document.createElement("h2");
hd.className="section-title";
hd.id="chaptersHeading";
home.insertBefore(hd,grid);

/* AI Chef card becomes the sixth cell of the grid; ingredient card is hidden for now */
const ai=$("aiChefCard");
ai.removeAttribute("style");
ai.className="chapter-card ai-card";
ai.firstElementChild.textContent="👑";
ai.addEventListener("click",()=>showComingSoon("aiComingSoon"));
grid.appendChild(ai);
$("ingredientCard").classList.add("hidden");

/* chapter cards with photos */
renderHome=function(){
grid.querySelectorAll(".chapter-card:not(.ai-card)").forEach(e=>e.remove());
const vis=visibleChapters();
vis.concat(SOON.filter(s=>!vis.some(c=>c.id===s.id)).map(s=>Object.assign({soon:true},s))).forEach(c=>{
const b=document.createElement("button");
b.type="button";
b.className="chapter-card";
if(CH[c.id])b.style.backgroundImage="url("+img(c.id,"card")+")";
const s=document.createElement("strong");
s.textContent=loc(c.title);
const a=document.createElement("span");
a.className="arr";
a.textContent="→";
b.appendChild(s);
b.appendChild(a);
if(c.soon){
const m=document.createElement("small");
m.textContent=X().soon;
s.appendChild(m);
}
b.addEventListener("click",()=>c.soon?alert(X().soon):go(c.id));
grid.insertBefore(b,ai);
});
};

/* chapter pages: header photo with the title on top */
const rc0=renderChapter;
renderChapter=function(c){
rc0(c);
if(c.type==="recipes"){
const rows=$("chapterView").querySelectorAll(".categories");
[[1,TIME_CATS],[2,TYPE_CATS]].forEach(([n,cats])=>{
if(!rows[n])return;
rows[n].classList.add("photo-cats");
[...rows[n].children].forEach((b,i)=>{
if(!cats[i])return;
const im=document.createElement("img");
im.src=catImg(cats[i].id,"");
im.alt="";
im.loading="lazy";
b.insertBefore(im,b.firstChild);
});
});
}
const h=$("chapterView").querySelector("h2.section-title");
if(h&&CH[c.id]){
const ban=document.createElement("div");
ban.className="chapter-banner";
ban.style.backgroundImage="url("+((c.type==="recipes"&&(selTime||selType))?catImg(selTime||selType,"-header"):img(c.id,"header"))+")";
h.parentNode.insertBefore(ban,h);
ban.appendChild(h);
}
};

/* recipe list: a photo space on every row; own photos only, otherwise an icon */
const acc0=makeAcc;
makeAcc=function(parent,scope,key,n,title,fill,onOpen){
const acc=acc0(parent,scope,key,n,title,fill,onOpen);
if(key.indexOf("r:")===0){
const t=document.createElement("span");
t.className="thumb";
const r=recipes.find(x=>x.id===key.slice(2));
if(r)setVisual(t,r);
const head=acc.querySelector(".acc-head");
head.insertBefore(t,head.firstChild);
}
return acc;
};

/* bottom navigation */
const nav=document.createElement("nav");
nav.className="bottom-nav";
const tabs=["🏠","🍴","♡","🛒"].map((ic,i)=>{
const b=document.createElement("button");
b.type="button";
b.innerHTML='<span class="ic">'+ic+'</span><span class="lb"></span>';
if(i>1)b.classList.add("soon");
b.addEventListener("click",()=>{
if(i===0){if(curHash()!=="home")go("home");else window.scrollTo(0,0);}
else if(i===1){if(curHash()!=="recipes")go("recipes");else window.scrollTo(0,0);}
else alert(X().soon);
});
nav.appendChild(b);
return b;
});
document.body.appendChild(nav);

function sync(){
const h=curHash(),x=X();
tabs.forEach((b,i)=>{b.querySelector(".lb").textContent=x.nav[i];});
tabs[0].classList.toggle("active",h==="home");
tabs[1].classList.toggle("active",h==="recipes"||h.indexOf("recipe/")===0);
$("homeSearch").placeholder=x.search;
$("chaptersHeading").textContent=x.chapters;
}

const route0=route;
route=function(){route0();sync();};
const lang0=changeLanguage;
changeLanguage=function(l){lang0(l);sync();};

changeLanguage(currentLanguage);
if(loaded)route();
})();
