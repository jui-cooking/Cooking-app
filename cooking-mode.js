/* Cooking Mode: step-by-step view (no timers yet) */
(function(){
const ST={r:null,i:0,ing:false,list:false,lock:null};

const css=document.createElement("style");
css.textContent=
"#cookingOverlay{position:fixed;top:0;left:0;right:0;bottom:0;z-index:1000;display:flex;flex-direction:column;background:#f7f8f3;color:#26382b}"+
".ck-top{display:flex;align-items:center;gap:8px;padding:12px;background:#245c43;color:white}"+
".ck-title{flex:1;font-weight:bold;font-size:16px;line-height:1.3}"+
".ck-small{padding:9px 12px;border:1px solid white;border-radius:9px;background:transparent;color:white;font-size:14px}"+
".ck-bar{height:6px;background:#dfe8dc}"+
".ck-fill{height:100%;background:#245c43;transition:width .2s}"+
".ck-body{flex:1;overflow-y:auto;padding:20px 18px}"+
".ck-count{color:#68756b;font-size:14px;margin-bottom:8px}"+
".ck-step-title{font-size:24px;margin:6px 0 10px;color:#245c43}"+
".ck-text{font-size:22px;line-height:1.8;margin:8px 0}"+
".ck-meta{margin-top:12px;padding:12px;background:#eef5eb;border-radius:10px;font-size:17px;line-height:1.6}"+
".ck-body h3{color:#245c43;margin-top:4px}"+
".ck-body h4{color:#245c43;margin:16px 0 2px}"+
".ck-body ul{padding-left:20px;margin:6px 0}"+
".ck-body li{font-size:18px;line-height:1.7;padding:5px 0}"+
".ck-nav{display:flex;gap:10px;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:white;border-top:1px solid #dfe8dc}"+
".ck-btn{flex:1;padding:18px 10px;font-size:18px;font-weight:bold;border:none;border-radius:12px;background:#245c43;color:white}"+
".ck-prev{background:#e3efe4;color:#245c43}"+
".ck-btn:disabled{opacity:.4}";
document.head.appendChild(css);

const LBL={
en:{start:"👨‍🍳 Start Cooking Mode",step:"Step",prev:"← Previous",next:"Next →",done:"✓ Done",ingredients:"Ingredients",showStep:"Show step",close:"Close",groupless:"Ingredients",allSteps:"All steps",stepsBtn:"☰ Steps"},
bn:{start:"👨‍🍳 কুকিং মোড শুরু করুন",step:"ধাপ",prev:"← আগের ধাপ",next:"পরের ধাপ →",done:"✓ রান্না শেষ",ingredients:"উপকরণ",showStep:"ধাপ দেখুন",close:"বন্ধ করুন",groupless:"উপকরণ",allSteps:"ধাপের তালিকা",stepsBtn:"☰ তালিকা"}
};
const L=k=>LBL[currentLanguage][k];

async function lock(){
try{
if("wakeLock" in navigator){
ST.lock=await navigator.wakeLock.request("screen");
ST.lock.addEventListener("release",()=>{ST.lock=null;});
}
}catch(e){}
}

function unlock(){
try{if(ST.lock)ST.lock.release();}catch(e){}
ST.lock=null;
}

document.addEventListener("visibilitychange",()=>{
if(document.visibilityState==="visible"&&ST.r&&!ST.lock)lock();
});

function ingList(parent,items){
const ul=add(parent,"ul");
items.forEach(i=>add(ul,"li",ingLine(i)));
}

function stepLabel(s){
if(s.title)return loc(s.title);
const t=loc(s.instruction);
return t.length>40?t.slice(0,40)+"…":t;
}

function render(){
const o=$("cookingOverlay");
if(!o||!ST.r)return;
o.innerHTML="";

const r=ST.r,steps=r.steps,n=steps.length;

const top=add(o,"div","","ck-top");
add(top,"div",loc(r.names),"ck-title");

const ib=add(top,"button",ST.ing?L("showStep"):L("ingredients"),"ck-small");
ib.type="button";
ib.addEventListener("click",()=>{ST.ing=!ST.ing;ST.list=false;render();});

const x=add(top,"button","✕","ck-small");
x.type="button";
x.setAttribute("aria-label",L("close"));
x.addEventListener("click",requestClose);

const bar=add(o,"div","","ck-bar");
const fill=add(bar,"div","","ck-fill");
fill.style.width=((ST.i+1)/n*100)+"%";

const body=add(o,"div","","ck-body");

if(ST.list){
add(body,"h3",L("allSteps"));
steps.forEach((s,k)=>{
const b=add(body,"button",num(k+1)+". "+stepLabel(s),"");
b.type="button";
b.style.cssText="display:block;width:100%;text-align:left;padding:14px;margin:6px 0;font-size:18px;border:1px solid #245c43;border-radius:10px;background:"+(k===ST.i?"#e3efe4":"white")+";color:#26382b";
b.addEventListener("click",()=>{ST.i=k;ST.list=false;render();});
});
const c=add(body,"button",L("showStep"),"ck-btn");
c.type="button";
c.style.cssText="width:100%;margin-top:12px";
c.addEventListener("click",()=>{ST.list=false;render();});
}else if(ST.ing){
add(body,"h3",L("groupless"));
const ids=(r.ingredient_groups||[]).map(g=>g.id);
const loose=r.ingredients.filter(i=>!i.group_id||!ids.includes(i.group_id));
if(loose.length)ingList(body,loose);
(r.ingredient_groups||[]).forEach(g=>{
const items=r.ingredients.filter(i=>i.group_id===g.id);
if(items.length){
add(body,"h4",loc(g.name));
ingList(body,items);
}
});
}else{
const s=steps[ST.i];
add(body,"div",L("step")+" "+num(ST.i+1)+" / "+num(n),"ck-count");
if(!ST.size)ST.size=1;
const sz=add(body,"div","","");
sz.style.cssText="display:flex;gap:8px;justify-content:flex-end;margin-bottom:6px";
const lb=add(sz,"button",L("stepsBtn"),"");
lb.type="button";
lb.style.cssText="margin-right:auto;padding:8px 16px;font-size:16px;font-weight:bold;border:1px solid #245c43;border-radius:9px;background:white;color:#245c43";
lb.addEventListener("click",()=>{ST.list=true;render();});
[["A−",-0.15],["A+",0.15]].forEach(p=>{
const b=add(sz,"button",p[0],"");
b.type="button";
b.style.cssText="padding:8px 16px;font-size:16px;font-weight:bold;border:1px solid #245c43;border-radius:9px;background:white;color:#245c43";
b.addEventListener("click",()=>{
ST.size=Math.min(1.6,Math.max(0.8,ST.size+p[1]));
render();
});
});
if(s.title)add(body,"h2",loc(s.title),"ck-step-title");
const tx=add(body,"p",loc(s.instruction),"ck-text");
tx.style.fontSize=(22*ST.size)+"px";
const d=durText(s.duration);
if(d)add(body,"div","⏱️ "+d,"ck-meta");
if(s.heat_note)add(body,"div","🔥 "+loc(s.heat_note),"ck-meta");
if(s.note)add(body,"div","ℹ️ "+loc(s.note),"ck-meta");
}

if(ST.list)return;

const nav=add(o,"div","","ck-nav");

const pv=add(nav,"button",L("prev"),"ck-btn ck-prev");
pv.type="button";
pv.disabled=ST.i===0;
pv.addEventListener("click",()=>{
ST.ing=false;
if(ST.i>0)ST.i--;
render();
});

const last=ST.i===n-1;
const nx=add(nav,"button",last?L("done"):L("next"),"ck-btn");
nx.type="button";
nx.addEventListener("click",()=>{
if(last){requestClose();return;}
ST.ing=false;
ST.i++;
render();
});
}

function hide(){
const o=$("cookingOverlay");
if(o){o.classList.add("hidden");o.innerHTML="";}
document.body.style.overflow="";
ST.r=null;
ST.list=false;
unlock();
}

function requestClose(){
if(history.state&&history.state.cooking)history.back();
else hide();
}

window.cookingStartLabel=()=>L("start");
window.cookingIsOpen=()=>!!ST.r;
window.closeCookingMode=hide;

window.openCookingMode=function(r){
if(!r||!r.steps||!r.steps.length)return;
ST.r=r;
ST.i=0;
ST.ing=false;
ST.list=false;

let o=$("cookingOverlay");
if(!o){
o=document.createElement("div");
o.id="cookingOverlay";
document.body.appendChild(o);
}
o.classList.remove("hidden");
document.body.style.overflow="hidden";

history.pushState({...(history.state||{}),cooking:r.id},"",location.hash);
render();
lock();
};
window.addEventListener("popstate",e=>{
if(ST.r&&!(e.state&&e.state.cooking))hide();
});
})();
