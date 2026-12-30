'use strict';
// Run with node zombies.cjs from the project directory. Y up, forward +Z.
const T=require('./vendor/three.min.js'),fs=require('fs');
const names={6:'Grabwache',10:'Hetzer',11:'Gruftkoloss',12:'Knochenschuetze'};
const embedded={};
for(const [id,name] of Object.entries(names)){
 const guard=id==6,fast=id==10,big=id==11,arch=id==12;
 const skin=big?0x9ca440:fast?0xaac849:0x91af3e,shade=0x5c7725,light=0xc4d55b,
  dark=0x251e30,iron=0x615974,rim=0xaaa1ae,bone=0xffdda4,cloth=0x712775,
  leather=0x59322b,buckle=0xe29b56,red=0x9c3545,orange=0xff6714,cyan=0x40faff;
 const rig=require('./figuren.cjs')();
 const {joint,orb,box,tube,line,ring,plate,parts,encode}=rig;
 const root=joint(name,null),body=joint('Hips',root,0,.72),torso=joint('Spine',body),head=joint('Head',torso,0,big?.72:.815,big?.24:.115);
 rig.part=body;
 function skull(x,y,z,s){
  orb(x,y,z,s,s*.8,s*.48,bone);box(x,y-s*.34,z,s*.58,s*.36,s*.32,bone);
  for(const a of [-1,1])orb(x+a*s*.2,y,z+s*.195,s*.25,s*.25,s*.11,dark);
  box(x,y-s*.22,z+s*.21,s*.08,s*.13,s*.08,dark)
 }
 const sides=[-1,1],w=big?.355:fast?.21:.255;
 orb(0,0,0,w*1.95,.32,.4,dark);
 for(const a of sides){
  const side=a<0?'R':'L',leg=joint('Thigh'+side,body,a*w*.65,-.02),calf=joint('Shin'+side,leg,0,-.29);
  rig.part=leg;
  tube(0,-.125,0,w*.85,.29,w*.88,fast?skin:leather,undefined,1.14);
  tube(0,-.07,0,w,.16,w*1.13,fast?cloth:dark);
  tube(0,-.16,0,w*.98,.045,w*1.09,fast?0xa2459b:iron);
  rig.part=calf;
  orb(0,0,.034,w*.92,.215,w,fast?skin:iron);
  tube(0,-.143,0,w*.74,.28,w*.78,fast?skin:leather);
  tube(0,-.196,0,w*.94,.135,w*.94,fast?cloth:iron);
  for(let k=0;k<2;k++)tube(0,-.135-k*.105,0,w,.031,w,fast?bone:rim);
  orb(0,-.296,.07,w*1.13,.217,.43,fast?0x733080:leather);
  orb(0,-.31,.154,w*1.1,.176,.29,fast?bone:iron);
  box(0,-.382,.066,w*1.12,.054,.4,dark);
  box(0,-.35,.07,w*1.14,.029,.405,fast?bone:rim);
  for(let n=-1;n<=1;n++)box(n*.034,-.226,.145,.018,.02,.08,bone,[.6,0,0])
 }
 rig.part=torso;
 const chest=big?1.02:fast?.49:.61;
 orb(0,.29,0,chest,big?.73:.64,big?.61:.46,big?skin:guard?0xead295:dark);
 if(big){
  for(const a of sides){
   orb(a*.205,.41,.19,.477,.296,.26,skin);
   orb(a*.1,.211,.235,.21,.17,.13,skin)
  }
  line([-.29,.06,.24],[.39,.59,.22],.102,leather);
  box(.14,.41,.3,.144,.1,.041,buckle,[0,0,.65])
 }
 for(const a of sides){
  orb(a*chest*.39,.36,-.045,chest*.35,.597,.474,fast?orange:cloth,[0,0,-a*.19]);
  if(fast)box(a*.174,.345,.197,.038,.44,.03,orange,[0,0,-a*.23]);
  if(!fast)plate(0,0,.22,[[0,.03],[a*w,.03],[a*w*.77,-.195],[a*w*.52,-.13],[a*w*.39,-.23]],.014,guard?bone:cloth)
 }
 tube(0,.055,0,chest*.95,.107,big?.62:.5,leather);
 box(0,.055,big?.31:.265,.179,.119,.047,buckle);
 box(0,.055,big?.34:.29,.104,.062,.025,dark);
 if(!fast)skull(0,big?.03:guard?.32:.044,big?.35:guard?.238:.29,big?.19:.14);
 tube(0,.61,0,.3,.25,.3,shade);
 if(arch||fast){
  orb(0,.57,-.19,.67,.29,.45,fast?orange:cloth);
  tube(0,.574,0,.56,.14,.53,fast?orange:0xc92468);
  if(arch){
   plate(0,.53,-.34,[[-.32,0],[.27,0],[.39,-.69],[.14,-.6],[.04,-.82],[-.11,-.68],[-.36,-.8]],.025,0xad1d60);
   line([.13,.07,-.39],[.37,.78,-.31],.24,leather);
   for(let j=0;j<4;j++){
    const x=.38+j*.048,y=.92+.07*(j%2);
    line([.34,.72,-.31],[x,y,-.33],.042,bone);
    for(const a of sides)orb(x+a*.021,y,-.33,.06,.065,.063,bone)
   }
  }
 }
 rig.part=head;
 const hw=big?.55:fast?.49:.565;
 if(arch){
  orb(0,.055,-.065,.8,.785,.75,cloth);
  orb(0,.028,.125,.675,.655,.51,dark);
  ring(0,.04,.235,.738,.705,.32,0x993695);
  line([0,.31,-.17],[.04,.44,-.38],.355,cloth,.08)
 }
 const faceStart=parts[head].p.length;
 orb(0,.032,0,hw,.54,.508,skin);
 orb(0,-.102,.089,hw*.86,.31,.39,skin);
 for(const a of sides){
  orb(a*hw*.48,-.024,0,.122,.164,.1,skin);
  orb(a*.112,.037,.223,.201,.16,.073,dark,[0,0,a*.33]);
  orb(a*.112,.033,.257,.131,.084,.05,0xffd006,[0,0,a*.33]);
  orb(a*.1,.04,.279,.055,.05,.024,0xfff89b);
  orb(a*.121,.12,.221,.258,.081,.093,shade,[0,0,a*.37]);
  orb(a*.115,.117,.235,.235,.055,.076,skin,[0,0,a*.37]);
  orb(a*.029,-.045,.279,.042,.046,.023,dark)
 }
 const mouth=big?.16:.116;
 orb(0,-.137,.25,.345,mouth,.093,dark);
 orb(0,-.17,.284,.19,.043,.027,red);
 for(let j=-2;j<=2;j++){
  if(j!==1)box(j*.054,-.138+mouth*.32,.294-.009*j*j,.042,.042,.03,bone,[0,0,j*.103]);
  if(j!==-1)box(j*.05,-.135-mouth*.34,.29-.008*j*j,.037,.028,.024,bone)
 }
 if(arch)for(let k=faceStart+2;k<parts[head].p.length;k+=3)parts[head].p[k]+=.21;
 if(guard){
  orb(0,.185,-.025,.681,.437,.647,0x433452);
  tube(0,.151,-.012,.728,.068,.705,iron);
  tube(0,.134,-.008,.742,.025,.716,rim);
  for(const a of sides){box(a*.294,.086,-.072,.075,.188,.225,iron);orb(a*.264,.192,.189,.04,.04,.04,rim)}
  skull(0,.24,.299,.145)
 }else if(fast){
  for(let j=-2;j<=2;j++){
    const h=.61-.03*j*j;
    line([0,.235,j*.079],[j*.08,h,j*.155-.12],.171,orange,.03);
    line([.064,.299,j*.085],[j*.08,h-.025,j*.155-.12],.047,0xffb120,.02)
  }
  line([-.23,.176,.115],[-.154,.248,.082],.018,red)
 }
 for(const a of sides){
  const side=a<0?'R':'L',arm=joint('Arm'+side,torso,a*(big?.535:.32),.493,0);
  rig.part=arm;
  const aw=big?.397:.194;
  line([0,0,0],[a*.072,-.272,.016],aw,skin);
  orb(a*.044,-.1,0,aw*1.15,.307,aw*1.13,skin);
  if(guard||big){
   orb(0,.024,0,aw*1.66,aw*1.39,aw*1.6,iron);
   tube(0,-.032,0,aw*1.74,.06,aw*1.7,rim);
   for(const j of [-1,0,1])orb(j*aw*.47,.029,aw*(.76-.12*j*j),.045,.045,.045,buckle);
   if(big){
    box(0,.299,0,.071,.282,.076,iron);box(0,.346,0,.203,.061,.071,rim);
    box(0,.125,.299,.045,.165,.029,cyan);box(0,.153,.3,.146,.039,.03,cyan)
   }
  }
  const elbow=joint('Forearm'+side,arm,a*.072,-.26,.012);rig.part=elbow;
  line([0,0,0],[0,-.165,.192],aw*1.02,fast?bone:leather,1.08);
  for(let j=0;j<3;j++)tube(0,-.04-j*.04,.043+j*.046,aw*1.15,.043,aw*1.15,fast?0xffdda4:rim,[-.84,0,0]);
  if(big)for(let j=0;j<10;j++){
   const b=j*.628;ring(.234*Math.sin(b),-.104+.144*Math.cos(b),.109+.144*Math.cos(b),.216,.126,.159,0x9e7569,[.8,b,j%2?.74:0])
  }
  const hand=joint('Hand'+side,elbow,0,-.178,.207);rig.part=hand;
  orb(0,0,0,aw*1.22,aw*1.18,aw*1.24,skin);
  for(let j=-1;j<=1;j++){
   const x=j*aw*.32;
   orb(x,.017,aw*.442,aw*.405,aw*.68,aw*.46,skin);
   if(fast)line([x,0,.09],[x*1.29,-.092,.165],.056,bone,.03)
  }
  orb(-a*aw*.45,.041,.045,aw*.51,aw*.51,aw*.57,shade);
  if(guard&&a<0){
   tube(0,.19,0,.064,.84,.064,leather);
   tube(0,.45,0,.093,.19,.093,rim);
   plate(0,.55,-.03,[[-.171,-.061],[.171,-.061],[.151,.132],[0,.285],[-.151,.132]],.048,iron);
   line([0,.48,.034],[0,.772,.034],.047,rim,.29);
   for(const k of sides)line([0,.835,.019],[k*.15,.68,.019],.024,rim)
  }
  if(guard&&a>0){
   for(const [z,s,col] of [[.06,1,rim],[.119,.88,0x4a4254]]){
    plate(0,0,z,[[-.283,-.456],[.283,-.456],[.27,.259],[.18,.384],[0,.45],[-.18,.384],[-.27,.259]].map(([x,y])=>[x*s,y*s]),.05,col)
   }
   skull(0,.096,.177,.25);
   for(const k of sides)for(let j=0;j<4;j++)orb(k*(.054+.037*j),-.25+.034*j,.181,.039,.09,.028,bone,[0,0,k*.46]);
   for(const k of sides)for(const l of sides)orb(k*.244,l*.247,.161,.048,.048,.049,buckle)
  }
  if(arch&&a<0){
   const X=.283;
   line([0,0,0],[X,.02,.16],.082,leather);
   box(X,.053,.216,.13,.115,.54,leather);
   for(const k of sides){
    line([X,.084,.414],[X+k*.38,.116,.28],.069,bone);
    line([X+k*.38,.116,.28],[X,.104,.048],.014,rim);
    orb(X+k*.38,.116,.28,.097,.097,.09,bone)
   }
   line([X,.124,.038],[X,.124,.65],.033,rim);
   line([X,.124,.55],[X,.124,.716],.109,0xff39dd,.02);
   skull(X,.042,.49,.143)
  }
 }
 const glb=encode(root,body,{Idle:2.4,Walk:.84,Run:.54,Attack:big?.72:fast?.36:.52,Hit:.18,Death:.72},(clip,j)=>{
   const p=j/16,t=p*Math.PI*2,run=clip==='Run',stride=clip==='Walk'||run;
   const hit=clip==='Hit'?Math.sin(p*Math.PI):0,fall=clip==='Death'?p:0;
   const attack=clip==='Attack'?Math.sin(p*Math.PI):0,snap=attack*Math.sin((p-.42)*Math.PI*2);
   const swing=stride?Math.sin(t):0,breathe=clip==='Idle'?Math.sin(t):0;
   const rot={Spine:[(fast?.31:big?.14:.062)+(run?.19:0)+.17*snap-.23*hit+.032*breathe,.11*swing+(big||arch?0:.32*snap),.06*swing+.15*hit],
    Hips:[-1.42*Math.min(1,fall*1.6)**2,0,.24*fall],Head:[(fast?-.54:big?-.39:-.31)+.056*breathe-.15*hit+.12*attack,.09*breathe-.09*swing,.044*breathe]};
   const y=.72+(stride?.041*Math.abs(swing):.017*breathe)-attack*.071-.48*Math.min(1,fall*1.7)**2-Math.max(0,fall-.77)*2.6;
   for(const a of sides){
    const side=a<0?'R':'L',knee=stride?Math.max(0,a*Math.cos(t)):0;
    rot['Thigh'+side]=[-.09+a*swing*(run?.85:.57)-knee*.32-attack*.19+.51*fall,0,a*.12];
    rot['Shin'+side]=[.13+knee*(run?1.15:.72)+attack*.21,0,0];
    let arm=-.15-a*swing*(run?.72:.46)+breathe*.045,elbow=-.18,roll=a*.14,yaw=0;
    if(guard){
     arm*=.42;
     if(a<0){arm+=snap*1.05-.57*attack;roll-=.22*attack}
     else arm-=.29+.26*hit
    }
    if(fast){arm-=.54;arm+=a*.74*attack-.69*attack;roll+=a*(.21+.42*attack)}
    if(big){arm-=.15+1.53*attack-1.1*snap;roll+=a*(.19+.45*attack);elbow-=.38*attack}
    if(arch){
     arm=-.64-.19*attack-.075*a*swing+.12*hit;
     yaw=-a*(a>0?.68:.19);roll=-a*.21;elbow=.12+.14*snap;
    }
    arm+=.52*hit+.73*fall;
    rot['Arm'+side]=[arm,yaw,roll];
    rot['Forearm'+side]=[elbow,0,0];
    rot['Hand'+side]=[arch?.48-.14*snap:guard?.26+.52*snap:0,arch?-yaw:0,guard&&a<0?.45:-roll*.66]
   }
   return {rot,pos:[.025*swing,y,-.12*hit-.36*fall+(arch?-.12:.14)*snap]}
  });
 fs.writeFileSync(name+'.glb',glb);embedded[id]=glb.toString('base64');
 console.log(name,glb.length,parts.reduce((sum,p)=>sum+p.indices.length/3,0),'triangles')
}
fs.writeFileSync('zombies-glb.js','// Generated by zombies.cjs for file:// play.\nwindow.zombieGLB='+JSON.stringify(embedded,null,1)+';\n');
