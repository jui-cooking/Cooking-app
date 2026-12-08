/* Cooking Mode: steps, size, list, ingredient tick (saved), read-aloud, resume, floating timers */
(function(){
const ST={r:null,i:0,ing:false,list:false,lock:null,checked:{},size:1,speaking:false,note:"",resumed:false,tEl:null,ac:null};
const TM={};
let tickId=null,fl=null,floatEls={};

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
".ck-nav{display:flex;gap:10px;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:white;border-top:1px solid #dfe8dc}"+
".ck-btn{flex:1;padding:18px 10px;font-size:18px;font-weight:bold;border:none;border-radius:12px;background:#245c43;color:white}"+
".ck-prev{background:#e3efe4;color:#245c43}"+
".ck-btn:disabled{opacity:.4}"+
".ck-tool{padding:8px 14px;font-size:16px;font-weight:bold;border:1px solid #245c43;border-radius:9px;background:white;color:#245c43}"+
".ck-banner{margin-bottom:12px;padding:12px;border-radius:10px;background:#fff3cd;color:#5c4a00;font-size:17px;line-height:1.5}"+
".ck-time{font-size:40px;font-weight:bold;color:#245c43;text-align:center;margin:6px 0 10px}";
document.head.appendChild(css);

const LBL={
en:{start:"👨‍🍳 Start Cooking Mode",step:"Step",prev:"← Previous",next:"Next →",done:"✓ Done",ingredients:"Ingredients",showStep:"Show step",close:"Close",groupless:"Ingredients",allSteps:"All steps",stepsBtn:"☰ Steps",read:"🔊 Read aloud",stopRead:"⏹ Stop",noVoice:"No Bengali voice found on this phone, so the reading may sound wrong or stay silent.",tStart:"▶ Start timer",tPause:"⏸ Pause",tReset:"↺ Reset",tDone:"⏰ Timer finished · step",resumed:"Continuing from your last step.",restart:"Start over",clearTicks:"Clear all ticks",stopTimer:"Stop timer"},
bn:{start:"👨‍🍳 কুকিং মোড শুরু করুন",step:"ধাপ",prev:"← আগের ধাপ",next:"পরের ধাপ →",done:"✓ রান্না শেষ",ingredients:"উপকরণ",showStep:"ধাপ দেখুন",close:"বন্ধ করুন",groupless:"উপকরণ",allSteps:"ধাপের তালিকা",stepsBtn:"☰ তালিকা",read:"🔊 পড়ে শোনান",stopRead:"⏹ থামান",noVoice:"এই ফোনে বাংলা কণ্ঠ পাওয়া যায়নি, তাই পড়া ঠিক নাও হতে পারে বা চুপ থাকতে পারে।",tStart:"▶ টাইমার শুরু",tPause:"⏸ থামান",tReset:"↺ আবার",tDone:"⏰ টাইমার শেষ · ধাপ",resumed:"আগের ধাপ থেকে চালু হয়েছে।",restart:"শুরু থেকে",clearTicks:"সব টিক মুছুন",stopTimer:"টাইমার বন্ধ"}
};
const L=k=>LBL[currentLanguage][k];

/* ---------- screen awake ---------- */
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
if(document.visibilityState==="visible"){
if(ST.r&&!ST.lock)lock();
if(tickId)tick();
}
});

/* ---------- saved progress and saved ticks ---------- */
function pKey(){return "cooking_progress_"+(ST.r&&ST.r.id);}
function cKey(){return "cooking_checked_"+(ST.r&&ST.r.id);}
function saveProg(){
try{localStorage.setItem(pKey(),String(ST.i));}catch(e){}
}
function loadProg(){
try{
const v=parseInt(localStorage.getItem(pKey()),10);
return isNaN(v)?0:v;
}catch(e){return 0;}
}
function clearProg(){
try{localStorage.removeItem(pKey());}catch(e){}
}
function saveChecked(){
try{localStorage.setItem(cKey(),JSON.stringify(ST.checked));}catch(e){}
}
function loadChecked(){
try{
const v=JSON.parse(localStorage.getItem(cKey())||"{}");
return (v&&typeof v==="object")?v:{};
}catch(e){return {};}
}
function clearChecked(){
try{localStorage.removeItem(cKey());}catch(e){}
}

