// ZombieRTS – node tests/kampagne.cjs [--60] [--details] [--slow] [--manual] [--casual] [--radio] [--gift] [--cluster]
// Nur DOM, Grafik und Speicher ersetzen. Spielstand bleibt im Arbeitsspeicher.
const fs=require('fs')
const read=file=>fs.readFileSync(require('path').join(__dirname,'..',file),'utf8').replaceAll('\r','')
const s=read('spiel.js')
function part(a,b){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error(a+b);return s.slice(i,j)}
const src=[read('kampagne.js'),"const $=()=>el,el={children:[],style:{},close(){},querySelector(){return {}},parentElement:{querySelector(){return {}}}},localStorage={setItem(){}},cv=el,c={};function ui(){}function prepareGround(){}function cards(){pick=null}function resetCamera(){}function city(){}",
part('const prison=', 'const $='),'const '+part('types=[[', "$('wipe').onclick"),part('function save()', "function upgradePanel(").replace(/function buildLabel[\s\S]*?function costLabel/,'function costLabel'),
part('function needsPrison','function brainIcon'),part('const custodySkills','function custodyTree'),part('function jailWithSpace','let lastResearchBalance'),part('function unlocked(','function launch('),part('function power(','function description'),part('function blockedGround','function showTowerStats'),part('function finish','function buildInfo').replace("showTowerStats();","").replace("$('end').showModal();",""),
read('einstellungen.js').split('const settings=')[0],
"const settings={open:false}, damageLabels=[];function playCue(){}function playTowerShot(){}function playResultSound(){}function showBreaches(){}",
part('function hitHeadquarters','function showBreaches'),
part("const productionPeriod=","function isProducer")+String.raw`// Kampagne ohne vorgegebene Brains. Die Nummern entsprechen types in spiel.js.
const orders={
 1:[3,4,1,0,4,3,13,14,4,3,2,4,0,4,13,14,3,0,4,1,0,4,3,4,4,1,0,0,4,0,1,0],
 6:[8,4,0,4,3,1,8,4,3,4,8,3,4,0,8,4,2,3,8,4,1,8,3,0,4,8,8,8,8,8],
 12:[8,4,0,3,4,3,13,14,4,3,13,14,8,13,14,8,3,13,14,4,8,8,8,8,8,8],
};
const fps=args.includes('--60')?60:50;
// Varianten für die Spielweise des Testspielers, keine Änderungen der Spielregeln.
const interval=fps*(args.includes('--slow')?3:1);
const casual=args.includes('--casual');
const automatic=!casual&&!args.includes('--manual');
function run(j,profile){
 reset(j);
 if(hp!==10)throw Error('Start-LP');
 let previous=0;
 for(const group of wavePlan){
  const boss=group.find(m=>m.boss);
  const escorts=boss?4*boss.escorts.reduce((sum,m)=>sum+m.max,0):0;
  const hpSum=group.reduce((sum,m)=>sum+m.max,escorts);
  if(hpSum!==group.totalHP||hpSum<previous*1.07)throw Error('Wellenkurve');
  previous=hpSum
 }
 // Vor der Mörserfreischaltung mit der normalen Verteidigung spielen.
 if(!rank(1,1))profile=1;
 const seq=orders[profile].slice();
 let peak=0;
 const known=new Set();
 if(automatic)autoRecruit=profile===6?11:12;
 const spots={},scores={};
 for(let i of [...new Set(seq),12,6,11]){
 const range=reach(i)||2.9;
 const weight=([x,y])=>i===14&&rank(1,1)?-Math.hypot(x-route[routes[0][0]][0],y-route[routes[0][0]][1]):routes.reduce((a,r)=>a+r.reduce((v,p,k)=>v+(Math.hypot(route[p][0]-x,route[p][1]-y)<=range?1+k/r.length*.4:0),0),0);
 scores[i]=weight;
 spots[i]=(troops[i]?route:tiles).filter(([x,y])=>valid(x,y,i===14?0:i)).map(p=>[p,weight(p)]).sort((a,b)=>(a[1]-b[1])*([3,4,5,13].includes(i)?1:-1)).map(a=>a[0])
 }
 let log=[],t=0,health=[],detail=args.includes("--details")?2:0;
 function place(i){
  if(missing(i))return false;
  if(i>=7&&i<=9&&!rank(i-7,1))throw Error('Turm gesperrt: '+i);
  if(troops[i])return recruit(i);
  const free=spots[i].filter(([x,y])=>valid(x,y,i));
  const spaced=tower(i)&&i!==14&&!args.includes('--cluster');
  const score=p=>scores[i](p)*(1+spacingBonus({i,x:p[0],y:p[1]})/100);
  const p=spaced?free.reduce((best,p)=>!best||score(p)>score(best)?p:best,null):free[0];
  if(!p)return null;
  let n=guns.length;select(i);build(...p);if(guns.length<=n)throw Error(i);
  log.push([wave,t,i,...p]);return true
 }
 function act(){
  const u=guns.find(canUpgrade);
  if(u){money-=upgradeCost(u);u.tier++;u.xp=0}
  while(seq.length&&guns.filter(g=>g.work).length<3){
    const i=seq[0],ok=place(i);if(ok===false)break;seq.shift()
  }
  if(automatic)return;
  if(casual&&t%(10*fps))return;
  for(let k=0;k<(casual?1:2);k++)if(!place(!wave?12:profile===6?11:guns.filter(g=>g.i===11).length<3?11:12))break;
 }
 act();while(guns.some(g=>g.work)){advanceTime(20);act();if(++t>5000)throw Error('build')}
 start();t=0;
 while(!done&&t<90000){
  if(t%interval===0)act();
  const w=wave;
  advanceTime(Math.round((t+1)*1000/fps)-Math.round(t*1000/fps));
  t++;
  const active=guns.filter(g=>g.unit);
  if(active.length+training.length>troopLimit()||bones<0)throw Error('Truppenlimit oder Knochen');
  peak=Math.max(peak,active.length);
  for(const g of active)known.add(g);
  if(w!==wave||done){health.push(hp);if(detail)console.log(w,hp,money,bones,earned,guns.filter(g=>g.unit).length,placedByType[4],placedByType[3])}
 }
 if(detail>1)console.log(log.slice(0,16))
 if(!hp)console.log('Durchbrüche',Object.fromEntries(breaches))
 const towers=placedByType.reduce((sum,n,i)=>sum+(tower(i)?n:0),0);
 console.log(j+1,done&&hp?'WIN':'loss',wave,hp,earned,data.brains,health.join(','),
  guns.filter(g=>g.unit).length,'peak',peak,'recruits',known.size,'towers',towers)
}
// Reihenfolge im Giftlabor, jede Stufe wird regulär gekauft.
const queue=[0,1,5,3,2,3,1,5,3,2,1,2,5]
let spent=0;
function play(j,p,limit){

 while(queue.length&&spent<limit){
  const k=queue[0];if(researchState(1,k)!=='ready'||prices[k][rank(1,k)]+spent>limit)break;
  spent+=prices[k][rank(1,k)];buy(1,k);queue.shift()
 }
 // Vor der Kaserne Kommandofunk erforschen, ab dem Steinbruch Nagelschleudern ergänzen.
 if(!args.includes('--gift')&&j>=9){
  for(const [a,b] of j===9?[[2,6]]:[[2,6],[0,0],[0,2],[0,5]])if(researchState(a,b)==='ready')buy(a,b)
 }else if(args.includes('--radio')&&j>=4&&researchState(2,6)==='ready')buy(2,6);
 console.log('Skills',data.research[1].join(''),spent,'Funk',rank(2,6),'Schrottplatz',data.research[0].join(''))
 if(!unlocked(j-1))throw Error('Gesperrt');run(j-1,p);if(!done||!hp||wave!==20||!data.won.includes(j-1))throw Error('loss '+j)
}
play(1,1,0);
for(let k=2;k<=6;k++)play(k,12,k===2?325:585)

for(let k=7;k<=9;k++)play(k,6,1410)

for(let k=10;k<=12;k++)play(k,6,args.includes('--gift')?4650:2650)
if(data.won.length!==12||nextStage()!==null)throw Error('Kampagnenabschluss');
console.log("Siege",data.won.length,"FPS",fps)
`].join('\n')
new Function('args',src)(process.argv.slice(2))
