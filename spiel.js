'use strict';
const prison=13, catcher=14;
const $=id=>document.getElementById(id),cv=$('map'),c=cv.getContext('2d'),
types=[['Nagelschleuder',40,'#ffc266','Schnelle Einzeltreffer',2.45,.43,10],['Giftwerfer',55,'#a5f568','Bremst Gruppen · +3 Giftschaden in 1,5 s',2.2,1.3,9],['Tesla-Spule',75,'#70dcff','Blitz trifft bis zu 3 Ziele',2.75,1,18],

['Schrottplatz',55,'#ffb666','+8 Schrott alle 5 s · 2×2'],
['Beinhaus',40,'#ffdfab','+3 Knochen alle 5 s'],
['Generator',45,'#78dcff','+4 feste Energiekapazität'],
['Grabwache',0,'#c4ff79','Blockiert zwei Gegner',.8,.65,13],
['Harpune',85,'#ffb666','Durchschlägt Schilde',3.3,1,56],
['Seuchenmörser',100,'#abfb74','Großer Wirkungsbereich',3.6,1.8,43],
['Kettenblitz',110,'#78dcff','Springt auf sechs Ziele',3,1,29],
['Hetzer',0,'#ffb95e','Schneller Nahkämpfer',.75,.38,10],
['Gruftkoloss',0,'#70d6ff','Blockiert vier · trifft drei',.95,1.3,25],
['Knochenschütze',0,'#ff98da','Fernkampf aus zweiter Reihe',3,.85,22],
['Gefängnis',75,'#ff98da','Sammelt Hirne aus Gefangenen'],
['Fangturm',85,'#65e6df','Benötigt freie Zellen',2.6]],
troops={
6:{cost:8,hp:145,speed:1.55,block:2},
10:{cost:5,hp:68,speed:3.1,block:1},
11:{cost:16,hp:345,speed:.95,block:4},
12:{cost:11,hp:80,speed:1.65,block:1}
},
route=[],tiles=[],walls=new Set(),key=(x,y)=>x+','+y,
missions=[
['Friedhof','Amtlich unbewohnt','Der Baukonzern will räumen. Baue Türme an den Kurven und einen Schrottplatz.',[3,-3,3,0,-3,0,-3,3],0,'#34605b'],
['Klinik','Visite um Mitternacht','Sanitäter heilen ihre Nachbarn. Fang sie früh ab.',[-2,-3,-2,2,1,2,1,-2,4,-2,4,3],1,'#365969'],
['Umspannwerk','Unter Strom','Sprinter legen kurze Spurts ein. Nutze Gift und Grabwachen.',[-4,-3,-4,3,-1,3,-1,-2,3,-2,3,3],2,'#445379'],
['Industriehafen','Schwere Fracht','Schildträger schlucken Nägel. Harpunen knacken die Panzerung.',[4,-3,4,-1,-4,-1,-4,2,2,2,2,3],3,'#635458'],
['Altstadt','Nachtruhe','Sanitäter und Schilde marschieren gemeinsam.',[-1,-3,-1,-1,-4,-1,-4,3,0,3,0,0,3,0,3,3],4,'#524870'],
['Rathaus','Letzte Sitzung','Der Bürgermeister hat Verstärkung bestellt. Überstehe 20 Wellen.',[4,-3,4,0,1,0,1,-1,-3,-1,-3,3],5,'#734855'],
['Chemiewerk','Dicke Luft','Gelbe Schutzanzüge widerstehen Gift und Verlangsamung.',[2,-3,2,-1,-4,-1,-4,2,1,2,1,0,4,0,4,3],6,'#426746'],
['Bahnhof','Letzter Anschluss','Rollerfahrer beschleunigen auf der zweiten Streckenhälfte.',[-3,-3,-3,2,0,2,0,-3,4,-3,4,3],7,'#51577a'],
['Kaserne','Im Gleichschritt','Offiziere mit roten Fahnen machen ihre Nachbarn schneller.',[4,-3,4,-1,-2,-1,-2,1,2,1,2,3],8,'#616744'],
['Steinbruch','Schwertransport','Orange Bulldozer kosten drei Gruftpunkte. Setz Harpunen ein.',[-4,-3,-4,1,-1,1,-1,-3,3,-3,3,1,1,1,1,3],9,'#80604d'],
['Sendeturm','Funkstille','Störsender mit lila Antennen bremsen Türme im Umkreis von zwei Feldern.',[1,-3,1,1,-3,1,-3,3,3,3,3,-2,5,-2],10,'#4e4876'],
['Stadtgrenze','Dienstfahrt ins Jenseits','Alle Spezialisten und der Bürgermeister im gepanzerten Dienstwagen.',[4,-3,4,-1,-4,-1,-4,3,0,3,0,1,4,1,4,3],11,'#783f52']

],labs=['Schrottplatz','Giftlabor','Tesla-Labor'],
saveKey='letzteRuhe.2';
function freshSave(){return {brains:0,research:labs.map((_,i)=>Array(i===1?6:7).fill(0)),custody:Array(6).fill(0),won:[],mission:0}}
let data=freshSave(),mission=0,tab=0,branch=0,bones,workers,earned,total,production,storageError=false;
$('wipe').onclick=()=>{
 if(!confirm('Gesamten Spielstand zurücksetzen? Alle Hirne, Forschungen, Missionssiege und das laufende Gefecht gehen unwiderruflich verloren.'))return;
 settings.close();data=freshSave();storageError=false;save();
 angle=aim=.51;hover=drag=null;clock=0;
 reset();city(0);
 $('nodes').scrollTop=0;
 $('warning').textContent=storageError?'Nur für diese Sitzung zurückgesetzt. Speichern fehlgeschlagen.':'Spielstand zurückgesetzt. Du beginnst wieder auf dem Friedhof.';
};
try{data=JSON.parse(localStorage.getItem(saveKey))||data}catch{storageError=true}
// Die bisherigen sechs Freischaltungen eines Gebäudes behalten ihre volle Wirkung.
if(!data.research)data.research=labs.map((_,i)=>Array.from({length:6},(_,j)=>j<(data.rank?.[i]||0)?(j===1?1:3):0));
data.research[0][6]??=0;
data.research[2][6]??=0;
data.custody??=Array(6).fill(0);
delete data.recycling;
delete data.rank;
delete data.progress;
delete data.level;
function save(){try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{storageError=true}}
for(let y=-RY;y<=RY;y++)for(let x=-RX;x<=RX;x++)tiles.push([x,y]);
let guns,mobs,fx,money,hp,wave,count,spawn,wait,paused,speed,done,pick,angle=.51,aim=.51,hover,drag,W,H,S,A,B,clock=0,notice='',expiry=0;
function select(i){pick=i;[...$('cards').children].forEach((el,j)=>el.classList.toggle('on',i===Number(el.dataset.id)));$('sell').style.color=i<0?'#ffc266':''}

