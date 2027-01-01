let wavePlan=[], routes=[], roster=[], links=[], distances=[];
const RX=8, RY=6;
let baseX=8,baseY=4;
function nextStage(){
 for(let k=1;k<=missions.length;k++){
  let j=(mission+k)%missions.length;
  if(unlocked(j)&&!data.won.includes(j))return j
 }
 return null
}
function goNext(){
 let next=nextStage();
 if(next===null){$('after').click();return}
 data.mission=next;save();reset(next);brief()
}
function ways(j){return 1+Number(j>=3)+Number(j>=7)}
function gateText(j){return ways(j)===1?'1 Tor':ways(j)+' Tore'}
// Inklusive Rastergrenzen. Die letzten beiden Flächen sind Brücken.
const docks=[[-8,-5,-5,3],[-2,-1,6,4],[1,-6,8,-4],[-4,1,-3,1],[4,-3,4,-2]];
function dry(x,y){return docks.some(([a,b,u,v])=>x>=a&&x<=u&&y>=b&&y<=v)}
// Stellplätze der Krankenwagen, Tragen, Scheinwerfer und Torpfeiler.
const clinicProps=[[6,-5],[7,-5],[-7,4],[-3,-6],[-2,-6],[-7,-5],[8,2],[8,1],[-7,-1],[7,4],[3,6],[5,6]];
function clinicBlocked(x,y){
 return clinicProps.some(([u,v])=>x===u&&y===v)||
  ((x===6||x===7)&&y===-6)||(x===-7&&y===5)||
  (y===-6&&Math.abs(x+5)===1)
}
const transformers=[[-6,-2],[0,-5],[3,3],[-2,5]];
function stationBlocked(x,y){
 return transformers.some(([a,b])=>Math.abs(x-a)<=1&&Math.abs(y-b)<=1)||
  (x>=3&&x<=7&&y<=-3&&!(x===5&&y===-3))||
  (x>=-7&&x<=-5&&y<=-5)||(x===-8&&y===2)||(x===8&&y===2)
}
const marketStalls=[[-2,2],[2,2],[-4,5],[4,5]];
function townBlocked(x,y){
 const u=Math.abs(x);
 return (u<=3&&y<=-4&&!(x===0&&y===-4))||
  (u>=1&&u<=3&&y===-3)||(u<=1&&y>=3&&y<=5)||
  marketStalls.some(([a,b])=>y===b&&(x===a||x===a+Math.sign(a)))
}
function hallBlocked(x,y){
 const u=Math.abs(x);
 return (y<=-4&&!(u===0&&y===-4))||(y===-3&&u>0&&u<=2)||
  (u<=2&&y>=2&&y<=6)||(u===8&&y===-1)||(u>=5&&y===4)
}
// Der Kanal bleibt unter den Stegen durchgängig.
function effluent(x,y){return Math.abs(x+5.25-.101*y*y)<1.44}
const chemicalDrums=[[-8,2],[-7,-6],[0,-5],[6,4],[8,3],[-1,6]];
function plantBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 return effluent(x,y)||(x>=5&&y>=-3&&y<=1)||(x>=6&&y===2)||(x===-8&&y===0)||
  (x>=2&&y<=-5)||chemicalDrums.some(([a,b])=>x===a&&y===b)
}
const railSignals=[[-7,-5],[-7,-1],[-7,3],[-4,-1],[-4,3],[3,-1],[-1,3]];
const freight=[[-6,6],[-5,6],[1,6],[2,6],[-7,-6],[-6,-6],[-2,-6],[3,-3],[4,-3],[8,-2]];
function railBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 return (y<=-4&&x>=0)||Math.hypot(x-6.5,y-2.45)<3.16||
  freight.some(([u,v])=>u===x&&v===y)||railSignals.some(([u,v])=>u===x&&v===y)
}
// Eine quadratische Kurve pro Gleisknoten für Schienen und Gegnerbewegung.
function railPoint(track,d){
 const i=Math.round(d),t=d-i+.5;
 const [x,y]=route[track[i]],[a,b]=route[track[Math.max(0,i-1)]],[u,v]=route[track[Math.min(track.length-1,i+1)]];
 if(i===0)return [x+d*(u-x),y+d*(v-y)];
 if(i===track.length-1)return [x+(i-d)*(a-x),y+(i-d)*(b-y)];
 const l=(1-t)**2*.5,r=t*t*.5;
 return [x+l*(a-x)+r*(u-x),y+l*(b-y)+r*(v-y)]
}
const campProps=[[-8,0],[-7,0],[-8,1],[-7,1],[7,0],[8,0],[7,1],[8,1],[-5,-6],[-4,-6],[5,-6],[6,-6],[-4,6],[-3,6],[3,6],[4,6]];
function campBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 return (Math.abs(x)<=2&&y>=-2&&y<=1)||campProps.some(([a,b])=>x===a&&y===b)
}
function borderBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 const a=Math.abs(x);
 return y>=4||y===3&&a>=3||y<=-5&&a>=3||
  a>=7&&y>=1||a===5&&y===-3
}
function radioBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 return y<=-5||y<=-3&&(Math.abs(x)<=2||Math.abs(x)>=4)
  ||y===-2&&Math.abs(x)>=6||y>=4&&Math.abs(x)>=4
  ||y===3&&x>=3&&x<=5||Math.abs(x)===8&&y<=0
}
function quarryGap(x,y){
 return Math.abs(x)<=1||x===2&&[2,-2,-6].includes(y)||x===-2&&[6,1,-3].includes(y)
}
function quarryBlocked(x,y){
 if(walls.has(key(x,y)))return false;
 return quarryGap(x,y)||x<=-5&&y<=0||x<=-6&&y>=4||x>=4&&y<=-6||x>=5&&y===-3||x>=5&&y===3||x<=-7&&y<=2
}
function workerWalk(w,target){
 const start=[Math.round(w.x),Math.round(w.y)],queue=[[start]],seen=new Set([key(...start)]);
 for(const path of queue){
  const [x,y]=path.at(-1);
  if(covers(target,x,y))return path.map(([x,y])=>({x,y}));
  for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
   if(Math.abs(a)>RX||Math.abs(b)>RY||blockedGround(a,b)||seen.has(key(a,b)))continue;
   seen.add(key(a,b));queue.push([...path,[a,b]])
  }
 }
 throw Error('Arbeitsweg unterbrochen')
}
function path(){
 route.length=0;walls.clear();links=[];
 let nodes=new Map();
 const a=-6+mission%3,b=3+mission%3;
 let layouts=[
 [[-8,-4],[a,-4],[a,-5],[b,-5],[b,-2],[a+2,-2],[a+2,2],[6,2],[6,4]],
 [[-8,0],[-6,0],[-6,2],[a+2,2],[a+2,0],[6,0],[6,4]],
 [[-8,5],[a,5],[a,3],[0,3],[0,5],[6,5],[6,4]]
 ];
 baseX=mission===0?0:8;baseY=mission===0?0:4;
 if(mission===0)layouts=[[[-8,-4],[-6,-4],[-6,4],[6,4],[6,-4],[-3,-4],[-3,1],[0,1]]];
 if(mission===1){
  baseX=-5;baseY=-6;
  layouts=[[[4,6],[4,3],[-5,3],[-5,0],[5,0],[5,-3],[-5,-3]]]
 }
 if(mission===2){
  baseX=5;baseY=-3;
  layouts=[[[-8,5],[-5,5],[-5,2],[-1,2],[-1,0],[-3,0],[-3,-2],[1,-2],[1,0],[6,0],[6,-2],[5,-2]]]
 }
 if(mission===3){
  baseX=5;baseY=8;
  const quay=[[1,1],[1,3],[3,3],[3,2],[5,2]];
  layouts=[[[-8,-4],[-6,-4],[-6,1],...quay],[[8,-5],[4,-5],[4,0],[1,0],...quay]]
 }
 if(mission===4){
  baseX=0;baseY=-4;
  layouts=[-1,1].map(d=>[[8*d,-4],[7*d,-4],[7*d,2],[4*d,2],[4*d,-1],[d,-1],[d,0],[0,0]])
 }
 if(mission===5){
  baseX=0;baseY=-4;
  // Beide Kolonnen passieren die Kreuzung geradeaus und wechseln die Gartenseite.
  layouts=[
   [[-8,6],[-4,6],[-4,1],[6,1],[6,-2],[0,-2]],
   [[8,6],[3,6],[3,-1],[-6,-1],[-6,-3],[-3,-3],[-3,-2],[0,-2]]
  ]
 }
 if(mission===6){
  baseX=5;baseY=0;
  layouts=[-1,1].map(d=>[[-8,5*d],[-6,5*d],[-6,3*d],[-1,3*d],[-1,d],[2,d],[2,3*d],[4,3*d],[4,0]])
 }
 if(mission===7){
  baseX=4;baseY=2;
  layouts=[
   [[-8,-4],[-5,-4],[-5,-2],[-2,-2],[-2,2],[0,2],[0,0],[2,0],[2,2]],
   [[-8,0],[-2,0],[-2,-2],[2,-2],[2,2]],
   [[-8,4],[-5,4],[-5,5],[-3,5],[-3,2],[0,2],[0,0],[2,0],[2,2]]
  ]
 }
 if(mission===8){
  baseX=0;baseY=2;
  const half=d=>[[0,-5],[1,-5],[2,-5],[3,-4],[4,-4],[5,-3],[6,-2],[6,-1],[6,0],[6,1],[5,2],[4,3],[3,4],[2,4],[1,4],[0,4]].map(([x,y])=>[d*x,y]);
  const flank=d=>[[8*d,6],[7*d,5],[6*d,4],[5*d,3],...half(d).slice(1,12).reverse(),...half(-d)];
  layouts=[[[0,-6],...half(1)],flank(-1),flank(1)]
 }
 if(mission===9){
  baseX=-6;baseY=1;
  layouts=[
   [[8,-4],[6,-4],[6,-5],[4,-5],[4,-4],[-3,-4],[-3,-2],[-4,-2],[-4,1]],
   [[8,0],[6,0],[6,1],[4,1],[4,0],[-4,0],[-4,1]],
   [[8,5],[5,5],[5,4],[-3,4],[-3,3],[-5,3],[-5,1]]
  ]
 }
 if(mission===10){
  baseX=0;baseY=-2;
  const flank=d=>[[8*d,2],[6*d,2],[6*d,1],[5*d,1],[5*d,-1],[3*d,-1],[3*d,1],[1*d,1],[1*d,0],[0,0]];
  layouts=[flank(-1),[[0,6],[0,5],[-1,5],[-1,3],[1,3],[1,1],[1,0],[0,0]],flank(1)]
 }
 if(mission===11){
  baseX=0;baseY=3;
  const flank=d=>[[8*d,-2],[7*d,-2],[7*d,-1],[6*d,-1],[6*d,1],[5*d,1],[5*d,2],[3*d,2],[3*d,1],[0,1]];
  // Der vierte Boss startet auf der ersten Route, der mittleren Autobahn.
  layouts=[[[1,-6],[1,-4],[0,-4],[0,-3],[-1,-3],[-1,-1],[0,-1],[0,1]],flank(-1),flank(1)]
 }
 // Gemeinsame Knoten verbinden Wege und erlauben den Wachen, an Kreuzungen abzubiegen.
 function node(x,y){
  let k=key(x,y);
  if(!nodes.has(k)){nodes.set(k,route.length);route.push([x,y]);links.push([]);walls.add(k)}
  return nodes.get(k)
 }
 routes=layouts.slice(0,ways(mission)).map(([[x,y],...points])=>{
  let ids=[node(x,y)];
  for(let [tx,ty] of [...points,[baseX,baseY]]){
   while(x!==tx||y!==ty){
    if(mission===8){x+=Math.sign(tx-x);y+=Math.sign(ty-y)}
    else if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);
    let from=ids.at(-1),to=node(x,y);
    if(!links[from].includes(to)){links[from].push(to);links[to].push(from)}
    ids.push(to)
   }
  }
  return ids
 });
 distances=route.map((_,start)=>{
  let row=route.map(()=>Infinity),q=[start];row[start]=0;
  for(let v of q)for(let w of links[v])if(row[w]===Infinity){row[w]=row[v]+1;q.push(w)}
  return row
 })
}
const enemyBook={
 basic:['Räumer','Marschiert direkt zur Gruft.'],
 fast:['Jogger','Läuft fast doppelt so schnell.'],
 medic:['Sanitäter','Heilt nahe Verbündete.'],
 runner:['Sprinter','Legt alle vier Sekunden einen kurzen Spurt ein.'],
 shield:['Schildträger','Wehrt 55 % des Nagelschadens ab.'],
 officer:['Offizier','Beschleunigt seine Gruppe um 30 %.'],
 brute:['Brecher','Schlägt im Nahkampf besonders hart zu.'],
 suit:['Schutzanzug','Widersteht Gift und Verlangsamung.'],
 roller:['Rollerfahrer','Beschleunigt ab der Streckenmitte.'],
 jammer:['Störsender','Verlangsamt Türme im Umkreis von zwei Feldern.'],
 truck:['Bulldozer','Sehr robust. Kostet drei Gruftpunkte.'],
 regen:['Mutant','Regeneriert laufend Lebenspunkte.'],
 sapper:['Sprengmeister','Kostet beim Durchbruch vier Gruftpunkte.'],
 mirror:['Isolator','Fängt 70 % des Blitzschadens ab.'],
 ice:['Eismann','Ab Welle 3. Friert alle 8 s einen Turm im Umkreis von 2,5 Feldern für 2 s ein.'],
 priest:['Pfarrer','Welle 5 · Heilsegen alle 8 s: heilt sich und Verbündete im Umkreis von 3 Feldern um 8 % ihrer maximalen LP. Kostet drei Gruftpunkte. +10 Brains.'],
 chief:['Feuerwehrhauptmann','Welle 10 · Sein Schild reduziert alle 9 s für 3 s den Schaden um 60 %. Kostet vier Gruftpunkte. +10 Brains.'],
 commander:['Sturmkommandantin','Welle 15 · Alle 8 s nach 1 s Vorwarnung für 2 s dreifaches Tempo, immun gegen Verlangsamung. Kostet vier Gruftpunkte. +10 Brains.'],
 boss:['Bürgermeister','Welle 20 · Kostet fünf Gruftpunkte. +10 Brains.']
};
const debut=['fast','medic','runner','shield','officer','brute','suit','roller','jammer','truck','regen','sapper'];
const WAVE_COUNT=20;
const firstWinBrains=[200,140,160,180,200,220,240,260,280,300,320,350];
// Missionsfaktoren für reguläre Gegner. Bosswerte bleiben unabhängig.
const missionHealth=[1,1.12,1.26,1.41,1.57,1.75,1.96,2.12,2.20,2.22,2.30,2.76];
function healthScale(w,boss){
 if(boss)return 1+mission*.16;
 const ramp=mission<7?1+.06*Math.max(0,w-10)/10:1;
 const boost=(1+Math.floor(mission/3)*.05)*ramp;
 if(mission===1)return missionHealth[1]*1.2*ramp;
 if(mission===9)return boost*missionHealth[mission]*(1-.13*Math.min(1,Math.max(0,(w-8)/7)));

 return boost*missionHealth[mission]
}
const bossWaves={5:'priest',10:'chief',15:'commander',20:'boss'};
const bossEscorts={
 priest:['medic','basic'],
 chief:['brute','suit'],
 commander:['runner','fast'],
 boss:['shield','mirror']
};
function escortNames(kind){
 return bossEscorts[kind].map(k=>enemyBook[k][0]).join(' + ')
}
for(const kind of Object.values(bossWaves)){
 enemyBook[kind][1]+=' Verstärkung bei 100 %, 75 %, 50 % und 25 % LP: '+escortNames(kind)+'.'
}
const bossStrength={priest:.5,chief:.65,commander:.8};
const defenses={
 shield:{name:'Nägel',percent:55,types:[0]},
 suit:{name:'Gift',percent:65,types:[1,8]},
 mirror:{name:'Blitz',percent:70,types:[2,9]}
};
function lineup(){
 let list=['basic',...debut.slice(0,mission+1)];
 if(mission>=10)list.push('mirror');
 return list
}
function enemyStats(k,w){
 if(bossStrength[k]){
  const mayor=enemyStats('boss',w);
  const max=Math.round(mayor.max*bossStrength[k]);
  return {kind:k,[k]:true,boss:true,truck:false,max,life:max,attack:Math.round(mayor.attack*bossStrength[k])}
 }
 let boss=k==='boss',truck=k==='truck'||boss&&mission===11;
 let factor=({fast:.7,shield:1.55,brute:1.65,sapper:.85,basic:1})[k]||1.15;
 const bossLife=truck?(w===WAVE_COUNT?2750:2500):1100;
 let max=Math.round((boss?bossLife:(32+w*10+w*w*1.35)*(truck?3:factor))*healthScale(w,boss));
 let attack=(boss?36:k==='brute'?27:truck?25:k==='shield'?14:k==='fast'?6:9)+mission;
 return {kind:k,[k]:true,boss,truck,max,life:max,attack,defense:defenses[k]}
}
function planWaves(){
 const groups=Array.from({length:WAVE_COUNT},(_,i)=>{
  let w=i+1,size=10+w*2+mission;
  if(mission===1)size=Math.round(size*.8);
  const group=Array.from({length:size},(_,index)=>{
   let k=w>=3&&index===Math.floor(size/2)?'ice':roster[(index+i)%roster.length];
   // Krankenhaus: pro neun Plätzen höchstens ein Sanitäter.
   if(mission===1&&k==='medic'&&Math.floor(index/roster.length)%3!==0)k='basic';
   // Sendeturm: in den letzten sechs Wellen jede dritte Schutzanzug-Gruppe entlasten.
   if(mission===10&&w>=15&&k==='suit'&&Math.floor(index/roster.length)%3===0)k='basic';
   let track=routes[(index+i)%routes.length];
   return {...enemyStats(k,w),track}
  });
  if(mission===11&&w===WAVE_COUNT){
   // Die beiden Flanken eskortieren den Dienstwagen auf der Mittelspur.
   for(const track of routes.slice(1))group.push({...enemyStats('truck',w),track})
  }
  if(bossWaves[w])group.push({...enemyStats(bossWaves[w],w),track:routes[(w/5-1)%routes.length]});
  return group
 });
 // Boss und vier Verstärkungsduos einrechnen. Die nächste Welle soll
 // auch nach einer Bosswelle mindestens 7 % mehr Gesamt-LP haben.
 let next=Infinity;
 for(let i=groups.length-1;i>=0;i--){
  const group=groups[i],boss=group.find(m=>m.boss);
  const escorts=boss?bossEscorts[boss.kind].map(k=>enemyStats(k,i+1)):[];
  const fixed=boss?.max||0;
  const regular=group.filter(m=>!m.boss);
  const sum=regular.reduce((s,m)=>s+m.max,0)+4*escorts.reduce((s,m)=>s+m.max,0);
  const scale=Math.min(1,(next/1.07-fixed)/sum);
  for(const m of [...regular,...escorts])m.life=m.max=Math.max(1,Math.floor(m.max*scale));
  if(boss)boss.escorts=escorts;
  next=fixed+regular.reduce((s,m)=>s+m.max,0)+4*escorts.reduce((s,m)=>s+m.max,0);
  group.totalHP=next
 }
 return groups
}
function brief(){
 $('briefTitle').textContent=missions[mission][0]+' · Gegnerübersicht';
 $('plan').textContent=gateText(mission)+' · '+total+' Wellen · '+wavePlan.flat().length+' Gegner + Verstärkung'+(data.won.includes(mission)?'':' · Erster Sieg +'+firstWinBrains[mission]+' Brains')+(mission===11?' · Finale der Kampagne. In Welle 20 kommt der Bürgermeister im gepanzerten Dienstwagen durch Tor 1. Ein Durchbruch kostet fünf Lebenspunkte.':mission===10?' · Halte die Funkgruft. Isolatoren fangen 70 % des Blitzschadens ab. Mutanten regenerieren laufend.':mission===9?' · Schütze die Schädelmine an den drei Brücken. Die Loren liefern 190 zusätzlichen Startschrott.':mission===8?' · Halte die Ringstraße. Die Flanken laufen in entgegengesetzter Richtung um den Bunker.':mission===7?' · Drei Gleise führen zur Geisterlok. Rollerfahrer beschleunigen ab der Streckenmitte.':mission===6?' · Schütze den Mutantentank. Schutzanzüge widerstehen Gift und Verlangsamung.':mission===5?' · Verteidige das Rathaus. Beide Gartenwege führen zur Freitreppe.':mission===4?' · Schütze das Herrenhaus. Beide Gassen münden vor der Freitreppe.':mission===2?' · Verteidige den Zombie-Generator. Sprinter beschleunigen alle vier Sekunden.':mission===1?' · Schütze die Notaufnahme. Sanitäter heilen Gegner in ihrer Nähe.':mission===3?' · Verteidige das Geisterschiff an beiden Brücken.':'');
 let foes=$('foes');
 let list=[...roster,'ice',...Object.values(bossWaves)];
 foes.innerHTML=list.map(k=>{
  let all=wavePlan.flat().filter(m=>m.kind===k),first=all[0],last=all.at(-1),d=first.defense;
  let stats='<span>Leben <b>'+first.max+(last.max===first.max?'':'–'+last.max)+'</b></span><span>Angriff <b>'+first.attack+'</b></span><span>Verteidigung <b>'+(d?d.percent+' % '+d.name:'0 %')+'</b></span>';
  return '<article><div class="enemy"><img src="'+enemyIcon(k).src+'" alt=""><div><h3>'+enemyBook[k][0]+' <em>× '+all.length+'</em></h3>'+ (mission===1&&k==='medic'?'Heilt nahe Verbündete um 5 LP pro Sekunde. Mehrere Sanitäter verstärken die Heilung nicht.':mission===11?enemyBook[k][1].replace('zur Gruft','zur Stadtfestung').replace('Gruftpunkte','Lebenspunkte'):mission===10?enemyBook[k][1].replace('zur Gruft','zur Funkgruft').replace('Gruftpunkte','Lebenspunkte'):mission===9?enemyBook[k][1].replace('zur Gruft','zur Schädelmine').replace('Gruftpunkte','Lebenspunkte'):mission===8?enemyBook[k][1].replace('zur Gruft','zum Bunker').replace('Gruftpunkte','Bunkerpunkte'):mission===7?enemyBook[k][1].replace('zur Gruft','zur Geisterlok').replace('Gruftpunkte','Lebenspunkte'):mission===6?enemyBook[k][1].replace('zur Gruft','zum Mutantentank').replace('Gruftpunkte','Lebenspunkte'):mission===5?enemyBook[k][1].replace('zur Gruft','zum Rathaus').replace('Gruftpunkte','Lebenspunkte'):mission===4?enemyBook[k][1].replace('zur Gruft','zum Herrenhaus').replace('Gruftpunkte','Lebenspunkte'):mission===2?enemyBook[k][1].replace('zur Gruft','zum Zombie-Generator').replace('Gruftpunkte','Generatorpunkte'):mission===1?enemyBook[k][1].replace('zur Gruft','zur Notaufnahme'):mission===3?enemyBook[k][1].replace('zur Gruft','zum Geisterschiff'):enemyBook[k][1])+(k==='boss'&&mission===11?' Fährt im gepanzerten Dienstwagen.':'')+'<div class="stats">'+stats+'</div></div></div></article>'
 }).join('');
 foes.scrollTop=0;
 if(!$('brief').open)$('brief').showModal()
}
function spawnEnemy(){
 let group=wavePlan[wave-1];
 const enemy=group[group.length-count], [x,y]=route[enemy.track[0]];
 const m={...enemy,x,y,d:0,slow:0,age:0};
 mobs.push(m);
 if(m.boss)callGuards(m);
 // Das Finale verteilt die verstärkten Einheiten und den Konvoi über mehr Zeit.
 count--;spawn=(.82-wave*.024)*1.15*(mission===11?1.3:1)
}
let rallySlots=[];
// Sammelplätze vor dem HQ, von innen nach außen auf die Zufahrten verteilt.
function rallyPositions(){
 const slots=[],seen=new Set();
 for(let depth=1;depth<route.length;depth++){
  for(const path of routes){
   const node=path[path.length-1-depth];
   if(node==null||seen.has(node)||routes.some(r=>r[0]===node)||blockedGround(...route[node]))continue;
   seen.add(node);
   const [x,y]=route[node],[a,b]=route[path[path.length-depth]];
   const length=Math.hypot(a-x,b-y);
   for(const offset of [0,-.31,.31])slots.push({node,x:x+offset*(b-y)/length,y:y-offset*(a-x)/length})
  }
 }
 // Die frühere Kapazität von einer Truppe je nutzbarem Wegfeld bleibt erhalten.
 return slots.slice(0,seen.size)
}
function advanceUnits(dt){
 const units=guns.filter(g=>g.unit);
 const slots=mobs.length?[]:rallySlots;
 for(const [index,u] of units.entries()){
  u.hit=Math.max(0,u.hit-dt);u.engaged=0;
  const here=u.node,slot=slots[index];
  let target=slot?.node??u.homeD,nearest=Infinity,inRange=false;
  for(const m of mobs){
   if(m.life<=0||m.gone)continue;
   if(dist(m,u)<=reach(u.i)){inRange=true;break}
   const node=m.track[Math.round(m.d)],gap=distances[here][node];
   if(gap<nearest){nearest=gap;target=node}
  }
  if(inRange){u.moving=false;continue}
  const returning=nearest===Infinity;
  // Bei einem Zielwechsel auch zwischen zwei Kreuzungen umkehren können.
  if(u.next!=null&&distances[u.next][target]>distances[here][target])u.next=here;
  if(u.next==null&&target!==here){
   u.next=links[here].find(v=>distances[v][target]<distances[here][target])
  }
  if(slot&&here===target&&u.next==null&&Math.hypot(slot.x-u.x,slot.y-u.y)>.001)u.next=here;
  u.moving=u.next!=null;
  if(!u.moving)continue;
  const [x,y]=slot&&u.next===target?[slot.x,slot.y]:route[u.next],dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);
  if(d>.001)u.heading=Math.atan2(dx,dy);
  u.running=returning||u.i===10;
  const step=troops[u.i].speed*dt*(returning?1.5:1);
  if(d<=step){u.x=x;u.y=y;u.node=u.next;u.next=null;u.moving=false}
  else{u.x+=dx*step/d;u.y+=dy*step/d}
 }
 return units
}