/* ---------- read aloud ---------- */
function stopSpeak(){
try{if("speechSynthesis" in window)window.speechSynthesis.cancel();}catch(e){}
ST.speaking=false;
}
function speak(text){
if(!("speechSynthesis" in window))return;
stopSpeak();
ST.note="";
const bn=currentLanguage==="bn";
const u=new SpeechSynthesisUtterance(text);
u.lang=bn?"bn-BD":"en-US";
try{
const vs=window.speechSynthesis.getVoices()||[];
const pre=bn?"bn":"en";
const v=vs.find(x=>x.lang&&x.lang.toLowerCase().indexOf(pre)===0);
if(v)u.voice=v;
else if(bn&&vs.length)ST.note=L("noVoice");
}catch(e){}
u.onend=function(){if(ST.speaking){ST.speaking=false;if(ST.r&&!ST.ing&&!ST.list)render();}};
u.onerror=function(){ST.speaking=false;if(ST.r&&!ST.ing&&!ST.list){ST.note=bn?L("noVoice"):"";render();}};
ST.speaking=true;
window.speechSynthesis.speak(u);
}

/* ---------- timer helpers ---------- */
function secsOf(d){
if(d==null)return 0;
if(typeof d==="number")return d*60;
if(typeof d==="string"){const m=parseFloat(d);return isNaN(m)?0:m*60;}
if(typeof d==="object"){
const v=[d.min,d.from,d.low,d.minimum,d.value,d.minutes,d.max].find(x=>typeof x==="number");
if(v==null)return 0;
const u=String(d.unit||"min").toLowerCase();
if(u.indexOf("sec")===0||u==="s")return v;
if(u.indexOf("h")===0)return v*3600;
return v*60;
}
return 0;
}
function stepSecs(s){
if(!s||!s.timer)return 0;
if(typeof s.timer==="number")return Math.round(s.timer*60);
return Math.round(secsOf(s.duration));
}
function toBn(t){
return currentLanguage==="bn"?t.replace(/[0-9]/g,d=>"০১২৩৪৫৬৭৮৯"[d]):t;
}
function fmt(sec){
const m=Math.floor(sec/60),s=sec%60;
return toBn((m<10?"0":"")+m+":"+(s<10?"0":"")+s);
}
function tkey(rid,k){return rid+"|"+k;}
function getTimer(k,total){
const key=tkey(ST.r.id,k);
if(!TM[key])TM[key]={key:key,rid:ST.r.id,r:ST.r,k:k,total:total,left:total,end:0,running:false,done:false};
return TM[key];
}
function beep(){
try{
if(!ST.ac){const AC=window.AudioContext||window.webkitAudioContext;if(AC)ST.ac=new AC();}
if(ST.ac){
if(ST.ac.state==="suspended")ST.ac.resume();
for(let k=0;k<6;k++){
const o=ST.ac.createOscillator(),g=ST.ac.createGain();
o.type="square";
o.frequency.value=(k%2===0)?880:1100;
o.connect(g);g.connect(ST.ac.destination);
const t0=ST.ac.currentTime+0.15+k*0.4;
g.gain.setValueAtTime(0.5,t0);
g.gain.setValueAtTime(0,t0+0.25);
o.start(t0);
o.stop(t0+0.3);
}
}
}catch(e){}
try{if(navigator.vibrate)navigator.vibrate([500,200,500,200,500,200,500]);}catch(e){}
}
function ensureTick(){
if(tickId)return;
tickId=setInterval(tick,500);
}
function stopTick(){
if(tickId){clearInterval(tickId);tickId=null;}
}
function infoText(t){
if(t.done)return L("tDone")+" "+num(t.k+1);
return "⏱ "+L("step")+" "+num(t.k+1)+" · "+fmt(t.left);
}
function tick(){
let any=false,finished=false;
Object.keys(TM).forEach(key=>{
const t=TM[key];
if(!t.running)return;
t.left=Math.ceil((t.end-Date.now())/1000);
if(t.left<=0){
t.left=0;t.running=false;t.done=true;
finished=true;
beep();
}else any=true;
});
if(finished){
renderFloat();
if(ST.r&&!ST.ing&&!ST.list)render();
}else{
Object.keys(floatEls).forEach(key=>{
const t=TM[key];
if(t&&floatEls[key].isConnected)floatEls[key].textContent=infoText(t);
});
if(ST.tEl&&ST.tEl.isConnected&&ST.r){
const t=TM[tkey(ST.r.id,ST.i)];
if(t)ST.tEl.textContent=fmt(t.left);
}
}
if(!any)stopTick();
}