const prices=[[85,195,385],[240,390,620],[120,280,530],[95,220,440],[165,330,590],[260,520,850],[180,420,820]];
const skillImages=[
 ["doppelschuss","harpune","meisterwerk-schrott","fliessband","schnellbau","sperrfeuer","serienbau"],
 ["zaeher-schleim","seuchenmoerser","meisterwerk-gift","knochenmuehle","grabritter","nekrose"],
 ["ueberspannung","kettenblitz","meisterwerk-tesla","dynamo","fernleitung","ueberladung","bau/grabwache"],
 ["seilwinde","zellenblock","fangtrupp","hirnernte","weitwurf","langzeitstudie"]
];
function skillArt(branch,index){
 return '<img class="skillArt" src="icons/'+skillImages[branch][index]+'.png" alt="">'
}
const masteryBonus=[[0,12,25,40],[0,8,16,25],[0,12,25,40]];
function masterySkill(i){
 return ['Meisterwerk','Schaden beider Türme',masteryBonus[i].slice(1).map(n=>'+'+n+' %')]
}
const skills=[
 [['Doppelschuss','Nägel treffen ein zweites Ziel', ['jeder 3. Schuss','jeder 2. Schuss','jeder Schuss']],
  ['Harpune','Harpunenturm',['freischalten','+0,3 Reichweite','+0,6 Reichweite']],
  masterySkill(0),
  ['Fließband','Schrott je 5 s',['9','10','12']],
  ['Schnellbau','Bauzeit vor Ort',['8 s','6,5 s','5 s']],
  ['Sperrfeuer','Nachladezeit beider Türme',['−8 %','−16 %','−25 %']],
  ['Serienbau','Schrott für Turmaufwertungen',['−10 %','−20 %','−30 %']]],
 [['Zäher Schleim','Giftbremse',['2 s','2,5 s','3 s']],
  ['Seuchenmörser','Mörser',['freischalten','+0,2 Explosionsradius','+0,4 Explosionsradius']],
  masterySkill(1),
  ['Knochenmühle','Knochen je 5 s',['3,2','4','4,8']],
  ['Grabritter','Schaden der Grabwache',['+30 %','+65 %','+100 %']],
  ['Nekrose','Mörser bremst für',['0,7 s','1,4 s','2 s']]],
 [['Überspannung','Tesla-Spule',['4 Ziele','5 Ziele','6 Ziele']],
  ['Kettenblitz','Kettenblitzturm',['freischalten','7 Ziele','8 Ziele']],
  masterySkill(2),
  ['Dynamo','Kapazität je Generator',['5','6','7']],
  ['Fernleitung','Reichweite beider Türme',['+0,2','+0,4','+0,6']],
  ['Überladung','Blitzschaden gegen Fahrzeuge',['+15 %','+30 %','+50 %']],
  ['Kommandofunk','Truppenlimit',['10','12','14']]]
];
function rank(i,j){return data.research[i][j]}
function lockedBy(i,j){
 const parent=[null,0,0,null,3,1,null][j];
 return parent!==null&&!rank(i,parent)?skills[i][parent][0]:null
}
function output(i){return i===3?[8,9,10,12][rank(0,3)]:(3+rank(1,3))*4/5}
function reach(i){
 if(i===catcher)return custody(4);
 let bonus=i===7?Math.max(0,rank(0,1)-1)*.3:(i===2||i===9)?rank(2,4)*.2:0;
 return +((types[i]?.[4]||0)+bonus).toFixed(2)
}
function generatorOutput(){return 4+rank(2,3)}
function energyCapacity(){
 return 5+guns.filter(g=>g.i===5&&!g.work).length*generatorOutput()
}
function freeEnergy(){
 return energyCapacity()-guns.reduce((used,g)=>used+power(g.i),0)
}
const placedByType=types.map(()=>0);
const towerStats=types.map(()=>({damage:0,kills:0,captures:0}));
const breaches=new Map();
let selectedTower=null;
const upgradePrices=[25,55,100];
function tower(i){return i===catcher||i>=0&&i<=2||i>=7&&i<=9}
function surcharge(i){
 const base=types[i][1];
 const same=base*placedByType[i];
 if(!tower(i))return same;
 // Andere Turmtypen addieren je 10 % des Grundpreises. Erst die Summe runden.
 const others=placedByType.reduce((sum,n,j)=>j!==i&&tower(j)?sum+n:sum,0);
 return same+Math.round(base*others/10)
}
function price(i){return types[i][1]+surcharge(i)}
const buildResources={Schrott:'cash',Knochen:'bone',Energie:'power','⚡':'power',Hirn:'brains',Hirne:'brains'};
function buildLabel(el,label){
 if(el.dataset.label===label)return;
 el.dataset.label=label;
 const parts=label.replace('⚡ Energie','Energie').replace('feste Energiekapazität','Energie Kapazität')
  .split(/(\bSchrott\b|\bKnochen\b|\bEnergie\b|\bHirne?\b|⚡)/);
 el.replaceChildren(...parts.map((part,i)=>{
  if(i%2===0)return part;
  const icon=$(buildResources[part]).parentElement.querySelector('.resource').cloneNode(true);
  icon.classList.add('buildResource');
  return icon
 }))
}
function costLabel(i){
 const count=guns.filter(g=>g.i===i).length;
 return '×'+count+' · '+(troops[i]?troops[i].cost+' Knochen':price(i)+' Schrott'+(power(i)?' + '+power(i)+' ⚡':''))
}
function towerRange(g){return reach(g.i)+(g.tier||0)*.2}
function spacingBonus(g){
 if(!tower(g.i)||g.i===catcher)return 0;
 let bonus=20;
 for(const other of guns){
  if(g===other||!tower(other.i)||other.i===catcher)continue;
  if(Math.abs(g.x-other.x)<=1&&Math.abs(g.y-other.y)<=1){
   bonus-=10;
   if(!bonus)break
  }
 }
 return bonus
}
function damage(g,tier=g.tier||0){
 const lab=g.i>=7?g.i-7:g.i;
 return Math.round(types[g.i][6]*(1+.3*tier)*(g.unit?1:1+masteryBonus[lab][rank(lab,2)]/100)*(1+spacingBonus(g)/100))
}
function xpLimit(g){
 return (g.i===catcher?[2,4,6]:[12,24,40])[g.tier]
}
function awardXP(g){
 const limit=xpLimit(g);
 if(tower(g.i)&&limit)g.xp=Math.min(limit,g.xp+1)
}
function upgradeCost(g){
 return Math.round(upgradePrices[g.tier]*(100-10*rank(0,6))/100)||0
}
function canUpgrade(g){
 return tower(g.i)&&!g.work&&!!xpLimit(g)&&g.xp>=xpLimit(g)&&money>=upgradeCost(g)
}
function targetCount(g,tier=g.tier){
 switch(g.i){
  case 0:return 1+tier;
  case 2:return 3+rank(2,0)+tier;
  case 7:return 1+tier;
  case 9:return 5+rank(2,1)+tier;
  case 11:return 3;
  default:return 1
 }
}
function slowPercent(tier){return 52+8*tier}
function blastRadius(tier){return 1.6+.2*rank(1,1)+.3*tier}
function catchLimit(tier){return custody(2)+tier}
function catchStatus(g){
 const remaining=Math.max(0,catchLimit(g.tier)-(g.round===wave?g.caught:0));
 const warning=jailWithSpace()?'':needsPrison(catcher)?'Kein Gefängnis':'Gefängnis voll';
 const seconds=Math.max(0,custody(0)-g.charge);
 return {remaining,warning,seconds,progress:1-seconds/custody(0)}
}
function special(g,tier){
 switch(g.i){
  case 0:return targetCount(g,tier)+' Nägel pro Salve auf verschiedene Ziele';
  case 1:return slowPercent(tier)+' % Verlangsamung · 3 Giftschaden in 1,5 s';
  case 2:case 9:return 'Blitzkette bis '+targetCount(g,tier)+' Ziele';
  case 7:return targetCount(g,tier)+' Harpunen pro Salve auf verschiedene Ziele';
  case 8:return 'Explosionsradius '+blastRadius(tier).toLocaleString('de')+' Felder';
  case catcher:return 'Bis zu '+(1+tier)+' Personen pro Netz, '+catchLimit(tier)+' pro Welle'
 }
}
function upgradePanel(g){
 selectedTower=g;
 const cost=upgradeCost(g),limit=xpLimit(g);
 const fmt=n=>n.toLocaleString('de',{maximumFractionDigits:2});
 $('towerTitle').textContent=types[g.i][0]+' · Stufe '+(g.tier+1)+'/4';
 const stat=(name,val,after)=>name+' '+fmt(val)+(cost?' → '+fmt(after):'');
 $('upgradeStats').textContent=(g.i===catcher?'':stat('Schaden',damage(g),damage(g,g.tier+1))+' (Abstand +'+spacingBonus(g)+' %) · ')+stat('Reichweite',towerRange(g),towerRange(g)+.2);
 $('towerSpecial').textContent=special(g,g.tier)+(cost?'\nNächste Stufe: '+special(g,g.tier+1):'');
 $('towerXP').style.display=limit?'block':'none';
 $('towerXP').max=limit||1;
 $('towerXP').value=limit?g.xp:1;
 $('xpLabel').textContent=limit?g.xp+' / '+limit+' EP · +1 je '+(g.i===catcher?'gefangener Person':'Abschuss'):'Maximale Stufe erreicht';
 if(g.i===catcher){
  const {remaining,warning,seconds}=catchStatus(g);
  $('towerHint').textContent=[warning,remaining+' Fänge übrig',seconds?Math.ceil(seconds)+' s Ladezeit':'Geladen'].filter(Boolean).join(' · ')
 }else $('towerHint').textContent='Nach der Aufwertung beginnt der EP-Balken bei null.';
 const scrapIcon=()=>$('cash').parentElement.querySelector('.resource').cloneNode(true);
 $('wallet').replaceChildren(scrapIcon(),' '+money+' verfügbar');
 $('improve').disabled=!canUpgrade(g);
 const improve=$('improve');
 if(cost){
  improve.replaceChildren('Aufwerten für ',scrapIcon(),' '+cost);
  if(g.xp<limit)improve.append(' · '+(limit-g.xp)+' EP fehlen');
  else if(money<cost)improve.append(' · ',scrapIcon(),' '+(cost-money)+' fehlen')
 }else improve.textContent='Maximalstufe';
 if(!$('upgrade').open)$('upgrade').showModal()
}
$('back').onclick=$('upgradeClose').onclick=()=>$('upgrade').close();
$('upgrade').addEventListener('click',e=>{
 const dialog=e.currentTarget;
 if(e.target!==dialog)return;
 const {left,right,top,bottom}=dialog.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dialog.close()
});
$('improve').onclick=()=>{
 const g=selectedTower;
 if(!$('upgrade').open||done||!guns.includes(g)||!canUpgrade(g))return;
 const cost=upgradeCost(g);
 money-=cost;g.tier++;g.xp=0;ui();$('upgrade').close()
};
function needsPrison(i){
 return i===catcher&&!guns.some(g=>g.i===prison&&!g.work)
}
function missing(i){
if(i<0)return '';
if(troops[i]&&reservedTroops()>=troopLimit())return 'Truppenlimit erreicht ('+troopLimit()+').';
if(needsPrison(i))return 'Erst ein Gefängnis fertigstellen.';
let deficits=[[price(i)-money,'Schrott'],[power(i)-freeEnergy(),'Energie'],[(troops[i]?.cost||0)-bones,'Knochen']].filter(([n])=>n>0);
return deficits.length?'Es fehlen '+deficits.map(([n,t])=>n+' '+t).join(' und '):''}
function brainIcon(){
 return document.querySelector('#brains').parentElement.querySelector('.resource').outerHTML
}
// Fangturm und Gefängnis teilen sich zwei Forschungszweige.
const custodySkills=[
 ['Seilwinde','Ladezeit',[30,25,20,15],' s'],
 ['Zellenblock','Plätze',[3,5,7,10],''],
 ['Fangtrupp','Fänge pro Welle',[1,2,3,4],''],
 ['Hirnernte','Zeit je Hirn und Person',[15,12,10,8],' s'],
 ['Weitwurf','Reichweite',[2.6,3,3.4,3.8],' Felder'],
 ['Langzeitstudie','Hirne je Person',[4,5,6,8],'']
];
function custody(j){return custodySkills[j][2][data.custody[j]]}
function custodyCost(j){return prices[[0,0,2,2,4,4][j]][data.custody[j]]}
function custodyLocked(j){return j>=2&&!data.custody[j-2]}
function buyCustody(j){
 const cost=custodyCost(j);
 if(!cost||custodyLocked(j)||data.brains<cost)return;
 data.brains-=cost;data.custody[j]++;save();
 const scroll=$('nodes').scrollTop;
 city(3);$('nodes').scrollTop=scroll
}
function custodyTree(){
 $('intro').textContent='Fangturm & Gefängnis · Jeder Fang braucht eine freie Zelle. Nach der letzten Auszahlung wird sie wieder frei.';
 $('warning').textContent=storageError?'Speichern nicht verfügbar.':'Bosse und Bulldozer sind immun. Beim Verkauf des Gefängnisses gehen die Gefangenen verloren.';
 $('nodes').innerHTML=[0,1].map(side=>{
 const art=side
 ? '<path fill="#363951" d="M22 18h76v37H22z"/><path d="M16 17h88M15 55h90M26 10h68M35 21v30m12-30v30m13-30v30m13-30v30m12-30v30"/><circle fill="#ffb57d" cx="54" cy="33" r="5"/><path d="M50 46q4-12 8 0"/>'
 : '<path fill="#294959" d="M33 53l6-31h23l6 31z"/><path d="M26 54h50M30 22h39M40 31l20 16m0-16L40 47M48 20L79 8"/><path d="M77 8q28-3 27 26Q79 43 77 8zm5 12 16-6M86 29l16-6M87 10l10 24"/>';
 return '<section style="--c:'+types[side?prison:catcher][2]+'"><h3><svg viewBox="0 0 120 62" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">'+art+'</svg>'+types[side?prison:catcher][0]+'</h3>'+
 [side,side+2,side+4].map(j=>{
  const [name,desc,values,unit]=custodySkills[j],r=data.custody[j],cost=custodyCost(j);
  const state=researchState(3,j);
  const label=!cost?'✓ Ausgebaut':state==='locked'?'🔒 '+custodySkills[j-2][0]+' Stufe 1':brainIcon()+' '+cost+(state==='short'?' · '+(cost-data.brains)+' fehlen':' · ✓ Bezahlbar');
  return '<button class="'+state+'" '+(state==='ready'?'':'disabled')+' onclick="buyCustody('+j+')">'+skillArt(3,j)+name+' · '+r+'/3<small>'+desc+' · '+custody(j).toLocaleString('de')+(cost?' → '+values[r+1].toLocaleString('de'):'')+unit+'</small><b>'+label+'</b></button>'
 }).join('')+'</section>'
 }).join('')
}
function jailWithSpace(){
 return guns.find(g=>g.i===prison&&!g.work&&g.inmates.length<custody(1))
}
function runPrison(g,dt){
 let payout=0;
 for(const person of g.inmates){
  if(person.travel>0){person.travel=Math.max(0,person.travel-dt);continue}
  person.time+=dt;
  if(person.time+1e-9>=custody(3)){person.time=0;person.produced++;payout++}
 }
 if(!payout)return;
 g.inmates=g.inmates.filter(p=>p.produced<custody(5));
 earned+=payout;data.brains+=payout;save()
}
function runCatcher(g,dt){
 if(g.round!==wave){g.round=wave;g.caught=0}
 g.charge=Math.min(custody(0),g.charge+dt);
 if(g.charge<custody(0)-1e-9)return;
 for(let n=0;n<=g.tier&&g.caught<catchLimit(g.tier);n++){
  const jail=jailWithSpace();
  if(!jail)return;
  const target=mobs.find(m=>m.life>0&&!m.boss&&!m.truck&&dist(m,g)<=towerRange(g));
  if(!target)return;
  if(n===0)playTowerShot(catcher);
  mobs.splice(mobs.indexOf(target),1);
  g.charge=0;g.caught++;towerStats[catcher].captures++;awardXP(g);
  jail.inmates.push({x:target.x,y:target.y,travel:1,time:0,produced:0});
  fx.push({a:g,b:target,kind:'net',t:.5})
 }
}
function researchState(i,j){
 const cost=i===3?custodyCost(j):prices[j][rank(i,j)];
 if(!cost)return 'owned';
 if(i===3?custodyLocked(j):lockedBy(i,j))return 'locked';
 return data.brains>=cost?'ready':'short'
}
let lastResearchBalance;
function updateResearchBadges(){
 lastResearchBalance=data.brains;
 let totalReady=0;
 function mark(button,n){
  if(n)button.dataset.ready=n;
  else delete button.dataset.ready;
  button.title=n?n+' × Forschung bezahlbar':'Keine Forschung bezahlbar'
 }
 for(const [i,button] of [...$('houses').children].entries()){
  const list=i===3?custodySkills:skills[i];
  const ready=list.filter((_,j)=>researchState(i,j)==='ready').length;
  mark(button,ready);totalReady+=ready
 }
 mark($('town'),totalReady);mark($('research'),totalReady)
}
// Dieselben Bildobjekte beim Wechsel zwischen Forschung und Kampagne wiederverwenden.
const missionPreviews=[];
async function preloadMissionPreviews(){
 let loaded=0;
 await Promise.all(missions.map(async ([name],i)=>{
  const path='Missionskonzepte/'+String(i+1).padStart(2,'0')+'-'+name;
  const img=missionPreviews[i]=new Image();
  img.alt='';
  const ready=new Promise(resolve=>{
   const timer=setTimeout(resolve,15000);
   const finish=()=>{clearTimeout(timer);resolve()};
   img.onload=async()=>{
    try{await img.decode()}catch{} // Bereits geladene Bilder bleiben auch ohne decode() nutzbar.
    finish()
   };
   img.onerror=()=>{
    if(img.src.endsWith('.webp'))img.src=path+'.png';
    else finish()
   };
   img.src=path+'.webp'
  });
  await ready;
  if(img.naturalWidth)countLoadedAsset(img.src);
  loadProgress(45+Math.floor(5*++loaded/missions.length),'Missionsbilder vorbereiten …')
 }))
}
function city(i=branch){
(i<0?document.querySelector('#panel .row'):$('sky')).append($('cityGear'));
$('city').classList.toggle('campaign',i<0);
branch=i;if(!$('city').open)$('city').showModal();
$('houses').innerHTML=[...labs,'Gefängnis'].map((name,j)=>{
 const ranks=j===3?data.custody:data.research[j];
 const color=j===3?types[catcher][2]:types[j][2];
 return '<button style="--c:'+color+'" class="'+(j===i?'active':'')+'" onclick="city('+j+')"><span>'+name+' <b>'+ranks.reduce((a,b)=>a+b,0)+'/'+(3*ranks.length)+'</b></span></button>'
}).join('');
updateResearchBadges();
$('bank').innerHTML=brainIcon()+' '+data.brains;
$('resume').textContent=done?(hp?(nextStage()!==null?'Nächste Mission starten':'Kampagne abgeschlossen'):'Mission wiederholen'):wave||guns.length?'Zurück zum Gefecht':'Zum Gefecht';
$('warning').textContent=storageError?'Lokales Speichern nicht verfügbar.':'Hirne gibt es für den ersten Sieg jeder Mission, für Bosse (+10) und im Gefängnis. Die Stadt pausiert das Gefecht.';
$('research').className=i>=0?'active':'';
$('levels').className=i<0?'active':'';
let nodes=$('nodes');nodes.scrollTop=0;
nodes.classList.toggle('custody',i===3);
if(i===3)return custodyTree();
if(i<0){
$('intro').textContent='Kampagne · '+data.won.length+' / 12 gewonnen · Jeder Sieg öffnet die nächste Mission.';
nodes.innerHTML=missions.map(([n,t,d],j)=>{
const won=data.won.includes(j),locked=!unlocked(j);
const state=locked?'🔒 Gesperrt':j===mission&&!done&&(guns.length||wave)?'Fortsetzen':won?'✓ Erneut spielen':'Starten';
const number=String(j+1).padStart(2,'0');
return '<button class="missionCard '+(!locked&&!won?'available':'')+'" '+(locked?'disabled':'onclick="launch('+j+')"')+'><span>'+state+'</span><em>'+number+' · '+n+'</em><small>'+t+' · '+gateText(j)+' · '+WAVE_COUNT+' Wellen'+(won?'':' · +'+firstWinBrains[j]+' Hirne')+'</small></button>'}).join('');
nodes.querySelectorAll('.missionCard').forEach((card,j)=>card.prepend(missionPreviews[j]));
if(!done)nodes.querySelector('.available')?.scrollIntoView({block:'nearest'});return}
$('intro').textContent=labs[i]+' · Wähle ein Gebäude im Stadtbild. Forschung wirkt sofort und bleibt dauerhaft.';
const order=i===0?[0,3,6,1,2,4,5]:skills[i].map((_,j)=>j);
nodes.innerHTML=order.map(j=>{
 const [n,d,values]=skills[i][j];
 const r=rank(i,j),cost=prices[j][r],parent=lockedBy(i,j);
 const state=researchState(i,j);
 const label=r===3?'✓ Ausgebaut':brainIcon()+' '+cost+' · '+(parent?'Benötigt '+parent:data.brains>=cost?'✓ Bezahlbar':(cost-data.brains)+' fehlen');
 return '<button style="--c:'+types[i][2]+'" class="'+state+'" '+(state==='ready'?'':'disabled')+' onclick="buy('+i+','+j+')">'+skillArt(i,j)+n+' · '+r+'/3<small>'+d+' · '+(r===0?values[0]:r===3?values[2]:values[r-1]+' → '+values[r])+'</small><b>'+label+'</b></button>'
}).join('')}
function unlocked(j){return j>=0&&j<missions.length&&(data.won.includes(j)||j===missions.findIndex((_,i)=>!data.won.includes(i)))}
function buy(i,j){
 const cost=prices[j][rank(i,j)];
 if(!cost||lockedBy(i,j)||data.brains<cost)return;
 data.research[i][j]++;data.brains-=cost;save();cards(tab,pick);city(i)
}
function launch(j){
if(!missions[j]||!unlocked(j))return;
if(j===mission&&!done){$('city').close();if(!wave)brief();return}
if(!done&&(wave||guns.length)&&!confirm('Aktuelles Gefecht beenden? Hirne bleiben erhalten.'))return;
data.mission=j;save();reset(j);$('city').close();brief()}
$('town').onclick=()=>city(Math.max(0,branch));
$('research').onclick=()=>city(branch>=0?branch:0);
$('campaign').onclick=$('levels').onclick=()=>city(-1);
$('resume').onclick=()=>{
 if(done&&hp&&nextStage()===null){city(-1);return}
 $('city').close();
 if(done&&hp)return goNext();
 if(done){reset(mission)}
 if(!wave)brief()
};
function backToMissions(){
 $('brief').close();city(-1)
}
$('briefExit').onclick=backToMissions;
$('brief').oncancel=e=>{e.preventDefault();backToMissions()};
$('briefClose').onclick=()=>$('brief').close();
$('briefOpen').onclick=brief;
function setupFullscreen(){
 const root=document.documentElement;
 const enter=root.requestFullscreen||root.webkitRequestFullscreen;
 const leave=document.exitFullscreen||document.webkitExitFullscreen;
 const supported=enter&&leave&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true);
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const buttons=document.querySelectorAll('.fullscreen');
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 function update(){
  const on=active(),label=on?'Vollbild verlassen':supported?'Vollbild':'Vollbild-Hilfe';
  const path=on?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6';
  for(const button of buttons){
   button.hidden=!supported&&(!ios||navigator.standalone);
   button.title=label;
   button.setAttribute('aria-label',label);
   button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span>'
  }
 }
 async function toggle(){
  if(!supported)return alert('Öffne das Spiel in Safari. Wähle „Teilen“ → „Zu Home-Bildschirm hinzufügen“, aktiviere „Als Web-App öffnen“ und starte das Spiel über das neue Symbol.');
  try{
   if(active())await leave.call(document);
   else await enter.call(root)
  }catch{
   alert('Der Browser hat den Vollbildwechsel abgelehnt. Öffne das Spiel direkt in einem eigenen Tab.')
  }
  update()
 }
 for(const button of buttons)button.onclick=toggle;
 document.addEventListener('fullscreenchange',update);
 document.addEventListener('webkitfullscreenchange',update);
 update()
}
setupFullscreen();
$('city').oncancel=e=>{e.preventDefault();$('resume').click()};
$('after').onclick=()=>{$('end').close();city(-1)};

