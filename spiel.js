'use strict';
const prison=13, catcher=14;
const $=id=>document.getElementById(id),cv=$('map'),c=cv.getContext('2d'),
types=[['Nagelschleuder',40,'#ffc266','Schnelle Einzeltreffer',2.45,.43,10],['Giftwerfer',55,'#a5f568','Bremst ganze Gruppen',2.2,1.3,9],['Tesla-Spule',75,'#70dcff','Blitz trifft bis zu 3 Ziele',2.75,1,18],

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
['Gefängnis',75,'#ff98da','Sammelt Brains aus Gefangenen'],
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
['Umspannwerk','Unter Strom','Doppelt so viele Jogger. Nutze Gift und Grabwachen.',[-4,-3,-4,3,-1,3,-1,-2,3,-2,3,3],2,'#445379'],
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
function freshSave(){return {brains:0,research:labs.map((_,i)=>Array(i===0?7:6).fill(0)),custody:Array(6).fill(0),won:[],mission:0}}
let data=freshSave(),mission=0,tab=0,branch=0,bones,workers,earned,total,production,storageError=false;
$('wipe').onclick=()=>{
 if(!confirm('Gesamten Spielstand zurücksetzen? Alle Brains, Forschungen, Missionssiege und das laufende Gefecht gehen unwiderruflich verloren.'))return;
 data=freshSave();storageError=false;save();
 angle=aim=.51;hover=drag=null;clock=0;
 reset();city(0);
 $('nodes').scrollTop=0;
 $('warning').textContent=storageError?'Nur für diese Sitzung zurückgesetzt. Speichern fehlgeschlagen.':'Spielstand zurückgesetzt. Du beginnst wieder auf dem Friedhof.';
};
try{data=JSON.parse(localStorage.getItem(saveKey))||data}catch{storageError=true}
// Die bisherigen sechs Freischaltungen eines Gebäudes behalten ihre volle Wirkung.
if(!data.research)data.research=labs.map((_,i)=>Array.from({length:6},(_,j)=>j<(data.rank?.[i]||0)?(j===1?1:3):0));
data.research[0][6]??=0;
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
const skills=[
 [['Doppelschuss','Nägel treffen ein zweites Ziel', ['jeder 3. Schuss','jeder 2. Schuss','jeder Schuss']],
  ['Harpune','Harpunenturm',['freischalten','+0,3 Reichweite','+0,6 Reichweite']],
  ['Meisterwerk','Schaden beider Türme',['+8 %','+16 %','+25 %']],
  ['Fließband','Schrott je 5 s',['9','10','12']],
  ['Schnellbau','Bauzeit vor Ort',['4 s','3,25 s','2,5 s']],
  ['Sperrfeuer','Nachladezeit beider Türme',['−8 %','−16 %','−25 %']],
  ['Serienbau','Schrott für Turmaufwertungen',['−10 %','−20 %','−30 %']]],
 [['Zäher Schleim','Giftbremse',['2 s','2,5 s','3 s']],
  ['Seuchenmörser','Mörser',['freischalten','+0,2 Explosionsradius','+0,4 Explosionsradius']],
  ['Meisterwerk','Schaden beider Türme',['+8 %','+16 %','+25 %']],
  ['Knochenmühle','Knochen je 5 s',['4','5','6']],
  ['Grabritter','Schaden der Grabwache',['+30 %','+65 %','+100 %']],
  ['Nekrose','Mörser bremst für',['0,7 s','1,4 s','2 s']]],
 [['Überspannung','Tesla-Spule',['4 Ziele','5 Ziele','6 Ziele']],
  ['Kettenblitz','Kettenblitzturm',['freischalten','7 Ziele','8 Ziele']],
  ['Meisterwerk','Schaden beider Türme',['+8 %','+16 %','+25 %']],
  ['Dynamo','Kapazität je Generator',['5','6','7']],
  ['Fernleitung','Reichweite beider Türme',['+0,2','+0,4','+0,6']],
  ['Überladung','Blitzschaden gegen Fahrzeuge',['+15 %','+30 %','+50 %']]]
];
function rank(i,j){return data.research[i][j]}
function lockedBy(i,j){
 const parent=[null,0,0,null,3,1,null][j];
 return parent!==null&&!rank(i,parent)?skills[i][parent][0]:null
}
function output(i){return i===3?[8,9,10,12][rank(0,3)]:3+rank(1,3)}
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
let selectedTower=null;
const upgradePrices=[25,55,100];
function tower(i){return i===catcher||i>=0&&i<=2||i>=7&&i<=9}
function surcharge(i){return types[i][1]*placedByType[i]}
function price(i){return types[i][1]+surcharge(i)}
function costLabel(i){
 const count=guns.filter(g=>g.i===i).length;
 return '×'+count+' · '+(troops[i]?troops[i].cost+' Knochen':price(i)+' Schrott'+(power(i)?' + '+power(i)+' ⚡':''))
}
function towerRange(g){return reach(g.i)+(g.tier||0)*.2}
function damage(g,tier=g.tier||0){
 const lab=g.i>=7?g.i-7:g.i;
 return Math.round(types[g.i][6]*(1+.3*tier)*(g.unit?1:[1,1.08,1.16,1.25][rank(lab,2)]))
}
function xpLimit(g){
 return (g.i===catcher?[2,4,6]:[12,24,40])[g.tier]
}
function awardHit(g){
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
function special(g,tier){
 switch(g.i){
  case 0:return targetCount(g,tier)+' Nägel pro Salve auf verschiedene Ziele';
  case 1:return slowPercent(tier)+' % Verlangsamung';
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
 $('upgradeStats').textContent=(g.i===catcher?'':stat('Schaden',damage(g),damage(g,g.tier+1))+' · ')+stat('Reichweite',towerRange(g),towerRange(g)+.2);
 $('towerSpecial').textContent=special(g,g.tier)+(cost?'\nNächste Stufe: '+special(g,g.tier+1):'');
 $('towerXP').max=limit||1;
 $('towerXP').value=limit?g.xp:1;
 $('xpLabel').textContent=limit?g.xp+' / '+limit+' EP · +1 je '+(g.i===catcher?'gefangener Person':'Treffer'):'Maximale Stufe erreicht';
 $('towerHint').textContent=g.i===catcher?(!jailWithSpace()?'Keine freie Zelle':g.caught>=catchLimit(g.tier)?'Fanglimit erreicht':Math.ceil(Math.max(0,custody(0)-g.charge))+' s bis fangbereit'):'Nach der Aufwertung beginnt der EP-Balken bei null.';
 $('wallet').textContent=money+' Schrott verfügbar';
 $('improve').disabled=!canUpgrade(g);
 $('improve').textContent=cost?'Aufwerten für '+cost+' Schrott'+(g.xp<limit?' · '+(limit-g.xp)+' EP fehlen':money<cost?' · '+(cost-money)+' fehlen':''):'Maximalstufe';
 if(!$('upgrade').open)$('upgrade').showModal()
}
$('back').onclick=()=>$('upgrade').close();
$('improve').onclick=()=>{
 const g=selectedTower;
 if(!$('upgrade').open||done||!guns.includes(g)||!canUpgrade(g))return;
 const cost=upgradeCost(g);
 money-=cost;g.tier++;g.xp=0;ui();$('upgrade').close()
};
function missing(i){
if(i<0)return '';
let deficits=[[price(i)-money,'Schrott'],[power(i)-freeEnergy(),'Energie'],[(troops[i]?.cost||0)-bones,'Knochen']].filter(([n])=>n>0);
return deficits.length?'Es fehlen '+deficits.map(([n,t])=>n+' '+t).join(' und '):''}
function brainIcon(){
 return document.querySelector('#brains').parentElement.querySelector('svg').outerHTML
}
// Fangturm und Gefängnis teilen sich zwei Forschungszweige.
const custodySkills=[
 ['Seilwinde','Ladezeit',[30,25,20,15],' s'],
 ['Zellenblock','Plätze',[3,5,7,10],''],
 ['Fangtrupp','Fänge pro Welle',[1,2,3,4],''],
 ['Hirnernte','Zeit je Brain und Person',[15,12,10,8],' s'],
 ['Weitwurf','Reichweite',[2.6,3,3.4,3.8],' Felder'],
 ['Langzeitstudie','Brains je Person',[4,5,6,8],'']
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
  const state=!cost?'owned':custodyLocked(j)?'locked':data.brains>=cost?'ready':'short';
  const label=!cost?'✓ Ausgebaut':state==='locked'?'🔒 '+custodySkills[j-2][0]+' Stufe 1':brainIcon()+' '+cost+(state==='short'?' · '+(cost-data.brains)+' fehlen':'');
  return '<button class="'+state+'" '+(state==='ready'?'':'disabled')+' onclick="buyCustody('+j+')">'+name+' · '+r+'/3<small>'+desc+' · '+custody(j).toLocaleString('de')+(cost?' → '+values[r+1].toLocaleString('de'):'')+unit+'</small><b>'+label+'</b></button>'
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
  mobs.splice(mobs.indexOf(target),1);
  g.charge=0;g.caught++;awardHit(g);
  jail.inmates.push({x:target.x,y:target.y,travel:1,time:0,produced:0});
  fx.push({a:g,b:target,color:types[catcher][2],t:.25})
 }
}
function city(i=branch){
branch=i;if(!$('city').open)$('city').showModal();
$('houses').innerHTML=[...labs,'Gefängnis'].map((name,j)=>{
 const ranks=j===3?data.custody:data.research[j];
 const color=j===3?types[catcher][2]:types[j][2];
 return '<button style="--c:'+color+'" class="'+(j===i?'active':'')+'" onclick="city('+j+')"><span>'+name+' <b>'+ranks.reduce((a,b)=>a+b,0)+'/'+(3*ranks.length)+'</b></span></button>'
}).join('');
$('bank').innerHTML=brainIcon()+' '+data.brains;
$('resume').textContent=done?(hp?(nextStage()!==null?'Nächste Mission starten':'Kampagne abgeschlossen'):'Mission wiederholen'):wave||guns.length?'Zurück zum Gefecht':'Zum Gefecht';
$('warning').textContent=storageError?'Lokales Speichern nicht verfügbar.':'Brains gibt es im Gefängnis und für besiegte Bosse (+10). Die Stadt pausiert das Gefecht.';
$('research').className=i>=0?'active':'';
$('levels').className=i<0?'active':'';
let nodes=$('nodes');nodes.scrollTop=0;
nodes.classList.toggle('custody',i===3);
if(i===3)return custodyTree();
if(i<0){
$('intro').textContent='Kampagne · '+data.won.length+' / 12 gewonnen · Jeder Sieg öffnet die nächste Mission.';
nodes.innerHTML=missions.map(([n,t,d],j)=>{
const won=data.won.includes(j),ok=unlocked(j);
const state=won?'<b class="stamp">Abgeschlossen</b>':!ok?'Gesperrt':j===mission&&!done?'Aktive Mission':'Starten';
return '<button class="missionCard '+(won?'completed':'')+'" style="--c:'+(ok?'#ffc266':'#687482')+'" '+(ok?'':'disabled')+' onclick="launch('+j+')">'+(j+1)+' · '+n+'<small>'+t+' · '+gateText(j)+' · '+WAVE_COUNT+' Wellen</small>'+state+'</button>'}).join('');return}
$('intro').textContent=labs[i]+' · Wähle ein Gebäude im Stadtbild. Forschung wirkt sofort und bleibt dauerhaft.';
const order=i===0?[0,3,6,1,2,4,5]:[0,1,2,3,4,5];
nodes.innerHTML=order.map(j=>{
 const [n,d,values]=skills[i][j];
 const r=rank(i,j),cost=prices[j][r],parent=lockedBy(i,j);
 const state=r===3?'owned':parent?'locked':data.brains>=cost?'ready':'short';
 const label=r===3?'✓ Ausgebaut':brainIcon()+' '+cost+' · '+(parent?'Benötigt '+parent:data.brains>=cost?'✓ Bezahlbar':(cost-data.brains)+' fehlen');
 return '<button style="--c:'+types[i][2]+'" class="'+state+'" '+(state==='ready'?'':'disabled')+' onclick="buy('+i+','+j+')">'+n+' · '+r+'/3<small>'+d+' · '+(r===0?values[0]:r===3?values[2]:values[r-1]+' → '+values[r])+'</small><b>'+label+'</b></button>'
}).join('')}
function unlocked(j){return j>=0&&j===missions.findIndex((_,i)=>!data.won.includes(i))}
function buy(i,j){
 const cost=prices[j][rank(i,j)];
 if(!cost||lockedBy(i,j)||data.brains<cost)return;
 data.research[i][j]++;data.brains-=cost;save();cards(tab,pick);city(i)
}
function launch(j){
if(!unlocked(j))return;
if(j===mission&&!done){$('city').close();if(!wave)brief();return}
if(!done&&(wave||guns.length)&&!confirm('Aktuelles Gefecht beenden? Brains bleiben erhalten.'))return;
data.mission=j;save();reset();$('city').close();brief()}
$('town').onclick=()=>city(Math.max(0,branch));
$('research').onclick=()=>city(branch>=0?branch:0);
$('campaign').onclick=$('levels').onclick=()=>city(-1);
$('resume').onclick=()=>{
 if(done&&hp&&nextStage()===null){city(-1);return}
 $('city').close();
 if(done&&hp)return goNext();
 if(done){reset()}
 if(!wave)brief()
};
function backToMissions(){
 $('brief').close();city(-1)
}
$('briefExit').onclick=backToMissions;
$('brief').oncancel=e=>{e.preventDefault();backToMissions()};
$('briefClose').onclick=()=>$('brief').close();
$('briefOpen').onclick=brief;
$('city').onclose=()=>{if(!done&&!wave&&!$('brief').open&&!$('city').open)brief()};
$('after').onclick=()=>{$('end').close();city(-1)};
$('city').oncancel=e=>{if(done)e.preventDefault()};
function power(i){return i===9?12:i===2?5:0}
function buildTime(){return [5,4,3.25,2.5][rank(0,4)]}
function description(i,d){
if(i===prison)return custody(1)+' Zellen · je Person +1 Brain alle '+custody(3)+' s, max. '+custody(5);
if(i===catcher)return custody(2)+' pro Welle · '+custody(0)+' s Ladezeit · benötigt Gefängnis';
if(troops[i])return troops[i].hp+' LP · '+d;
if(i===5)return '+'+generatorOutput()+' feste Energiekapazität';
if(i===3||i===4)return d.replace(/\d+/,output(i));
if(i===2||i===9)return 'Blitz trifft bis zu '+(i===2?3+rank(2,0):5+rank(2,1))+' Ziele';
return d}
function cards(t,id){
tab=t;let list=[[0,1,2,...[7,8,9].filter(i=>rank(i-7,1)>0),catcher],[3,4,5,prison],[6,10,11,12]][t];
[...$('tabs').children].forEach((el,j)=>{el.className=j===t?'active':'';el.onclick=()=>cards(j)});
$('cards').innerHTML=list.map(i=>{let [n,p,col,d]=types[i];return '<button class="card" data-id="'+i+'" style="--c:'+col+'" onclick="select('+i+')"><span>'+costLabel(i)+'</span>'+n+'<small> '+description(i,d)+'</small></button>'}).join('');
select(id??list[0])}
function reset(){
const next=missions.findIndex((_,j)=>!data.won.includes(j));
mission=next<0?missions.length-1:next;data.mission=mission;path();roster=lineup();total=WAVE_COUNT;wavePlan=planWaves();
$('district').textContent=String(mission+1).padStart(2,'0')+' / '+missions[mission][0].toUpperCase();
$('title').textContent=missions[mission][1];$('story').textContent=gateText(mission)+' · '+total+' Wellen';
placedByType.fill(0);selectedTower=null;guns=[];mobs=[];fx=[];money=190;hp=10;earned=wave=count=spawn=production=0;bones=12;
workers=[0,1].map(i=>({x:8,y:4,phase:i*8,clip:2,heading:0}));
assignHomes();
for(const w of workers)Object.assign(w,w.home);
wait=-1;paused=false;done=next<0;$('reset').disabled=done;speed=1;expiry=0;cards(0);$('end').close();ui()}
function say(t){notice=t;expiry=performance.now()+2400}
function covers(g,x,y){return Math.abs(g.x-x)<=.5&&Math.abs(g.y-y)<=.5}
function valid(x,y,i){
for(let dx=0;dx<=(i===3?1:0);dx++)for(let dy=0;dy<=(i===3?1:0);dy++){
let a=x+dx,b=y+dy;if(Math.abs(a)>RX||Math.abs(b)>RY||walls.has(key(a,b))!==!!troops[i]||guns.some(g=>covers(g,a,b)||g.unit&&route[g.homeD][0]===a&&route[g.homeD][1]===b)||troops[i]&&(a===8&&b===4||routes.some(track=>route[track[0]][0]===a&&route[track[0]][1]===b)))return false}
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
if(!valid(x,y,pick))return say(troops[pick]?'Freien Weg ohne zugewiesene Truppe wählen.':pick===3?'Vier freie Felder (2×2) nötig.':'Freies Gelände neben dem Weg wählen.');
if(missing(pick))return say(missing(pick));
const paid=price(pick);
money-=paid;if(!troops[pick])placedByType[pick]++;
let unit=troops[pick];
if(unit){
 bones-=unit.cost;
 let d=route.findIndex(([a,b])=>a===x&&b===y);
 guns.push({x,y,i:pick,unit:true,life:unit.hp,max:unit.hp,homeD:d,node:d,d,cd:0,hit:0});
}else{
 let h=pick===3?.5:0,duration=buildTime();
 const extra=pick===prison?{inmates:[]}:pick===catcher?{charge:custody(0),caught:0}:{};
 guns.push({...extra,x:x+h,y:y+h,i:pick,paid,tier:0,xp:0,cd:0,work:duration,duration});
 assignHomes();
}
expiry=0}
function assignHomes(){
 const free=tiles.filter(([x,y])=>!walls.has(key(x,y))&&!guns.some(g=>!g.unit&&covers(g,x,y)));
 const score=([x,y])=>(8-x)**2+(4-y)**2+(y<4 ? .25 : 0);
 free.sort((a,b)=>score(a)-score(b));
 workers.forEach((w,i)=>{
  const [x,y]=free[i]||[8-i,6.6];
  w.home={x,y}
 })
}
function jobs(dt){
if(wave)for(const g of guns)if(g.i===prison&&!g.work)runPrison(g,dt);
for(let w of workers){
if(!w.job)w.job=guns.find(g=>g.work&&!workers.some(a=>a.job===g));
const target=w.job||w.home,d=dist(w,target);
const gap=w.job?(w.job.i===3?1.12:.64):0;
const clip=d>gap+.001?0:w.job?1:2;
if(w.clip!==clip){w.clip=clip;w.phase=0}
w.phase=(w.phase+dt*[22,19.2,16][clip])%16;
if(w.job||clip===0)w.heading=Math.atan2(target.x-w.x,target.y-w.y);
if(clip===0){
 const travel=Math.min(dt*5,d-gap);
 w.x+=(target.x-w.x)*travel/d;w.y+=(target.y-w.y)*travel/d
}else if(w.job){
 if(d<.1){w.x-=gap;w.heading=Math.PI/2}
 if((w.job.work-=dt)<=0){w.job.work=0;w.job=null}
}else w.heading=0
}
if(wave&&(production+=dt)>=5){production-=5;for(let g of guns)if(!g.work){
if(g.i===3)money+=output(3);if(g.i===4)bones+=output(4)}}}
function start(){if(done||count||mobs.length||wave>=total)return;
if(wait>0)money+=Math.ceil(wait);wave++;count=wavePlan[wave-1].length;wait=-1;spawn=0;paused=false}
function finish(){
 if(done)return;
 done=true;
 if(hp&&!data.won.includes(mission))data.won.push(mission);
 $('reset').disabled=hp>0;
 save();
 $('next').hidden=!hp;
 $('next').textContent=nextStage()!==null?'Nächste Mission starten':'Kampagnenübersicht';
 $('after').textContent=hp?'Zur Stadt':'Zur Kampagne';
 let outcome=hp>0?'Sieg':'Niederlage';
 $('end').className=outcome;
 $('outcome').src=outcome+'.png';
 $('outcome').alt=hp?'Jubelnde Zombies vor der Gruft':'Ein Bulldozer zerstört die Gruft';
 $('result').textContent=outcome+' · '+missions[mission][0];
 $('score').textContent='Welle '+wave+' / '+total+' · '+earned+' Brains gesammelt';
 $('end').showModal()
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
  m.swing=m.fast?.65:1;
  victim.life-=m.attack;
  victim.hit=.16;
  fx.push({a:m,b:victim,color:'#ff5d52',t:.14});
  if(victim.life<=0)say(types[victim.i][0]+' gefallen!');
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
 while(m.calls<3&&m.life*4<=m.max*(3-m.calls)){
  m.calls++;m.signalUntil=m.age+1.5;
  for(let j=1;j<=2;j++){
   const d=Math.max(0,m.d-j),i=Math.floor(d),[x,y]=route[m.track[i]],[a,b]=route[m.track[i+1]];
   const guard={...enemyStats('shield',wave),track:m.track,d,x:x+(a-x)*(d-i),y:y+(b-y)*(d-i),slow:0,age:0};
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
 if(m.age<m.signalUntil)return m.priest?'blessing':'guards';
 if(m.chief&&m.age%9<3)return 'shield';
 if(m.commander){
  const phase=m.age%8;
  if(phase>=4&&phase<5)return 'warning';
  if(phase>=5&&phase<7)return 'sprint'
 }
 return ''
}
function step(dt){
if(paused||done||$('enemyInfo').open||$('upgrade').open||$('brief').open||$('city').open)return;jobs(dt);
clock+=dt;
if(wait>=0&&(wait-=dt)<=0)start();
if(count&&(spawn-=dt)<=0){
spawnEnemy()}
let units=advanceUnits(dt);
for(let m of mobs){
if(m.ice)freezeTower(m,dt);
m.age+=dt;
if(m.priest)bless(m);
if(m.boss)m.phase=bossPhase(m);
const sprint=m.phase==='sprint';
if(m.regen)m.life=Math.min(m.max,m.life+dt*m.max*.035);
if(m.medic)for(let a of mobs)if(a!==m&&dist(m,a)<1.6)a.life=Math.min(a.max,a.life+dt*9);
let blocked=melee(m,units,dt);
m.slow-=dt;if(m.slow<=0)m.slowFactor=.48;let boost=mobs.some(a=>a.officer&&a!==m&&dist(m,a)<1.65);
if(!blocked)m.d+=dt*(sprint?2.16:m.runner&&m.age%4<1?2.8:m.roller&&m.d>m.track.length/2?2.65:m.fast?1.95:m.truck?.64:m.boss?.72:1.06)*(m.slow>0&&!m.suit&&!sprint?(m.slowFactor??.48):1)*(boost?1.3:1);
if(m.d>=m.track.length-1){m.gone=true;hp=Math.max(0,hp-(m.priest?3:m.chief||m.commander?4:m.boss?5:m.sapper?4:m.truck?3:1));if(!hp)return finish();continue}
let j=Math.floor(m.d),[x,y]=route[m.track[j]],[a,b]=route[m.track[j+1]];m.x=x+(a-x)*(m.d-j);m.y=y+(b-y)*(m.d-j)}
guns=guns.filter(g=>!g.unit||g.life>0);
mobs=mobs.filter(m=>!m.gone).sort((a,b)=>a.track.length-a.d-b.track.length+b.d);
for(let g of guns){
if(g.frozen){g.frozen=Math.max(0,g.frozen-dt);if(g.frozen)continue}
if(g.i===catcher&&!g.work&&wave){runCatcher(g,dt);continue}
if(g.work||(!g.unit&&!tower(g.i)))continue;
if((g.cd-=dt*(mobs.some(m=>m.jammer&&m.life>0&&dist(m,g)<=2)?.55:1))>0)continue;
let [, ,color,,range,delay,dmg]=types[g.i],targets=mobs.filter(m=>m.life>0&&dist(m,g)<=towerRange(g));
if(g.unit)targets.sort((a,b)=>dist(a,g)-dist(b,g));
let first=targets[0];if(!first)continue;
g.cd=delay*((g.i===0||g.i===7)?[1,.92,.84,.75][rank(0,5)]:1);let last=g;g.shots=(g.shots||0)+1;
const bonus=g.i===0&&rank(0,0)&&g.shots%(4-rank(0,0))===0?1:0;
const hits=g.i===1||g.i===8?mobs.filter(m=>m.life>0&&dist(m,first)<(g.i===8?blastRadius(g.tier):1.2)):targets.slice(0,targetCount(g)+bonus);
for(let m of hits){
if(!g.unit)awardHit(g);
m.life-=Math.round(damage(g)*(m.phase==='shield' ? 0.4 : 1)*(m.defense?.types.includes(g.i)?(100-m.defense.percent)/100:1)
*(g.i===6?[1,1.3,1.65,2][rank(1,4)]:1)
*(m.truck&&(g.i===2||g.i===9)?[1,1.15,1.3,1.5][rank(2,5)]:1));
if(m.kind==='boss'&&m.life>0)callGuards(m);
if(g.i===8&&rank(1,5))m.slow=Math.max(m.slow,[0,.7,1.4,2][rank(1,5)]);
if(g.i===1){
 m.slow=[1.6,2,2.5,3][rank(1,0)];
 m.slowFactor=Math.min(m.slowFactor??.48,1-slowPercent(g.tier)/100)
}
fx.push({a:last,b:m,color,t:.15});if(g.i===2||g.i===9)last=m;
if(m.life<=0){
 money+=m.boss?30:4;
 if(m.boss){earned+=10;data.brains+=10;save();say(enemyBook[m.kind][0]+' besiegt · +10 Brains')}
}}}
fx=fx.filter(f=>(f.t-=dt)>0);mobs=mobs.filter(m=>m.life>0);
if(wave&&!count&&!mobs.length&&wait<0){if(wave===total)return finish();money+=30;wait=14}}
function buildInfo(i){
 const details=tower(i)?'Reichweite '+reach(i).toLocaleString('de')+' · Turm für EP und Stufen anklicken':description(i,types[i][3]);
 return details+' · '+placedByType[i]+' gebaut · +100 % je Bau (aktuell +'+surcharge(i)+' Schrott)'
}
function updateBossHud(){
 const hud=$('bossHud');
 const boss=!done&&mobs.find(m=>m.boss&&m.life>0&&!m.gone);
 hud.hidden=!boss;
 if(!boss)return;
 const name=enemyBook[boss.kind][0]+(boss.phase?' · '+phaseLabels[boss.phase]:''),hpText=Math.ceil(boss.life)+' / '+boss.max+' LP';
 if($('bossName').textContent!==name)$('bossName').textContent=name;
 if($('bossHealth').textContent!==hpText)$('bossHealth').textContent=hpText;
 $('bossFill').style.transform='scaleX('+Math.min(1,boss.life/boss.max)+')'
}
function ui(){
updateBossHud();
let lack=missing(pick);
$('info').className=lack?'lack':'';
for(let el of $('cards').children){
let i=Number(el.dataset.id),msg=missing(i);
el.classList.toggle('poor',!!msg);
let tag=el.querySelector('span');if(tag.textContent!==costLabel(i))tag.textContent=costLabel(i);
let sub=el.querySelector('small'),label=msg||description(i,types[i][3]);
if(sub.textContent!==label)sub.textContent=label}
for(let [id,val] of Object.entries({hp:hp+'/10',cash:money,brains:data.brains,bone:bones,power:freeEnergy()+'/'+energyCapacity(),crew:'Bauzeit '+buildTime().toLocaleString('de')+' s · '+workers.filter(w=>w.job).length+'/2 aktiv · '+guns.filter(g=>g.work).length+' offen · '+guns.filter(g=>g.unit).length+' Truppen',wave:wave+'/'+total,pause:paused?'▶ Weiter (P)':'Ⅱ Pause (P)',speed:speed+'×',go:!wave?'Erste Welle · Leertaste':wait>0?'Leertaste · Jetzt +'+Math.ceil(wait)+' Schrott':'Angriff läuft · '+(count+mobs.length),hint:!wave?'Bautrupps starten automatisch. Kosten in Schrott, ⚡ Energie.':wait>0?'Nächste Welle in '+Math.ceil(wait)+' s':'Verteidige die grüne Gruft!',info:lack?lack:pick<0?'75 % Schrott zurück · Energie vollständig frei · Truppen nach Leben':troops[pick]?'Wachbereich 6 Wegfelder · '+troops[pick].hp+' LP · Reichweite '+reach(pick).toLocaleString('de'):buildInfo(pick),msg:performance.now()<expiry?notice:paused?'Pause · Bauen möglich':!wave?'Vom roten Tor zur grünen Gruft':bossWaves[wave]&&wait<0?'Welle '+wave+' · '+enemyBook[bossWaves[wave]][0]+' · +10 Brains':'Welle '+wave+' · '+(count+mobs.length)+' Menschen übrig'})){
let el=$(id);if(el.textContent!==String(val))el.textContent=val}
$('go').disabled=!!(count||mobs.length||done)}
function proj(x,y,z=0){return [W/2+S*(x*A-y*B),H*.51+S*((x*B+y*A)*.62-z*.785)]}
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
 c.fillStyle=ink;c.fillRect(-18,-62,36,7);c.fillStyle=lime;c.fillRect(-17,-61,34*o.life/o.max,5)
}
if(!z&&!o.portrait){let h=o.boss?-67:-56;c.fillStyle=ink;c.fillRect(-15,h,30,5);c.fillStyle=o.slow>0&&!o.suit?lime:'#ff7869';c.fillRect(-14,h+1,28*Math.max(0,o.life/o.max),3)}
}else if(o.tree){
r(-4,-38,8,38,'#73484e');for(let j=0;j<3;j++){c.translate(0,-18);let w=26-j*4;p(['#133c43','#17605c','#28857a'][j],-w,-10,2,-54,w,-10,6,-16,0,-9);p('#123044',2,-50,w,-10,5,-16)}
}else if(o.grave){c.rotate(x*.025);r(-12,-28,24,28,stone);e(0,-28,12,9,stone);r(-2,-30,4,22,ink);r(-7,-24,14,4,ink);r(-16,-6,32,7,'#4e5268')}
else if(o.work){r(-20,-14,40,13,'#9b6147');for(let a of [-15,0,15])r(a,-25,5,27,gold);c.fillStyle=lime;c.fillRect(-20,-32,40*(1-o.work/o.duration),4)}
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
 const progress=jail?Math.max(0,...o.inmates.map(p=>p.time))/custody(3):o.charge/custody(0);
 r(-21,-7,42,5,ink,0);r(-20,-6,40*Math.min(1,progress),3,col,0);
 c.fillStyle=ink;c.fillRect(-15,-84,30,15);c.fillStyle=col;c.textAlign='center';c.font='bold 12px system-ui';
 c.fillText(jail?o.inmates.length+'/'+custody(1):o.caught+'/'+catchLimit(o.tier),0,-72)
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
function towerStars(g){
 const limit=xpLimit(g),width=Math.max(24,S*.86);
 const [cx,cy]=proj(g.x,g.y);
 const top=cy+Math.max(7,S*.19);
 c.fillStyle='#061423';c.fillRect(cx-width/2-1,top-1,width+2,6);
 c.fillStyle='#324659';c.fillRect(cx-width/2,top,width,4);
 c.fillStyle=!limit?'#ffdb51':g.xp>=limit?'#aaff65':'#57dcff';
 c.fillRect(cx-width/2,top,limit?width*g.xp/limit:width,4);
 const [x,y]=proj(g.x,g.y),radius=Math.max(3,Math.min(5,S*.11));
 c.save();c.lineJoin='round';c.lineWidth=1.6;c.strokeStyle='#271803';c.fillStyle='#ffdb51';
 for(let j=0;j<=g.tier;j++){
  const center=x+(j-g.tier/2)*radius*2.15;
  c.beginPath();
  for(let k=0;k<10;k++){
   const a=k*Math.PI/5,r=radius*(k%2?.48:1);
   c.lineTo(center+Math.sin(a)*r,y+S*.04-Math.cos(a)*r)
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
 const [x,y]=proj(g.x,g.y),r=Math.max(6,Math.min(10,S*.19));
 c.save();c.translate(x,Math.max(r+2,y-S*(g.i===catcher?1.8:1.17)-r));c.scale(r,r);
 c.beginPath();c.moveTo(0,-1);c.lineTo(1,.1);c.lineTo(.42,.1);c.lineTo(.42,.95);
 c.lineTo(-.42,.95);c.lineTo(-.42,.1);c.lineTo(-1,.1);c.closePath();
 c.lineWidth=3/r;c.lineJoin='round';c.strokeStyle='#082518';c.stroke();
 c.fillStyle='#78ff46';c.fill();c.restore()
}
const portraits=new Map();
function enemyIcon(kind){
 const key=kind==='boss'&&mission===11?'mayorTruck':kind;
 if(!portraits.has(key)){
  const icon=document.createElement('canvas');
  icon.width=icon.height=160;
  object({...enemyStats(kind,1),portrait:icon.getContext('2d')});
  portraits.set(key,icon)
 }
 return portraits.get(key)
}
const enemyHits=[];
function enemyAt(e){
 if(wait<=0)return;
 const rect=cv.getBoundingClientRect();
 const x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
 return enemyHits.find(b=>Math.abs(x-b.cx)<=b.width/2&&Math.abs(y-b.cy)<=b.height/2)
}
function showEnemyInfo(hit){
 if(wait<=0||wave!==hit.wave||done)return;
 const {kind,gate}=hit;
 const enemy=wavePlan[wave].find(m=>m.kind===kind&&m.track===routes[gate]);
 if(!enemy)return;
 const [name,ability]=enemyBook[kind];
 $('enemyWave').textContent='Tor '+(gate+1)+' · Welle '+(wave+1)+' · Pausiert';
 $('enemyName').textContent=name;
 $('enemyLife').textContent=enemy.max+' LP';
 $('enemyDamage').textContent=enemy.attack;
 $('enemyAbility').textContent=kind==='basic'?'Keine. '+ability:ability;
 const ctx=$('enemyPortrait').getContext('2d');
 ctx.clearRect(0,0,160,160);
 ctx.drawImage(enemyIcon(kind),0,0);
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
function drawCountdown(preview){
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
  const top=Math.max(4,Math.min(H-h-4,y-S*.5-h));
  return {x,y,left,top,h,boss,count,i,entries}
 }).sort((a,b)=>a.x-b.x);
 // Bei eng benachbarten Toren die Karten in Blickrichtung nebeneinander schieben.
 const stack=labels.reduce((sum,p)=>sum+p.h+4,4)<=H;
 if(stack)labels.sort((a,b)=>a.y-b.y);
 for(const [index,box] of labels.entries()){
  if(stack){
   const reserve=labels.slice(index+1).reduce((sum,p)=>sum+p.h+4,0);
   box.top=Math.min(box.top,H-4-reserve-box.h);
   for(const prev of labels.slice(0,index))if(Math.abs(prev.left-box.left)<width+4)box.top=Math.max(box.top,prev.top+prev.h+4)
  }else{
   const min=index?labels[index-1].left+width+4:4;
   box.left=Math.max(min,Math.min(box.left,W-(n-index)*(width+4)))
  }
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
  c.fillText('Welle '+(wave+1)+'/'+total+' in '+Math.ceil(wait)+' s',mid,top+30,width-8);
  if(boss)c.fillText('⚠ Boss · '+enemyBook[boss.kind][0],mid,top+47,width-8);
  const offset=top+(boss?51:33),cw=(width-4)/cols;
  entries.forEach(([kind,amount],k)=>{
   const row=Math.floor(k/cols),items=Math.min(cols,entries.length-row*cols);
   const cx=mid+(k%cols-(items-1)/2)*cw,cy=offset+(row+.5)*cell;
   const size=Math.min(cell,cw-12);
   enemyHits.push({cx,cy,width:cw,height:cell,gate:i,kind,wave});
   c.fillStyle='#20384f';c.fillRect(cx-cw/2+1,cy-cell/2+1,cw-2,cell-2);
   c.drawImage(enemyIcon(kind),cx-cw/2+1,cy-size/2,size,size);
   c.font='bold 12px system-ui';c.fillStyle='#fff5df';
   c.fillText(String(amount),cx+size/2,cy+4,cw-size-2)
  });
  c.fillStyle=boss?'#ff4054':'#baff80';c.fillRect(left,top+h-3,width*wait/14,3)
 }
}
function render(){
W=cv.clientWidth;H=cv.clientHeight;let d=Math.min(devicePixelRatio,2);
if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
angle+=(aim-angle)*.18;A=Math.cos(angle);B=Math.sin(angle);S=Math.min(W/23.1,Math.max(1,H-50)/15.4);
let depth=o=>o.x*B+o.y*A;
poly([[-8.5,-6.5,-.35],[8.5,-6.5,-.35],[8.5,6.5,-.35],[-8.5,6.5,-.35]],'#0c1222','#090c1a',6);
for(let [x,y] of tiles){let path=walls.has(key(x,y));poly(square(x,y,0,.5),path?'#ad8466':missions[mission][5],path?'#735852' :'#162d3e77');if((x+y)%2)poly(square(x,y,0,.49),'#07173022',null);for(let n=0;n<4;n++){let a=x+.38*Math.sin(x*37+y+n*14),b=y+.38*Math.cos(x+y*61+n*21);poly([[a-.06,b],[a,b-(path?.05:.01),path?0:.1],[a+.08,b+.03]],path?'#60484288':'#97db9277',null)}}
for(let track of routes)for(let i=0;i<track.length-1;i+=2){let [x,y]=route[track[i]],[a,b]=route[track[i+1]],u=a-x,v=b-y;poly([[x+.2*u,y+.2*v],[x-.13*u+.15*v,y-.13*v+.15*u],[x-.13*u-.15*v,y-.13*v-.15*u]],'#ffd4a2',null)}
enemyHits.length=0;
const preview=wait>0?gatePreview(wavePlan[wave]):null;
routes.forEach((track,i)=>{
 const [x,y]=route[track[0]],red=preview?.[i].boss;
 poly(square(x,y,.01,red ? .58 : .46),red?'#ff1238':preview?'#f9b555':'#e25348')
})
poly(square(8,4,.01,.49),'#aff566');
if(tab===2)for(let g of guns)if(g.unit){
 let [a,b]=route[g.homeD];poly(square(a,b,.01,.32),'#09211655',types[g.i][2],2)
}
if(hover&&!drag){
let [x,y]=hover,g=guns.find(t=>covers(t,x,y));
if(Math.abs(x)<=RX&&Math.abs(y)<=RY){let [u,v]=proj(x,y),r=S*(g?towerRange(g):reach(pick));
c.beginPath();c.ellipse(u,v,r,r*.62,0,0,7);c.fillStyle='#e2ffd61a';c.fill();c.strokeStyle='#e2ffd687';c.stroke();let h=pick===3?.5:0;poly(square(x+h,y+h,.01,.48+h),!valid(x,y,pick)||missing(pick)||pick<0?'#fc745a88':'#caff8c88','#fff')}}
let objects=[...guns,...mobs,...workers.map(w=>({...w,worker:true})),{x:8,y:4,home:true}];
for(let j=-8;j<=8;j+=2)for(let y of [-7,7])objects.push({x:j,y,tree:(j+y)%4===0,grave:true});
for(let x of [-9,9])for(let y of [-1,1])objects.push({x,y,grave:true});
objects.sort((a,b)=>depth(a)-depth(b)).forEach(object);
for(const jail of guns)if(jail.i===prison)for(const p of jail.inmates)if(p.travel>0){
 const t=p.travel,[x,y]=proj(jail.x+(p.x-jail.x)*t,jail.y+(p.y-jail.y)*t,.65+Math.sin(Math.PI*t)*1.25);
 c.save();c.translate(x,y);c.scale(S/50,S/50);
 c.fillStyle='#ff8055';c.fillRect(-6,-4,12,14);
 c.fillStyle='#ffdbab';c.beginPath();c.arc(0,-8,6,0,7);c.fill();
 c.strokeStyle=types[catcher][2];c.lineWidth=2;c.beginPath();c.arc(0,0,16,0,7);
 for(let d of [-7,0,7]){c.moveTo(d,-14);c.lineTo(d,14);c.moveTo(-14,d);c.lineTo(14,d)}
 c.stroke();c.restore()
}
for(let f of fx){c.beginPath();c.moveTo(...proj(f.a.x,f.a.y,1));let [tx,ty]=proj(f.b.x,f.b.y,.55);c.lineTo(tx,ty);c.shadowBlur=10;c.shadowColor=f.color;c.lineWidth=3;c.strokeStyle=f.color;c.stroke();c.shadowBlur=0;dot(f.b.x,f.b.y,.55,.09,f.color)}
for(let g of guns)if(tower(g.i)&&!g.work){if(g.frozen)drawFrost(g);towerStars(g);if(canUpgrade(g))upgradeArrow(g)}
const signs=preview?[]:routes.map((track,j)=>[...route[track[0]],1.5,'▼ TOR'+(routes.length>1?' '+(j+1):''),'#ff9682',j]);
for(let [x,y,z,t,color,gate] of [...signs,[8,4,2,'GRUFT','#cdff89']]){
let [u,v]=proj(x,y,z);
if(x===-8&&gate!==0){
 u=Math.max(32,Math.min(W-32,u));v=Math.max(16,Math.min(H-6,v));
}else if(x===-8){
 t+=' · Welle '+Math.max(1,wave)+'/'+total;
 const hud=$('bossHud'),top=hud.hidden?0:hud.offsetHeight+6;
 u=Math.max(79,Math.min(W-79,u));v=Math.max(22+top,Math.min(H-12,v));
 c.fillStyle='#0c1526ef';c.fillRect(u-75,v-18,150,27)
}
if(x===8){
 c.fillStyle='#07101c';c.fillRect(u-32,v+3,64,9);
 c.fillStyle=hp>5?'#bafd63':hp>2?'#ffc354':'#ff6557';c.fillRect(u-30,v+5,hp*6,5);
 t+=' '+hp+'/10'
}
c.font='bold 12px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#141827';c.strokeText(t,u,v);c.fillStyle=color;c.fillText(t,u,v)}
if(preview)drawCountdown(preview)
}
function grid(e){let r=cv.getBoundingClientRect(),u=(e.clientX-r.left-W/2)/S,v=(e.clientY-r.top-H*.51)/S/.62;return [Math.round(u*A+v*B),Math.round(v*A-u*B)]}
// Safari kann die Zoomgrenze im Viewport ignorieren.
function blockPinch(e){
 if(e.type==='touchmove'&&e.touches.length<2)return;
 drag=null;
 if(e.cancelable)e.preventDefault()
}
for(const name of ['gesturestart','gesturechange','touchmove']){
 document.addEventListener(name,blockPinch,{passive:false})
}
cv.onpointerdown=e=>{
 if(e.pointerType==='touch'&&!e.isPrimary){drag=null;return}
 drag={x:e.clientX,y:e.clientY,a:angle,enemy:enemyAt(e)};cv.setPointerCapture(e.pointerId)
};
cv.onpointermove=e=>{
 const hit=enemyAt(e);
 hover=hit?null:grid(e);cv.style.cursor=hit?'pointer':'';
 if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){drag.moved=true;angle=aim=drag.a+(e.clientX-drag.x)*.009}
};
cv.onpointerup=e=>{
 const press=drag;drag=null;
 if(!press||press.moved)return;
 if(press.enemy){showEnemyInfo(press.enemy);return}
 if(!enemyAt(e))build(...grid(e))
};
cv.onpointercancel=()=>drag=null;cv.onpointerleave=()=>hover=null;
$('go').onclick=start;$('pause').onclick=()=>paused=!paused;$('speed').onclick=()=>speed=speed%3+1;
$('sell').onclick=()=>select(-1);$('next').onclick=goNext;$('reset').onclick=()=>{if(!data.won.includes(mission)&&confirm('Mission neu beginnen?')){reset();brief()}};
$('left').onclick=()=>aim-=Math.PI/4;$('right').onclick=()=>aim+=Math.PI/4;
$('end').oncancel=e=>e.preventDefault();
window.onkeydown=e=>{if(done||$('enemyInfo').open||$('upgrade').open||$('brief').open||$('city').open||e.ctrlKey||e.altKey||e.metaKey)return;
const space=e.code==='Space'||e.key===' ';
if(space||e.key.toLowerCase()==='p'){
 e.preventDefault();
 if(!e.repeat)$(space?'go':'pause').click();
 return
}
let t=e.key.toLowerCase();if(t==='q'||t==='e')$(t==='q'?'left':'right').click();if(['1','2','3'].includes(t))cards(0,+t-1)};
let last=performance.now();function frame(now){let dt=Math.min(.1,(now-last)/1000)*speed;last=now;
while(dt>0){step(Math.min(dt,.02));dt-=.02}render();ui();requestAnimationFrame(frame)}
reset();city(done?-1:0);requestAnimationFrame(frame)