/* ---------- floating timer chips ---------- */
function goTo(t){
if(ST.r&&ST.r.id!==t.rid)hide();
window.openCookingMode(t.r,t.k);
}
function renderFloat(){
if(!fl){
fl=document.createElement("div");
fl.id="ckFloat";
fl.style.cssText="position:fixed;right:10px;bottom:calc(100px + env(safe-area-inset-bottom,0px));z-index:2000;display:flex;flex-direction:column;gap:8px;align-items:flex-end;max-width:75vw";
document.body.appendChild(fl);
}
fl.innerHTML="";
floatEls={};
Object.keys(TM).forEach(key=>{
const t=TM[key];
if(!(t.running||t.done||t.left<t.total))return;
const bg=t.done?"#c98a00":(t.running?"#245c43":"#68756b");
const chip=document.createElement("div");
chip.style.cssText="display:flex;align-items:stretch;border-radius:14px;overflow:hidden;box-shadow:0 3px 10px rgba(0,0,0,.3);background:"+bg+";color:white";
const main=document.createElement("button");
main.type="button";
main.style.cssText="border:none;background:transparent;color:white;text-align:left;padding:10px 12px;font-size:16px;font-weight:bold;line-height:1.3";
const nm=document.createElement("div");
nm.style.cssText="font-size:12px;font-weight:normal;opacity:.85";
nm.textContent=loc(t.r.names);
const info=document.createElement("div");
info.textContent=infoText(t);
main.appendChild(nm);
main.appendChild(info);
main.addEventListener("click",()=>goTo(t));
const cx=document.createElement("button");
cx.type="button";
cx.setAttribute("aria-label",L("stopTimer"));
cx.textContent="✕";
cx.style.cssText="border:none;border-left:1px solid rgba(255,255,255,.4);background:transparent;color:white;padding:0 14px;font-size:18px";
cx.addEventListener("click",()=>{
delete TM[key];
renderFloat();
if(ST.r&&!ST.ing&&!ST.list)render();
});
chip.appendChild(main);
chip.appendChild(cx);
fl.appendChild(chip);
floatEls[key]=info;
});
}

/* ---------- ingredients ---------- */
function ingList(parent,items){
const ul=add(parent,"ul");
ul.style.cssText="list-style:none;padding-left:0;margin:6px 0";
items.forEach(i=>{
const key=ST.r.ingredients.indexOf(i);
const li=add(ul,"li","");
li.style.cssText="display:flex;gap:12px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid #e3ebe0;cursor:pointer";
const bx=document.createElement("span");
bx.style.cssText="font-size:24px;line-height:1.3";
const tx=document.createElement("span");
tx.style.cssText="flex:1;font-size:18px;line-height:1.7";
tx.textContent=ingLine(i);
li.appendChild(bx);
li.appendChild(tx);
const paint=()=>{
const on=!!ST.checked[key];
bx.textContent=on?"☑":"☐";
tx.style.textDecoration=on?"line-through":"none";
tx.style.opacity=on?"0.5":"1";
};
paint();
li.addEventListener("click",()=>{
if(ST.checked[key])delete ST.checked[key];
else ST.checked[key]=true;
saveChecked();
paint();
});
});
}

function stepLabel(s){
if(s.title)return loc(s.title);
const t=loc(s.instruction);
return t.length>40?t.slice(0,40)+"…":t;
}

