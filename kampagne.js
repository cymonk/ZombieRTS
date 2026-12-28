let wavePlan=[], routes=[], roster=[], links=[], distances=[];
const RX=8, RY=6;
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
 data.mission=next;save();reset();brief()
}
function ways(j){return 1+Number(j>=3)+Number(j>=7)}
function gateText(j){return ways(j)===1?'1 Tor':ways(j)+' Tore'}
function path(){
 route.length=0;walls.clear();links=[];
 let nodes=new Map();
 const a=-6+mission%3,b=3+mission%3;
 let layouts=[
 [[-8,-4],[a,-4],[a,-5],[b,-5],[b,-2],[a+2,-2],[a+2,2],[6,2],[6,4]],
 [[-8,0],[-6,0],[-6,2],[a+2,2],[a+2,0],[6,0],[6,4]],
 [[-8,5],[a,5],[a,3],[0,3],[0,5],[6,5],[6,4]]
 ];
 // Gemeinsame Knoten verbinden Wege und erlauben den Wachen, an Kreuzungen abzubiegen.
 function node(x,y){
  let k=key(x,y);
  if(!nodes.has(k)){nodes.set(k,route.length);route.push([x,y]);links.push([]);walls.add(k)}
  return nodes.get(k)
 }
 routes=layouts.slice(0,ways(mission)).map(([[x,y],...points])=>{
  let ids=[node(x,y)];
  for(let [tx,ty] of [...points,[8,4]]){
   while(x!==tx||y!==ty){
    if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);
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
 boss:['Bürgermeister','Welle 20 · Ruft bei 75 %, 50 % und 25 % Leben je zwei Schildträger hinter sich. Kostet fünf Gruftpunkte. +10 Brains.']
};
const debut=['fast','medic','runner','shield','officer','brute','suit','roller','jammer','truck','regen','sapper'];
const WAVE_COUNT=20;
const bossWaves={5:'priest',10:'chief',15:'commander',20:'boss'};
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
 let max=Math.round((boss?truck?2500:1100:(32+w*10+w*w*1.35)*(truck?3:factor))*(1+mission*.16));
 let attack=(boss?36:k==='brute'?27:truck?25:k==='shield'?14:k==='fast'?6:9)+mission;
 return {kind:k,[k]:true,boss,truck,max,life:max,attack,defense:defenses[k]}
}
function planWaves(){
 return Array.from({length:WAVE_COUNT},(_,i)=>{
  let w=i+1,size=10+w*2+mission;
  const group=Array.from({length:size},(_,index)=>{
   let k=w>=3&&index===Math.floor(size/2)?'ice':roster[(index+i)%roster.length];
   let track=routes[(index+i)%routes.length];
   return {...enemyStats(k,w),track}
  });
  if(bossWaves[w])group.push({...enemyStats(bossWaves[w],w),track:routes[(w/5-1)%routes.length]});
  return group
 })
}
function brief(){
 $('briefTitle').textContent=missions[mission][0]+' · Gegnerübersicht';
 $('plan').textContent=gateText(mission)+' · '+total+' Wellen · '+wavePlan.flat().length+' Gegner + Verstärkung';
 let foes=$('foes');
 let list=[...roster,'ice',...Object.values(bossWaves)];
 foes.innerHTML=list.map(k=>{
  let all=wavePlan.flat().filter(m=>m.kind===k),first=all[0],last=all.at(-1),d=first.defense;
  let stats='<span>Leben <b>'+first.max+(last.max===first.max?'':'–'+last.max)+'</b></span><span>Angriff <b>'+first.attack+'</b></span><span>Verteidigung <b>'+(d?d.percent+' % '+d.name:'0 %')+'</b></span>';
  return '<article><div class="enemy"><canvas width="160" height="160" aria-label="'+enemyBook[k][0]+'"></canvas><div><h3>'+enemyBook[k][0]+' <em>× '+all.length+'</em></h3>'+enemyBook[k][1]+(k==='boss'&&mission===11?' Fährt im gepanzerten Dienstwagen.':'')+'<div class="stats">'+stats+'</div></div></div></article>'
 }).join('');
 foes.querySelectorAll('canvas').forEach((el,i)=>object({...enemyStats(list[i],1),portrait:el.getContext('2d')}));
 foes.scrollTop=0;
 if(!$('brief').open)$('brief').showModal()
}
function spawnEnemy(){
 let group=wavePlan[wave-1];
 const enemy=group[group.length-count], [x,y]=route[enemy.track[0]];
 mobs.push({...enemy,x,y,d:0,slow:0,age:0});
 count--;spawn=.82-wave*.024
}
function advanceUnits(dt){
 const units=guns.filter(g=>g.unit);
 for(let u of units){
  u.hit=Math.max(0,u.hit-dt);u.engaged=0;
  const home=u.homeD,here=u.node;
  let target=home,nearest=Infinity;
  // Nur im Wachbereich verfolgen. Der kürzeste Weg zurück bleibt bei jedem Abzweig bekannt.
  for(let m of mobs){
   if(m.life<=0||m.gone)continue;
   const n=m.track[Math.round(m.d)];
   if(distances[home][n]>6)continue;
   const gap=distances[here][n];
   if(gap<nearest){nearest=gap;target=dist(m,u)<=reach(u.i)*.85?here:n}
  }
  const returning=nearest===Infinity;
  if(returning&&u.next!=null&&distances[u.next][home]>distances[here][home]){
   u.next=here;
  }
  if(u.next==null&&target!==here){
   u.next=links[here].find(v=>distances[v][target]<distances[here][target])
  }
  u.moving=u.next!=null;
  if(!u.moving)continue;
  const [x,y]=route[u.next],dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);
  const step=troops[u.i].speed*dt*(returning?1.5:1);
  if(d<=step){u.x=x;u.y=y;u.node=u.next;u.next=null;u.moving=false}
  else{u.x+=dx*step/d;u.y+=dy*step/d}
 }
 return units
}