function power(i){return i===9?12:i===2?5:0}
function buildTime(){return [10,8,6.5,5][rank(0,4)]}
function description(i,d){
if(i===prison)return custody(1)+' Zellen · je Person +1 Hirn alle '+custody(3)+' s, max. '+custody(5);
if(i===catcher)return custody(2)+' pro Welle · '+custody(0)+' s Ladezeit · benötigt fertiges Gefängnis';
if(troops[i])return trainingTime[i]+' s · '+troops[i].hp+' LP · '+d;
if(i===5)return '+'+generatorOutput()+' feste Energiekapazität';
if(i===3||i===4)return d.replace(/\d+/,output(i).toLocaleString('de'));
if(i===2||i===9)return 'Blitz trifft bis zu '+(i===2?3+rank(2,0):5+rank(2,1))+' Ziele';
return d}
const buildArt=["nagelschleuder","giftwerfer","tesla-spule","schrottplatz","beinhaus","generator","grabwache","harpune","seuchenmoerser","kettenblitz","hetzer","gruftkoloss","knochenschuetze","gefaengnis","fangturm"];
function showTraining(){
 const panel=document.createElement('div');
 panel.id='barracksUI';
 panel.innerHTML='<label>Auto-Rekrutierung<select id="autoUnit" aria-label="Automatische Rekrutierung"><option value="">Aus</option>'+
  Object.keys(troops).map(i=>'<option value="'+i+'">'+types[i][0]+'</option>').join('')+
  '</select></label><div id="armyStatus"></div><div id="queueUI"></div>';
 $('cards').prepend(panel);
 const control=$('autoUnit');
 control.value=autoRecruit??'';
 control.onkeydown=e=>e.stopPropagation();
 control.onchange=()=>{
  autoRecruit=control.value===''?null:Number(control.value);
  control.blur();updateCards()
 };
 $('queueUI').onclick=e=>{
  const button=e.target.closest('button');
  if(button){cancelRecruit(Number(button.dataset.index));control.value=autoRecruit??'';updateCards()}
 }
}
function refreshTraining(){
 const queue=$('queueUI');
 if(!queue)return;
 const count=guns.filter(g=>g.unit).length;
 const active=Math.min(trainingLanes,training.length);
 const status=count+'/'+troopLimit()+' aktiv · '+active+'/'+trainingLanes+' in Ausbildung · '+(training.length-active)+' warten';
 if($('armyStatus').textContent!==status)$('armyStatus').textContent=status;
 const key=training.map(j=>j.i+(j.automatic?'a':'')).join(',');
 if(queue.dataset.order!==key){
  queue.dataset.order=key;
  queue.innerHTML=training.map(({i,automatic},n)=>'<button data-index="'+n+'" title="'+types[i][0]+' abbrechen · '+troops[i].cost+' Knochen zurück'+(automatic?' · Automatik stoppen':'')+'" aria-label="'+types[i][0]+' abbrechen"><img src="icons/bau/'+buildArt[i]+'.png" alt=""><b>×</b><small></small><i></i></button>').join('')
 }
 for(let n=0;n<training.length;n++){
  const job=training[n],btn=queue.children[n],label=btn.children[2];
  const text=n<active?Math.ceil(job.remaining)+' s':'#'+(n-active+1);
  if(label.textContent!==text)label.textContent=text;
  btn.lastElementChild.style.width=Math.floor(100*(1-job.remaining/trainingTime[job.i]))+'%'
 }
}
function chooseCard(i){
 if(!troops[i])return select(pick===i?null:i);
 select(null);
 recruit(i);
 updateCards()
}
function cards(t,id){
tab=t;let list=[[0,1,2,...[7,8,9].filter(i=>rank(i-7,1)>0),catcher],[3,4,5,prison],[6,10,11,12]][t];
[...$('tabs').children].forEach((el,j)=>{el.className=j===t?'active':'';el.onclick=()=>cards(j)});
$('cards').innerHTML=list.map(i=>{let [n,p,col,d]=types[i];return '<button class="card" data-id="'+i+'" style="--c:'+col+'" onclick="chooseCard('+i+')" ><img class="buildArt" src="icons/bau/'+buildArt[i]+'.png" alt="" draggable="false"><span>'+costLabel(i)+'</span>'+n+'<small> '+description(i,d)+'</small></button>'}).join('');
if(t===2)showTraining();
$('cards').scrollTop=0;
select(id??null);updateCards()}
let zoom=1,panX=0,panY=0;
function resetCamera(){zoom=1;panX=panY=0;angle=aim=mission>=10?0:mission===9?.105:mission===8?0:mission===7?.215:mission===6?-.13:mission===5?0:mission===4?-.045:mission===2?-.31:mission===1?-.53:mission===3?-.32:.51;hover=null}
function blockedGround(x,y){
 if(mission===11)return borderBlocked(x,y);
 if(mission===10)return radioBlocked(x,y);
 if(mission===9)return quarryBlocked(x,y);
 if(mission===8)return campBlocked(x,y);
 if(mission===7)return railBlocked(x,y);
 if(mission===6)return plantBlocked(x,y);
 if(mission===5)return hallBlocked(x,y);
 if(mission===4)return townBlocked(x,y);
 if(mission===2)return stationBlocked(x,y);
 if(mission===1)return clinicBlocked(x,y);
 if(mission===3)return !dry(x,y);
 return mission===0&&Math.abs(x)<=1&&y>=-1&&y<=0
}
const tickMs=20;
let carryMs=0;
function advanceTime(ms){
 carryMs+=ms;
 while(carryMs>=tickMs){
  carryMs-=tickMs;
  step(tickMs/1000)
 }
}
function reset(chosen){
 carryMs=0;
const next=missions.findIndex((_,j)=>!data.won.includes(j));
mission=chosen??(next<0?missions.length-1:next);data.mission=mission;resetCamera();
const hpBox=$('hp').parentElement,hq=mission===11?'Stadtfestung':mission===10?'Funkgruft':mission===9?'Schädelmine':mission===8?'Bunker':mission===7?'Geisterlok':mission===6?'Mutantentank':mission===5?'Rathaus':mission===4?'Herrenhaus':mission===2?'Generator':mission===1?'Notaufnahme':mission===3?'Geisterschiff':'Gruft';
hpBox.querySelector('label').textContent=hq;hpBox.title=hq;hpBox.querySelector('.resource').alt=hq;
path();rallySlots=rallyPositions();training=[];autoRecruit=null;boneFifths=0;prepareGround();roster=lineup();total=WAVE_COUNT;wavePlan=planWaves();
$('district').textContent=String(mission+1).padStart(2,'0')+' / '+missions[mission][0].toUpperCase();
$('title').textContent=missions[mission][1];$('story').textContent=gateText(mission)+' · '+total+' Wellen';
for(const stats of towerStats)stats.damage=stats.kills=stats.captures=0;
breaches.clear();
placedByType.fill(0);selectedTower=null;guns=[];mobs=[];fx=[];money=mission===11?480:mission>=9?380:190;hp=10;earned=wave=count=spawn=production=0;bones=12;
workers=[0,1].map(i=>({x:baseX,y:baseY,phase:i*8,clip:2,heading:0}));
assignHomes();
for(const w of workers)Object.assign(w,w.home);
wait=-1;paused=false;done=next<0&&chosen==null;$('reset').disabled=done;speed=config.speed;damageLabels.length=0;expiry=0;cards(0);$('end').close();ui()}
function say(t){notice=t;expiry=performance.now()+2400}
function covers(g,x,y){return Math.abs(g.x-x)<=.5&&Math.abs(g.y-y)<=.5}
const trainingTime={6:4,10:3,11:8,12:5};
// Fünftel sammeln, damit der 20-%-Abzug auch bei kleinen Erträgen exakt bleibt.
let training=[],autoRecruit=null,boneFifths=0;
function troopLimit(){return Math.min(rallySlots.length,8+2*rank(2,6))}
function reservedTroops(){return guns.filter(g=>g.unit).length+training.length}
function recruit(i,automatic=false){
 if(done||!troops[i])return false;
 const lack=missing(i);
 if(lack){if(!automatic)say(lack);return false}
 bones-=troops[i].cost;
 training.push({i,remaining:trainingTime[i],automatic});
 if(!automatic)expiry=0;
 return true
}
function cancelRecruit(index){
 if(done||!training[index])return;
 const [job]=training.splice(index,1);
 bones+=troops[job.i].cost;
 if(job.automatic)autoRecruit=null
}
const trainingLanes=4;
function advanceTraining(dt){
 if(autoRecruit!==null&&bones>=troops[autoRecruit].cost){
  while(training.length<trainingLanes){
   if(!recruit(autoRecruit,true))break
  }
 }
 for(let n=Math.min(trainingLanes,training.length)-1;n>=0;n--){
  const job=training[n];
  job.remaining-=dt;
  if(job.remaining>1e-8)continue;
  const {i}=training.splice(n,1)[0],unit=troops[i],homeD=routes[0].at(-1);
  guns.push({x:baseX,y:baseY,i,unit:true,life:unit.hp,max:unit.hp,homeD,node:homeD,cd:0,hit:0})
 }
}
function valid(x,y,i){
if(troops[i]||needsPrison(i))return false;
for(let dx=0;dx<=(i===3?1:0);dx++)for(let dy=0;dy<=(i===3?1:0);dy++){
let a=x+dx,b=y+dy;if(blockedGround(a,b)||Math.abs(a)>RX||Math.abs(b)>RY||walls.has(key(a,b))||guns.some(g=>!g.unit&&covers(g,a,b)))return false}
return true}
function build(x,y){
if(done||Math.abs(x)>RX||Math.abs(y)>RY)return;
let g=guns.find(t=>covers(t,x,y));
if(pick<0){if(!g)return say('Wähle ein Bauwerk oder eine Wache.');
if(g.i===5&&!g.work&&freeEnergy()<generatorOutput())return say('Generator wird benötigt. Erst einen Blitzturm verkaufen oder einen weiteren Generator fertigstellen.');
money+=Math.floor((g.paid??0)*.75);if(g.unit)bones+=Math.floor(troops[g.i].cost*.75*g.life/g.max);
workers.forEach(w=>{if(w.job===g)w.job=null});guns.splice(guns.indexOf(g),1);assignHomes();return}
if(g&&!g.work&&pick>=0&&g.i===prison)return say('Zellen: '+g.inmates.length+'/'+custody(1)+' · '+description(prison));

if(g&&tower(g.i))return g.work?say('Aufwertung nach Bauabschluss möglich.'):upgradePanel(g);
if(pick==null)return;
if(needsPrison(pick))return say(missing(pick));
if(!valid(x,y,pick))return say(pick===3?'Vier freie Felder (2×2) nötig.':'Freies Gelände neben dem Weg wählen.');
if(missing(pick))return say(missing(pick));
const paid=price(pick);
money-=paid;placedByType[pick]++;
 let h=pick===3?.5:0,duration=buildTime();
 const extra=pick===prison?{inmates:[]}:pick===catcher?{charge:custody(0),caught:0}:{};
 guns.push({...extra,x:x+h,y:y+h,i:pick,paid,tier:0,xp:0,cd:0,work:duration,duration});
 assignHomes();
expiry=0;select(null)}
function assignHomes(){
 const free=tiles.filter(([x,y])=>!blockedGround(x,y)&&!walls.has(key(x,y))&&!guns.some(g=>!g.unit&&covers(g,x,y)));
 const score=([x,y])=>(baseX-x)**2+(baseY-y)**2+(y<baseY ? .25 : 0);
 free.sort((a,b)=>score(a)-score(b));
 workers.forEach((w,i)=>{
  const [x,y]=free[i]||(mission===11?[0,2]:mission===10?[0,-1]:mission===9?[-5,1]:mission===8?[0,3]:mission===7?[3,2]:mission===6?[4,0]:mission>=4&&mission<=5?[0,-3]:mission===2?[5,-2]:mission===1?[-5,-5]:mission===3?[5,4]:[8-i,6.6]);
  w.home={x,y}
 })
}
function jobs(dt){
advanceTraining(dt);
if(wave&&wait!==0)for(const g of guns)if(g.i===prison&&!g.work)runPrison(g,dt);
for(let w of workers){
if(!w.job)w.job=guns.find(g=>g.work&&!workers.some(a=>a.job===g));
let target=w.job||w.home,gap=w.job?(w.job.i===3?1.12:.64):0;
if(mission>=1){
 if(w.destination!==target){w.destination=target;w.path=workerWalk(w,target)}
 while(w.path.length>1&&dist(w,w.path[0])<.001)w.path.shift();
 if(w.path.length>1){target=w.path[0];gap=0}
 else if(w.job?.i===3)gap=.8
}
const d=dist(w,target);
const clip=d>gap+.001?0:w.job?1:2;
if(w.clip!==clip){w.clip=clip;w.phase=0}
w.phase=(w.phase+dt*[22,19.2,16][clip])%16;
if(w.job||clip===0)w.heading=Math.atan2(target.x-w.x,target.y-w.y);
if(clip===0){
 const travel=Math.min(dt*5,d-gap);
 w.x+=(target.x-w.x)*travel/d;w.y+=(target.y-w.y)*travel/d
}else if(w.job){
 if(d<.1&&(mission<1)){w.x-=gap;w.heading=Math.PI/2}
 if((w.job.work-=dt)<=0){w.job.work=0;w.job=null;playCue(670)}
}else w.heading=0
}
if(wave&&wait!==0&&(production+=dt)>=productionPeriod){production-=productionPeriod;for(let g of guns)if(!g.work){
if(g.i===3)money+=output(3);if(g.i===4){
 boneFifths+=Math.round(output(4)*5);
 bones+=Math.floor(boneFifths/5);boneFifths%=5
}}}}
function start(){if(done||count||mobs.length||wave>=total)return;
if(wait>0)money+=Math.ceil(wait);playCue(320);wave++;count=wavePlan[wave-1].length;wait=-1;spawn=0;paused=false}
function showTowerStats(){
 const body=$('towerReport').tBodies[0];
 body.replaceChildren();
 let damage=0,kills=0;
 const fmt=n=>Math.round(n).toLocaleString('de-DE');
 function row(name,d,k,color){
  const tr=body.insertRow();
  const label=tr.insertCell();
  label.textContent=name;label.style.color=color;
  tr.insertCell().textContent=fmt(d);
  tr.insertCell().textContent=fmt(k)
 }
 towerStats.forEach((stats,i)=>{
  if(!tower(i)||!placedByType[i])return;
  const extra=i===catcher?' · '+stats.captures+' gefangen':'';
  row(types[i][0]+extra,stats.damage,stats.kills,types[i][2]);
  damage+=stats.damage;kills+=stats.kills
 });
 row('Türme gesamt',damage,kills,'var(--accent)')
}
function hitHeadquarters(m){
 const damage=Math.min(hp,m.priest?3:m.chief||m.commander?4:m.boss?5:m.sapper?4:m.truck?3:1);
 const stats=breaches.get(m.kind)||{count:0,damage:0};
 stats.count++;
 stats.damage+=damage;
 breaches.set(m.kind,stats);
 hp-=damage
}
function showBreaches(){
 const table=$('breachReport'),body=table.tBodies[0];
 body.replaceChildren();
 table.hidden=hp>0;
 if(table.hidden)return;
 for(const [kind,stats] of [...breaches].sort((a,b)=>b[1].damage-a[1].damage)){
  const row=body.insertRow(),label=row.insertCell(),icon=new Image();
  icon.src=enemyIcon(kind).src;icon.alt='';
  label.append(icon,enemyBook[kind][0]);
  row.insertCell().textContent=stats.count;
  row.insertCell().textContent='−'+stats.damage+' LP'
 }
}
function finish(){
 if(done)return;
 done=true;
 const firstWin=hp>0&&!data.won.includes(mission);
 if(firstWin){
  data.won.push(mission);
  earned+=firstWinBrains[mission];
  data.brains+=firstWinBrains[mission]
 }
 $('reset').disabled=hp>0;
 save();
 $('next').hidden=!hp;
 $('next').textContent=nextStage()!==null?'Nächste Mission starten':'Kampagnenübersicht';
 $('after').textContent=hp?'Zur Stadt':'Zur Kampagne';
 let outcome=hp>0?'Sieg':'Niederlage';
 $('end').className=outcome;
 $('outcome').src=outcome+'.png';
 $('outcome').alt=hp?'Jubelnde Zombies vor der Gruft':'Ein Bulldozer zerstört die Gruft';
 $('result').textContent=hp&&mission===11&&missions.every((_,i)=>data.won.includes(i))?'Kampagne gewonnen · 12/12':outcome+' · '+missions[mission][0];
 $('score').textContent='Welle '+wave+' / '+total+' · '+earned+(earned===1?' Hirn':' Hirne')+' gesammelt'+(firstWin?' · davon '+firstWinBrains[mission]+' für den ersten Sieg':'');
 showBreaches();
 showTowerStats();
 $('end').showModal();
 playResultSound(hp>0);
 $('end').scrollTop=0
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function melee(m,units,dt){
 m.swing=Math.max(0,(m.swing||0)-dt);
 let victim=null,gap=.79;
 for(let u of units){
  let d=dist(u,m);
  if(u.life>0&&u.engaged<troops[u.i].block&&d<gap){victim=u;gap=d}
 }
 if(!victim)return false;
 victim.engaged++;
 if(!m.swing){
  m.lastAttack=m.age;m.attackAngle=Math.atan2(victim.x-m.x,victim.y-m.y);
  m.swing=m.fast?.65:1;
  victim.life-=m.attack;
  victim.hit=.16;
  if(victim.life<=0){
   fx.push({kind:'fallen',unit:victim,t:.72});
   say(types[victim.i][0]+' gefallen!')
  }
 }
 return true
}
function freezeTower(m,dt){
 m.frostCD=Math.max(0,(m.frostCD||0)-dt);
 if(m.frostCD)return;
 let nearest=null,distance=2.5;
 for(const g of guns){
  if(g.work||g.frozen||!tower(g.i))continue;
  const d=dist(m,g);
  if(d<=distance){nearest=g;distance=d}
 }
 if(!nearest)return;
 nearest.frozen=2;m.frostCD=8;
 fx.push({a:m,b:nearest,color:'#9cfaff',t:.35})
}
function callGuards(m){
 m.calls??=0;
 // Auch bei großen Treffern jede erreichte Schwelle genau einmal auslösen.
 let offset=0;
 while(m.calls<4&&m.life*4<=m.max*(4-m.calls)){
  m.calls++;
  m.guardsUntil=m.age+1.5;
  for(const escort of m.escorts){
   // Direkt am Tor laufen die Wachen voraus, später folgen sie dem Boss.
   const gap=.65*++offset;
   const d=m.d<gap?m.d+gap:m.d-gap;
   const i=Math.floor(d),[x,y]=route[m.track[i]],[a,b]=route[m.track[i+1]];
   const [gx,gy]=mission>=7?railPoint(m.track,d):[x+(a-x)*(d-i),y+(b-y)*(d-i)];
   const guard={...escort,track:m.track,d,x:gx,y:gy,slow:0,age:0};
   mobs.push(guard);fx.push({a:m,b:guard,color:'#ffca54',t:.6})
  }
 }
}
function bless(m){
 if(m.age<(m.nextBlessing??8))return;
 m.nextBlessing=m.age+8;m.signalUntil=m.age+1.5;
 for(const ally of mobs){
  if(ally.gone||ally.life<=0||dist(m,ally)>3)continue;
  ally.life=Math.min(ally.max,ally.life+Math.round(ally.max*.08));
  fx.push({a:m,b:ally,color:'#9aff85',t:.7})
 }
}
const phaseLabels={blessing:'Heilsegen +8 %',guards:'Verstärkung!',shield:'Schutzschild −60 %',warning:'Sprint in 1 s!',sprint:'Sprint ×3'};
function bossPhase(m){
 if(m.priest&&m.age<m.signalUntil)return 'blessing';
 if(m.kind==='boss'&&m.age<m.guardsUntil)return 'guards';
 if(m.chief&&m.age%9<3)return 'shield';
 if(m.commander){
  const phase=m.age%8;
  if(phase>=4&&phase<5)return 'warning';
  if(phase>=5&&phase<7)return 'sprint'
 }
 return ''
}
function dealDamage(g,m,amount){
 if(m.life<=0||amount<=0)return;
 const actual=Math.min(m.life,amount);
 m.life-=actual;m.hitAt=m.age;
 if(m.life<=0)fx.push({kind:'defeated',unit:m,t:.72});
 if(config.numbers){
  if(damageLabels.length>=60)damageLabels.shift();
  damageLabels.push({x:m.x,y:m.y,t:clock,color:types[g.i][2],value:Math.round(actual)})
 }
 if(tower(g.i))towerStats[g.i].damage+=actual;
 if(m.boss)callGuards(m);
 if(m.life>0)return
 if(!g.unit){towerStats[g.i].kills++;awardXP(g)}
 money+=m.boss?30:mission===1?5:4; // Weniger Gegner im Krankenhaus, gleicher Schrottertrag pro Welle.
 if(m.boss){earned+=10;data.brains+=10;save();say(enemyBook[m.kind][0]+' besiegt · +10 Hirne')}
}
function tickPoison(m,dt){
 const p=m.poison;
 if(!p)return;
 p.delay-=dt;
 if(p.delay>1e-8)return;
 p.delay+=.5;
 // Bruchteile bei Giftresistenz sammeln, damit die kleinen Treffer nicht weggerundet werden.
 p.damage+=(m.suit?.35:1)*(m.phase==='shield'?.4:1);
 const hit=Math.floor(p.damage);
 p.damage-=hit;
 dealDamage(p.source,m,hit);
 if(!--p.ticks)m.poison=null
}
function landMortars(dt){
 for(const f of fx){
  if(f.kind!=='mortar'||f.t>dt+1e-8)continue;
  const {x,y}=f.b;
  f.kind='burst';f.b={x,y};f.t=.36+dt;
  for(const m of mobs.filter(m=>m.life>0&&dist(m,f.b)<f.radius)){
   const armor=m.defense?.types.includes(8)?(100-m.defense.percent)/100:1;
   dealDamage(f.a,m,Math.round(f.power*armor*(m.phase==='shield'?.4:1)));
   m.slow=Math.max(m.slow,f.slow)
  }
 }
}
function step(dt){
if(settings.open||paused||done||$('enemyInfo').open||$('upgrade').open||$('brief').open||$('city').open)return;
if(wait===0){if(config.autoWave)start();else{jobs(dt);advanceUnits(dt)}return}
jobs(dt);
clock+=dt;
if(wait>0&&(wait-=dt)<=0){wait=0;if(config.autoWave)start()}
if(count&&(spawn-=dt)<=0){
spawnEnemy()}
for(const m of mobs)if(m.poison)tickPoison(m,dt);
mobs=mobs.filter(m=>m.life>0);
let units=advanceUnits(dt);
for(let m of mobs){
if(m.ice)freezeTower(m,dt);
m.age+=dt;
if(m.priest)bless(m);
if(m.boss)m.phase=bossPhase(m);
const sprint=m.phase==='sprint';
if(m.regen)m.life=Math.min(m.max,m.life+dt*m.max*.035);
if(m.medic)for(const a of mobs){
 if(a===m||dist(m,a)>=1.6)continue;
 if(mission===1){
  if(a.lastMedicHeal===clock)continue;
  a.lastMedicHeal=clock
 }
 a.life=Math.min(a.max,a.life+dt*(mission===1?5:9))
}
let blocked=melee(m,units,dt);m.blocked=blocked;
m.slow-=dt;if(m.slow<=0)m.slowFactor=.48;let boost=mobs.some(a=>a.officer&&a!==m&&dist(m,a)<1.65);
if(!blocked)m.d+=dt*(sprint?2.16:m.runner&&m.age%4<1?2.8:m.roller&&m.d>m.track.length/2?2.65:m.fast?1.95:m.truck?.64:m.boss?.72:1.06)*(m.slow>0&&!m.suit&&!sprint?(m.slowFactor??.48):1)*(boost?1.3:1);
if(m.d>=m.track.length-1){m.gone=true;hitHeadquarters(m);if(!hp)return finish();continue}
const oldX=m.x,oldY=m.y;
if(mission>=7)[m.x,m.y]=railPoint(m.track,m.d);else{
let j=Math.floor(m.d),[x,y]=route[m.track[j]],[a,b]=route[m.track[j+1]];m.x=x+(a-x)*(m.d-j);m.y=y+(b-y)*(m.d-j)}
if(m.x!==oldX||m.y!==oldY)m.heading=Math.atan2(m.x-oldX,m.y-oldY)}
guns=guns.filter(g=>!g.unit||g.life>0);
mobs=mobs.filter(m=>!m.gone).sort((a,b)=>a.track.length-a.d-b.track.length+b.d);
landMortars(dt);
fx=fx.filter(f=>(f.t-=dt)>0);
for(let g of guns){
if(g.frozen){g.frozen=Math.max(0,g.frozen-dt);if(g.frozen)continue}
if(g.i===catcher&&!g.work&&wave){runCatcher(g,dt);continue}
if(g.work||(!g.unit&&!tower(g.i)))continue;
if((g.cd-=dt*(mobs.some(m=>m.jammer&&m.life>0&&dist(m,g)<=2)?.55:1))>0)continue;
let [, ,color,,range,delay,dmg]=types[g.i],targets=mobs.filter(m=>m.life>0&&dist(m,g)<=towerRange(g));
if(g.unit)targets.sort((a,b)=>dist(a,g)-dist(b,g));
let first=targets[0];if(!first)continue;
g.cd=delay*((g.i===0||g.i===7)?[1,.92,.84,.75][rank(0,5)]:1);let last=g;g.shots=(g.shots||0)+1;
if(g.unit){
 g.attackTime=clock;
 g.attackAngle=Math.atan2(first.x-g.x,first.y-g.y);
 playCue(170)
}else playTowerShot(g.i);
const bonus=g.i===0&&rank(0,0)&&g.shots%(4-rank(0,0))===0?1:0;
if(g.i===8){
 const duration=.24+.035*dist(g,first);
 fx.push({kind:'mortar',a:g,b:first,t:duration,duration,radius:blastRadius(g.tier),
  power:damage(g),slow:[0,.7,1.4,2][rank(1,5)]});
 continue
}
const hits=g.i===1?mobs.filter(m=>m.life>0&&dist(m,first)<1.2):targets.slice(0,targetCount(g)+bonus);
if(g.i===1){
 const center={x:first.x,y:first.y};
 fx.push({a:g,b:center,color,t:.18,kind:'spray'},{b:center,t:1.5,kind:'cloud'})
}
let jump=0;
for(let m of hits){
const hit=Math.round(damage(g)*(m.phase==='shield' ? 0.4 : 1)*(m.defense?.types.includes(g.i)?(100-m.defense.percent)/100:1)
*(g.i===6?[1,1.3,1.65,2][rank(1,4)]:1)
*(m.truck&&(g.i===2||g.i===9)?[1,1.15,1.3,1.5][rank(2,5)]:1));
dealDamage(g,m,hit);
if(g.i===1&&m.life>0){
 m.poison??={delay:.5,damage:0};
 m.poison.source=g;m.poison.ticks=3;
 m.slow=[1.6,2,2.5,3][rank(1,0)];
 m.slowFactor=Math.min(m.slowFactor??.48,1-slowPercent(g.tier)/100)
}
if(g.i===2||g.i===9){
 fx.push({a:last,b:m,color,t:.22+jump*.024,kind:'bolt',jump,chain:g.i===9});
 last=m;jump++
}else if(g.i===0||g.i===7){
 fx.push({a:g,b:m,color,t:.2,kind:'nail',heavy:g.i===7})
}else if(g.i===12)fx.push({a:g,b:m,color,t:.2,kind:'boneBolt'})
else if(g.i!==1)fx.push({a:g,b:m,color,t:.15,kind:g.unit?'strike':undefined})
}}
mobs=mobs.filter(m=>m.life>0);
if(wave&&!count&&!mobs.length&&wait<0){if(wave===total)return finish();money+=30;wait=14}}
function buildInfo(i){
 const details=tower(i)?'Reichweite '+reach(i).toLocaleString('de')+(i===catcher?'':' · Schaden je nach Nachbartürmen: 0 = +20 %, 1 = +10 %, ab 2 = +0 %'):description(i,types[i][3]);
 const rule=tower(i)?'+100 % je gleicher Typ, +10 % je anderer Turm':'+100 % je Bau';
 return details+' · '+placedByType[i]+' gebaut · '+rule+' (aktuell +'+surcharge(i)+' Schrott)'
}
function updateBossHud(){
 const hud=$('bossHud');
 const boss=!done&&mobs.find(m=>m.boss&&m.life>0&&!m.gone);
 hud.hidden=!boss;
 if(!boss)return;
 const ability=boss.phase&&boss.phase!=='guards'?' · '+phaseLabels[boss.phase]:'';
 const escort=boss.age<boss.guardsUntil?' · '+escortNames(boss.kind):'';
 const name=enemyBook[boss.kind][0]+ability+escort,hpText=Math.ceil(boss.life)+' / '+boss.max+' LP';
 if($('bossName').textContent!==name)$('bossName').textContent=name;
 if($('bossHealth').textContent!==hpText)$('bossHealth').textContent=hpText;
 $('bossFill').style.transform='scaleX('+Math.min(1,boss.life/boss.max)+')'
}
function updateCards(){
if(tab===2)refreshTraining();
for(let el of $('cards').children){
if(!el.dataset.id)continue;
let i=Number(el.dataset.id),msg=missing(i);
el.classList.toggle('poor',!!msg);
el.disabled=needsPrison(i);
buildLabel(el.querySelector('span'),costLabel(i));
buildLabel(el.querySelector('small'),msg||description(i,types[i][3]));
}}
function ui(){
if(lastResearchBalance!==data.brains)updateResearchBadges();
updateBossHud();
updateCards();
let lack=pick==null?'':missing(pick);
const growth=wave&&wait>=0&&wavePlan[wave]?' · +'+Math.round(100*(wavePlan[wave].totalHP/wavePlan[wave-1].totalHP-1))+' % Gegner-LP gesamt':'';
$('info').className=lack?'lack':'';
for(let [id,val] of Object.entries({hp:hp+'/10',cash:money,brains:data.brains,bone:bones,power:freeEnergy()+'/'+energyCapacity(),crew:'Bauzeit '+buildTime().toLocaleString('de')+' s · '+workers.filter(w=>w.job).length+'/2 aktiv · '+guns.filter(g=>g.work).length+' offen · '+guns.filter(g=>g.unit).length+' Truppen',wave:wave+'/'+total,pause:paused?'▶ Weiter (P)':'Ⅱ Pause (P)',speed:speed+'×',go:!wave?'Erste Welle · Leertaste':wait>0?'Leertaste · Jetzt +'+Math.ceil(wait)+' Schrott':wait===0?'Nächste Welle · Leertaste':'Angriff läuft · '+(count+mobs.length),hint:!wave?'Bautrupps starten automatisch. Kosten in Schrott, ⚡ Energie.':wait>0?'Nächste Welle in '+Math.ceil(wait)+' s'+growth:wait===0?'Bereit'+growth:'Verteidige '+(mission===11?'die Stadtfestung!':mission===10?'die Funkgruft!':mission===9?'die Schädelmine!':mission===8?'den Kommandobunker!':mission===7?'die Geisterlok!':mission===6?'den Mutantentank!':mission===5?'das Rathaus!':mission===4?'das Herrenhaus!':mission===2?'den Zombie-Generator!':mission===1?'die Notaufnahme!':mission===3?'das Geisterschiff!':'die grüne Gruft!'),info:pick==null?(tab===2?'Karte antippen zum Einreihen · × erstattet Knochen.':'Baukarte wählen · Turm anklicken zum Aufwerten'):lack?lack:pick<0?'75 % Schrott zurück · Energie vollständig frei · Truppen nach Leben':buildInfo(pick),msg:performance.now()<expiry?notice:paused?'Pause · Bauen möglich':!wave?(mission===11?'Halte die Stadtfestung! Der Bürgermeister kommt durch Tor 1.':mission===10?'Verteidige die Funkgruft gegen drei Angriffswege!':mission===9?'Halte die drei Brücken zur Schädelmine!':mission===8?'Sichere die Ringstraße am Kommandobunker!':mission===7?'Halte die Weichen vor der Drehscheibe!':mission===6?'Sichere beide Stege zum Mutantentank!':mission===5?'Halte beide Gartenwege zum Rathaus!':mission===4?'Sichere beide Gassen vor dem Herrenhaus!':mission===2?'Verteidige den Zombie-Generator!':mission===1?'Halte die Zufahrt zur Notaufnahme!':mission===3?'Verteidige das Geisterschiff an beiden Brücken':'Vom roten Tor zur grünen Gruft'):bossWaves[wave]&&wait<0?'Welle '+wave+' · '+enemyBook[bossWaves[wave]][0]+' · +10 Hirne':'Welle '+wave+' · '+(count+mobs.length)+' Menschen übrig'})){
let el=$(id);
if(['info','hint','go','msg'].includes(id))buildLabel(el,String(val));
else if(el.textContent!==String(val))el.textContent=val}
$('go').disabled=!!(count||mobs.length||done)}
function proj(x,y,z=0){return [W/2+panX+S*(x*A-y*B),H*.51+panY+S*((x*B+y*A)*.62-z*.785)]}
function poly(points,color,stroke='#121729',width=1){c.beginPath();for(let t of points)c.lineTo(...proj(...t));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function square(x,y,z,r){return [[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]]}
function box(x,y,z,r,h,color){
let a=square(x,y,z,r),b=square(x,y,z+h,r);
for(let i of [A>0?2:0,B>0?1:3]){let j=(i+1)%4,v=[a[i],a[j],b[j],b[i]];poly(v,color);poly(v,i%2?'#08122e88':'#08122e44',null)}
poly(b,color)}
function dot(x,y,z,r,color){let [u,v]=proj(x,y,z);c.beginPath();c.arc(u,v,S*r,0,7);c.fillStyle=color;c.fill()}

// Je 16 Bilder für Walk_Loop, Working und Idle. Jede Zeile ist eine Blickrichtung.
const workerSheet=new Image();
workerSheet.src='arbeiter.png';
const mapContext=c;
function object(o){
let c=o.portrait||mapContext;
if(o.work){
 const model={...o,work:0},[u,v]=proj(o.x,o.y);
 const height=({0:60,1:82,3:105,4:78,7:62,8:82,[prison]:48,[catcher]:82}[o.i]||76)*S/64;
 const line=v+S*.14-(height+S*.14)*(1-o.work/o.duration);
 c.save();c.globalAlpha=.55;c.filter='grayscale(1) sepia(1) saturate(5) hue-rotate(155deg)';object(model);c.restore();
 c.save();c.beginPath();c.rect(u-S,line,2*S,2*S);c.clip();object(model);c.restore();
 return
}
let {x,y,i}=o,[u,v]=o.portrait?[80,140]:proj(x,y),ink='#0b1020',stone='#78778f',lime='#c3ff65',gold='#ffc355',ice='#6bedff',skin='#93c971';
c.save();c.translate(u,v);let scale=o.portrait?(o.boss?1.42:2.05):S/64;c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
function paint(col,w=2){c.fillStyle=col;c.fill();if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}}
function p(col,...pts){c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();paint(col)}
function r(a,b,w,h,col){c.beginPath();c.roundRect(a,b,w,h,2);paint(col)}
function e(a,b,w,h,col,l=2){c.beginPath();c.ellipse(a,b,w,h,0,0,7);paint(col,l)}
function glow(a,b,col){c.shadowBlur=14;c.shadowColor=col;e(a,b,4,4,col,0);c.shadowBlur=0}
function skull(a,b,col){e(a,b,10,9,col);r(a-5,b+4,10,7,col);e(a-4,b,3,3,ink,0);e(a+4,b,3,3,ink,0)}
e(0,0,o.tree||o.home?29:19,8,'#07132388',0);
if(o.worker&&workerSheet.naturalWidth===3840){
 let row=(Math.round(((o.heading??0)-angle)*8/Math.PI)%16+16)%16;
 let frame=o.clip*16+Math.floor(o.phase);
 c.drawImage(workerSheet,frame*80,row*80,80,80,-46,-70,92,92);
 c.restore();return
}
if(o.worker||o.life!==undefined||o.unit){
let z=o.worker||o.unit,shirt=o.worker?gold:o.unit?types[i][2]:o.chief?'#ce3422':o.commander?'#29475d':o.priest?'#201c36':o.ice?'#148fc9':o.boss?'#7744ad':o.medic?'#fff':o.fast?gold:'#f15d47';
if(o.boss)c.scale(1.42,1.42);if(o.worker)c.scale(.69,.69);
if(i===11)c.scale(1.24,1.24);if(i===10)c.scale(.86,.86);
let stride=o.unit&&!o.moving?0:Math.sin(clock*13+(o.d||x))*3;
r(-9,-12,7,12+stride,ink);r(2,-12,7,12-stride,ink);
r(-11,-25,22,17,shirt);r(-15,-22,6,13,z?skin:'#ffa679');r(9,-22,6,13,z?skin:'#ffa679');
c.translate(0,-Math.abs(stride));r(-13,-43,26,21,z?skin:'#ffba82');
e(-6,-32,4,4,'white');e(5,-32,4,4,'white');e(-5,-32,2,2,ink,0);e(6,-32,2,2,ink,0);
p(ink,-6,-26,6,-27,4,-23,-4,-23);
if(o.chief){
 e(0,-44,15,12,'#dc3525');r(-18,-45,36,5,gold);
 r(-5,-54,10,12,gold);r(-2,-51,4,6,ink,0);
 r(-11,-17,22,4,'#ffff94',0);r(15,-38,4,37,'#a35831');
 p('#e6f4f4',12,-43,26,-46,24,-33,12,-36);
 if(o.phase){
  c.save();c.shadowBlur=9;c.shadowColor=gold;
  p('#ffb23044',-26,-49,0,-59,26,-49,24,-14,0,3,-24,-14);
  c.strokeStyle=gold;c.lineWidth=2;c.stroke();c.restore()
 }
}else if(o.commander){
 p('#b93642',-12,-44,-26,-51,-30,-24,-20,-31,-18,-17,-10,-33);
 p('#203750',-16,-44,-18,-53,0,-59,18,-53,16,-44);
 r(-16,-46,32,5,ink);e(0,-50,4,4,gold);
 r(-15,-25,10,4,gold);r(5,-25,10,4,gold);
 p('#ee4255',-11,-23,-7,-24,11,-11,6,-10);
 if(o.phase){
  const warning=o.phase==='warning';
  for(let n=0;n<3;n++)r(-31+n*3,-28+n*9,13,3,warning?gold:ice,0);
  glow(0,-50,warning?gold:ice)
 }
}else if(o.priest){
 if(o.phase==='blessing'){glow(0,-54,lime);r(-2,-61,4,14,lime,0);r(-7,-56,14,4,lime,0)}
 p('#211c34',-9,-22,9,-22,14,-3,-14,-3);r(-4,-24,8,4,'white',0);
 r(-2,-18,4,12,gold,0);r(-6,-15,12,3,gold,0);
 e(0,-44,14,7,'#eee2cf');e(0,-48,8,4,skin,0);
 r(16,-51,4,48,gold);r(9,-43,18,5,gold)
}else if(o.ice){
 p('#3ed6ff',-15,-40,-16,-52,-6,-46,0,-58,7,-46,15,-52,13,-40);
 r(-14,-42,28,5,ice);r(-13,-25,26,6,'white');r(15,-40,4,36,ice);
 glow(17,-42,'#71ffff');p(ice,17,-53,24,-42,17,-32,10,-42)
}else if(o.boss){r(-12,-58,24,17,ink);r(-16,-44,32,4,gold)}
else if(!z||o.worker){e(0,-42,14,9,o.medic?'white':o.fast?'#ee713f':gold);r(-16,-43,32,5,o.medic?'white':shirt)}
else if(i===11){r(-15,-48,30,10,stone);r(-21,-24,14,24,stone);r(10,-24,14,24,stone);r(-10,-17,20,5,ice)}
else if(i===10){p(gold,-10,-42,-13,-55,-2,-46,5,-55,9,-42);p('white',10,-9,24,-22,14,-7)}
else if(i===12){r(-14,-46,28,8,'#853979');r(12,-24,25,5,'#ca8851');p('white',35,-27,44,-22,35,-17);r(21,-32,4,22,stone)}
else{r(-10,-47,15,7,'#ff93b9');r(13,-34,4,32,'#96614f');p(stone,10,-34,14,-45,20,-34)}
if(o.medic){r(-2,-50,4,11,'red');r(-6,-47,12,4,'red')}
if(o.runner){r(-15,-42,30,7,'#ed4abf');p('#fee863',-17,-27,-29,-14,-21,-14,-26,-6)}
if(o.brute){r(-19,-20,12,16,stone);r(9,-20,12,16,stone)}
if(o.regen){r(-13,-40,26,10,'#39d8b3');glow(0,-35,lime)}
if(o.sapper){for(let a of [-9,-2,5])r(a,-25,6,15,'#ed322d');glow(6,-26,gold)}
if(o.mirror){r(-16,-42,32,14,ice);r(-12,-38,24,5,ink)}
if(o.suit){r(-15,-46,30,25,gold);r(-12,-40,24,10,'#194353');r(-6,-32,12,10,stone)}
if(o.officer){r(14,-55,3,51,ink);p('#ff3455',16,-55,36,-50,16,-40)}
if(o.jammer){r(12,-44,7,30,'#ab63ff');glow(15,-46,'#ff77ff');e(15,-46,8,8,'#ce6cff77')}
if(o.roller){r(-18,-5,37,5,ice);r(14,-24,3,22,ice);for(let a of [-12,13])e(a,0,5,5,ink)}
if(o.phase==='guards'){glow(0,-56,gold);r(-2,-59,4,9,gold,0);e(0,-46,2,2,gold,0)}
if(o.truck){r(-25,-26,50,24,o.boss?'#474762':'#e87a2b');r(-19,-24,38,10,'#28495d');
for(let a of [-17,17]){e(a,-3,8,8,ink);glow(a,-13,gold)}
if(!o.boss)p(gold,-25,-10,25,-10,31,2,-31,2);else r(-6,-14,12,5,'#ff473b')}
if(o.shield)p('#839ab7',0,-24,18,-26,17,-8,9,-2,0,-8);
if(o.unit){
 if(o.hit>0)e(0,-24,21,24,'#ff453999',0);
 if(config.bars){c.fillStyle=ink;c.fillRect(-18,-62,36,7);c.fillStyle=lime;c.fillRect(-17,-61,34*o.life/o.max,5)}
}
if(config.bars&&!z&&!o.portrait){let h=o.boss?-67:-56;c.fillStyle=ink;c.fillRect(-15,h,30,5);c.fillStyle=o.slow>0&&!o.suit?lime:'#ff7869';c.fillRect(-14,h+1,28*Math.max(0,o.life/o.max),3)}
}else if(o.tree){
r(-4,-38,8,38,'#73484e');for(let j=0;j<3;j++){c.translate(0,-18);let w=26-j*4;p(['#133c43','#17605c','#28857a'][j],-w,-10,2,-54,w,-10,6,-16,0,-9);p('#123044',2,-50,w,-10,5,-16)}
}else if(o.grave){c.rotate(x*.025);r(-12,-28,24,28,stone);e(0,-28,12,9,stone);r(-2,-30,4,22,ink);r(-7,-24,14,4,ink);r(-16,-6,32,7,'#4e5268')}
else if(i===prison||i===catcher){
 const jail=i===prison,col=types[i][2];
 r(-24,-9,48,9,stone);
 if(jail){
  r(-22,-45,44,36,'#35314d');r(-18,-40,36,26,ink);
  for(let n=0;n<Math.min(3,o.inmates.length);n++){
   let x=(n-1)*11;r(x-4,-26,8,11,'#eb703f');e(x,-31,5,6,skin)
  }
  for(let x=-18;x<=18;x+=9)r(x-1,-40,3,28,stone,0);
  r(-25,-51,50,8,stone);r(-12,-55,24,5,col);
 }else{
  p('#294959',-18,-9,-12,-44,12,-44,18,-9);
  p(stone,-15,-12,10,-43,14,-40,-10,-10);
  r(-20,-48,40,9,stone);e(0,-52,10,10,col);
  c.save();c.translate(3,-54);c.rotate(-.5);r(0,-3,25,6,gold);
  e(25,0,10,16,col);e(25,0,6,12,ink);
  for(let y of [-6,0,6])r(19,y,12,1,col,0);r(24,-12,2,24,col,0);c.restore()
 }
}
else if(o.home||i===3||i===4){
if(i===3)c.scale(1.35,1.35);
let col=i===3?gold:o.home?lime:'#ffdfbc';
r(-24,-43,48,42,i===3?'#ae6248':stone);p('#46425f',24,-42,33,-51,33,-10,24,-1);
r(13,-65,11,26,'#615068');r(10,-66,17,6,'#a4949b');
p(i===3?'#ce683b':'#514577',-32,-39,-4,-70,30,-39);
p('#312d4c',-4,-70,8,-76,38,-48,30,-39);
r(-11,-30,19,30,ink);e(-2,-29,9,8,ink);r(-7,-28,10,26,col);
for(let a of [-18,16]){r(a-4,-31,8,17,ink);glow(a,-25,col)}
if(i===3){e(-4,-48,12,12,stone);e(-4,-48,5,5,ink);r(-31,-15,14,15,gold)}
else skull(-3,-48,col);
}else{
let col=types[i][2];e(0,-6,27,13,'#414057');r(-19,-29,38,23,'#595978');e(0,-28,23,11,col);
for(let a of [-12,0,12])r(a-2,-20,5,10,col);
if(i===0||i===7){e(0,-39,16,15,'#af6340');p(stone,0,-48,27,-58,31,-47,5,-33);e(28,-52,5,7,ink);if(i===7)p(gold,23,-60,42,-59,28,-45)}
else if(i===1||i===8){e(0,-44,17,18,'#5e9f48');e(-4,-48,11,11,col,0);r(-8,-65,16,7,stone);for(let a of [-7,6])e(a,-73+5*Math.sin(clock*4+a),4,4,col)}
else{r(-5,-62,10,35,stone);for(let j=0;j<3;j++)e(0,-36-j*9,15-j*2,4,col);e(0,-64,10,10,ice);glow(-2,-67,'white');if(i===5)p(gold,2,-36,-10,-20,-2,-20,-5,-9,10,-26,3,-26)}
if(i>=7)skull(0,-20,'#fff2c4')}

c.restore()}
const upgradeSpace=g=>canUpgrade(g)?18:0;
function towerBadge(g){
 const height=g.i===0||g.i===7?1.38:1.67;
 const [x,y]=proj(g.x,g.y,height);
 const bottom=g.i===catcher?productionBox(g).top:y;
 return {x:Math.max(18,Math.min(W-18,x)),top:Math.max(2+upgradeSpace(g),bottom-19)}
}
function towerStars(g){
 const limit=xpLimit(g),{x,top}=towerBadge(g);
 c.save();c.translate(x,top);
 if(limit){
  c.fillStyle='#081522f2';c.beginPath();c.roundRect(-16,0,32,17,5);c.fill();
  c.fillStyle='#354657';c.fillRect(-13,12,26,3);
  c.fillStyle=g.xp>=limit?'#aaff65':'#57dcff';
  c.fillRect(-13,12,26*Math.min(1,g.xp/limit),3);
 }
 const radius=limit?4.5:9,stars=limit?g.tier+1:1;
 c.lineJoin='round';c.lineWidth=1.4;c.strokeStyle='#271803';c.fillStyle='#ffdb51';
 for(let j=0;j<stars;j++){
  const center=(j-(stars-1)/2)*radius*2.15;
  c.beginPath();
  for(let k=0;k<10;k++){
   const a=k*Math.PI/5,r=radius*(k%2?.48:1);
   c.lineTo(center+Math.sin(a)*r,(limit?6:9)-Math.cos(a)*r)
  }
  c.closePath();c.stroke();c.fill()
 }
 c.restore()
}
function drawFrost(g){
 const [x,y]=proj(g.x,g.y);
 c.save();c.translate(x,y);c.scale(S/64,S/64);
 c.fillStyle='#57dfff99';c.strokeStyle='#cfffff';c.lineWidth=2;
 c.beginPath();c.moveTo(-25,0);
 for(const [a,b] of [[-30,-35],[-18,-57],[-7,-45],[3,-69],[15,-42],[26,-51],[29,-12],[21,0]])c.lineTo(a,b);
 c.closePath();c.fill();c.stroke();c.translate(0,-26);
 for(let n=0;n<6;n++){
  c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-16);
  c.moveTo(-5,-12);c.lineTo(0,-8);c.lineTo(5,-12);c.stroke()
 }
 c.restore()
}
function upgradeArrow(g){
 const {x,top}=towerBadge(g),r=6;
 c.save();
 c.translate(x,top-10);
 c.scale(r,r);
 c.beginPath();c.moveTo(0,-1);c.lineTo(1,.1);c.lineTo(.42,.1);c.lineTo(.42,.95);
 c.lineTo(-.42,.95);c.lineTo(-.42,.1);c.lineTo(-1,.1);c.closePath();
 c.lineWidth=3/r;c.lineJoin='round';c.strokeStyle='#082518';c.stroke();
 c.fillStyle='#78ff46';c.fill();c.restore()
}
// Gemeinsame PNGs für Übersicht, Torvorschau und Gegnerdetails.
const portraits=new Map();
function enemyIcon(kind){
 if(!portraits.has(kind)){
  const img=new Image();
  img.src='icons/gegner/'+kind+'.png';
  portraits.set(kind,img)
 }
 return portraits.get(kind)
}
function drawEnemyIcon(ctx,kind,x,y,size){
 const img=enemyIcon(kind);
 if(!img.naturalWidth)return;
 const scale=size/Math.max(img.naturalWidth,img.naturalHeight);
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 ctx.drawImage(img,x+(size-w)/2,y+(size-h)/2,w,h)
}
const enemyHits=[];
function enemyAt(e){
 if(wave&&wait<0)return;
 const rect=cv.getBoundingClientRect();
 const x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
 return enemyHits.find(b=>Math.abs(x-b.cx)<=b.width/2&&Math.abs(y-b.cy)<=b.height/2)
}
function showEnemyInfo(hit){
 if((wave&&wait<0)||wave!==hit.wave||done)return;
 const {kind,gate}=hit;
 const enemy=wavePlan[wave].find(m=>m.kind===kind&&m.track===routes[gate]);
 if(!enemy)return;
 const [name,ability]=enemyBook[kind];
 $('enemyWave').textContent='Tor '+(gate+1)+' · Welle '+(wave+1)+' · Pausiert';
 $('enemyName').textContent=name;
 $('enemyLife').textContent=enemy.max+' LP';
 $('enemyDamage').textContent=enemy.attack;
 $('enemyAbility').textContent=kind==='basic'?'Keine. '+ability:ability;
 $('enemyPortrait').src=enemyIcon(kind).src;
 $('enemyInfo').showModal()
}
$('enemyInfoClose').onclick=()=>$('enemyInfo').close();
function gatePreview(group){
 return routes.map(track=>{
  const arrivals=group.filter(m=>m.track[0]===track[0]);
  const types=new Map();
  for(const {kind} of arrivals)types.set(kind,(types.get(kind)||0)+1);
  return {count:arrivals.length,boss:arrivals.find(m=>m.boss),entries:[...types]}
 })
}
// Pro Blickwinkel freie Flächen für Vorschauen und Torschilder suchen.
function gateLayout(){
 const occupied=[];
 function reserve(x,y,w,h){occupied.push({l:x-5,r:x+w+5,t:y-5,b:y+h+5})}
 for(const g of guns){
  if(g.unit)continue;
  const [x,y]=proj(g.x,g.y),r=S*(g.i===3?1.4:.78);
  reserve(x-r,y-2*S,2*r,2*S+Math.max(18,r*.68))
  if(!g.work&&tower(g.i)){
   const badge=towerBadge(g);
   const extra=upgradeSpace(g);
   reserve(badge.x-17,badge.top-extra,34,17+extra)
  }
  if(!g.work&&(isProducer(g)||g.i===catcher)){
   const {left,top,width,height}=productionBox(g);
   reserve(left,top,width,height)
  }
 }
 for(const track of routes){
  const [x,y]=proj(...route[track[0]]);
  reserve(x-S*.6,y-S*.4,S*1.2,S*.8)
 }
 const [hx,hy]=mission===11?proj(0,9.6):mission===10?proj(0,-3.9,6.38):mission===9?proj(-6.55,-1,4.4):mission===8?proj(0,-.32,5.25):mission===7?proj(6.7,2.4,5.2):mission===6?proj(7.3,-.6,5.6):mission===3?proj(2.4,11.6):proj(baseX,baseY,mission===5?7.53:mission===4?6.1:mission===1?5.55:mission===2?6.78:mission?2.3:3.3);
 reserve(hx-85,hy-16,170,33);
 const hud=$('bossHud');
 if(!hud.hidden)reserve(0,0,W,hud.offsetHeight);
 return (x,y,w,h)=>{
  const right=Math.max(4,W-w-4),bottom=Math.max(4,H-h-4);
  const clampX=a=>Math.max(4,Math.min(right,a));
  let best=Infinity,position;
  const sorted=occupied.slice().sort((a,b)=>a.l-b.l);
  function check(left,top,penalty=0){
   const score=penalty+(left-x)**2+(top-y)**2;
   if(score<best){best=score;position={left,top}}
  }
  for(const top of [Math.max(4,Math.min(bottom,y)),4,bottom,...occupied.flatMap(o=>[o.t-h,o.b])]){
   if(top<4||top>bottom)continue;
   let start=4;
   for(const o of sorted){
    if(o.t>=top+h||o.b<=top||o.r<=start)continue;
    if(o.l-start>=w)check(Math.max(start,Math.min(clampX(x),o.l-w)),top);
    start=Math.max(start,o.r)
   }
   if(start<=right)check(Math.max(start,clampX(x)),top)
  }
  // Bei starkem Zoom die am wenigsten belegte Ecke verwenden.
  if(!position)for(const left of [4,right])for(const top of [4,bottom]){
   const area=occupied.reduce((sum,o)=>sum+Math.max(0,Math.min(left+w,o.r)-Math.max(left,o.l))*Math.max(0,Math.min(top+h,o.b)-Math.max(top,o.t)),0);
   check(left,top,area*(W+H))
  }
  reserve(position.left,position.top,w,h);
  return position
 }
}
function drawCountdown(preview,place){
 const n=routes.length;
 const columns=n===1?Math.min(W-8,278):Math.min(246,(W-4)/n-4);
 const cols=Math.max(2,Math.floor(columns/39));
 const rows=Math.max(...preview.map(p=>Math.ceil(p.entries.length/cols)));
 const cell=Math.min(28,Math.max(14,Math.floor((H-62)/rows)));
 const width=columns;
 const labels=routes.map((track,i)=>{
  const [x,y]=proj(...route[track[0]]),{boss,count,entries}=preview[i];
  const h=(boss?57:39)+cell*Math.ceil(entries.length/cols);
  const left=Math.max(4,Math.min(W-width-4,x-width/2));
  const top=Math.max(4,Math.min(H-h-4,mission===8&&i===0?y-S*1.52-h:(mission===1||mission===2||mission===5||(mission===10&&i===1)||(mission===8&&i>0)||(mission===6&&i===1))?y+S*.83:y-S*.5-h));
  return {x,y,left,top,h,boss,count,i,entries}
 }).sort((a,b)=>a.x-b.x);
 for(const box of labels){
  Object.assign(box,place(box.left,box.top,width,box.h));
  c.beginPath();c.moveTo(box.x,box.y);c.lineTo(box.left+width/2,box.top+box.h/2);
  c.strokeStyle=box.boss?'#ff3049':'#ffce79';c.lineWidth=2;c.stroke()
 }
 c.textAlign='center';
 for(const {left,top,h,boss,count,i,entries} of labels){
  const mid=left+width/2;
  c.fillStyle=boss?'#890e21':'#0c1829f5';c.fillRect(left,top,width,h);
  c.strokeStyle=boss?'#ff4054':'#897655';c.lineWidth=boss?2:1;c.strokeRect(left,top,width,h);
  c.font='bold 12px system-ui';c.fillStyle='#fff5df';
  c.fillText('Tor '+(i+1)+' · '+count+' Gegner',mid,top+14,width-8);
  c.fillStyle=boss?'#ffe4b2':'#c6f4a3';
  const startInfo=wave===0?' · Start mit Leertaste':wait===0?' · Leertaste':' in '+Math.ceil(wait)+' s';
  c.fillText('Welle '+(wave+1)+'/'+total+startInfo,mid,top+30,width-8);
  if(boss)c.fillText('⚠ Boss · '+enemyBook[boss.kind][0],mid,top+47,width-8);
  const offset=top+(boss?51:33),cw=(width-4)/cols;
  entries.forEach(([kind,amount],k)=>{
   const row=Math.floor(k/cols),items=Math.min(cols,entries.length-row*cols);
   const cx=mid+(k%cols-(items-1)/2)*cw,cy=offset+(row+.5)*cell;
   const size=Math.min(cell,cw-12);
   enemyHits.push({cx,cy,width:cw,height:cell,gate:i,kind,wave});
   c.fillStyle='#20384f';c.fillRect(cx-cw/2+1,cy-cell/2+1,cw-2,cell-2);
   drawEnemyIcon(c,kind,cx-cw/2+1,cy-size/2,size);
   c.font='bold 12px system-ui';c.fillStyle='#fff5df';
   c.fillText(String(amount),cx+size/2,cy+4,cw-size-2)
  });
  c.fillStyle=boss?'#ff4054':'#baff80';if(wait>0)c.fillRect(left,top+h-3,width*wait/14,3)
 }
}
// Boden-Atlas: Gras, Moos, Graberde und Pilze mit je 32 Ansichten.
const groundSheet=new Image(),soil=document.createElement('canvas');
groundSheet.src=window.terrainURL||'boden-atlas.png';
let plants=[];
const clinicLights=[[3.44,4],[2,2.44],[-1,3.56],[-4,2.44],[-5.56,1],[-3,-.56],[0,.56],[3,-.56],[5.56,-2],[3,-3.56],[-1,-2.44],[-4.44,-4]];
function borderGround(ctx,random){
 plants=[];
 ctx.fillStyle='#986a50';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<3200;i++){
  ctx.fillStyle=i%2?'#ffb96c21':'#3e252929';
  ctx.beginPath();ctx.ellipse(random()*17-8.5,random()*13-6.5,random()*.46,random()*.29,random()*3,0,7);ctx.fill()
 }
 const road=new Path2D();
 for(const r of routes){
  road.moveTo(...route[r[0]]);
  for(let n=1;n<=(r.length-1)*12;n++)road.lineTo(...railPoint(r,n/12))
 }
 road.moveTo(0,3);road.lineTo(0,6.6);
 ctx.lineJoin=ctx.lineCap='round';
 for(const [w,c] of [[1.38,'#492d29'],[1.27,'#bba38a'],[1.12,'#37323e'],[1.02,'#5e5661']]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(road)
 }
 ctx.lineCap='butt';ctx.setLineDash([.39,.31]);ctx.strokeStyle='#ffedbd';ctx.lineWidth=.07;ctx.stroke(road);ctx.setLineDash([]);
 for(let i=0;i<310;i++){
  let x=random()*17-8.5,y=random()*13-6.5;
  ctx.beginPath();ctx.moveTo(x,y);
  for(let j=0;j<4;j++)ctx.lineTo(x+=random()*.22-.08,y+=random()*.17);
  ctx.strokeStyle='#27192685';ctx.lineWidth=.014;ctx.stroke()
 }
 for(let i=0;i<12000;i++){
  ctx.fillStyle=i%2?'#24192a42':'#ffce9129';ctx.fillRect(random()*17-8.5,random()*13-6.5,.04,.027)
 }
}
function radioGround(ctx,random){
 plants=[];
 ctx.fillStyle='#bdcef7';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<3200;i++){
  ctx.fillStyle=['#ffffff24','#829ee91c','#e6aafa20','#8dffe922'][i%4];
  ctx.beginPath();ctx.ellipse(random()*17-8.5,random()*13-6.5,.1+random()*.72,random()*.3,-.25,0,7);ctx.fill()
 }
 const road=new Path2D();
 for(const r of routes){
  road.moveTo(...route[r[0]]);
  for(let n=1;n<=(r.length-1)*12;n++)road.lineTo(...railPoint(r,n/12))
 }
 ctx.lineJoin=ctx.lineCap='round';
 for(const [w,c] of [[1.35,'#7c91ce'],[1.25,'#efffff'],[1.01,'#44659e'],[.93,'#7096d1'],[.58,'#4268ac'],[.39,'#719fdd']]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(road)
 }
 ctx.setLineDash([.038,.09]);ctx.strokeStyle='#e6fcff66';ctx.lineWidth=.64;ctx.stroke(road);ctx.setLineDash([]);
 for(let i=0;i<2200;i++){
  ctx.fillStyle='#ffffff88';ctx.fillRect(random()*17-8.5,random()*13-6.5,.042,.022)
 }
}
function quarryGround(ctx,random){
 plants=[];
 ctx.fillStyle='#bd7143';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<5600;i++){
  ctx.fillStyle=i%2?'#ffcd731c':'#642e281d';
  ctx.beginPath();ctx.arc(random()*17-8.5,random()*13-6.5,random()*.33,0,7);ctx.fill()
 }
 const road=new Path2D();
 for(const r of routes){
  road.moveTo(...route[r[0]]);
  for(let n=1;n<=(r.length-1)*10;n++)road.lineTo(...railPoint(r,n/10))
 }
 ctx.lineJoin=ctx.lineCap='round';
 for(const [w,c] of [[1.14,'#71332b66'],[1,'#975032'],[.87,'#e49c56'],[.67,'#ffc975'],[.51,'#df9654'],[.42,'#f8bc6e']]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(road)
 }
 for(let i=0;i<12500;i++){
  ctx.fillStyle=i%2?'#64272335':'#ffe89955';
  ctx.fillRect(random()*17-8.5,random()*13-6.5,.015+random()*.06,.03)
 }
 if(world)for(const [x,y] of tiles)if(quarryGap(x,y))ctx.clearRect(x-.505,y-.505,1.01,1.01)
}
function campGround(ctx,random){
 plants=[];
 ctx.fillStyle='#41442d';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<5000;i++){
  ctx.fillStyle=i%2?'#bfa14b19':'#151b2a25';ctx.beginPath();
  ctx.arc(random()*17-8.5,random()*13-6.5,random()*.36,0,7);ctx.fill()
 }
 const road=new Path2D();
 for(const r of routes){
  road.moveTo(...route[r[0]]);
  for(let n=1;n<=(r.length-1)*10;n++)road.lineTo(...railPoint(r,n/10))
 }
 ctx.lineJoin=ctx.lineCap='round';
 for(const [w,col] of [[1.38,'#26262a'],[1.27,'#644336'],[1.06,'#976445'],[.76,'#684335'],[.56,'#ac7652'],[.4,'#654033'],[.23,'#966445']]){
  ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(road)
 }
 for(let n=0;n<18000;n++){
  ctx.fillStyle=n%2?'#14132144':'#d6a75738';
  ctx.fillRect(random()*17-8.5,random()*13-6.5,random()*.076,.024)
 }
 for(const [x,y] of route)for(let j=0;j<20;j++){
  ctx.fillStyle='#35232952';ctx.fillRect(x+random()-.5,y+random()-.5,.07,.045)
 }
 for(const [x,y] of [[-7,1],[7,1],[-4,-6],[4,6],[-4,3],[4,3],[0,-5]]){
  const g=ctx.createRadialGradient(x,y,0,x,y,1.58);
  g.addColorStop(0,'#ffb541a0');g.addColorStop(1,'#ffad2200');
  ctx.fillStyle=g;ctx.fillRect(x-1.6,y-1.6,3.2,3.2)
 }
}
function railGround(ctx,random){
 plants=[];
 ctx.fillStyle='#565944';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<6200;i++){
  ctx.fillStyle=i%2?'#20203820':'#b9ad6621';ctx.beginPath();
  ctx.arc(random()*17-8.5,random()*13-6.5,random()*.23,0,7);ctx.fill()
 }
 const tracks=routes.map(track=>{
  const line=[];
  for(let n=0;n<=(track.length-1)*12;n++){
   const d=n/12,[x,y]=railPoint(track,d);
   const [u,v]=railPoint(track,d+.001);
   line.push({x,y,a:Math.atan2(v-y,u-x)})
  }
  return line
 });
 function stroke(line,offset,width,col){
  ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();
  for(const {x,y,a} of line)ctx.lineTo(x-offset*Math.sin(a),y+offset*Math.cos(a));
  ctx.stroke()
 }
 for(const line of tracks)stroke(line,0,1.08,'#47404a');
 for(const line of tracks)for(const {x,y} of line){
  for(let j=0;j<20;j++){
   ctx.fillStyle=j%2?'#b29b8c5c':'#17142766';ctx.beginPath();
   ctx.arc(x+random()*1.14-.57,y+random()*1.14-.57,random()*.052,0,7);ctx.fill()
  }
 }
 for(const line of tracks)for(let i=0;i<line.length;i+=3){
  const {x,y,a}=line[i];ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.fillStyle='#251d29';ctx.fillRect(-.08,-.43,.17,.89);
  ctx.fillStyle='#966047';ctx.fillRect(-.07,-.42,.12,.84);
  ctx.fillStyle='#cd9368';ctx.fillRect(-.07,-.42,.026,.84);ctx.restore()
 }
 for(const [w,col] of [[.118,'#231e30'],[.076,'#b27c5e'],[.036,'#ffe0ae']])
  for(const line of tracks)for(const d of [-.282,.282])stroke(line,d,w,col)
}
function plantGround(ctx,random){
 plants=[];
 for(const [x,y] of tiles){
  if(effluent(x,y)&&!walls.has(key(x,y)))continue;
  const n=Math.floor(random()*18);
  ctx.fillStyle='rgb('+(106+n)+','+(88+n)+','+(99+n)+')';
  ctx.fillRect(x-.5,y-.5,1,1);
  ctx.strokeStyle='#40344299';ctx.lineWidth=.016;ctx.strokeRect(x-.5,y-.5,1,1);
  for(let i=0;i<80;i++){
   ctx.fillStyle=i%2?'#211a2426':'#e2cbba20';
   ctx.fillRect(x+random()-.5,y+random()-.5,random()*.085,.018)
  }
  ctx.beginPath();ctx.moveTo(x-.48,y-.46);
  for(let i=0;i<5;i++)ctx.lineTo(x-.46+i*.088,y-.48+random()*.19+i*.04);
  ctx.stroke()
 }
 for(const [x,y] of route){
  ctx.fillStyle='#241e2e';ctx.fillRect(x-.5,y-.5,1,1);
  ctx.fillStyle='#765675';ctx.fillRect(x-.47,y-.47,.94,.94);
  ctx.fillStyle='#35283e';
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   ctx.beginPath();ctx.arc(x+a*.1,y+b*.1,.036,0,7);ctx.fill()
  }
 }
 for(const [x,y] of chemicalDrums)for(let j=0;j<20;j++){
  ctx.fillStyle='#b8d72288';ctx.beginPath();
  ctx.ellipse(x+random()-.5,y+random()-.5,.17*random(),.075,0,0,7);ctx.fill()
 }
}
function hallGround(ctx,random){
 plants=[];
 ctx.fillStyle='#82702d';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<6300;i++){
  ctx.fillStyle=i%2?'#e4ad4417':'#343b1719';
  ctx.beginPath();ctx.arc(random()*17-8.5,random()*13-6.5,random()*.23,0,7);ctx.fill()
 }
 for(let n=0;n<4400;n++){
  ctx.fillStyle=n%2?'#f2cd6044':'#47421b44';ctx.fillRect(random()*17-8.5,random()*13-6.5,.04,.027)
 }
 const paths=new Path2D();
 for(const r of routes){
  const pts=r.map(id=>route[id]);
  paths.moveTo(Math.sign(pts[0][0])*8.5,6);
  for(let j=1;j<pts.length-1;j++){
   const [x,y]=pts[j],[u,v]=pts[j+1];paths.arcTo(x,y,u,v,.46)
  }
  paths.lineTo(0,-4)
 }
 ctx.fillStyle='#9f6254';ctx.beginPath();ctx.ellipse(0,4,2.69,2.5,0,0,7);ctx.fill();
 for(const [w,col] of [[.98,'#583432'],[.93,'#dda896'],[.86,'#963c45'],[.79,'#c38d77']]){
  ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(paths)
 }
 const paving=document.createElement('canvas');
 paving.width=soil.width;paving.height=soil.height;
 const p=paving.getContext('2d');p.setTransform(ctx.getTransform());
 for(let j=0;j<39;j++)for(let i=0;i<37;i++){
  const n=Math.floor(random()*22),x=-9+i*.5+(j%2)*.25,y=-6.5+j*.35;
  p.fillStyle='rgb('+(206+n)+','+(164+n)+','+(147+n)+')';
  p.beginPath();p.roundRect(x,y,.49,.34,.028);p.fill();
  if(random()<.2){
   p.strokeStyle='#7f41344a';p.lineWidth=.013;p.beginPath();p.moveTo(x,y);p.lineTo(x+.13,y+.22);p.lineTo(x+.28,y+.18);p.stroke()
  }
 }
 p.globalCompositeOperation='destination-in';p.lineWidth=.79;p.stroke(paths);
 ctx.drawImage(paving,-8.5,-6.5,17,13)
}
function townGround(ctx,random){
 plants=[];
 ctx.fillStyle='#81733d';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<4500;i++){
  ctx.fillStyle=i%2?'#e4b74b15':'#412b251a';
  ctx.beginPath();ctx.arc(random()*17-8.5,random()*13-6.5,random()*.29,0,7);ctx.fill()
 }
 function cobbles(light,ctx=soil.getContext('2d')){
  for(let j=0;j<68;j++)for(let i=0;i<59;i++){
   const n=Math.floor(random()*26)+(light?48:0);
   ctx.fillStyle='rgb('+(123+n)+','+(96+n)+','+(95+n)+')';
   ctx.beginPath();ctx.roundRect(-8.8+i*.31+(j%2)*.155,-6.53+j*.2,.295,.185,.035);ctx.fill()
  }
 }
 ctx.save();ctx.beginPath();ctx.ellipse(0,4,5.75,4.14,0,0,7);ctx.fillStyle='#59404b';ctx.fill();ctx.clip();cobbles(false);ctx.restore();
 const paving=document.createElement('canvas');
 paving.width=soil.width;paving.height=soil.height;
 const p=paving.getContext('2d');p.setTransform(ctx.getTransform());cobbles(true,p);
 const lane=new Path2D();
 for(const r of routes){
  const pts=r.map(id=>route[id]);
  lane.moveTo(Math.sign(pts[0][0])*8.5,-4);
  for(let j=1;j<pts.length-1;j++){
   const [x,y]=pts[j],[u,v]=pts[j+1];lane.arcTo(x,y,u,v,.72)
  }
  lane.lineTo(0,-4)
 }
 for(const [w,col] of [[1.27,'#56363a'],[1.19,'#9b8073'],[1.04,'#775f5c']]){
  ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(lane)
 }
 p.globalCompositeOperation='destination-in';p.lineWidth=1.04;p.stroke(lane);
 ctx.drawImage(paving,-8.5,-6.5,17,13);
 for(let i=0;i<610;i++){
  const x=random()*17-8.5,y=random()*13-6.5;
  if(walls.has(key(Math.round(x),Math.round(y))))continue;
  ctx.fillStyle=['#bc4423','#d87829','#fac151','#a53720'][i%4];
  ctx.beginPath();ctx.ellipse(x,y,.035+random()*.045,.026,random()*6,0,7);ctx.fill()
 }
 for(const [x,y] of townLamps){
  const glow=ctx.createRadialGradient(x,y,0,x,y,1.2);
  glow.addColorStop(0,'#ffb341cd');glow.addColorStop(1,'#ffad3200');
  ctx.fillStyle=glow;ctx.fillRect(x-1.2,y-1.2,2.4,2.4)
 }
}
const townLamps=[[-7.6,-2],[7.6,-2],[-5.65,2.59],[5.65,2.59],[-.66,-2.14],[.66,-2.14],[-2.8,5.95],[2.8,5.95]];
function stationGround(ctx,random){
 plants=[];
 ctx.fillStyle='#414339';ctx.fillRect(-8.5,-6.5,17,13);
 for(const [x,y] of tiles){
  const n=Math.floor(random()*18);
  ctx.fillStyle='rgb('+(80+n)+','+(76+n)+','+(90+n)+')';
  const gap=random()<.35?.065:.012;
  ctx.fillRect(x-.5+gap,y-.5+gap,1-gap*2,1-gap*2);
  if(gap>.03){
   for(let i=0;i<42;i++){
    ctx.fillStyle=i%2?'#65723d':'#788552';
    ctx.fillRect(x-.52+random()*.1,y-.5+random(),.035,.04)
   }
  }
  ctx.beginPath();ctx.moveTo(x-.48,y+.46);
  for(let i=0;i<5;i++)ctx.lineTo(x-.44+i*.1,y+.48-random()*.2-i*.04);
  ctx.strokeStyle='#19182d6b';ctx.lineWidth=.014;ctx.stroke()
 }
 ctx.beginPath();ctx.moveTo(-8.5,5);
 const points=routes[0].map(id=>route[id]);
 for(let j=1;j<points.length-1;j++){
  const [x,y]=points[j],[a,b]=points[j+1];ctx.arcTo(x,y,a,b,.42)
 }
 ctx.lineTo(5,-3.3);
 for(const [width,col] of [[1.24,'#252137'],[1.16,'#a09aa8'],[1.04,'#ffb326'],[.93,'#72687c']]){
  ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()
 }
 for(let j=0;j<90;j++){
  const x=random()*17-8.5,y=random()*13-6.5;
  for(let n=0;n<28;n++){
   ctx.fillStyle=n%2?'#75a9f02e':'#cac9ff18';
   ctx.fillRect(x+random()*.38,y+random()*.31,.06+random()*.19,.018)
  }
 }
 for(let i=0;i<23000;i++){
  ctx.fillStyle=i%2?'#d7ccef23':'#160f282b';ctx.fillRect(random()*17-8.5,random()*13-6.5,.015+random()*.08,.018)
 }
 for(const [x,y] of [...transformers,[5,-3],[-6,-4]]){
  for(const d of [-1,1]){
   const X=x+d*1.35,Y=y+1.4;
   const glow=ctx.createRadialGradient(X,Y,0,X,Y,1.25);
   glow.addColorStop(0,'#ffac4fbb');glow.addColorStop(1,'#ff974500');
   ctx.fillStyle=glow;ctx.fillRect(X-1.25,Y-1.25,2.5,2.5)
  }
 }
 for(const [x,y] of points){
  ctx.fillStyle='#443849aa';ctx.fillRect(x-.008,y-.43,.016,.86);
  for(let j=0;j<20;j++){
   ctx.fillStyle=x%2?'#9bc7ff45':'#ffc78450';
   ctx.fillRect(x-.18+random()*.32,y-.44+random()*.83,.04+random()*.12,.02)
  }
 }
}
function clinicGround(ctx,random){
 plants=[];
 ctx.fillStyle='#445842';ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<3200;i++){
  ctx.fillStyle=i%2?'#869f691a':'#122e321a';ctx.beginPath();
  ctx.arc(random()*17-8.5,random()*13-6.5,random()*.36,0,7);ctx.fill()
 }
 for(const [x,y] of tiles)if(Math.abs(x)>5||Math.abs(y)>4){
  ctx.fillStyle='#344052';ctx.fillRect(x-.5,y-.5,1,1);
  ctx.strokeStyle='#202e4160';ctx.lineWidth=.014;ctx.strokeRect(x-.5,y-.5,1,1);
  if((x>=6&&y<=-4)||(x<=-6&&y>=3)){
   ctx.fillStyle='#bac9be';ctx.fillRect(x-.48,y-.5,.04,1)
  }
 }
 // Die abgerundeten Bordsteine bleiben innerhalb der Wegfelder.
 ctx.beginPath();ctx.moveTo(4,6.5);
 const points=routes[0].map(id=>route[id]);
 for(let j=1;j<points.length-1;j++){
  const [x,y]=points[j],[a,b]=points[j+1];
  ctx.arcTo(x,y,a,b,.85)
 }
 ctx.lineTo(-5,-6.5);
 for(const [width,col] of [[1.24,'#1c2635'],[1.16,'#a9b5b4'],[1.07,'#ac4147'],[1,'#273248']]){
  ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()
 }
 for(let i=0;i<21500;i++){
  const x=random()*17-8.5,y=random()*13-6.5;
  ctx.fillStyle=i%2?'#abcbdb22':'#0919313b';
  ctx.fillRect(x,y,random()*.09,.02)
 }
 for(const [x,y] of points){
  for(let i=0;i<32;i++){
   ctx.fillStyle='#78bdff27';ctx.fillRect(x+random()*.8-.45,y+random()*.85-.4,.03+random()*.13,.02)
  }
 }
 for(const [x,y] of [[-6,4],[7,2],[-3,-5],[2,3],[-5,1]]){
  for(let j=0;j<20;j++){
   ctx.fillStyle='#701d2eb0';ctx.beginPath();ctx.arc(x+random()*.7-.35,y+random()*.36-.18,random()*.09,0,7);ctx.fill()
  }
 }
 for(const [x,y] of [[6,-4.32],[7,-4.32],[-7,3.38],[-7,-1],[7,4],[7,1]]){
  const g=ctx.createRadialGradient(x,y,0,x,y,1.3);
  g.addColorStop(0,'#52dcebaa');g.addColorStop(1,'#52dceb00');
  ctx.fillStyle=g;ctx.fillRect(x-1.3,y-1.3,2.6,2.6)
 }
 for(const [x,y] of [[-5,-5.7],...clinicLights]){
  const g=ctx.createRadialGradient(x,y,0,x,y,1);
  g.addColorStop(0,y===-5.7?'#81ff64cb':'#ff343788');g.addColorStop(1,'#00000000');
  ctx.fillStyle=g;ctx.fillRect(x-1,y-1,2,2);
  for(let n=0;n<40;n++){
   ctx.fillStyle=y===-5.7?'#81ff6438':'#ff565834';ctx.fillRect(x+random()*.24-.36,y+random()*.76,.05+random()*.2,.018)
  }
 }
}
function prepareGround(){
 paintTerrain();
 if(!config.arrows||mission>=7)return;
 // Wegmarkierungen gehören zur Bodentextur, damit Modelle sie verdecken.
 const ctx=soil.getContext('2d'),scale=soil.width/(2*RX+1);
 ctx.save();
 ctx.setTransform(scale,0,0,scale,soil.width/2,soil.height/2);
 ctx.fillStyle=mission===5?'#9b5048':'#ffd4a2';
 for(const track of routes)for(let i=0;i<track.length-1;i+=2){
  if(mission===5&&links[track[i]].length>2)continue;
  const [x,y]=route[track[i]],[a,b]=route[track[i+1]],u=a-x,v=b-y;
  ctx.beginPath();
  ctx.moveTo(x+.2*u,y+.2*v);
  ctx.lineTo(x-.13*u+.15*v,y-.13*v+.15*u);
  ctx.lineTo(x-.13*u-.15*v,y-.13*v-.15*u);
  ctx.fill()
 }
 ctx.restore()
}
function paintTerrain(){
 let seed=1199+mission*311;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const scale=88;
 soil.width=(RX*2+1)*scale;soil.height=(RY*2+1)*scale;
 const ctx=soil.getContext('2d');
 ctx.translate(soil.width/2,soil.height/2);ctx.scale(scale,scale);
 if(mission===11)return borderGround(ctx,random);
 if(mission===10)return radioGround(ctx,random);
 if(mission===9)return quarryGround(ctx,random);
 if(mission===8)return campGround(ctx,random);
 if(mission===7)return railGround(ctx,random);
 if(mission===6)return plantGround(ctx,random);
 if(mission===5)return hallGround(ctx,random);
 if(mission===4)return townGround(ctx,random);
 if(mission===2)return stationGround(ctx,random);
 if(mission===1)return clinicGround(ctx,random);
 if(mission===3){
  plants=[];
  for(const [x,y] of tiles)if(dry(x,y)){
   const n=Math.floor(random()*15);
   ctx.fillStyle='rgb('+(80+n)+','+(92+n)+','+(98+n)+')';
   ctx.fillRect(x-.5,y-.5,1,1);
   ctx.strokeStyle='#344350';ctx.lineWidth=.016;ctx.strokeRect(x-.5,y-.5,1,1);
   for(let j=0;j<90;j++){
    ctx.fillStyle=j%2?'#1515192f':'#eefaff24';
    ctx.fillRect(x+random()-.5,y+random()-.5,random()*.08,.018)
   }
  }
  ctx.lineJoin='round';ctx.lineCap='square';
  for(const [width,col] of [[.96,'#232933'],[.87,'#e1a239'],[.78,'#303a45']]){
   ctx.strokeStyle=col;ctx.lineWidth=width;
   for(const track of routes){
    ctx.beginPath();for(const id of track)if(route[id][1]<=4)ctx.lineTo(...route[id]);ctx.stroke()
   }
  }
  for(const [x,y] of route)for(let j=0;j<60;j++){
   ctx.fillStyle='#cedce513';ctx.fillRect(x+random()*.78-.39,y+random()*.78-.39,.045,.02)
  }
  return
 }
 ctx.fillStyle=missions[mission][5];ctx.fillRect(-8.5,-6.5,17,13);
 for(let i=0;i<240;i++){
  const x=random()*17-8.5,y=random()*13-6.5,r=.4+random()*2;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,['#97ac483d','#071c2f66','#284c3577'][i%3]);g.addColorStop(1,'#18362800');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();
 for(const track of routes)track.forEach((v,j)=>j?ctx.lineTo(...route[v]):ctx.moveTo(...route[v]));
 for(const [w,color] of [[1.14,'#142d3090'],[1.02,'#684d42'],[.93,'#916b52'],[.8,'#af8361'],[.62,'#bb906e']]){
  ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 }
 for(let i=0;i<10500;i++){
  let x=random()*17-8.5,y=random()*13-6.5;
  ctx.fillStyle=i%3?'#131a2926':'#fff6b729';
  ctx.beginPath();ctx.ellipse(x,y,.012+random()*.046,.009+random()*.018,random()*3,0,Math.PI*2);ctx.fill()
 }
 plants=[];
 for(const [tx,ty] of tiles){
  if(blockedGround(tx,ty)||walls.has(key(tx,ty)))continue;
  const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>walls.has(key(tx+a,ty+b)));
  const group=Math.sin(tx*1.54+ty*.64+mission)+Math.cos(ty*1.73-tx*.75);
  const scatter=(kind,size,spread=.25)=>plants.push({tx,ty,x:tx+(random()-.5)*spread*2,y:ty+(random()-.5)*spread*2,kind,size,turn:Math.floor(random()*32)});
  if(group<-.6&&random()<.65){
   scatter(1,.65+random()*.38,.15);scatter(1,.32+random()*.19,.35)
  }
  if(random()<(edge?.76:.39+group*.16)){
   scatter(0,.52+random()*.42,.16);
   if(random()<.4)scatter(0,.3+random()*.26,.31)
  }
  if(random()<.055)scatter(3,.74+random()*.26,.18)
 }
 for(let x=-8;x<=8;x+=2)for(let y of [-7,7]){
  plants.push({x,y,kind:2,size:1.75,turn:Math.floor(random()*32)});
  plants.push({x:x+.36,y:y-Math.sign(y)*.12,kind:1,size:.78,turn:0})
 }
 for(let x of [-9,9])for(let y of [-1,1])plants.push({x,y,kind:2,size:1.7,turn:4})
}
function drawGround(){
 c.save();c.translate(W/2+panX,H*.51+panY);c.transform(S*A,S*B*.62,-S*B,S*A*.62,0,0);
 if(mission===6){c.fillStyle="#a5da17";c.fillRect(-8.5,-6.5,17,13)}
 c.drawImage(soil,-8.5,-6.5,17,13);c.restore();
 if(groundSheet.naturalWidth){
  const occupied=new Set();
  for(const g of guns)if(!g.unit){
   if(g.i===3)for(let a of [-.5,.5])for(let b of [-.5,.5])occupied.add(key(g.x+a,g.y+b));
   else occupied.add(key(g.x,g.y))
  }
  for(const p of plants){
   if(p.tx!=null&&occupied.has(key(p.tx,p.ty)))continue;
   const [u,v]=proj(p.x,p.y),d=Math.round(angle*16/Math.PI+p.turn)&31,w=p.size*S;
   c.drawImage(groundSheet,128*(d%8),128*(p.kind*4+Math.floor(d/8)),128,128,u-w/2,v-w/2,w,w)
  }
 }
 drawBuildGrid()
}
function drawBuildGrid(){
 if(pick==null||pick<0||missing(pick))return;
 for(const [x,y] of tiles){
  if(!valid(x,y,pick))continue;
  const bonus=tower(pick)&&pick!==catcher?spacingBonus({i:pick,x,y}):null;
  const colors=bonus===0?['#ffac3930','#ffbe76ae']:bonus===10?['#ffe55e24','#ffe97ba8']:['#aaff681c','#d5ffd389'];
  poly(square(x,y,.02,.47),...colors);
  if(bonus!==null&&hover&&hover[0]===x&&hover[1]===y){
   const [u,v]=proj(x,y);
   c.save();c.textAlign='center';c.font='bold 12px system-ui';
   c.fillStyle='#06101be8';c.fillRect(u-26,v-34,52,19);
   c.fillStyle=bonus===20?'#cbff70':bonus?'#ffe97b':'#ffbe76';
   c.fillText('+'+bonus+' %',u,v-20);c.restore()
  }
 }
}
const productionPeriod=5;
function isProducer(g){return g.i===prison||g.i===3||g.i===4}
const badgeIcons={};
function badgeIcon(id){
 if(!badgeIcons[id]){
  const art={
   net:'<g fill="none" stroke="#81edff" stroke-width="2"><circle cx="7" cy="7" r="5.5"/><path d="M11 11l4 4M5 2v10M9 2v10M2 7h10"/></g>',
   full:'<path fill="none" stroke="#ffae49" stroke-width="2" d="M4 8V5a4 4 0 0 1 8 0v3"/><rect x="1" y="7" width="14" height="9" rx="2" fill="#ffae49"/><path stroke="#271931" stroke-width="2" d="M8 9v5"/>',
   missing:'<path stroke="#ff7761" stroke-width="3" d="M2 2l12 12M14 2L2 14"/>'
  };
  if(!art[id])return $(id).parentElement.querySelector('.resource');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 16 16');svg.innerHTML=art[id]
  svg.setAttribute('width',48);svg.setAttribute('height',48);
  const img=badgeIcons[id]=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
 }
 return badgeIcons[id]
}
function productionBox(g){
 const [x,y]=proj(g.x,g.y,g.i===3?2.45:g.i===catcher?1.69:1.55);
 const width=g.i===prison?46:g.i===catcher?40:32,height=17;
 return {left:Math.max(2,Math.min(W-width-2,x-width/2)),top:Math.max(g.i===catcher?21+upgradeSpace(g):2,y-height-2),width,height}
}
function drawProduction(g){
 const {left,top,width,height}=productionBox(g);
 const jail=g.i===prison,arm=g.i===catcher;
 let icon=g.i===3?'cash':'bone',color=g.i===3?'#ffb052':'#ffefcc';
 let progress=production/productionPeriod,label='',detail='';
 if(arm){
  const state=catchStatus(g);
  icon=state.warning?(needsPrison(catcher)?'missing':'full'):'net';
  progress=state.progress;label=String(state.remaining);
  color=state.warning||!state.remaining?'#ffb052':progress<1?'#5cdbff':'#aaff65';
  detail=state.warning||Math.ceil(state.seconds)+' s'
 }else if(jail){
  const elapsed=g.inmates.reduce((best,p)=>p.travel>0?best:Math.max(best,p.time),-1);
  progress=Math.max(0,elapsed/custody(3));
  icon='brains';color='#ff8ead';label=g.inmates.length+'/'+custody(1);
  detail=elapsed<0?'':Math.max(1,Math.ceil(custody(3)-elapsed))+' s'
 }else detail=Math.max(1,Math.ceil(productionPeriod-production))+' s';
 c.save();c.translate(left,top);
 c.fillStyle='#081522f2';c.beginPath();c.roundRect(0,0,width,height,5);c.fill();
 const img=badgeIcon(icon);
 if(img.naturalWidth)c.drawImage(img,label?2:width/2-6,0,12,12);
 c.font='bold 10px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=jail&&g.inmates.length>=custody(1)?'#ffb052':'#fff5df';
 if(label)c.fillText(label,(width+13)/2,6.5,width-15);
 c.fillStyle='#354657';c.fillRect(3,12,width-6,3);
 c.fillStyle=color;c.fillRect(3,12,(width-6)*Math.min(1,progress),3);
 if(detail&&hover&&!drag&&covers(g,...hover)){
  if(arm)c.translate(0,-19);
  const w=c.measureText(detail).width+10;
  c.fillStyle='#081522f5';c.fillRect((width-w)/2,-16,w,15);
  c.fillStyle='#fff5df';c.fillText(detail,width/2,-8)
 }
 c.restore()
}
let world=null;
try{world=createWorld()}catch(error){console.warn('3D-Ansicht nicht verfügbar',error)}
function drawCloud(f){
 const age=1.5-f.t;
 if(age<.08)return;
 const [x,y]=proj(f.b.x,f.b.y,.38);
 const size=S*1.2*Math.min(1,.32+age*2.7);
 c.save();c.translate(x,y);
 c.globalAlpha=Math.min(1,f.t*1.7);
 c.scale(size,size*.66);
 const mist=c.createRadialGradient(0,0,0,0,0,1);
 mist.addColorStop(0,'#e2ff5277');mist.addColorStop(.68,'#86fa3888');mist.addColorStop(1,'#44b82300');
 c.fillStyle=mist;c.fillRect(-1,-1,2,2);
 if(config.particles){
  for(let i=0;i<10;i++){
   const a=i*2.4+age*.6,r=.27+.49*(i%4)/3;
   const u=Math.cos(a)*r,v=Math.sin(a)*r-age*.21;
   c.beginPath();c.arc(u,v,.28+.08*Math.sin(i+age*4),0,2*Math.PI);
   c.fillStyle=i%2?'#b4ff432f':'#65db341f';c.fill();
   const rise=(age*.8+i*.37)%1;
   c.beginPath();c.arc(u,v-rise*.6,.018+.035*(1-rise),0,2*Math.PI);
   c.strokeStyle='#e6ff93cc';c.lineWidth=.016;c.stroke()
  }
 }
 c.restore()
}
function drawMortar(f){
 const k=Math.max(.78,Math.min(2.4,S/48));
 c.save();
 if(f.kind==='burst'){
  const p=Math.min(1,1-f.t/.36);
  const [x,y]=proj(f.b.x,f.b.y,.06);
  c.translate(x,y);c.scale(1,.62);
  c.globalAlpha=1-p;
  const radius=S*f.radius*Math.sqrt(Math.max(.01,p));
  const flash=c.createRadialGradient(0,0,0,0,0,radius);
  flash.addColorStop(0,'#ffffb9');flash.addColorStop(.55,'#acff3d8f');flash.addColorStop(1,'#73e42e00');
  c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle=flash;c.fill();
  c.lineWidth=2*k;c.strokeStyle='#c8ff6d';c.stroke();
  if(config.particles)for(let i=0;i<13;i++){
   const a=i*2.4,r=radius*(.45+i%5*.12);
   c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r-4*p*(1-p)*S*(.4+i%3*.4),k*(3-p*2),0,Math.PI*2);
   c.fillStyle=i%2?'#efff8d':'#92df38';c.fill()
  }
 }else{
  const [x,y,z]=f.origin??=(world?world.shotOrigin(f.a):[f.a.x,f.a.y,1]);
  const p=1-f.t/f.duration;
  // Parabel in Weltkoordinaten, damit der Bogen beim Drehen senkrecht bleibt.
  const point=t=>proj(x+(f.b.x-x)*t,y+(f.b.y-y)*t,z*(1-t)+.18*t+4*t*(1-t)*17*f.duration*f.duration);
  if(config.particles)for(let i=8;i>0;i--){
   const t=p-i*.026;if(t<0)continue;
   const [u,v]=point(t);
   c.globalAlpha=(9-i)*.09;c.fillStyle='#beff48';c.beginPath();c.arc(u,v,k*(5-i*.45),0,Math.PI*2);c.fill()
  }
  c.globalAlpha=1;c.translate(...point(p));c.rotate(p*7);
  c.scale(k,k);c.shadowColor='#9bff32';c.shadowBlur=9;
  c.fillStyle='#273040';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();
  c.shadowBlur=0;c.fillStyle='#bcff39';c.beginPath();c.arc(0,0,4.6,0,Math.PI*2);c.fill();
  c.fillStyle='#344037';c.fillRect(-6,-1.2,12,2.4);
  c.fillStyle='#fffcc3';c.fillRect(-2,-4,3,2)
 }
 c.restore()
}
function drawNet(f){
 const [x,y,z]=f.origin??=(world?world.shotOrigin(f.a):[f.a.x,f.a.y,.7]);
 const p=Math.min(1,(.5-f.t)/.34),close=Math.max(0,1-f.t/.16);
 const [u,v]=proj(x+(f.b.x-x)*p,y+(f.b.y-y)*p,z*(1-p)+.55*p+2.6*p*(1-p));
 const r=Math.max(12,S*.53)*(.18+.82*Math.sin(p*Math.PI/2)-.38*close);
 c.save();c.translate(u,v);c.rotate((1-p)*-2);
 c.beginPath();
 for(let i=0;i<8;i++)c.lineTo(r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4));
 c.closePath();c.fillStyle='#10394750';c.fill();
 c.lineWidth=3;c.strokeStyle='#112933';c.stroke();
 c.strokeStyle='#66f5da';c.lineWidth=1.6;c.stroke();
 c.save();c.clip();c.rotate(Math.PI/4);c.beginPath();
 for(let i=-2;i<=2;i++){
  const d=i*r/3;
  c.moveTo(d,-r);c.lineTo(d,r);c.moveTo(-r,d);c.lineTo(r,d)
 }
 c.lineWidth=1.2;c.strokeStyle='#abfff3';c.stroke();c.restore();
 for(let i=0;i<8;i++){
  c.beginPath();c.arc(r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),Math.max(1.7,r*.08),0,Math.PI*2);
  c.fillStyle='#ffcf73';c.fill();c.strokeStyle='#46362a';c.lineWidth=1;c.stroke()
 }
 c.restore()
}
function drawShot(f){
 if(f.kind==='fallen'||f.kind==='defeated')return;
 if(f.kind==='mortar'||f.kind==='burst'){drawMortar(f);return}
 if(f.kind==='net'){drawNet(f);return}
 if(f.kind==='cloud'){drawCloud(f);return}
 if(f.kind==='bolt'&&f.t>.22)return;
 const [x,y]=f.jump?proj(f.a.x,f.a.y,.55):proj(...(world?world.shotOrigin(f.a):[f.a.x,f.a.y,1]));
 const [tx,ty]=proj(f.b.x,f.b.y,.55);
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
 const k=Math.max(.85,Math.min(2.4,S/48));
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.lineCap='round';c.lineJoin='round';
 if(f.kind==='strike'){
  const p=1-f.t/.15;
  c.translate(len,0);c.scale(k,k);c.globalAlpha=1-p;
  c.beginPath();c.arc(-6,0,9,-1.3,1.3);c.lineWidth=3;c.strokeStyle=f.color;c.stroke()
 }else if(f.kind==='boneBolt'){
  c.translate(len*Math.min(1,(.2-f.t)/.16),0);c.scale(k,k);
  c.shadowBlur=6;c.shadowColor='#fc33e6';c.fillStyle='#ffedcd';c.fillRect(-7,-1,12,2);
  c.beginPath();c.moveTo(8,0);c.lineTo(1,-3);c.lineTo(1,3);c.closePath();c.fillStyle='#ff72e5';c.fill()
 }else if(f.kind==='nail'){
  const p=Math.min(1,(.2-f.t)/.15);
  const scale=k*(f.heavy?1.5:1);
  c.globalAlpha=Math.min(1,f.t*24);
  c.translate(p*len,0);c.scale(scale,scale);
  if(config.particles){
   const trail=c.createLinearGradient(-24,0,0,0);
   trail.addColorStop(0,'#ffb32b00');trail.addColorStop(1,'#ffdd84ee');
   c.fillStyle=trail;c.fillRect(-24,-1.6,24,3.2)
  }
  c.beginPath();c.moveTo(6,0);c.lineTo(2,-1.45);c.lineTo(-5,-1.45);
  c.lineTo(-5,-3);c.lineTo(-7,-3);c.lineTo(-7,3);c.lineTo(-5,3);
  c.lineTo(-5,1.45);c.lineTo(2,1.45);c.closePath();
  c.strokeStyle='#162638';c.lineWidth=1.8;c.stroke();c.fillStyle='#aec3d9';c.fill();
  c.fillStyle='white';c.fillRect(-5,-1,8,1);
  if(f.heavy){c.fillStyle='#ffc15b';c.fillRect(-5,-1.5,4,3)}
 }else if(f.kind==='bolt'){
  const n=Math.max(3,Math.min(16,Math.ceil(len/(10*k))));
  const phase=Math.floor(clock*32)+f.jump*17;
  c.globalAlpha=Math.min(1,f.t*15);
  c.beginPath();c.moveTo(0,0);
  for(let i=1;i<n;i++){
   const u=i*len/n,v=Math.sin(i*17.1+phase*7.7)*Math.min(len*.14,6*k);
   c.lineTo(u,v);
   if(config.particles&&i%4===2){
    c.lineTo(u+3*k,v*2);c.lineTo(u+9*k,v*2.6);c.moveTo(u,v)
   }
  }
  c.lineTo(len,0);c.shadowBlur=9*k;c.shadowColor=f.chain?'#af66ff':'#139dff';
  c.strokeStyle=f.chain?'#998aff':'#36ccff';c.lineWidth=4*k;c.stroke();
  c.shadowBlur=0;c.strokeStyle='#ebffff';c.lineWidth=1.45*k;c.stroke();
  c.fillStyle='white';c.beginPath();c.arc(len,0,2.4*k,0,Math.PI*2);c.fill()
 }else if(f.kind==='spray'){
  const p=Math.min(1,(.18-f.t)/.11);
  for(let i=0;i<5;i++){
   c.fillStyle=i?'#9df437ae':'#deff72';
   c.beginPath();c.arc(len*Math.max(0,p-i*.065),Math.sin(i*4)*k,Math.max(1,4-i*.62)*k,0,2*Math.PI);c.fill()
  }
 }else{
  c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.shadowBlur=10;c.shadowColor=f.color;
  c.lineWidth=3;c.strokeStyle=f.color;c.stroke()
 }
 c.restore();
 if(!f.kind)dot(f.b.x,f.b.y,.55,.09,f.color)
}
function render(){
if($('city').open||$('brief').open||$('end').open)return;
W=cv.clientWidth;H=cv.clientHeight;let d=Math.min(devicePixelRatio,config.quality);
if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
angle+=(aim-angle)*.18;A=Math.cos(angle);B=Math.sin(angle);S=zoom*Math.min(W/25.4,Math.max(1,H-50)/15.4);
let depth=o=>o.x*B+o.y*A;
if(world){world.draw();drawBuildGrid()}else if(mission===3){
 c.fillStyle='#114856';c.fillRect(0,0,W,H);drawGround();drawBuildGrid();
 poly([[4.5,4.5],[5.5,4.5],[5.5,9],[4.5,9]],'#ac7046');
 poly([[1,9.5],[2,8.5],[6,8.5],[6,10.5],[2,10.5]],'#793e28');
 poly([[3,9.5],[3,9.5,2],[4.5,9.5,1]],'#9feb92')
}else{
poly([[-9.65,-7.65,-.35],[9.65,-7.65,-.35],[9.65,7.65,-.35],[-9.65,7.65,-.35]],'#0c1222','#090c1a',5);
poly([[-9.65,-7.65],[9.65,-7.65],[9.65,7.65],[-9.65,7.65]],'#223d38','#182c2b',2);
drawGround()}
if(config.particles&&mission>=1&&mission<=3){
 c.beginPath();
 for(let i=1;i<=240;i++){
  const y=(i*313.71+clock*(235+i%80))%(H+25);
  const x=(i*721.63+W-y*.29)%W;
  c.moveTo(x,y);c.lineTo(x-3,y+10)
 }
 c.strokeStyle='#c2ebff27';c.lineWidth=1;c.stroke()
}
enemyHits.length=0;
const preview=wave===0||wait>=0?gatePreview(wavePlan[wave]):null;
routes.forEach((track,i)=>{
 const [x,y]=route[track[0]],red=preview?.[i].boss;
 if(!world)poly(square(x,y,.01,.46),red?'#ff1238':preview?'#f9b555':'#e25348')
})
if(mission===11&&!world){dot(0,6,2.4,1.3,'#493338');dot(0,5.6,.72,.7,'#acf638')}
if(mission===10&&!world){dot(0,-3.7,1.52,1.8,'#38517e');dot(0,-3,.65,.7,'#5fffee')}
if(mission===9&&!world){dot(-6,-1,1,1.65,'#df9352');dot(-6,0,.7,.74,'#b8ef46')}
if(mission===8&&!world){
 dot(0,0,0,2.4,'#423e37');dot(0,0,1.1,1.22,'#69715b');dot(0,0,1.4,.74,'#b8ef46')
}
if(mission===7&&!world){
 dot(6.5,2.45,0,2.95,'#745046');
 poly([[5,3],[7,0],[8,1],[6,4]],'#242538');
 dot(5.5,3.5,.9,.72,'#b8ef46')
}
if(mission===6&&!world){
 dot(7,-1,0,1.8,'#603769');dot(7,-1,1,1.5,'#bcff29');dot(7,-1,1.7,.73,'#697c24')
}
if(mission===5&&!world){
 poly([[-8,-4],[8,-4],[8,-4,2],[-8,-4,2]],'#ad7264');
 dot(0,-5,2.1,1.6,'#528982');
 poly([[-.7,-4],[.7,-4],[.7,-2],[-.7,-2]],'#b01434');
 dot(0,4,0,2,'#763e38');dot(0,4,1.5,.75,'#ffc34b')
}
if(mission===2&&!world){
 poly([[3,-3],[7,-3],[7,-3,2],[3,-3,2]],'#454263');
 dot(5,-4,2.1,1.1,'#50d5ff');
 for(const x of [3.5,6.5]){
  poly([[x-.4,-3],[x+.4,-3],[x+.4,-3,3],[x-.4,-3,3]],'#b36d49');
  dot(x,-3,3,.43,'#61eeff')
 }
}
if(mission===1&&!world){
 poly([[-6.3,-6],[-3.7,-6],[-3.7,-6,2],[-6.3,-6,2]],'#839bad');
 poly([[-5.55,-6],[-4.45,-6],[-4.45,-6,1.6],[-5.55,-6,1.6]],'#6aff80');
 dot(-5,-6,2.25,.48,'#d43451')
}
if(!world&&mission!==3)poly(square(baseX,baseY,.01,.49),'#aff566');
if(hover&&!drag){
let [x,y]=hover,g=guns.find(t=>covers(t,x,y));
if((pick!=null||g)&&Math.abs(x)<=RX&&Math.abs(y)<=RY){let [u,v]=proj(x,y),r=S*(g?towerRange(g):reach(pick));
c.beginPath();c.ellipse(u,v,r,r*.62,0,0,7);c.fillStyle='#e2ffd61a';c.fill();c.strokeStyle='#e2ffd687';c.stroke();
let h=pick===3?.5:0;
if(pick<0&&g)poly(square(x,y,.01,.48),'#fc745a88','#fff');
else if(pick!=null&&pick>=0&&!missing(pick)&&valid(x,y,pick))poly(square(x+h,y+h,.01,.48+h),'#caff8c88','#fff')}}
if(world){
 for(const m of [...mobs,...guns]){
  if(!m.work&&(!config.bars||(!m.unit&&m.life===undefined)))continue;
  const [u,v]=proj(m.x,m.y,m.work?world.heights[m.i]+.27:m.boss?1.95:m.unit?(m.i===11?1.77:1.47):1.22);
  const fraction=m.work?1-m.work/m.duration:m.life/m.max;
  c.fillStyle='#111728';c.fillRect(u-13,v,26,5);
  c.fillStyle=m.unit||m.work?'#c3fc78':m.slow>0?'#99cb55':'#ff675a';c.fillRect(u-12,v+1,24*Math.max(0,fraction),3)
 }
}else{
let objects=[...guns,...mobs,...workers.map(w=>({...w,worker:true})),...(mission>=1?[]:[{x:baseX,y:baseY,home:true}])];
for(let j=-8;j<=8;j+=2)for(let y of [-7,7])objects.push({x:j,y,tree:(j+y)%4===0,grave:true});
for(let x of [-9,9])for(let y of [-1,1])objects.push({x,y,grave:true});
for(const f of fx)if(f.kind==='net')objects.push(f.b);
objects.sort((a,b)=>depth(a)-depth(b)).forEach(object)}
for(const jail of guns)if(jail.i===prison)for(const p of jail.inmates)if(p.travel>0){
 if(p.travel>.5)continue;
 const t=p.travel*2,[x,y]=proj(jail.x+(p.x-jail.x)*t,jail.y+(p.y-jail.y)*t,.55+Math.sin(Math.PI*t)*1.25);
 c.save();c.translate(x,y);c.scale(S/50,S/50);
 c.fillStyle='#ff8055';c.fillRect(-6,-4,12,14);
 c.fillStyle='#ffdbab';c.beginPath();c.arc(0,-8,6,0,7);c.fill();
 c.strokeStyle=types[catcher][2];c.lineWidth=2;c.beginPath();c.arc(0,0,16,0,7);
 for(let d of [-7,0,7]){c.moveTo(d,-14);c.lineTo(d,14);c.moveTo(-14,d);c.lineTo(14,d)}
 c.stroke();c.restore()
}
for(const f of fx)drawShot(f);
for(let g of guns)if(tower(g.i)&&!g.work){if(g.frozen)drawFrost(g);towerStars(g);if(canUpgrade(g))upgradeArrow(g)}
const place=gateLayout();
const signs=preview?[]:routes.map((track,j)=>[...route[track[0]],1.5,'TOR'+(routes.length>1?' '+(j+1):''),'#ff9682',j]);
for(let [x,y,z,t,color,gate] of [...signs,[baseX,baseY,world?(mission===5?7.53:mission===4?6.1:mission===1?5.55:mission===2?6.78:mission?2.3:3.3):2,'GRUFT','#cdff89']]){
let [u,v]=proj(x,y,z);
if(gate!=null){
 if(gate===0)t+=' · Welle '+wave+'/'+total;
 const width=gate===0?150:60;
 const {left,top}=place(u-width/2,(mission===1||mission===2||mission===5||(mission===10&&gate===1)||(mission===8&&gate>0)||(mission===6&&gate===1))?proj(x,y)[1]+S*.83:v-18,width,27);
 u=left+width/2;v=top+18;
 c.fillStyle='#0c1526ef';c.fillRect(left,top,width,27)
}
if(t==='GRUFT'){
 if(mission===11){t='STADTFESTUNG';[u,v]=proj(0,9.6)}
 if(mission===10){t='FUNKGRUFT';[u,v]=proj(0,-3.9,6.38)}
 if(mission===9){t='SCHÄDELMINE';[u,v]=proj(-6.55,-1,4.4)}
 if(mission===8){t='BUNKER';[u,v]=proj(0,-.32,5.25)}
 if(mission===7){t='GEISTERLOK';[u,v]=proj(6.7,2.4,5.2)}
 if(mission===6){t='MUTANTENTANK';[u,v]=proj(7.3,-.6,5.6)}
 if(mission===5)t='RATHAUS';
 if(mission===4)t='HERRENHAUS';
 if(mission===2)t='GENERATOR';
 if(mission===1)t='NOTAUFNAHME';
 if(mission===3){t='GEISTERSCHIFF';[u,v]=proj(2.4,11.6,0)}
 u=Math.max(85,Math.min(W-85,u));v=Math.max(16,Math.min(H-20,v));
 if(config.bars){c.fillStyle='#07101c';c.fillRect(u-32,v+3,64,9);
 c.fillStyle=hp>5?'#bafd63':hp>2?'#ffc354':'#ff6557';c.fillRect(u-30,v+5,hp*6,5)}
 t+=' '+hp+'/10'
}
c.font='bold 12px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#141827';c.strokeText(t,u,v);c.fillStyle=color;c.fillText(t,u,v)}
if(config.numbers){
 while(damageLabels.length&&clock-damageLabels[0].t>.72)damageLabels.shift();
 c.save();c.strokeStyle='#111728';c.lineWidth=3;c.textAlign='center';
 for(const hit of damageLabels){
  c.fillStyle=hit.color;
  const age=(clock-hit.t)/.72,[x,y]=proj(hit.x,hit.y,1.45+age*.75);
  c.globalAlpha=1-age*age;c.strokeText(hit.value,x,y);c.fillText(hit.value,x,y)
 }
 c.restore()
}
if(preview)drawCountdown(preview,place);
for(const g of guns)if(!g.work){
 if(isProducer(g)||g.i===catcher)drawProduction(g)
}
}
function grid(e){let r=cv.getBoundingClientRect(),u=(e.clientX-r.left-W/2-panX)/S,v=(e.clientY-r.top-H*.51-panY)/S/.62;return [Math.round(u*A+v*B),Math.round(v*A-u*B)]}
// Safari kann die Zoomgrenze im Viewport ignorieren.
// Auf iOS auch bei zwei kurzen Tippgesten auf dieselbe Stelle den Seitenzoom abfangen.
// Buttons behalten ihre nativen Klicks, die Karte nutzt pointerup.
if(/iPad|iPhone|iPod/.test(navigator.userAgent)||
   (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
 let startTap=null,lastTap=null;
 function resetTap(){startTap=lastTap=null}
 document.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||e.target.closest('button,a,input,select,textarea'))return resetTap();
  const {clientX:x,clientY:y}=e.touches[0];
  startTap={x,y,t:e.timeStamp}
 },{passive:true,capture:true});
 document.addEventListener('touchcancel',resetTap,true);
 document.addEventListener('touchend',e=>{
  if(!startTap||e.touches.length||e.timeStamp-startTap.t>300)return resetTap();
  const {clientX:x,clientY:y}=e.changedTouches[0];
  if(Math.hypot(x-startTap.x,y-startTap.y)>10)return resetTap();
  if(lastTap&&e.timeStamp-lastTap.t<350&&Math.hypot(x-lastTap.x,y-lastTap.y)<32&&e.cancelable)e.preventDefault();
  lastTap={x,y,t:e.timeStamp};
  startTap=null
 },{passive:false,capture:true})
}
function blockPinch(e){
 if(e.type==='touchmove'&&e.touches.length<2)return;
 drag=null;
 if(e.cancelable)e.preventDefault()
}
for(const name of ['gesturestart','gesturechange','touchmove']){
 document.addEventListener(name,blockPinch,{passive:false})
}
function changeZoom(f){
 const old=zoom;zoom=Math.min(3.2,Math.max(.7,zoom*Math.pow(f,config.zoom)));
 panX*=zoom/old;panY*=zoom/old;hover=null
}
$('plus').onclick=()=>changeZoom(1.25);
$('minus').onclick=()=>changeZoom(.8);
$('center').onclick=resetCamera;
cv.onwheel=e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0012))};
// Zwei Finger verschieben und zoomen die Welt unabhängig vom Browserzoom.
let gesture=null;
function touchPair(e){
 const [a,b]=e.touches;
 return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
}
cv.addEventListener('touchstart',e=>{
 if(e.touches.length===2){drag=null;gesture=touchPair(e)}
},{passive:true});
cv.addEventListener('touchmove',e=>{
 if(!gesture||e.touches.length!==2)return;
 const pair=touchPair(e);
 if(gesture.d>0&&pair.d>0)changeZoom(pair.d/gesture.d);
 panX=Math.max(-W*zoom/2,Math.min(W*zoom/2,panX+pair.x-gesture.x));
 panY=Math.max(-H*zoom/2,Math.min(H*zoom/2,panY+pair.y-gesture.y));
 gesture=pair
},{passive:true});
cv.ontouchend=cv.ontouchcancel=()=>{gesture=null};
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
 if(e.button===2){select(null);return}
 if(e.pointerType==='touch'&&!e.isPrimary){drag=null;return}
 drag={x:e.clientX,y:e.clientY,a:angle,enemy:enemyAt(e),pan:e.shiftKey||e.button===1,px:panX,py:panY};cv.setPointerCapture(e.pointerId)
};
cv.onpointermove=e=>{
 const hit=enemyAt(e);
 hover=hit?null:grid(e);cv.style.cursor=hit?'pointer':'';
 if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){drag.moved=true;if(drag.pan){panX=Math.max(-W*zoom/2,Math.min(W*zoom/2,drag.px+e.clientX-drag.x));panY=Math.max(-H*zoom/2,Math.min(H*zoom/2,drag.py+e.clientY-drag.y))}else angle=aim=drag.a+(e.clientX-drag.x)*.009*config.rotation}
};
cv.onpointerup=e=>{
 const press=drag;drag=null;
 if(!press||press.moved)return;
 if(press.pan||e.button===2)return;
 if(press.enemy){showEnemyInfo(press.enemy);return}
 if(enemyAt(e))return;
 if(pick==null||pick===-1){
  const rect=cv.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  const hit=guns.filter(g=>!g.unit).sort((a,b)=>b.x*B+b.y*A-a.x*B-a.y*A).find(g=>{
   const [u,v]=proj(g.x,g.y);
   return Math.abs(x-u)<S*.38&&y<v+S*.16&&y>v-S*(g.i===catcher?1.32:.92)
  });
  if(hit)return build(Math.floor(hit.x),Math.floor(hit.y))
 }
 build(...grid(e))
};
cv.onpointercancel=()=>drag=null;cv.onpointerleave=()=>hover=null;
$('go').onclick=start;$('pause').onclick=()=>paused=!paused;$('speed').onclick=()=>setTempo(speed%3+1);
$('sell').onclick=()=>select(-1);$('next').onclick=goNext;$('reset').onclick=()=>{if(confirm('Mission neu beginnen?')){reset(mission);brief()}};
$('left').onclick=()=>aim-=Math.PI/4;$('right').onclick=()=>aim+=Math.PI/4;
$('end').oncancel=e=>e.preventDefault();
window.onkeydown=e=>{if(settings.open||loadingScreen.open||done||$('enemyInfo').open||$('upgrade').open||$('brief').open||$('city').open||e.ctrlKey||e.altKey||e.metaKey)return;
if(e.key==='Escape'){select(null);return}
const space=e.code==='Space'||e.key===' ';
if(space||e.key.toLowerCase()==='p'){
 e.preventDefault();
 if(!e.repeat)$(space&&!paused?'go':'pause').click();
 return
}
let t=e.key.toLowerCase();if(t==='q'||t==='e')$(t==='q'?'left':'right').click();if(['1','2','3'].includes(t))cards(0,+t-1)};
let last=performance.now(),lastDraw=0;
function frame(now){
 const elapsed=Math.max(0,Math.min(100,now-last));
 last=now;
 requestAnimationFrame(frame);
 if(settings.open)return;
 advanceTime(elapsed*speed);
 const interval=config.fps?1000/config.fps:0;
 if(now-lastDraw+.1<interval)return;
 lastDraw=interval?now-((now-lastDraw+.1)%interval):now;
 render();ui()
}
async function startGame(){
 setupConfig();
 loadProgress(35,'Gelände und Symbole vorbereiten …','icons');
 const images=[workerSheet,groundSheet,...Object.keys(enemyBook).map(enemyIcon),...document.querySelectorAll('img[src]')];
 for(const path of ['ladescreen','stadt-recycling','Sieg','Niederlage',...skillImages.flat().map(n=>'icons/'+n),...buildArt.map(n=>'icons/bau/'+n)]){
  const img=new Image();
  img.src=path+'.png';
  images.push(img)
 }
 let loaded=0;
 await Promise.all(images.map(async img=>{
  if(!img.complete)await new Promise(resolve=>{
   const timeout=setTimeout(resolve,15000);
   const finish=()=>{clearTimeout(timeout);resolve()};
   img.addEventListener('load',finish,{once:true});
   img.addEventListener('error',finish,{once:true})
  });
  if(img.naturalWidth)countLoadedAsset(img.src);
  else console.warn('Bild nicht verfügbar',img.src.slice(0,90));
  loadProgress(35+Math.floor(10*++loaded/images.length),'Gelände und Symbole vorbereiten …')
 }));
 loadProgress(45,'Missionsbilder vorbereiten …','maps');
 await preloadMissionPreviews();
 if(world)await world.preload((fraction,name,section)=>loadProgress(50+Math.floor(45*fraction),name+' vorbereiten …',section));
 loadProgress(95,'Stadt aufbauen …','city');
 reset();render();
 loadProgress(100,'Bereit','ready');
 document.removeEventListener('load',trackLoadedFile,true);
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 loadingScreen.close();
 city(-1);last=performance.now();requestAnimationFrame(frame);
}
startGame().catch(loadFailed)