/* ---------- main view ---------- */
function render(){
const o=$("cookingOverlay");
if(!o||!ST.r)return;
o.innerHTML="";
ST.tEl=null;

const r=ST.r,steps=r.steps,n=steps.length;

const top=add(o,"div","","ck-top");
add(top,"div",loc(r.names),"ck-title");

const ib=add(top,"button",ST.ing?L("showStep"):L("ingredients"),"ck-small");
ib.type="button";
ib.addEventListener("click",()=>{stopSpeak();ST.resumed=false;ST.ing=!ST.ing;ST.list=false;render();});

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
b.addEventListener("click",()=>{stopSpeak();ST.resumed=false;ST.i=k;ST.list=false;render();});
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
const cl=add(body,"button",L("clearTicks"),"ck-tool");
cl.type="button";
cl.style.marginTop="16px";
cl.addEventListener("click",()=>{ST.checked={};clearChecked();render();});
}else{
saveProg();
const s=steps[ST.i];

if(ST.resumed){
const rb=add(body,"div",L("resumed")+" ","ck-banner");
const rs=add(rb,"button",L("restart"),"ck-tool");
rs.type="button";
rs.style.marginLeft="8px";
rs.addEventListener("click",()=>{ST.resumed=false;ST.i=0;stopSpeak();render();});
}

add(body,"div",L("step")+" "+num(ST.i+1)+" / "+num(n),"ck-count");

const tools=add(body,"div","","");
tools.style.cssText="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px";

const lb=add(tools,"button",L("stepsBtn"),"ck-tool");
lb.type="button";
lb.addEventListener("click",()=>{stopSpeak();ST.resumed=false;ST.list=true;render();});

if("speechSynthesis" in window){
const rd=add(tools,"button",ST.speaking?L("stopRead"):L("read"),"ck-tool");
rd.type="button";
rd.addEventListener("click",()=>{
if(ST.speaking){stopSpeak();render();}
else{
const t=(s.title?loc(s.title)+"। ":"")+loc(s.instruction);
speak(t);
render();
}
});
}

const sp=add(tools,"div","","");
sp.style.flex="1";

[["A−",-0.15],["A+",0.15]].forEach(p=>{
const b=add(tools,"button",p[0],"ck-tool");
b.type="button";
b.addEventListener("click",()=>{
ST.size=Math.min(1.6,Math.max(0.8,ST.size+p[1]));
render();
});
});

if(ST.note)add(body,"div",ST.note,"ck-meta");

if(s.title)add(body,"h2",loc(s.title),"ck-step-title");
const tx=add(body,"p",loc(s.instruction),"ck-text");
tx.style.fontSize=(22*ST.size)+"px";
const d=durText(s.duration);
if(d)add(body,"div","⏱️ "+d,"ck-meta");
if(s.heat_note)add(body,"div","🔥 "+loc(s.heat_note),"ck-meta");
if(s.note)add(body,"div","ℹ️ "+loc(s.note),"ck-meta");

const total=stepSecs(s);
if(total>0){
const t=getTimer(ST.i,total);
const box=add(body,"div","","ck-meta");
ST.tEl=add(box,"div",fmt(t.left),"ck-time");
const row=add(box,"div","","");
row.style.cssText="display:flex;gap:8px;justify-content:center;flex-wrap:wrap";
if(t.running){
const pb=add(row,"button",L("tPause"),"ck-tool");
pb.type="button";
pb.addEventListener("click",()=>{
t.left=Math.max(0,Math.ceil((t.end-Date.now())/1000));
t.running=false;
renderFloat();
render();
});
}else{
if(!t.done&&t.left>0){
const sb=add(row,"button",L("tStart"),"ck-tool");
sb.type="button";
sb.addEventListener("click",()=>{
try{
if(!ST.ac){const AC=window.AudioContext||window.webkitAudioContext;if(AC)ST.ac=new AC();}
if(ST.ac&&ST.ac.state==="suspended")ST.ac.resume();
}catch(e){}
t.end=Date.now()+t.left*1000;
t.running=true;
t.done=false;
ensureTick();
renderFloat();
render();
});
}
}
if(t.running||t.done||t.left!==t.total){
const rb2=add(row,"button",L("tReset"),"ck-tool");
rb2.type="button";
rb2.addEventListener("click",()=>{
t.left=t.total;t.running=false;t.done=false;
renderFloat();
render();
});
}
}
}

if(ST.list)return;

const nav=add(o,"div","","ck-nav");

const pv=add(nav,"button",L("prev"),"ck-btn ck-prev");
pv.type="button";
pv.disabled=ST.i===0;
pv.addEventListener("click",()=>{
stopSpeak();
ST.resumed=false;
ST.ing=false;
if(ST.i>0)ST.i--;
render();
});

const last=ST.i===n-1;
const nx=add(nav,"button",last?L("done"):L("next"),"ck-btn");
nx.type="button";
nx.addEventListener("click",()=>{
stopSpeak();
if(last){clearProg();clearChecked();ST.checked={};requestClose();return;}
ST.resumed=false;
ST.ing=false;
ST.i++;
render();
});
}

function hide(){
const o=$("cookingOverlay");
if(o){o.classList.add("hidden");o.innerHTML="";}
document.body.style.overflow="";
stopSpeak();
ST.note="";
ST.resumed=false;
ST.r=null;
ST.list=false;
ST.checked={};
unlock();
}

function requestClose(){
if(history.state&&history.state.cooking)history.back();
else hide();
}

window.cookingStartLabel=()=>L("start");
window.cookingIsOpen=()=>!!ST.r;
window.closeCookingMode=hide;

window.openCookingMode=function(r,startAt){
if(!r||!r.steps||!r.steps.length)return;

if(ST.r&&ST.r.id===r.id){
stopSpeak();
ST.resumed=false;
ST.ing=false;
ST.list=false;
if(typeof startAt==="number")ST.i=startAt;
render();
return;
}

ST.r=r;
ST.ing=false;
ST.list=false;
ST.note="";
ST.speaking=false;
ST.checked=loadChecked();
if(typeof startAt==="number"){ST.i=startAt;ST.resumed=false;}
else{
const saved=loadProg();
if(saved>0&&saved<r.steps.length){ST.i=saved;ST.resumed=true;}
else{ST.i=0;ST.resumed=false;}
}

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
