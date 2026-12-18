const $ = (id) => document.getElementById(id);
const SAVE_KEY = "zombiePetClicker_v1";
const defaults = {
  coins: 0, xp: 0, level: 1, clicks: 0, clickPower: 1, autoPerSecond: 0,
  hunger: 100, mood: 100, energy: 100, totalFed: 0, nickname: "Хозяин",
  roomCode: "", upgrades: { power: 0, auto: 0, xp: 0 }, claimed: [],
  skin: "Классика", lastSeen: Date.now()
};
let state = load();
function load(){
  try { return {...defaults, ...JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")}; }
  catch { return {...defaults}; }
}
function save(){ state.lastSeen = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
function fmt(n){ return Math.floor(n).toLocaleString("ru-RU"); }
function toast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),1700); }
function stage(){
  if(state.level>=81) return ["Старый босс","🧟‍♂️"];
  if(state.level>=61) return ["Расцвет","🧟"];
  if(state.level>=41) return ["Взрослый зомби","🧟"];
  if(state.level>=26) return ["Юный зомби","🧟"];
  if(state.level>=11) return ["Подросток","🧟"];
  return ["Малыш-зомби","🧟"];
}
function xpNeed(){ return 100 + (state.level-1)*35; }
function render(){
  $("coins").textContent=fmt(state.coins);
  $("playerName").textContent=state.nickname || "Хозяин";
  $("playerLevel").textContent="Уровень "+state.level;
  $("petStage").textContent=stage()[0];
  $("petMood").textContent=state.hunger<25?"Очень хочет перекусить":state.mood<25?"Нуждается во внимании": "Смотрит на тебя с подозрением";
  $("hunger").textContent=Math.round(state.hunger)+"%";
  $("mood").textContent=Math.round(state.mood)+"%";
  $("energy").textContent=Math.round(state.energy)+"%";
  $("xpLabel").textContent=fmt(state.xp)+" / "+fmt(xpNeed());
  $("xpBar").style.width=Math.min(100,state.xp/xpNeed()*100)+"%";
  $("clickValue").textContent="+"+state.clickPower+" монет";
  renderUpgrades(); renderTasks(); renderCollection();
}
function clickPet(){
  const gain=state.clickPower;
  state.coins+=gain; state.clicks++; state.xp+=1+state.upgrades.xp;
  state.energy=Math.max(0,state.energy-.08);
  const pet=$("petArt"); pet.classList.remove("tap"); void pet.offsetWidth; pet.classList.add("tap");
  $("floatText").textContent="+"+gain+" 🪙"; $("floatText").classList.remove("show"); void $("floatText").offsetWidth; $("floatText").classList.add("show");
  levelCheck(); save(); render();
}
function levelCheck(){
  while(state.xp>=xpNeed()){state.xp-=xpNeed();state.level++;toast("Новый уровень! Уровень "+state.level);}
}
const upgrades=[
 {key:"power",icon:"👆",name:"Сила клика",desc:"Больше монет за каждое нажатие",base:50,step:1},
 {key:"auto",icon:"⚙️",name:"Автокликер",desc:"Приносит монеты каждую секунду",base:250,step:1},
 {key:"xp",icon:"🧠",name:"Опытный сотрудник",desc:"Больше опыта за каждый клик",base:400,step:1}
];
function cost(item){return Math.floor(item.base*Math.pow(1.65,state.upgrades[item.key]||0));}
function buyUpgrade(key){
 const item=upgrades.find(x=>x.key===key), price=cost(item);
 if(state.coins<price){toast("Не хватает монет!");return;}
 state.coins-=price; state.upgrades[key]++;
 if(key==="power")state.clickPower++;
 if(key==="auto")state.autoPerSecond++;
 toast("Улучшение куплено!");save();render();
}
function renderUpgrades(){
 $("upgradeList").innerHTML=upgrades.map(u=>`<div class="upgrade"><div class="item-icon">${u.icon}</div><div class="item-info"><b>${u.name} · ур. ${state.upgrades[u.key]}</b><small>${u.desc}</small></div><button class="buy" data-buy="${u.key}">🪙 ${fmt(cost(u))}</button></div>`).join("");
 document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buyUpgrade(b.dataset.buy));
}
const tasks=[
 {id:"click100",icon:"👆",name:"Сделай 100 кликов",desc:"Нажми на питомца 100 раз",goal:100,reward:150,progress:()=>state.clicks},
 {id:"feed3",icon:"🍖",name:"Забота о сотруднике",desc:"Покорми питомца 3 раза",goal:3,reward:200,progress:()=>state.totalFed},
 {id:"level5",icon:"⭐",name:"Повышение",desc:"Достигни 5 уровня",goal:5,reward:300,progress:()=>state.level}
];
function renderTasks(){
 $("taskList").innerHTML=tasks.map(t=>{let p=Math.min(t.goal,t.progress()),done=state.claimed.includes(t.id),ready=p>=t.goal&&!done;return `<div class="task"><div class="item-icon">${t.icon}</div><div class="item-info"><b>${t.name}</b><small>${t.desc} · ${p}/${t.goal}</small><div class="progress" style="margin-top:7px"><i style="width:${p/t.goal*100}%"></i></div></div><button class="buy" data-task="${t.id}" ${done?"disabled":""}>${done?"✓":ready?"Забрать":"+"+t.reward+" 🪙"}</button></div>`}).join("");
 document.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>claimTask(b.dataset.task));
}
function claimTask(id){const t=tasks.find(x=>x.id===id);if(!t||state.claimed.includes(id)||t.progress()<t.goal)return;state.claimed.push(id);state.coins+=t.reward;toast("Награда получена!");save();render();}
const stages=[["Яйцо",1],["Малыш",2],["Подросток",11],["Юный",26],["Взрослый",41],["Расцвет",61],["Старость",81]];
const skins=["Классика","Агент","Учёный","Геймер","Зима","Босс"];
function renderCollection(){
 $("stageGrid").innerHTML=stages.map(([n,l])=>`<div class="stage ${state.level<l?"locked":""}"><span class="mini">${state.level>=l?"🧟":"🔒"}</span><b>${n}</b><small>ур. ${l}</small></div>`).join("");
 $("skinGrid").innerHTML=skins.map((s,i)=>`<button class="skin" data-skin="${s}"><span class="mini">${["🧟","🕶️","🥼","🎧","🧣","🎩"][i]}</span>${s}${state.skin===s?" ✓":""}</button>`).join("");
 document.querySelectorAll("[data-skin]").forEach(b=>b.onclick=()=>{state.skin=b.dataset.skin;toast("Образ: "+state.skin);save();renderCollection();});
}
function feed(){if(state.coins<250){toast("Нужно 250 монет");return;}state.coins-=250;state.hunger=Math.min(100,state.hunger+35);state.mood=Math.min(100,state.mood+5);state.totalFed++;save();render();toast("Ням! Питомец доволен.");}
function play(){if(state.energy<10){toast("Питомец устал. Дай ему отдохнуть.");return;}state.energy=Math.max(0,state.energy-10);state.mood=Math.min(100,state.mood+22);state.xp+=5;levelCheck();save();render();toast("Вы отлично провели время!");}
function navigate(page){
 document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===page));
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
}
document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>navigate(b.dataset.page));
$("petTap").addEventListener("click",clickPet);$("clickButton").onclick=clickPet;$("feedButton").onclick=feed;$("playButton").onclick=play;
$("saveRoom").onclick=()=>{state.nickname=$("nickname").value.trim()||"Хозяин";state.roomCode=$("roomCode").value.trim().toUpperCase();save();render();toast("Настройки сохранены на этом устройстве");};
$("nickname").value=state.nickname;$("roomCode").value=state.roomCode;
// Telegram WebApp integration: expand app and use Telegram's native haptics when available.
if(window.Telegram?.WebApp){const tg=window.Telegram.WebApp;tg.ready();tg.expand();try{tg.setHeaderColor("#10140f");tg.setBackgroundColor("#0d100e");}catch{}}
const offlineSeconds=Math.min(8*60*60,Math.max(0,(Date.now()-state.lastSeen)/1000));
if(offlineSeconds>10&&state.autoPerSecond>0){const bonus=Math.floor(offlineSeconds*state.autoPerSecond);state.coins+=bonus;toast("Пока тебя не было: +"+fmt(bonus)+" монет");}
let lastTick=Date.now();
setInterval(()=>{const now=Date.now(),seconds=(now-lastTick)/1000;lastTick=now;if(state.autoPerSecond>0)state.coins+=state.autoPerSecond*seconds;state.hunger=Math.max(0,state.hunger-seconds*.018);state.mood=Math.max(0,state.mood-seconds*.006);state.energy=Math.min(100,state.energy+seconds*.025);save();render();},1000);
render();