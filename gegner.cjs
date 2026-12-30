'use strict';
// node gegner.cjs – erstellt Einzeldateien und das lokale Laufzeitpaket.
const fs=require('fs'),figure=require('./figuren.cjs'),models={};
const dark=0x201e2a,black=0x131221,steel=0x565971,silver=0xb6b8bf,blue=0x334773,
 white=0xf8f2e7,cream=0xffdb9c,gold=0xffb521,yellow=0xffdc16,red=0xe52228,orange=0xff6713,
 purple=0x762164,pink=0xf01777,teal=0x27dbfb,ice=0x78cdff,olive=0x646232,brown=0x582e21,
 violet=0xe04cff,lime=0xb8ff29,skinTone=0xf19660,sole=0x43333a;
const designs={
 basic:['Raeumer',orange,blue,gold],fast:['Jogger',yellow,dark,white],
 medic:['Sanitaeter',white,white,red],runner:['Sprinter',pink,pink,white],
 shield:['Schildtraeger',blue,dark,steel],officer:['Offizier',olive,olive,gold],
 brute:['Brecher',0x342c32,dark,steel],suit:['Schutzanzug',yellow,yellow,dark],
 roller:['Rollerfahrer',red,blue,white],jammer:['Stoersender',olive,sole,violet],
 truck:['Bulldozer',gold,dark,steel],regen:['Mutant',0x4ca993,sole,lime],
 sapper:['Sprengmeister',dark,0x936337,red],mirror:['Isolator',steel,dark,teal],
 ice:['Eismann',ice,0x8dbce3,white],priest:['Pfarrer',dark,dark,purple],
 chief:['Feuerwehrhauptmann',0x383947,0x383947,yellow],
 commander:['Sturmkommandantin',blue,blue,red],boss:['Buergermeister',purple,0x54174e,gold],
 limo:['Dienstwagen',0x271e36,dark,gold]
};
fs.mkdirSync('Gegner-GLB',{recursive:true});
for(const [id,[name,coat,pants,accent]] of Object.entries(designs)){
 const rig=figure(true),{joint,orb,box,line,tube,ring,plate,encode}=rig;
 const is=(...ids)=>ids.includes(id);
 const heavy=is('brute','regen'),large=heavy||is('boss','chief'),fast=is('runner','fast'),female=is('runner','commander');
 const car=is('limo','truck'),ride=is('roller'),machine=car||ride,mutant=is('regen');
 const skin=mutant?coat:is('ice')?0xbecde0:is('jammer')?0xc47743:skinTone;
 const w=heavy?.51:large?.42:fast?.242:.314,sides=[-1,1],ax=[0,0,Math.PI/2],az=[Math.PI/2,0,0];
 const root=joint(name,null),body=joint('Hips',root,0,car?0:.72,0);
 const torso=joint('Spine',body),head=joint('Head',torso,0,car?1.68:heavy?.735:.846,heavy?.24:.094);
 const at=i=>rig.part=i;
 function cross(x,y,z,c,s=.22){
  box(x,y,z,s*.32,s,.025,c);box(x,y,z,s,s*.32,.026,c)
 }
 function cap(color,brim=color){
  orb(0,.188,-.018,.714,.467,.676,color);tube(0,.153,0,.733,.076,.708,brim);
  tube(0,.131,.051,.77,.038,.826,brim)
 }
 function pack(c){
  box(0,.353,-.307,.538,.565,.252,c);
  box(0,.51,-.445,.555,.102,.056,accent);
  for(const a of sides)box(a*.191,.356,.169,.069,.503,.115,dark)
 }
 function tire(x,y,z,r,width,side){
  tube(x,y,z,r*2,width,r*2,black,ax);
  tube(x,y,z,r*1.35,width+.014,r*1.35,steel,ax);
  tube(x,y,z,r*.62,width+.042,r*.62,silver,ax);
  for(const a of side?[side]:sides)for(let k=0;k<5;k++){
   const t=k*Math.PI*.4;
   box(x+a*(width*.5+.013),y+r*.45*Math.cos(t),z+r*.45*Math.sin(t),.018,r*.36,.035,black,[t,0,0])
  }
 }
 if(car){
  const dozer=is('truck');
  at(body);box(0,.415,0,1.31,.29,1.97,dark);
  box(0,.659,0,1.47,.384,2.18,coat);
  box(0,.68,.982,1.54,.284,.28,coat);
  box(0,1.032,-.171,1.204,.595,1.24,black);
  box(0,1.078,-.169,1.223,.383,1.264,0x374460);
  box(0,1.37,-.171,1.363,.144,1.389,coat);
  for(const a of sides){
   box(a*.601,1.039,-.18,.06,.697,.098,coat);
   for(const z of [-.786,.452])box(a*.59,1.04,z,.068,.69,.08,coat);
   box(a*.731,.59,0,.043,.09,2.124,accent);
   box(a*.53,.69,1.133,.26,.159,.05,cream);
   box(a*.47,.65,-1.102,.304,.133,.036,red);
   box(a*.504,1.466,.286,.275,.189,.178,dark);
   box(a*.504,1.467,.39,.189,.109,.038,dozer?cream:a>0?red:teal);
   if(dozer){
    box(a*.707,.316,0,.406,.552,1.64,black);
    for(let k=0;k<10;k++)box(a*.712,.596,k*.164-.74,.426,.094,.112,steel);
    line([a*.674,.787,.068],[a*.748,.483,1.227],.124,gold)
   }
  }
  for(const a of sides){
   for(const z of dozer?[-.55,0,.55]:[-.64,.64]){
    // The rolling assembly has a pivot at each axle.
    at(joint('Hub'+(a<0?'R':'L')+(z<0?'Back':z>0?'Front':'Mid'),body,a*(dozer?.81:.702),.314,z));
    tire(0,0,0,dozer?.285:.313,dozer?.26:.241,a)
   }
  }
  at(torso);
  box(0,.681,1.134,.659,.273,.056,black);
  for(let n=-3;n<=3;n++)box(n*.083,.677,1.166,.036,.223,.025,silver);
  if(dozer){
   const blade=joint('Blade',body,0,.365,1.257);at(blade);
   box(0,.023,0,1.915,.585,.192,steel,[-.16,0,0]);
   box(0,-.224,.12,1.942,.126,.14,silver);
   for(let j=-4;j<=4;j++)box(j*.207,-.29,.138,.153,.104,.168,0x918078);
   for(const a of sides){
    box(a*.877,0,.093,.149,.64,.235,silver,[-.16,0,0]);
    at(body);orb(a*.253,1.065,.47,.357,.191,.044,white);orb(a*.207,1.064,.496,.086,.128,.03,black);
    box(a*.25,1.159,.493,.472,.083,.05,black,[0,0,a*.33]);at(blade)
   }
  }else{
   box(0,.42,1.17,1.57,.14,.12,silver);
   tube(0,1.451,-.17,.738,.06,.71,black);
   for(const a of sides)box(a*.236,1.077,.476,.32,.052,.045,yellow,[0,0,a*.23])
  }
 }

 if(!car){
  at(body);orb(0,.014,0,w*1.96,.307,.428,pants);
  for(const a of sides){
   const side=a<0?'R':'L',leg=joint('Thigh'+side,body,a*w*.565,-.014);
   at(leg);
   const lw=heavy?.33:large?.299:.225;
   tube(0,-.149,0,lw,.303,lw,fast&&id==='fast'?skin:pants,undefined,1.16);
   tube(0,-.075,0,lw*1.17,.16,lw*1.18,pants);
   if(fast)box(a*lw*.551,-.112,0,.026,.186,.06,white);
   at(joint('Shin'+side,leg,0,-.289));
   tube(0,-.113,0,lw*.95,.262,lw*.96,id==='fast'?skin:pants);
   orb(0,-.012,.086,lw,.184,lw*.717,is('shield','commander','mirror')?steel:id==='fast'?skin:pants);
   const boot=fast?white:is('ice')?blue:sole;
   tube(0,-.225,0,lw*1.049,.175,lw*1.15,boot);
   tube(0,-.149,0,lw*1.12,.052,lw*1.19,is('chief','medic','runner')?accent:steel);
   orb(0,-.302,.067,lw*1.21,.194,.396,boot);
   box(0,-.38,.066,lw*1.12,.068,.39,fast?accent:dark);
   if(!fast)box(0,-.255,.151,lw*.69,.057,.085,steel);
   if(is('runner','chief','medic'))box(a*lw*.435,-.07,0,.038,.16,.058,accent)
  }
  at(torso);
  const depth=large?.32:.227;
  tube(0,.287,0,w*1.67,.54,depth*1.86,coat,undefined,1.185);
  orb(0,.434,0,w*2.15,.42,depth*2,coat);
  if(id==='boss')orb(0,.216,.041,.945,.67,.743,coat);
  if(!fast){
   tube(0,.08,0,w*1.96,.093,depth*2.13,dark);
   box(0,.078,depth*1.07,.148,.096,.046,gold)
  }
  line([0,.53,0],[0,.773,.07],.269,skin);
  if(heavy){
   for(const a of sides){
    orb(a*.224,.447,.175,.479,.302,.327,coat);
    box(a*.325,.461,.269,.094,.402,.066,mutant?brown:steel,[0,0,-a*.174])
   }
   if(mutant)for(let j=-2;j<=2;j++)tube(j*.135,.065,.24,.14,.235,.061,brown,[0,0,Math.PI],.03)
  }
  if(is('basic','medic','chief','roller','runner','suit')){
   box(0,.341,depth,.032,.503,.041,dark);
   for(const a of sides){
    box(a*.18,.4,depth*.76,.062,.408,.074,is('basic','runner','roller')?white:accent,[0,0,-a*.237]);
    if(!fast)box(a*.149,.235,depth*.92,.251,.061,.079,id==='basic'?white:accent)
   }
  }
  if(id==='medic'){
   pack(red);box(0,.31,-.457,.373,.338,.039,0xb50e28);cross(0,.31,-.49,white);
   for(const a of sides)box(a*.32,.37,-.31,.143,.47,.227,red)
  }
  if(is('mirror','suit','ice','jammer','chief')){
   pack(steel);
   for(const a of sides){
    const x=a*.334;
    if(id==='ice'){
     line([x,.142,-.42],[x*1.6,.956,-.48],.223,teal,.032);
     line([x,.33,-.388],[x*1.75,.679,-.566],.185,ice,.03)
    }else{
     tube(x,.417,-.355,.224,.599,.237,is('suit','chief')?yellow:dark);
     for(const y of [.205,.576])tube(x,y,-.355,.24,.059,.245,steel);
     if(is('mirror','jammer')){
      line([x,.62,-.34],[x*1.41,.989,-.36],.059,steel);
      for(let j=0;j<3;j++)tube(x*(1.15+j*.086),.766+j*.082,-.36,.213,.043,.212,accent);
      orb(x*1.41,1.035,-.36,.142,.142,.142,accent)
     }
    }
   }
  }
  if(id==='suit'){
   orb(0,.329,.236,.192,.192,.035,black);
   for(let i=0;i<3;i++)orb(Math.sin(i*2.094)*.048,.329+Math.cos(i*2.094)*.048,.255,.066,.066,.015,yellow)
  }
  if(id==='mirror')plate(0,.308,.235,[[-.033,.126],[.075,.109],[.011,.008],[.071,.009],[-.046,-.131],[-.014,-.015],[-.087,-.015]],.016,yellow);
  if(id==='officer'){
   line([-.247,.058,.199],[.236,.579,.184],.08,brown);
   for(let j=0;j<3;j++)box(.072+j*.053,.414,.227,.046,.09,.024,[gold,red,teal][j])
  }
  if(is('priest','boss')){
   if(id==='priest'){
    tube(0,-.194,0,.87,.852,.719,dark,undefined,.62);
    for(const a of sides){
     box(a*.227,.05,.301,.142,1.095,.071,purple,[0,0,-a*.069]);
     cross(a*.25,-.284,.349,gold,.12)
    }
    cross(0,.369,.251,gold,.226)
   }else{
    for(const a of sides){
     box(a*.23,.368,.343,.139,.537,.073,0x511540,[0,0,-a*.475]);
     for(let j=0;j<5;j++)box(a*(.064+j*.069),.369+j*.056,.424-j*.025,.095,.073,.053,gold,[0,0,a*.512])
    }
    orb(0,.354,.449,.201,.217,.063,gold);orb(0,.354,.482,.105,.116,.032,red)
   }
  }
  if(id==='sapper'){
   for(let j=-3;j<=3;j++)tube(j*.081,.231,.251,.077,.282,.076,red);
   box(0,.212,.292,.59,.071,.034,dark);box(0,.27,.325,.207,.142,.042,steel);
   for(let n=-1;n<=1;n++)box(n*.05,.271,.349,.029,.063,.012,orange)
  }
  for(const a of sides){
   const side=a<0?'R':'L',aw=heavy?.339:large?.268:.195;
   const arm=joint('Arm'+side,torso,a*w*1.03,.473,0);
   at(arm);
   const sleeve=is('fast','brute','regen')?skin:id==='basic'?steel:coat;
   orb(a*.026,-.074,0,aw*1.287,.353,aw*1.267,sleeve);
   line([a*.036,-.104,0],[a*.063,-.28,0],aw,fast&&id==='fast'?skin:sleeve);
   if(is('shield','mirror','commander','chief','ice')){
    orb(0,0,.01,aw*1.58,.26,aw*1.57,id==='ice'?white:steel);
    box(0,.01,aw*.746,.125,.061,.041,accent)
   }
   if(is('medic','chief','basic','suit','runner'))tube(a*.045,-.126,0,aw*1.18,.055,aw*1.2,id==='basic'?silver:accent);
   at(joint('Elbow'+side,arm,a*.059,-.265,.008));
   const fist=is('fast','priest','boss','officer','runner')||heavy?skin:dark;
   line([0,0,0],[0,-.196,.177],aw*1.04,is('basic','fast','brute','regen')?skin:coat);
   tube(0,-.152,.134,aw*1.19,.084,aw*1.15,mutant?0x32756d:is('chief','runner','fast')?accent:steel,[-.751,0,0]);
   orb(0,-.197,.196,aw*1.216,aw*1.17,aw*1.263,fist);
   for(let j=-1;j<=1;j++)orb(j*aw*.297,-.185,.19+aw*.484,aw*.413,aw*.538,aw*.38,fist);
   if(mutant){
    for(let j=-1;j<=1;j++)line([j*.115,-.24,.302],[j*.133,-.463,.371],.107,skin,.38);
    line([-.129,-.01,.102],[-.04,-.118,.269],.034,lime);
    line([-.04,-.118,.269],[.073,-.147,.364],.032,lime)
   }
   if(a<0&&id==='basic'){
    line([0,-.423,.187],[-.046,.412,.18],.064,red);
    line([-.046,.412,.18],[-.176,.506,.218],.062,red);
    line([-.176,.506,.218],[-.201,.394,.256],.06,silver,.46)
   }
   if(id==='commander'){
    box(0,-.118,.219,.091,.226,.103,black);
    box(0,-.035,.373,.136,.143,.433,steel);box(0,.026,.371,.114,.044,.4,silver);
    tube(0,-.041,.603,.083,.05,.083,black,az)
   }
   if(id==='sapper'&&a>0){
    box(0,-.087,.22,.141,.231,.12,steel);
    line([0,.021,.22],[0,.24,.22],.032,dark);orb(0,.249,.22,.064,.064,.064,red)
   }
   if(id==='officer'&&a<0){
    line([0,-.45,.235],[0,.863,.237],.053,brown);
    orb(0,.886,.237,.115,.115,.115,gold);
    plate(0,.752,.224,[[0,0],[-.506,.055],[-.422,-.144],[-.521,-.342],[0,-.415]],.024,red);
    for(const n of sides)line([-.245,-.0+.455,.259],[-.245+n*.124,.649,.259],.049,white,.16)
   }
   if(a>0&&id==='shield'){
    const z=.336;
    box(0,-.134,z,.67,1.05,.107,blue);
    for(const k of sides){
     box(k*.31,-.134,z+.061,.043,1.036,.051,steel);
     for(const y of [-.57,-.16,.313])orb(k*.262,y,z+.082,.054,.054,.04,silver)
    }
    box(0,.142,z+.061,.463,.178,.073,silver);box(0,.142,z+.103,.372,.121,.024,black)
   }
   if((id==='brute'&&a<0)||(id==='chief'&&a>0)){
    line([0,-.393,.18],[0,.521,.26],.095,brown);
    if(id==='brute'){
     box(0,.448,.239,.468,.302,.345,steel);
     for(const k of sides)box(k*.232,.447,.239,.052,.346,.379,silver)
    }else{
     plate(0,.436,.191,[[-.183,-.028],[.049,.155],[.303,.215],[.369,-.196],[.094,-.086]],.116,red);
     line([.31,.665,.254],[.389,.232,.254],.065,silver)
    }
   }
   if(id==='ice'&&a>0){
    tube(0,-.108,.412,.305,.624,.302,steel,az);
    for(let j=0;j<3;j++)tube(0,-.107,.354+j*.17,.332,.059,.332,white,az);
    tube(0,-.108,.745,.212,.08,.212,teal,az)
   }
   if(id==='priest'){
    if(a<0){
     box(0,.011,.227,.072,.685,.062,gold);box(0,.204,.234,.368,.065,.074,gold)
    }else{
     box(0,-.106,.266,.395,.362,.105,brown,[-.39,0,0]);
     box(0,-.096,.28,.356,.328,.101,cream,[-.39,0,0]);
     cross(0,-.071,.354,gold,.17)
    }
   }
   if(id==='boss'&&a<0){
    tube(0,-.302,.253,.055,1.033,.055,black);
    orb(0,.153,.253,.181,.166,.175,gold);tube(0,-.757,.253,.085,.112,.085,gold)
   }
  }
  if(id==='jammer'){
   at(torso);
   box(0,.232,.46,.642,.04,.339,steel);
   box(0,.403,.59,.65,.36,.045,dark,[-.18,0,0]);
   for(let j=0;j<3;j++)for(const a of sides)line([0,.356+j*.06,.623],[a*(.042+.051*j),.338+j*.06,.623],.025,violet)
  }
 }
 if(ride){
  at(body);
  box(0,-.386,.104,.448,.146,1.273,orange);
  orb(0,-.191,-.346,.61,.504,.965,orange);box(0,-.033,-.18,.471,.131,.682,black);
  line([0,-.421,.494],[0,.323,.654],.211,orange);
  box(0,.308,.59,.813,.07,.092,dark);tube(0,.302,.653,.274,.25,.274,orange,az);
  tube(0,.302,.792,.205,.048,.205,cream,az);
  box(0,.244,-.621,.632,.519,.378,orange);
  for(const a of sides){
   line([a*.273,.321,.61],[a*.44,.529,.589],.026,steel);
   orb(a*.446,.544,.593,.155,.091,.06,silver);
   at(joint(a<0?'HubBack':'HubFront',body,0,-.464,a*.648));
   tire(0,0,0,.251,.161,0);at(body)
  }
 }
 if(!car||id==='limo'){
  at(head);
  const old=is('priest','ice'),hair=old?white:id==='boss'?silver:0x492626;
  const hw=large?.654:.594;
  orb(0,.016,0,hw,.564,.539,skin);
  orb(0,-.105,.075,hw*.864,.324,.402,skin);
  if(!is('suit','mirror','brute','regen')){
   orb(0,.147,-.092,hw*1.058,.362,.471,hair);
   for(const a of sides)orb(a*.253,.023,-.03,.084,.269,.211,hair);
   if(!is('basic','medic','shield','roller','sapper','chief','officer','boss','commander')){
    for(let j=-2;j<=2;j++)orb(j*.098,.227,.045,.187,.241,.351,hair,[-.39,0,-.32])
   }
  }
  for(const a of sides){
   orb(a*hw*.483,-.047,.015,.103,.15,.09,skin);
   orb(a*.118,.022,.238,.201,.135,.057,black,[0,0,a*.312]);
   orb(a*.118,.014,.264,.166,.09,.029,white,[0,0,a*.312]);
   orb(a*.086,.016,.281,.058,.081,.017,black);
   box(a*.124,.082,.258,.225,.053,.047,mutant?0x32756d:hair,[0,0,a*.35])
  }
  orb(0,-.044,.28,.103,.078,.083,skin);
  orb(0,-.141,.249,.256,heavy||id==='priest'?.147:.087,.069,black);
  box(0,-.119,.284,.19,.031,.023,white);
  if(is('basic','brute','boss','officer','priest','chief','ice')){
   for(const a of sides)orb(a*.084,-.085,.285,.212,.069,.061,id==='boss'?white:hair,[0,0,a*(id==='boss'?.17:-.212)]);
   if(is('brute','priest','ice')){
    for(let j=-2;j<=2;j++)line([j*.103,-.154,.182],[j*.084,(old?-.383:-.235)+Math.abs(j)*.04,.256],.131,hair,.35)
   }
  }
  if(is('basic','medic','chief','sapper')){
   cap(id==='medic'?white:id==='basic'?gold:red);
   if(id==='medic')cross(0,.253,.318,red,.19);
   else if(id==='basic')box(0,.315,0,.069,.191,.528,yellow);
   else if(id==='sapper')for(const a of sides){
    tube(a*.124,.239,.314,.196,.079,.196,silver,az);
    tube(a*.124,.239,.365,.155,.054,.155,black,az)
   }else orb(0,.265,.297,.154,.207,.045,gold)
  }
  if(is('shield','mirror','roller','suit')){
   const c=is('suit')?yellow:coat;
   orb(0,.081,-.062,.728,.691,.682,c);
   tube(0,.176,0,.739,.064,.712,is('roller')?white:c);
   for(const a of sides)orb(a*.301,-.013,.018,.144,.247,.233,steel);
   if(id==='shield'){
    box(0,.151,.323,.633,.041,.046,silver);
    for(const a of sides)box(a*.292,.025,.32,.034,.252,.047,silver)
   }
   if(id==='mirror'){
    box(0,0,.266,.56,.297,.118,black);
    box(0,.019,.338,.49,.155,.061,teal);orb(0,-.164,.242,.428,.21,.185,steel)
   }
   if(id==='suit'){
    orb(0,-.127,.28,.374,.242,.164,black);
    for(const a of sides){
     tube(a*.155,-.145,.349,.16,.128,.16,steel,az);tube(a*.155,-.145,.42,.103,.038,.11,black,az)
    }
   }
  }
  if(id==='fast')tube(0,.189,0,.662,.084,.643,white);
  if(female){
   orb(0,.159,-.303,.228,.255,.259,hair);
   line([0,.146,-.344],[0,.02,-.702],.253,hair,.119);
   orb(0,.159,-.333,.266,.268,.093,accent)
  }
  if(is('runner','jammer')){
   for(const a of sides){
    box(a*.129,.031,.285,.236,.146,.048,accent,[0,0,a*.173]);
    box(a*.129,.031,.314,.174,.098,.029,0x561354,[0,0,a*.173]);
    if(id==='jammer')tube(a*.318,0,0,.258,.132,.258,steel,ax)
   }
   box(0,.032,.29,.098,.043,.028,accent)
  }
  if(id==='officer'){
   tube(0,.218,0,.65,.215,.64,olive,undefined,1.24);
   tube(0,.129,.071,.681,.064,.723,black);tube(0,.178,0,.684,.021,.656,gold);
   orb(0,.251,.353,.128,.117,.04,gold)
  }
  if(id==='commander'){
   orb(-.052,.239,-.031,.733,.235,.615,red,[0,0,.168]);
   orb(.115,.221,.243,.107,.116,.048,gold)
  }
  if(id==='boss'||id==='limo'){
   tube(0,.178,0,.865,.062,.816,purple);
   tube(0,.369,0,.554,.342,.557,0x411544,undefined,1.15);
   tube(0,.258,0,.585,.074,.589,purple)
  }
  if(id==='ice')for(let j=-2;j<=2;j++)line([j*.129,.166,.142],[j*.164,.549-.062*Math.abs(j),.13],.168,ice,.02);
  if(mutant){
   for(let j=-1;j<=1;j++)line([j*.082,.241,0],[j*.123,.357,-.126],.103,dark,.02);
   line([.054,.233,.124],[.132,.128,.213],.025,lime)
  }
 }
 const special={basic:'Pry',fast:'Dash',medic:'Heal',runner:'Sprint',shield:'Block',officer:'Rally',brute:'Smash',suit:'Resist',roller:'Boost',jammer:'Jam',truck:'Ram',regen:'Regenerate',sapper:'Detonate',mirror:'Insulate',ice:'Freeze',priest:'Blessing',chief:'Guard',commander:'Charge',boss:'Summon',limo:'Escort'}[id];
 const clips={Idle:2.1,Walk:heavy?1.06:.83,Run:.53,Attack:.5,Hit:.18,Death:.72,[special]:1.1};
 const glb=encode(root,body,clips,(clip,j)=>{
  const t=j/16,tau=2*Math.PI*t,run=clip==='Run',ability=clip===special,
   walk=clip==='Walk'||run||ability&&!is('basic','brute'),
   sin=Math.sin(tau),stride=walk?sin:0,rest=clip==='Idle'?sin:0,pulse=Math.sin(t*Math.PI),
   act=ability?pulse:0,hit=clip==='Hit'?pulse:0,fall=clip==='Death'?Math.min(1,t*1.5):0,
   attack=clip==='Attack'||ability&&is('brute','basic','truck')?pulse:0,swipe=attack*Math.sin((t-.415)*Math.PI*2);
  const rot={Hips:[machine?0:-fall*fall*1.48,0,fall*(machine?1.22:.25)],Spine:[(machine?.01:heavy?.18:fast?.21:.07)+(run?.19:0)+swipe*.23-hit*.21,.122*stride+swipe*.23,.051*stride+.21*hit],
   Head:[(heavy?-.414:fast?-.39:-.31)+.051*rest+.11*attack-.173*hit-.091*act,.115*rest-.14*stride,hit*.092]};
  if(car)rot.Spine=[0,0,0];
  const pos=[.024*stride,(car?0:.72)+(machine?.008:.034)*Math.abs(stride)+.013*rest-.062*attack-(machine?0:.46)*fall-Math.max(0,t-.78)*(clip==='Death'?3:0),-.099*hit+.156*swipe-.346*fall];
  if(machine){
   for(const side of ['','L','R'])for(const axle of ['Front','Back','Mid'])rot['Hub'+side+axle]=[walk?tau:0,0,0];
   rot.Blade=[-.37*attack+.1*rest,0,0];rot.Hips[0]=-.07*attack+.09*hit-.081*act;
   if(ride)rot.Spine=[.076+.224*act-.175*hit,0,.086*stride]
  }
  for(const a of sides){
   const side=a<0?'R':'L',bend=walk?Math.max(0,a*Math.cos(tau)):0;
   rot['Thigh'+side]=ride?[-1.27,0,a*.33]:[-.091+a*stride*(run?.868:.551)-bend*.33-.177*attack+.53*fall,0,a*.133];
   rot['Shin'+side]=ride?[1.257,0,0]:[.137+bend*(run?1.077:.759)+.223*attack,0,0];
   let arm=-.15-a*stride*(run?.697:.451)+.044*rest,elbow=-.144,roll=a*.14,yaw=0;
   if(ride){arm=-1.05;elbow=.455;roll=0}
   if(is('shield','basic','brute','chief','boss','officer','priest','sapper'))arm*=.38;
   if(id==='shield'&&a>0){arm=-.306-.232*act;elbow=.29;roll=-.101}
   if(id==='officer'&&a<0){arm=-.23-.43*act;elbow=.119}
   if(id==='boss'&&a<0){arm=-.071-act*1.355;elbow=.08}
   if(is('priest','medic','regen')){arm-=act*1.47;roll+=a*act*.62}
   if(id==='chief')arm-=.72*act;
   if(is('suit','mirror'))arm-=act*.412;
   if(id==='jammer'){arm=-.686+.22*act*a*Math.sin(tau*4);elbow=-.241;roll=-a*.271}
   if(id==='ice'&&a>0){arm=-.741-act*.423;elbow=.561}
   if(id==='commander'){arm-=.661+.408*attack;elbow=.388}
   if(id==='sapper'&&a>0)arm-=1.017*act;
   if(!machine&&!is('commander','jammer')){
    if(heavy||id==='chief')arm+=1.04*swipe-1.11*attack;
    else if(a<0)arm+=.55*swipe-1.32*attack
   }
   rot['Arm'+side]=[arm+.388*hit+.61*fall,yaw,roll];
   rot['Elbow'+side]=[elbow,0,0]
  }
  return {rot,pos}
 });
 fs.writeFileSync('Gegner-GLB/'+name+'.glb',glb);models[id]=glb.toString('base64')
}
fs.writeFileSync('gegner-glb.js','// Generated by gegner.cjs for file:// play.\nwindow.enemyGLB='+JSON.stringify(models,null,1)+';\n')

