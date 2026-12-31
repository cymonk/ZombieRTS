'use strict';
// Y ist die Höhe. X und Z entsprechen den Rasterkoordinaten der Simulation.
function createWorld(){
 const T=window.THREE;
 if(!T)return null;
 const canvas=$('world'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})||canvas.getContext('webgl',{alpha:true,antialias:true});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 renderer.outputEncoding=T.sRGBEncoding;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,135);
 const sun=new T.DirectionalLight(0xffedc4,.85),moon=new T.DirectionalLight(0x84baff,.54);
 sun.position.set(-7,12,5);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:36});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;moon.position.set(6,3,-7);
 scene.add(sun,moon,new T.HemisphereLight(0xcddfff,0x57497a,.9));
 const texture=new T.CanvasTexture(soil);
 texture.encoding=T.sRGBEncoding;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const lawn=new T.Mesh(new T.PlaneGeometry(17,13),new T.MeshLambertMaterial({map:texture}));
 lawn.receiveShadow=true;lawn.rotation.x=-Math.PI/2;scene.add(lawn);
 const shapes={fort:new T.CylinderGeometry(.427,.54,1,8).rotateY(Math.PI/8),coil:new T.TorusGeometry(.44,.037,4,10),box:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(.5),ball:new T.SphereGeometry(.5,10,7),post:new T.CylinderGeometry(.5,.5,1,10),spire:new T.ConeGeometry(.5,1,8),pyramid:new T.ConeGeometry(.707,1,4).rotateY(Math.PI/4)};
 const lit=new T.MeshStandardMaterial({roughness:.88,flatShading:true}),bright=new T.MeshBasicMaterial();
 const obj=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0);
 const scenery={},live={};
 // Jede Instanz erhält ihre eigene Bauhöhe, auch bei mehreren gleichen Baustellen.
 let buildLine=100;
 function buildShader(shader){
  shader.vertexShader='attribute float buildHeight; varying float buildDelta;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',
   'buildDelta=(instanceMatrix*vec4(transformed,1.0)).y-buildHeight;\n#include <project_vertex>');
  shader.fragmentShader='varying float buildDelta;\n'+shader.fragmentShader;
  if(this.isMeshDepthMaterial){
   shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() { if(buildDelta>0.0) discard;');
  }else{
   shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',`
    #include <dithering_fragment>
    if(buildDelta>0.0){
     float stripe=step(.82,fract(buildDelta*7.0));
     if(stripe<.5 && mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.0)<1.0) discard;
     float shade=dot(gl_FragColor.rgb,vec3(.3,.6,.1));
     gl_FragColor=vec4(mix(vec3(.03,.31,.64),vec3(.28,.92,1.),min(1.,shade+stripe*.45)),1.);
    }else if(buildDelta>-.035)gl_FragColor=vec4(.62,1.,1.,1.);
   `);
  }
 }
 const buildDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 buildDepth.onBeforeCompile=buildShader;
 function enableBuild(mesh){
  mesh.material.onBeforeCompile=buildShader;
  mesh.customDepthMaterial=buildDepth;
  mesh.geometry.setAttribute('buildHeight',new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1).setUsage(T.DynamicDrawUsage))
 }
 let batch=scenery,seed=1;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function part(type,x,h,z,w,height,l,color,yaw=0,tilt=0,rotation=null){
  let light=color.startsWith('!'),id=type+(light?'Light':'');
  const buildingNow=buildLine!==100;
  if(buildingNow)id+='Blueprint';
  if(!batch[id]){
   const mat=light?bright:lit;
   const mesh=new T.InstancedMesh(buildingNow?shapes[type].clone():shapes[type],buildingNow?mat.clone():mat,batch===live?1800:3500);
   if(buildingNow)enableBuild(mesh);
   mesh.castShadow=!light;mesh.receiveShadow=!light;mesh.frustumCulled=false;mesh.setColorAt(0,tint);mesh.count=0;scene.add(mesh);batch[id]=mesh
  }
  let m=batch[id];if(m.count>=m.instanceMatrix.count)return;
  obj.position.set(x,h,z);obj.scale.set(w,height,l);
  if(rotation)obj.quaternion.copy(rotation);else obj.rotation.set(0,yaw,tilt,'YXZ');
  obj.updateMatrix();m.setMatrixAt(m.count,obj.matrix);
  if(buildingNow)m.geometry.attributes.buildHeight.setX(m.count,buildLine);
  m.setColorAt(m.count++,tint.set(light?color.slice(1):color).convertSRGBToLinear())
 }
 const box=(...v)=>part('box',...v),post=(...v)=>part('post',...v),peak=(...v)=>part('spire',...v);
 function orb(x,h,z,s,col){part('ball',x,h,z,s,s,s,col)}
 function beam(x,h,z,X,H,Z,r,color){
  let v=new T.Vector3(X-x,H-h,Z-z),len=v.length();
  part('post',(X+x)/2,(H+h)/2,(Z+z)/2,r,len,r,color,0,0,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 function clear(group){batch=group;for(const m of Object.values(group))m.count=0}
 function commit(){for(const m of Object.values(batch)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;if(m.geometry.attributes.buildHeight)m.geometry.attributes.buildHeight.needsUpdate=true}}
 const slate='#5a6280',dark='#202239',bone='#eadcaa',green='!#bcff41',amber='!#ffd461',copper='#bd6f39';
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
 const brush=glowCanvas.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'rgba(255,255,255,.86)');fade.addColorStop(.24,'rgba(255,255,255,.35)');fade.addColorStop(1,'rgba(255,255,255,0)');
 brush.fillStyle=fade;brush.fillRect(0,0,64,64);
 const halo=new T.CanvasTexture(glowCanvas),lights=new T.Group();scene.add(lights);
 const lightMats={};
 function shine(x,h,z,r,color){
  const material=lightMats[color]??=new T.SpriteMaterial({map:halo,color,depthWrite:false,blending:T.AdditiveBlending,transparent:true});
  const sprite=new T.Sprite(material);sprite.position.set(x,h,z);sprite.scale.set(r,r,1);lights.add(sprite)
 }
 function lantern(x,z,h=.8){
  shine(x,h+.1,z,1.45,0xffa32d);
  post(x,h*.5,z,.085,h,.085,dark);box(x,h,z,.19,.27,.19,amber);
  peak(x,h+.2,z,.36,.19,.36,dark)
 }
 function crypt(x,z){
  const k=mission===0?1:.64;
  const B=(a,b,d,w,h,l,col)=>box(x+a*k,b*k,z+d*k,w*k,h*k,l*k,col);
  B(0,.1,0,2.38,.22,1.94,slate);B(0,.27,0,2.18,.16,1.79,dark);
  B(0,.85,0,1.83,1.13,1.42,'#77768b');
  B(0,1.45,0,2.06,.17,1.62,dark);
  part('pyramid',x,2*k,z,2.3*k,1.1*k,1.9*k,'#423666');
  for(let d of [-1,1]){
   shine(x,1.1*k,z+d*.97*k,2.4*k,0x83ff0e);
   B(0,.82,.725*d,.66,1.02,.08,dark);B(0,.8,.78*d,.45,.93,.05,green);
   B(0,.86,.82*d,.055,.9,.03,dark);B(0,1.03,.82*d,.49,.055,.03,dark);
   for(let a of [-1,1]){
    B(.84*a,1.02,.68*d,.28,1.64,.28,slate);
    B(.84*a,1.76,.68*d,.37,.16,.37,dark);
    peak(x+a*.84*k,2.18*k,z+d*.68*k,.48*k,.84*k,.48*k,'#353051');
    orb(x+a*.84*k,2.62*k,z+d*.68*k,.11*k,green);
    B(.53*a,1,.74*d,.13,.47,.06,green)
   }
   orb(x,1.62*k,z+d*.83*k,.64*k,bone);
   B(0,1.41,.94*d,.36,.2,.24,bone);
   for(let a of [-1,1])orb(x+a*.125*k,1.65*k,z+d*1.09*k,.153*k,dark);
   for(let a of [-1,0,1])B(.108*a,1.4,1.07*d,.024,.13,.025,dark);
   B(d*.93,.93,0,.06,.65,.32,green);
  }
  for(let a of [-1,1])for(let d of [-1,1])shine(x+a*.84*k,2.62*k,z+d*.68*k,.86*k,0xadff4a);
  B(0,2.65,0,.12,.76,.12,dark);B(0,2.78,0,.55,.13,.13,dark);
  for(let a of [-1,1])lantern(x+1.1*k*a,z+.8*k,.78*k)
 }
 function sceneryTree(x,z){
  const h=1.25+rand()*1.35;
  beam(x,0,z,x+.16,h*.57,z,.29,'#3e2e41');
  for(let i=0;i<5;i++){
   let a=rand()*6.28,dx=Math.sin(a)*.64,dz=Math.cos(a)*.64;
   beam(x+.1,h*.46,z,x+dx,h*.78,z+dz,.13,'#392c40');
   beam(x+dx,h*.78,z+dz,x+dx*1.35,h,z+dz*1.35,.074,'#45354a');
   if(i%2===0)part('stone',x+dx,h*.91,z+dz,1.38,.88,1.19,['#145353','#225954','#1c464a'][i/2])
  }
 }
 function grave(x,z){
  const a=rand()*.45-.225;
  box(x,.09,z,.64,.18,.4,slate);
  box(x,.46,z,.38,.72,.19,'#9694a3',0,a);
  box(x,.57,z,.63,.18,.22,'#acabb1',0,a);
  box(x,.29,z+.105,.22,.07,.02,dark)
 }
 // Brandung entlang der Kaimauern aus denselben Grenzen wie die Wegsuche.
 const water=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShaderMaterial({
  uniforms:{time:{value:0},quay:{value:docks.slice(0,3).map(([a,b,u,v])=>new T.Vector4((a+u)/2,(b+v)/2,(u-a+1)/2,(v-b+1)/2))}},
  vertexShader:`varying vec2 p;
   void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float time;uniform vec4 quay[3];
   float hash(vec2 a){vec3 q=fract(vec3(a.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float noise(vec2 a){vec2 b=floor(a),r=fract(a);r=r*r*(3.-2.*r);
    return mix(mix(hash(b),hash(b+vec2(1,0)),r.x),mix(hash(b+vec2(0,1)),hash(b+1.),r.x),r.y);}
   void main(){
    float d=100.;
    for(int i=0;i<3;i++){vec2 q=abs(p-quay[i].xy)-quay[i].zw;d=min(d,length(max(q,0.)));}
    float t=time*.36;
    vec2 a=vec2(p.x+p.y*.44,p.y-p.x*.28);
    float n=noise(a*1.6+t);
    float f=noise(a*vec2(3.,10.)+n*2.-t*2.)*.7+noise(a*vec2(9.,27.)+t)*.3;
    vec3 col=mix(vec3(.018,.064,.125),vec3(.06,.43,.48),n*.38+f*.44);
    col+=vec3(.38,.57,.6)*smoothstep(.72,.93,f);
    col+=vec3(.52,.76,.74)*smoothstep(.45,.88,f+.48-d*1.38);
    col+=vec3(.06,.39,.19)*exp(-length((p-vec2(2.4,9.5))*vec2(.55,1.3)))*f*2.;
    gl_FragColor=vec4(col*(1.-.78*smoothstep(8.,16.,length(p))),1.);
   }`
 }));
 water.rotation.x=-Math.PI/2;water.position.y=-.45;scene.add(water);
 function harbor(){
  const iron='#263448',rust='#9a492d',gold='#ec8b26',teal='#186272';
  for(const [a,b,u,v] of docks){
   box((a+u)/2,-.37,(b+v)/2,u-a+1,.7,v-b+1,iron);
   for(let x=a;x<=u;x++)for(let z=b;z<=v;z++){
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
     if(dry(x+dx,z+dz))continue;
     const X=x+dx*.49,Z=z+dz*.49;
     box(X,-.09,Z,dx?.14:.97,.25,dz?.14:.97,'#75818a');
     box(X,-.23,Z,.18,.61,.18,rust);
     if(a===u||b===v){
      box(X,.27,Z,dx?.06:1,.07,dz?.06:1,gold);
      for(const k of [-1,1])beam(X,.02,Z,X+k*dz*.5,.27,Z+k*dx*.5,.056,iron)
     }else{
      for(let j=-2;j<=2;j++)box(X+j*.18*dz,.05,Z+j*.18*dx,.145,.03,.13,j%2?iron:gold,.32);
      if((x+z)%3===0)post(X,.12,Z,.16,.29,.16,iron)
     }
    }
   }
  }
  for(const [x,z] of [[-4.6,.5],[-2.4,1.5],[3.5,-3.6],[4.5,-1.4],[-8.4,3.4],[6.4,4.4],[.6,-6.4],[-2.4,4.4],[8.4,-3.6]])lantern(x,z,.67);
  function container(x,z,h,col){
   box(x,h+.4,z,1.98,.8,.88,col);
   for(let j=-7;j<=7;j++)box(x+j*.125,h+.4,z,.047,.75,.93,col);
   for(const k of [-1,1])box(x+k*.93,h+.4,z,.07,.83,.96,iron);
   box(x-.58,h+.49,z+.48,.35,.17,.02,'#deb980')
  }
  for(const [x,z] of [[-7.5,4],[2,-7],[6,-7],[-7.5,-6]]){
   box(x,-.34,z,2.2,.65,1.1,iron);container(x,z,0,rust);container(x,z,.82,teal)
  }
  function crane(x,z,d){
   box(x,-.26,z,1.7,.6,1.8,iron);
   for(const k of [-1,1])for(const j of [-1,1])beam(x+k*.69,0,z+j*.69,x+k*.32,1.68,z+j*.32,.19,gold);
   box(x,1.65,z,1.45,.22,1.45,iron);box(x,2,z,1.15,.66,1.16,gold);
   box(x,2.14,z+.59,.94,.33,.06,iron);box(x,2.14,z+.63,.77,.21,.03,amber);
   for(let j=0;j<2;j++)beam(x,2.26,z+j*.38,x+d*2.85,3.92,z+j*.38,.12,gold);
   for(let j=0;j<=10;j++)beam(x+d*j*.285,2.26+j*.166,z,x+d*(j+1)*.285,2.426+j*.166,z+.38,.08,gold);
   beam(x,2.3,z,x-d*.28,3.74,z,.16,rust);
   beam(x-d*.28,3.74,z,x+d*2.85,3.92,z,.045,iron);
   beam(x+d*2.85,3.92,z,x+d*2.85,2.6,z,.044,iron);
   box(x+d*2.85,2.53,z,.24,.28,.21,gold);orb(x,3.78,z,.15,amber)
  }
  crane(-9.28,1.7,-1);crane(8.15,-7,-1);
  // Rumpf mit verjüngtem Bug, Achterkastell und beleuchteten Stückpforten.
  const Z=9.5;
  if(!hq){
   for(let j=0;j<20;j++)box(-.24+j*.26,.69,Z,.24,.055,Math.min(1.75,.4+j*.27),j%3?'#744631':'#654133');
   for(const x of [.7,2.1,3.7,4.8]){
    post(x,.86,Z+.92,.07,.45,.07,iron);orb(x,1.12,Z+.92,.11,green);shine(x,1.12,Z+.92,.62,0x68ff3c)
   }
   for(let j=0;j<25;j++){
    const x=-.5+j*.235,r=Math.min(1,.18+j*.126,1.3-(j-20)*.1),h=.62+Math.max(0,6-j)*.075;
    box(x,.02,Z,.25,1.09,r*1.95,j%3?rust:'#773932');
    box(x,h-.16,Z,.25,.38,r*2.04,'#412639');
    box(x,h+.05,Z,.25,.07,r*2.09,'#c28244');
    box(x,-.25,Z,.25,.12,r*2.06,iron);
    if(j%2===0)for(const d of [-1,1]){
     const z=Z+d*r*1.03;
     box(x,.24,z,.27,.25,.08,iron);box(x,.24,z+d*.05,.17,.16,.06,green);
     shine(x,.24,z+d*.12,.85,0x68ff3c)
    }
   }
   box(4.5,1,Z,1.32,.81,1.54,rust);box(4.5,1.47,Z,1.51,.15,1.72,iron);
   for(let j=0;j<4;j++)box(4.02+j*.31,1.13,Z+.79,.22,.33,.05,green);
  }
  for(let j=0;j<32;j++)box(5,-.05,4.56+j*.125,.98,.097,.119,j%2?'#95603c':'#ac7046');
  for(const x of [4.51,5.49]){
   box(x,.2,6.5,.06,.07,4,gold);
   for(let j=0;j<5;j++)post(x,-.11,4.5+j,.12,.76,.12,iron)
  }
  if(!hq){
   beam(-1.48,1.64,Z,.5,.56,Z,.14,rust);
   for(const [x,h,w] of [[1.16,3.58,1.77],[3.12,4.34,2.04]]){
    post(x,h/2,Z,.12,h,.12,'#713c27');
    for(const k of [-1,1])beam(x,h-.14,Z,x+k*w*.63,.78,Z+.67,.033,iron);
    box(x,h-.39,Z,w+.22,.09,.11,'#b67339');
    for(let j=0;j<20;j++){
     const u=j/20-.475,l=(h-1.42)*(.91-rand()*.21)-(j%6===1?.4:0);
     box(x+u*w,h-.42-l/2,Z+.06+.21*Math.cos(u*3),w/19,l,.072,j%4?'#184248':'#205459')
    }
    box(x-.27,h-.03,Z,.56,.27,.07,'#8bd341');shine(x,h,Z,.74,0x85ff45)
   }
   function skull(x,h,z,r){
    part('ball',x,h,z,1.12*r,1.04*r,.68*r,bone);
    for(const k of [-1,1]){
     orb(x+k*.217*r,h,z+.27*r,.35*r,iron);
     orb(x+k*.217*r,h,z+.4*r,.18*r,green);shine(x+k*.217*r,h,z+.47*r,r*.83,0x91ff31)
    }
    for(let j=-2;j<=2;j++)box(x+j*.135*r,h-.42*r,z+.18*r,.114*r,.35*r,.2*r,bone)
   }
   skull(-.07,1.13,Z+.66,1.19);skull(3.12,2.97,Z+.32,.7)
  }
 }
 // Die beiden Außenflügel werden bei gedrehter Kamera ausgeblendet.
 const wards=[{},{}],clinicEffects=[];
 function clinic(){
  const white='#b7c8d7',steel='#425774',glass='#103049',red='#bc2639',ice='!#80f4ff',alarm='!#ff303f';
  box(0,-.52,0,20,.96,16.3,'#17243a');
  box(0,-.14,0,19.94,.18,16.25,steel);
  for(let side=0;side<2;side++){
   clear(wards[side]);
   function slab(u,h,v,w,H,d,color){
    if(side)box(8.5-v,h,u,d,H,w,color);
    else box(u,h,-6.5+v,w,H,d,color)
   }
   for(let j=side?-7:-9;j<=(side?6:8);j++){
    slab(j,1.22,-.82,.998,2.52,1.6,white);
    slab(j,1.09,.005,1,.21,.08,red);
    slab(j,2.51,-.82,1,.1,1.71,steel);
    slab(j,2.6,-.05,1,.19,.15,white);
    if(!side||j<0||j>2)slab(j,2.58,-1.55,1,.16,.12,white);
    for(const level of [.95,1.29,2.31])slab(j,level,.014,1,.021,.032,'#516887');
    if(j%4===0){
     slab(j,1.3,0,.24,2.7,.26,'#9bafbf');
     slab(j,2.8,-.81,.8,.44,.74,steel);
     for(let i=0;i<5;i++)slab(j,2.65+i*.07,-.42,.65,.035,.04,glass);
     continue
    }
    for(const h of [.48,1.8]){
     slab(j,h,.036,.91,.77,.07,glass);
     slab(j,h,.08,.8,.63,.03,h>1&&j%3?'!#287590':'#27546a');
     slab(j,h,.12,.046,.68,.054,steel);
     slab(j,h-.4,.11,.98,.06,.17,white);
     if(h>1&&j%3)slab(j,h+.21,.13,.61,.038,.045,ice)
    }
   }
   if(side){
    slab(1,2.59,-.76,3.8,.15,3.7,steel);
    post(9.26,2.69,1,3.36,.055,3.36,red);
    post(9.26,2.73,1,2.79,.05,2.79,glass);
    for(const d of [0,1])box(9.26,2.77,1,d?.52:1.9,.05,d?1.9:.52,white);
    for(const x of [7.6,10.92])for(const z of [-.65,2.65]){
     post(x,2.79,z,.13,.34,.13,glass);orb(x,3,z,.18,alarm)
    }
   }
   commit()
  }
  batch=scenery;
  // Notaufnahme mit geripptem Portal und Versorgungsschläuchen.
  if(!hq){
   box(-5,1.41,-6.46,3.27,2.86,1.52,steel);
   box(-5,2.87,-6.45,3.55,.18,1.75,white);
   box(-5,2.98,-6.45,3.12,.1,1.42,glass);
   for(const d of [-1,1]){
    box(-5+d*1.14,1.42,-5.64,.77,2.81,.3,white);
    box(-5+d*.72,1.05,-5.46,.16,2.1,.24,bone);
    box(-5+d*1.21,1.2,-5.46,.3,1.85,.1,glass);
    box(-5+d*1.21,1.2,-5.39,.11,1.6,.09,green);
    for(let j=0;j<2;j++){
     const x=-5+d*(1+j*.29),z=-6.66+j*.52;
     beam(x,3,z,x,3.58,z,.13,dark);beam(x,3.58,z,-5+d*.48,3.73,z,.13,dark)
    }
   }
   box(-5,1,-5.65,1.37,2,.08,'!#42dd79');
   box(-5,.93,-5.56,.055,1.88,.05,glass);
   for(let j=-5;j<=5;j++)box(-5+j*.13,2.13,-5.6,.07,.94-.12*Math.abs(j),.13,green);
   for(let j=0;j<12;j++){
    const a=j*Math.PI/12,b=a+Math.PI/12;
    beam(-5+.74*Math.cos(a),1.85+.74*Math.sin(a),-5.43,-5+.74*Math.cos(b),1.85+.74*Math.sin(b),-5.43,.17,bone)
   }
  }
  shine(-5,1,-5.22,3.4,0x68ff37);shine(-5,3.33,-6,3.2,0x26ff86);
  for(const [x,z] of clinicLights){
   post(x,.16,z,.1,.32,.1,glass);orb(x,.35,z,.148,alarm);shine(x,.35,z,.86,0xff293a)
  }
  for(const [x,z] of [[6,-5.45],[7,-5.45],[-7,4.52]]){
   const d=z>0?-1:1;
   box(x,.49,z,.83,.63,1.65,white);
   box(x,.96,z-d*.29,.83,.45,1.07,white);
   box(x,.83,z+d*.33,.79,.43,.48,glass);
   box(x,.47,z,.86,.14,1.68,red);
   for(const k of [-1,1]){
    for(const a of [-1,1]){
     part('ball',x+k*.39,.22,z+a*.53,.19,.43,.43,dark);
     part('ball',x+k*.47,.22,z+a*.53,.055,.22,.22,steel)
    }
    box(x+k*.422,.89,z-d*.28,.032,.14,.45,red);
    box(x+k*.422,.89,z-d*.28,.033,.45,.14,red);
    box(x+k*.26,.58,z+d*.844,.18,.13,.04,amber)
   }
   box(x,1.2,z-d*.28,.5,.04,.15,red);box(x,1.2,z-d*.28,.15,.04,.5,red);
   box(x,1.15,z+d*.36,.65,.1,.18,steel);
   shine(x,1.15,z+d*.5,1.35,0x258aff)
  }
  for(const [x,z] of [[-3,-6],[-7,-5],[8,1]]){
   box(x,.39,z,1.15,.15,.56,white);box(x-.37,.5,z,.29,.12,.48,bone);
   for(const d of [-1,1])for(const k of [-1,1]){
    post(x+d*.48,.24,z+k*.22,.042,.35,.042,steel);orb(x+d*.48,.09,z+k*.22,.16,dark)
   }
  }
  for(const [x,z] of [[-2,-6],[8,2]]){
   box(x,.34,z,.44,.07,.45,glass);box(x,.56,z-.2,.46,.49,.05,glass);
   for(const k of [-1,1]){
    part('ball',x+k*.255,.24,z,.07,.49,.49,dark);
    part('ball',x+k*.29,.24,z,.04,.36,.36,white);
    beam(x+k*.21,.19,z+.27,x+k*.21,.83,z-.23,.035,steel);
    orb(x+k*.21,.09,z+.29,.16,dark)
   }
  }
  for(const [x,z] of [[-7,-1],[7,4]]){
   box(x,.19,z,.75,.38,.63,'#e1a135');post(x,1.2,z,.088,2.1,.088,steel);
   box(x,2.24,z,.88,.53,.17,glass);
   for(const a of [-1,0,1])for(const b of [-1,1])box(x+a*.27,2.24+b*.12,z+.1,.22,.17,.04,ice);
   shine(x,2.24,z+.2,2,0x78edff)
  }
  for(const x of [3,5]){
   box(x,1,6.45,.75,2,.95,white);box(x,1.16,6.45,.79,.23,.99,red);
   box(x,.53,5.96,.52,.86,.06,glass)
  }
  box(4,2.12,6.45,3,.26,1.1,steel);
  box(4,2.28,6.45,1.43,.06,.29,red);box(4,2.28,6.45,.29,.06,.88,red);
  for(const x of [3.1,4.9])orb(x,2.36,6.45,.16,alarm);
  for(let j=-8;j<=8;j++){
   if(j<3||j>5)box(j,.09,6.84,.98,.22,.39,steel);
   if(Math.abs(j)<7)box(-8.8,.09,j,.38,.22,.98,steel)
  }
  for(let j=0;j<7;j++){
   shine(0,.27,0,1,0x829eaa);
   clinicEffects.push(lights.children.at(-1))
  }
 }
 function clinicMotion(){
  for(const [x,z] of [[-7,-1],[7,4]]){
   if(Math.sin(clock*3+x)<.87||Math.sin(clock*29)<.1)box(x,2.24,z+.13,.78,.4,.03,'!#d8fbff')
  }
  if(!hq){
   const beat=1+.07*Math.pow(Math.max(0,Math.sin(clock*5)),5);
   for(const d of [-1,1]){
    part('ball',-5+d*.31,3.67,-6.34,.99*beat,1.28*beat,1.16*beat,'#c32242',0,-d*.42);
    beam(-5+d*.19,3.92,-6.3,-5+d*.52,4.51,-6.3,.22,'#cd2842');
    post(-5+d*.52,4.51,-6.3,.29,.09,.29,'#fa5361');
    post(-5+d*.52,4.56,-6.3,.18,.02,.18,dark)
   }
   for(const sign of [-1,1])for(let n=0;n<4;n++){
    const h=3.41+n*.16;
    beam(-5+sign*.09,h,-5.7,-5+sign*(.39+.05*n),h+.21,-5.82,.044,'#761728')
   }
   beam(-5,3.44,-6.36,-5,4.65,-6.36,.21,'#ad1833');
  }
  for(const [x,z] of [[6,-5.09],[7,-5.09],[-7,4.16]]){
   for(const d of [-1,1])box(x+d*.21,1.26,z,.24,.14,.16,Math.sin(clock*9+x)*d>0?'!#62cdff':'!#e82d42')
  }
  for(let j=0;j<7;j++){
   const mist=clinicEffects[j];mist.position.set(6*Math.sin(j*4+clock*.12),.23,j*1.8-5.5);
   mist.scale.set(6,.65,1);mist.material.opacity=.16
  }
  if(A>0)for(let j of [-7,-2,2,5])if(Math.sin(clock*3+j)+Math.sin(clock*11+j)>.12)
   box(j,1.78,-6.35,.76,.49,.02,'!#5ce5ff')
 }
 const stormCanvas=document.createElement('canvas');
 stormCanvas.width=1024;stormCanvas.height=640;
 const storm=new T.CanvasTexture(stormCanvas);storm.encoding=T.sRGBEncoding;
 function stormSky(){
  const p=stormCanvas.getContext('2d'),g=p.createLinearGradient(0,0,0,640);
  g.addColorStop(0,'#301954');g.addColorStop(.24,'#78419a');g.addColorStop(.62,'#241738');g.addColorStop(1,'#0c1022');
  p.fillStyle=g;p.fillRect(0,0,1024,640);
  for(let i=0;i<230;i++){
   const x=rand()*1024,y=rand()*310,r=rand()*110+25,cloud=p.createRadialGradient(x,y,0,x,y,r);
   cloud.addColorStop(0,i%3?'#1e163b55':'#9660bc44');cloud.addColorStop(1,'#28104a00');
   p.fillStyle=cloud;p.fillRect(x-r,y-r,r*2,r*2)
  }
  p.shadowColor='#d953ff';p.shadowBlur=12;
  let y=108;
  p.beginPath();p.moveTo(0,y);
  for(let x=0;x<1040;x+=5){
   y=Math.max(15,Math.min(165,y+(rand()-.51)*21));
   p.lineTo(x,y);
   if(rand()<.067){
    let h=y;
    for(let n=1;n<9;n++){h+=(rand()-.7)*17;p.lineTo(x+5*n,h)}
    p.moveTo(x,y)
   }
  }
  for(const [w,col] of [[7,'#b247ff45'],[3,'#da7aff'],[1.2,'#fff2ff']]){
   p.strokeStyle=col;p.lineWidth=w;p.stroke()
  }
  storm.needsUpdate=true
 }
 function station(){
  stormSky();
  const metal='#484862',edge='#8586ae',ink='#18192d',gold='#ecaa25',wire='#251c32',blue='!#38caff';
  box(0,-.52,0,19.5,.9,15.5,ink);box(0,-.13,0,19.42,.22,15.42,metal);
  function stripes(x,h,z,w){
   box(x,h,z,w,.27,.11,ink);
   for(let j=.18;j<w-.08;j+=.36)box(x-w/2+j,h,z+.06,.167,.29,.03,gold,0,-.51)
  }
  function insulator(x,h,z){
   post(x,h+.27,z,.104,.64,.104,copper);
   for(let j=0;j<4;j++)post(x,h+.1+j*.104,z,.24-j*.018,.073,.24,'#ddd8ee')
  }
  function cable(x,h,z,X,H,Z,sag,r=.052){
   let last=[x,h,z];
   for(let i=1;i<=12;i++){
    const t=i/12,next=[x+(X-x)*t,h+(H-h)*t-sag*4*t*(1-t),z+(Z-z)*t];
    beam(...last,...next,r,wire);last=next
   }
  }
  function pylon(x,z,h){
   for(const a of [-1,1])for(const b of [-1,1]){
    box(x+a*.54,.17,z+b*.54,.36,.48,.36,edge);
    beam(x+a*.54,.3,z+b*.54,x+a*.15,h,z+b*.15,.105,metal);
    for(let i=0;i<4;i++){
     const w=.54-i*.0975,u=w-.0975,y=.3+i*(h-.3)/4,Y=y+(h-.3)/4;
     beam(x+a*w,y,z+b*w,x-a*u,Y,z+b*u,.056,edge);
     beam(x+a*w,y,z+b*w,x+a*u,Y,z-b*u,.055,metal);
     beam(x+a*w,y,z+b*w,x-a*w,y,z+b*w,.069,metal)
    }
   }
   for(let j=0;j<2;j++){
    box(x,h-j*.91,z,2.38,.13,.25,metal);
    for(const a of [-1,1]){
     beam(x,h-j*.91+.53,z,x+a*1.1,h-j*.91,z,.073,edge);
     insulator(x+a*1.05,h-j*.91-.58,z)
    }
   }
  }
  for(const [x,z,height,span] of [[1,7.3,.89,1],[9.3,-5.7,2.4,.4],[3.2,-6.8,2.24,1]]){
   for(const k of [-1,1]){
    post(x+k*span,.5*height,z,.14,height,.14,metal);
    insulator(x+k*span,height-.12,z)
   }
   box(x,height,z,span*2+.36,.13,.19,metal)
  }
  for(let j=-8;j<=8;j+=2){
   for(const d of [-1,1]){
    box(j,.05,d*7.52,1.92,.25,.23,metal);
    if(j%4===0)stripes(j,.13,d*7.47,1.7)
   }
  }
  for(const z of [-3.6,3.55,6.35]){
   box(-8.37,.19,z,1.5,.4,.28,edge);stripes(-8.37,.22,z+.14,1.43)
  }
  for(const x of [8.8,-8.8])for(const z of [-2,1.2,3.8]){
   post(x,.27,z,.13,.71,.13,metal);orb(x,.67,z,.14,amber)
  }
  pylon(-9.1,-.8,4.6);pylon(-4,-7.07,3.8);pylon(9.03,5.6,3.65);
  for(const a of [-1,1]){
   cable(-9.1+a*1.05,4.08,-.8,-4+a*1.05,3.28,-7.07,.95);
   cable(-4+a*1.05,3.28,-7.07,3.2+a,2.24,-6.8,.82);
   cable(9.03+a*1.05,3.13,5.6,1+a,.89,7.3,1);
   cable(9.03+a*1.05,3.13,5.6,9.3+a*.4,2.4,-5.7,1.08)
  }
  for(const [x,z] of transformers){
   box(x,.07,z,2.9,.18,2.9,edge);
   box(x,.73,z,1.78,1.09,1.13,'#324566');
   for(let n=-7;n<=7;n++)box(x+n*.115,.73,z,.047,1.12,1.22,n%2?edge:metal);
   for(const d of [-1,0,1])insulator(x+d*.57,1.3,z);
   for(const d of [-1,1]){
    box(x+d*1.02,.58,z,.34,.81,.94,metal);
    box(x+d*1.02,.73,z+.48,.19,.24,.05,blue);
    beam(x+d*1.04,.9,z,x+d*1.04,1.62,z,.088,wire);
    beam(x+d*1.04,1.62,z,x+d*.57,1.89,z,.079,wire);
    for(const e of [-1,1])post(x+d*1.39,.55,z+e*1.39,.1,1.12,.1,edge);
    lantern(x+d*1.37,z+1.37,1.06);
    stripes(x,.25,z+d*1.38,2.69);
    for(const h of [.36,.93]){
     box(x,h,z+d*1.38,2.8,.045,.045,ink);box(x+d*1.38,h,z,.045,.045,2.8,ink)
    }
    for(let j=-6;j<=6;j++)for(const k of [-1,1]){
     beam(x+j*.2,.36,z+d*1.38,x+j*.2+k*.19,.92,z+d*1.38,.019,metal);
     beam(x+d*1.38,.36,z+j*.2,x+d*1.38,.92,z+j*.2+k*.19,.019,metal)
    }
   }
  }
  box(-6,.73,-5.5,2.85,1.5,1.94,metal);box(-6,1.55,-5.5,3.02,.18,2.08,edge);
  for(let j=0;j<6;j++)box(-7.14+j*.245,.88,-4.51,.19,.48,.044,amber);
  box(-5.28,.6,-4.49,.62,1.24,.07,ink);lantern(-4.83,-4.45,1.32);
  stripes(-6.55,.16,-4.49,1.62);
  for(const x of [-8,8]){
   for(const d of [-1,1]){
    beam(x+d*.31,.58,2,x+d*.39,.58,2,1.05,'#986143');
    beam(x+d*.4,.58,2,x+d*.42,.58,2,.29,ink)
   }
   for(let i=-3;i<=3;i++)beam(x+i*.08,.58,2,x+i*.08+.065,.58,2,.81,wire)
  }
  // Generatorhalle mit gerippter Glaskuppel und zwei Kupferspulen.
  if(!hq){
   box(5,.21,-4.95,5,.47,3,metal);
   box(5,1.15,-5,4.62,1.8,2.58,edge);
   box(5,2.1,-5,4.86,.22,2.73,ink);
   for(let i=0;i<5;i++)box(5,.05+i*.084,-2.87-i*.15,1.37,.1,.19,edge);
   box(5,1.1,-3.6,1.24,1.57,.26,wire);
   box(5,1.07,-3.45,.95,1.34,.08,'!#8845f6');
   for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=a+Math.PI/14;
    beam(5+.64*Math.cos(a),1.66+.64*Math.sin(a),-3.45,5+.64*Math.cos(b),1.66+.64*Math.sin(b),-3.45,.18,metal)
   }
   shine(5,1.22,-3.22,2.25,0x9640ff);
   post(5,2.31,-5,2.83,.38,2.83,metal);
   part('ball',5,2.42,-5,2.57,2.29,2.57,blue);
   for(let j=0;j<14;j++){
    const a=j*Math.PI/7;
    const point=t=>[5+1.31*Math.cos(a)*Math.cos(t),2.42+1.18*Math.sin(t),-5+1.31*Math.sin(a)*Math.cos(t)];
    for(let k=0;k<6;k++)beam(...point(k*Math.PI/12),...point((k+1)*Math.PI/12),.065,metal)
   }
   for(let j=0;j<22;j++){
    const a=j*Math.PI/11,b=a+Math.PI/11;
    beam(5+1.12*Math.cos(a),3.03,-5+1.12*Math.sin(a),5+1.12*Math.cos(b),3.03,-5+1.12*Math.sin(b),.06,metal)
   }
   orb(5,3.68,-5,.28,gold);
   for(const x of [4.1,5.9]){
    box(x,1.34,-3.66,.33,1.39,.24,metal);
    for(const k of [1,1.48])box(x,k,-3.51,.17,.41,.05,amber)
   }
   for(const d of [-1,1]){
    const x=5+d*1.67;
    stripes(x,.29,-3.39,1.48);lantern(5+d*.79,-3.24,.94);
    post(x,1.24,-4.16,1.46,1.73,1.46,metal);
    for(let i=0;i<9;i++){
     const a=i*Math.PI*2/9;
     box(x+.696*Math.sin(a),1.21,-4.16+.696*Math.cos(a),.21,1,.04,amber,a)
    }
    post(x,2.12,-4.16,1.59,.23,1.59,edge);
    post(x,2.92,-4.16,.65,1.68,.65,wire);
    for(let i=0;i<10;i++)post(x,2.33+i*.15,-4.16,.91,.095,.91,i%2?'#ed8746':'#b85529');
    post(x,3.85,-4.16,1.37,.24,1.37,copper);post(x,3.99,-4.16,.95,.07,.95,blue);
    shine(x,4.1,-4.16,2.26,0x39cdff);
    for(let i=0;i<2;i++){
     const u=5+d*2.39,z=-5.68+i*.71;
     post(u,1.02,z,.43,1.6,.43,blue);
     for(let j=0;j<4;j++)post(u,.49+j*.42,z,.5,.09,.5,metal)
    }
   }
  }
 }
 function stationMotion(){
  const frame=Math.floor(clock*10);
  function arc(x,y,z,X,Y,Z,n){
   let last=[x,y,z];
   for(let j=1;j<=n;j++){
    const t=j/n,r=j===n?0:.19;
    const next=[x+t*(X-x)+r*Math.sin(j*23+frame),y+t*(Y-y)+r*Math.cos(j*11+frame*7),z+t*(Z-z)+r*Math.sin(j*4+frame)];
    beam(...last,...next,.056,'!#63eaff');last=next
   }
  }
  for(const d of [-1,1]){
   const x=5+d*(hq?1.575:1.67),tip=hq?4.51:4,z=hq?-4.65:-4.16;
   arc(x,tip,z,5,3.7,-5,10);
   arc(x,tip,z,x+d*1.6,4.86+Math.sin(frame*.5)*.24,-4.68,12);
   arc(x,tip,z,x+d*.35,4.93,-4.12,6)
  }
  if(!hq){
   post(5,.93,-3.32,.19,.82,.19,dark);
   for(let i=0;i<4;i++)post(5,.68+i*.14,-3.32,.32,.045,.32,'!#ba82ff');
   orb(5,1.37,-3.32,.28,'!#ecdbff');
   for(const d of [-1,1])arc(5,1.37,-3.29,5+d*.47,1.83,-3.29,5)
  }
 }
 const townRim=[{},{},{},{}];
 function oldTown(){
  const timber='#42202a',oak='#865138',stone='#89717b',trim='#cfaa8a',iron='#302238',moss='!#67ffac';
  box(0,-.52,0,22.7,.85,17.4,iron);
  box(0,-.19,0,22.55,.29,17.25,'#704e51');
  function roof(x,h,z,w,d,col){
   for(const k of [-1,1]){
    box(x+k*w*.25,h+w*.22,z,w*.71,.15,d,col,0,-k*.735);
    for(let n=0;n<5;n++){
     const a=(n+.5)/5;
     box(x+k*w*.5*a,h+w*.46*(1-a)+.083,z,.055,.052,d+.04,timber)
    }
    beam(x,h+w*.47,z+d*.505,x+k*w*.54,h-.05,z+d*.505,.098,timber)
   }
   box(x,h+w*.47,z,.15,.13,d+.1,timber)
  }
  function windowPane(x,h,z,w,H,col){
   box(x,h,z,w+.1,H+.1,.09,iron);
   box(x,h,z+.055,w,H,.046,col);
   box(x,h,z+.09,.046,H,.05,timber);
   box(x,h+.04,z+.09,w,.05,.05,timber);
   box(x,h-H/2-.04,z+.11,w+.15,.09,.16,oak)
  }
  function cottage(x,z,w,h){
   const plaster=rand()<.48?'#bf8363':'#d7ad89',f=z+.89;
   box(x,h/2,z,w,h,1.76,plaster);
   for(let j=0;j<7;j++)box(x,h+j*w*.06,z,w*(1-j/7),.16,1.72,plaster);
   for(const a of [-.46,0,.46])box(x+a*w,h*.5,f,.105,h,.12,timber);
   for(const y of [.12,h*.48,h-.06])box(x,y,f,w,.131,.15,timber);
   for(const k of [-1,1]){
    beam(x+k*w*.46,h*.48,f,x+k*w*.18,h,f,.093,timber);
    windowPane(x+k*w*.245,h*.74,f+.04,w*.205,h*.29,amber);
    box(x+k*w*.245,h*.54,f+.18,w*.27,.16,.23,oak);
    for(let n=-2;n<=2;n++)orb(x+k*w*.245+n*.104,h*.63,f+.24,.125,n%2?'#bc392e':'#df8423')
   }
   box(x,.49,f+.035,.55,.98,.14,timber);
   windowPane(x-.69,.61,f,.42,.49,amber);
   windowPane(x+.69,.61,f,.42,.49,amber);
   box(x+w*.29,h+.58,z-.21,.36,1.4,.42,stone);
   box(x+w*.29,h+1.23,z-.21,.46,.15,.49,trim);
   roof(x,h,z,w+.22,2.18,rand()<.5?'#94343c':'#71273b')
  }
  function maple(x,z,s){
   post(x,s*.55,z,.28,s*1.1,.28,timber);
   for(let i=0;i<5;i++){
    const a=6.28*i/5,X=x+Math.sin(a)*s*.36,Z=z+Math.cos(a)*s*.36;
    beam(x,s*.49,z,X,s,Z,.15,oak);
    for(let j=0;j<13;j++){
     const r=s*(.26+rand()*.28);
     part('stone',X+rand()*.7-.35,s*(.94+rand()*.37),Z+rand()*.66-.33,r,r*.79,r,['#af232c','#e44620','#f58124','#a92931','#ee6521'][i],rand()*5)
    }
   }
  }
  // Außenzeilen verschwinden, sobald die Kamera hinter den Häusern steht.
  for(let j=0;j<4;j++){
   clear(townRim[j]);
   if(j===0){
    for(const k of [-1,1]){
     cottage(k*4.86,-7.55,2.7,2.2);cottage(k*8.15,-7.62,2.55,1.82);
     maple(k*6.53,-6.84,2.61);maple(k*2.52,-7.11,2.9)
    }
   }else if(j===3){
    for(const x of [-8,-5.1,-1.45,1.45,5.1,8])cottage(x,10.48,2.76,1.22);
    for(const x of [-3.25,3.25])maple(x,9.8,1.22);
    box(0,-.52,9.66,19,.93,2.86,iron);
   }else{
    const k=j===1?-1:1;
    for(const z of [-5.8,-1.7,.56,4.35,6.65])cottage(k*10,z,2.52,1.73+rand()*.62);
    maple(k*9.39,2.8,2.28);maple(k*9.5,-3.47,2.3);maple(k*8.92,7.23,1.89)
   }
   commit()
  }
  batch=scenery;
  for(const [x,z] of townLamps)lantern(x,z,1.08);
  for(const k of [-1,1]){
   for(let j=0;j<4;j++)box(k*5.34,.4+j*.087,-6.69,.99,.063,.078,oak);
   box(k*5.34,.31,-6.56,1.08,.1,.32,oak);
   for(const d of [-1,1])box(k*5.34+d*.41,.16,-6.56,.078,.32,.27,iron)
  }
  for(const k of [-1,1]){
   for(let j=-6;j<=6;j++){
    if(j!==-4)box(k*8.68,.22,j,.29,.49,.97,stone);
    box(j,.18,k*6.77,.97,.45,.34,stone)
   }
   for(let j=0;j<8;j++){
    const x=k*(.92+j*.32);
    box(x,.2,-2.62,.31,.43,.28,stone);
    post(x,.66,-2.62,.052,.57,.052,iron);
    peak(x,.99,-2.62,.11,.21,.11,iron)
   }
   box(2*k,.77,-2.62,2.3,.054,.06,iron);
   box(k*3.23,.59,-2.72,.38,1.18,.38,stone);
   part('pyramid',k*3.23,1.33,-2.72,.54,.43,.54,trim)
  }
  // Herrenhaus, gotische Fenster und Freitreppe.
  if(!hq){
   box(0,.27,-5.14,6.53,.61,2.7,stone);
   box(0,1.48,-5.21,5.63,2.11,2.05,'#534355');
   for(let n=0;n<7;n++)box(0,.042+n*.078,-3.07-n*.146,1.87,.09,.17,trim);
   for(const k of [-1,0,1]){
    const x=k*2.31,h=k?2.54:3.26,w=k?1.54:2.08;
    box(x,h*.5+.28,-5.13,w,h,2.27,'#655260');
    for(let j=0;j<7;j++)box(x,h+.27+j*w*.061,-5.1,w*(1-j/7),.18,2.14,'#5a4955');
    roof(x,h+.27,-5.09,w+.35,2.82,'#76293a');
    windowPane(x,h-.16,-3.965,w*.51,1.02,moss);
    for(const d of [-1,1]){
     beam(x+d*w*.31,h+.35,-3.88,x,h+.68,-3.88,.085,iron);
     box(x+d*w*.43,h*.5+.26,-3.94,.13,h,.15,stone)
    }
    if(k){
     windowPane(x,1.08,-3.96,.54,.78,moss);
     windowPane(k*1.31,1.57,-4.13,.37,1.2,moss);
     box(x+.21,3.24,-5.64,.33,1.45,.39,stone);
     for(let j=0;j<12;j++)orb(x+k*.76+rand()*.23,.66+j*.17,-3.88,.28,j%2?'#9a2531':'#c03923')
    }
   }
   box(0,1.28,-3.91,1.32,1.58,.13,moss);
   box(0,1.42,-3.81,.062,1.85,.08,iron);
   roof(0,2.09,-3.96,1.73,.8,'#932e36');
   for(const k of [-1,1]){
    post(k*.74,1.34,-3.67,.17,1.7,.17,trim);
    beam(k*.68,2,-3.73,0,2.49,-3.73,.12,trim);
    for(const z of [-3.23,-4.01]){
     const x=k*(z<-4?2.98:1.04);
     box(x,.43,z,.43,.86,.46,stone);box(x,.89,z,.5,.1,.51,trim);
     part('stone',x,1.15,z,.46,.55,.37,trim);orb(x,1.5,z,.34,stone);
     for(const d of [-1,1])part('stone',x+d*.23,1.39,z-.1,.22,.62,.18,stone,0,-d*.61)
    }
   }
   shine(0,1.32,-3.35,3.33,0x55ff91);
   for(const x of [-2.31,2.31])shine(x,2.31,-3.65,1.86,0x29fb97);
  }
  // Gestreifte Verkaufsstände mit Kisten und Kürbissen.
  for(const [a,z] of marketStalls){
   const x=a+Math.sign(a)*.5;
   for(const d of [-1,1])for(const k of [-1,1])box(x+d*.79,.58,z+k*.36,.075,1.16,.075,timber);
   box(x,.32,z,1.63,.65,.76,oak);
   for(const k of [-1,0,1]){
    box(x+k*.5,.53,z+.39,.46,.24,.055,timber);
    for(let i=0;i<3;i++)box(x+k*.5,.43+i*.09,z+.43,.42,.055,.06,oak)
   }
   for(let n=-4;n<=4;n++){
    const X=x+n*.204,col=n%2?'#b72132':'#f3d9ae';
    box(X,1.26,z-.24,.56,.08,.204,col,Math.PI/2,.27);
    box(X,1.26,z+.24,.56,.08,.204,col,Math.PI/2,-.27);
    box(X,1.09,z+.49,.204,.22,.07,col);
    orb(X,1.01,z+.49,.19,col);
    orb(X,.71,z+.18,.155,n%2?'#d35419':'#9aa52d')
   }
   for(let n=0;n<3;n++){
    const X=x-.64+n*.29;
    part('ball',X,.15,z+.48,.32,.28,.31,'#eb6315');post(X,.31,z+.48,.055,.11,.055,oak)
   }
  }
  // Zweistufiger Marktbrunnen mit steinernem Engel.
  for(const [r,h] of [[1.41,.29],[.86,.75]]){
   post(0,h/2,4,2*r,h,2*r,stone);
   post(0,h+.016,4,2*r-.18,.04,2*r-.18,'!#38889f');
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    box(Math.sin(a)*r,h+.036,4+Math.cos(a)*r,r*.25,.16,.17,j%3?trim:stone,a)
   }
  }
  post(0,1.12,4,.48,.77,.48,stone);orb(0,1.73,4,.43,trim);
  for(const k of [-1,1])part('stone',k*.31,1.53,4,.34,.89,.24,trim,0,-k*.65)
 }
 function townMotion(){
  for(let j=0;j<4;j++){
   const a=j*Math.PI*.5+.2;
   for(let n=0;n<9;n++){
    const t=(n/9+clock*1.36)%1,r=.79+.35*t;
    orb(Math.sin(a)*r,.87+.19*t-.72*t*t,4+Math.cos(a)*r,.087,n%2?'!#99e4ff':'!#5acfee')
   }
  }
  for(let n=0;n<50;n++){
   const t=clock*.56+n*8.31;
   box(Math.sin(n*2)*8+Math.sin(t)*.55,3.6-(t%3.6),6*Math.cos(n*7)+.39*Math.cos(t),.13,.025,.074,n%2?'#eb6424':'#e9a22c',t,t)
  }
 }
 const sunsetCanvas=document.createElement('canvas');
 sunsetCanvas.width=1024;sunsetCanvas.height=640;
 const sunset=new T.CanvasTexture(sunsetCanvas);sunset.encoding=T.sRGBEncoding;
 function townHall(){
  const ivory='#efc49a',rose='#ad6964',brick='#894454',roof='#70213b',wine='#aa1534',gold='#ec9923',glint='#ffce50',shadow='#56202b',leaf='#647022',lit='!#b9ee48';
  const p=sunsetCanvas.getContext('2d'),g=p.createLinearGradient(0,0,0,640);
  for(const [t,col] of [[0,'#742842'],[.19,'#ff8154'],[.36,'#ffbd75'],[.57,'#ac5164'],[1,'#371d39']])g.addColorStop(t,col);
  p.fillStyle=g;p.fillRect(0,0,1024,640);
  for(let i=0;i<180;i++){
   p.fillStyle=i%3?'#8a35412a':'#ffc17542';p.beginPath();p.ellipse(rand()*1024,rand()*220,rand()*100,rand()*12,0,0,7);p.fill()
  }
  for(let j=0;j<4;j++){
   p.fillStyle=['#a34452','#8c394e','#602940','#3a223a'][j];
   p.beginPath();p.moveTo(0,640);
   for(let x=0;x<=1024;x+=4)p.lineTo(x,193+j*76+Math.sin(x*.013+j*3)*38+Math.sin(x*.027)*21-rand()*12);
   p.lineTo(1024,640);p.fill()
  }
  sunset.needsUpdate=true;
  box(0,-.52,0,20,.96,15.3,brick);box(0,-.13,0,20.13,.14,15.43,ivory);
  function urn(x,y,z){
   post(x,y+.08,z,.4,.15,.4,ivory);post(x,y+.22,z,.17,.22,.17,gold);
   part('ball',x,y+.39,z,.54,.32,.54,ivory);post(x,y+.49,z,.55,.06,.55,gold);
   for(let i=0;i<8;i++){
    const a=i*2.39,X=x+Math.sin(a)*.18,Z=z+Math.cos(a)*.18;
    orb(X,y+.58,Z,.21,leaf);orb(X,y+.66+rand()*.1,Z,.14,i%2?'#ee2436':'#9d0f29')
   }
  }
  function cypress(x,z,h){
   post(x,.36,z,.14,.76,.14,shadow);
   part('stone',x,.34+h*.43,z,.68,h*.92,.66,'#424d1c');
   peak(x,h*.84,z,.58,h*.77,.59,'#5d6925')
  }
  function rail(x,y,z,w){
   box(x,y+.09,z,w,.18,.22,rose);
   box(x,y+.58,z,w,.1,.24,ivory);
   for(let i=0;i<=Math.floor(w*4);i++)post(x-w*.5+i*w/Math.floor(w*4),y+.34,z,.081,.43,.081,ivory)
  }
  function column(x,y,z,h,r){
   post(x,y+h/2,z,r,h,r,ivory);
   for(const a of [y+.12,y+h-.12]){
    box(x,a,z,r*1.53,.21,r*1.53,ivory);
    post(x,a+(a>y+h/2?-.12:.12),z,r*1.3,.065,r*1.3,gold)
   }
  }
  function arch(x,y,z,w,h){
   for(const [s,d,col] of [[1.19,0,ivory],[1.04,.04,shadow],[.87,.08,lit]]){
    box(x,y+h*.42,z+d,w*s,h*.84,.055,col);
    part('ball',x,y+h*.84,z+d,w*s,w*s,.061,col)
   }
   for(const a of [-.21,.21])box(x+a*w,y+h*.48,z+.13,.036,h*.97,.03,shadow);
   box(x,y+h*.73,z+.14,w,.045,.04,shadow)
  }
  function skull(x,y,z,r){
   part('ball',x,y,z,r,r,.34*r,ivory);box(x,y-r*.4,z,r*.49,r*.4,r*.26,ivory);
   for(const d of [-1,1])orb(x+d*r*.195,y,z+r*.16,r*.25,shadow);
   orb(x,y-r*.2,z+r*.14,r*.12,shadow)
  }
  function gable(x,y,z,w,h){
   for(let j=0;j<18;j++)box(x,y+h*j/18,z,w*(1-j/18),h/16,.24,rose);
   box(x,y,z,w+.14,.12,.33,ivory);
   for(const d of [-1,1])beam(x+d*w*.51,y,z+.08,x,y+h,z+.08,.16,ivory)
  }
  // Seitenflügel und Pavillons.
  box(0,.35,-5.58,18.9,.83,3.54,rose);
  box(0,.78,-5.58,19,.14,3.65,ivory);
  box(0,1.8,-5.98,18.4,2.1,2.21,rose);
  box(0,2.85,-5.97,18.65,.18,2.43,ivory);
  box(0,3,-5.97,18.4,.17,2.2,roof);
  for(const d of [-1,1]){
   for(let i=0;i<5;i++){
    arch(d*(2.94+i*1.02),1.16,-4.84,.64,1.26);
    column(d*(3.45+i*1.02),.86,-4.7,1.9,.17)
   }
   rail(d*5.31,2.92,-4.92,4.52);rail(d*5.62,.86,-3.96,5.84);
   const x=d*8.46;
   box(x,1.9,-5.35,1.97,2.29,2.54,rose);
   box(x,3.12,-5.35,2.18,.18,2.72,ivory);
   part('pyramid',x,3.54,-5.35,2.24,.79,2.7,roof);
   arch(x,1.15,-4.04,.81,1.49);gable(x,3.04,-3.98,2.08,.56);
   for(const k of [-1,1])column(x+d*k*.77,.86,-3.96,2.18,.21);
   for(let j=0;j<3;j++){
    cypress(d*(9.68+j*.33),-5.73+j*.79,2.88+rand());
    urn(d*(3.2+j*2.07),.88,-4.03)
   }
   for(let j=0;j<8;j++){
    const a=j*.33;
    box(d*(2.42+a),.43,-3.76,.33,.84,.16,brick);
    box(d*(2.42+a),.75-.28*Math.sin(j*Math.PI/7),-3.63,.345,.33,.15,wine)
   }
  }
  // Kuppel und Säulenportal.
  if(!hq){
   box(0,2,-5.53,5.12,2.5,2.94,brick);
   box(0,3.23,-5.51,5.43,.26,3.13,ivory);
   post(0,3.46,-5.5,4.27,.33,4.27,rose);
   part('ball',0,3.55,-5.5,4.08,2.68,4.08,'#427c72');
   for(let j=0;j<18;j++){
    const a=j*Math.PI/9;
    const v=t=>[2.07*Math.sin(a)*Math.cos(t),3.56+1.37*Math.sin(t),-5.5+2.07*Math.cos(a)*Math.cos(t)];
    for(let i=0;i<8;i++)beam(...v(i*Math.PI/16),...v((i+1)*Math.PI/16),.067,gold);
    orb(...v(.08),.15,glint)
   }
   for(let i=0;i<36;i++){
    const a=i*Math.PI/18,b=a+Math.PI/18;
    beam(2.07*Math.sin(a),3.64,-5.5+2.07*Math.cos(a),2.07*Math.sin(b),3.64,-5.5+2.07*Math.cos(b),.085,gold);
    if(i%3===0)peak(2.07*Math.sin(a),3.76,-5.5+2.07*Math.cos(a),.18,.32,.18,glint)
   }
   for(const d of [-1,1]){
    for(let i=0;i<13;i++)box(d*(2.84+i*.41),3.1,-5.97,.048,.061,2.13,brick);
    for(let i=0;i<9;i++){
     const x=d*(.42+.116*i),h=3.48+i*.043;
     part('stone',x,h,-3.39,.082,.23,.118,ivory,0,d*.6);
     orb(x,h-.087,-3.38,.064,gold)
    }
   }
   post(0,4.94,-5.5,.4,.22,.4,gold);orb(0,5.15,-5.5,.26,glint);
   arch(0,.9,-4,1.22,1.9);box(0,1.44,-3.84,.78,1.17,.09,'#263722');
   shine(0,1.44,-3.55,1.9,0x82ff22);
   for(const d of [-1,1]){
    arch(d*1.36,1.02,-4.01,.71,1.58);
    for(const a of [.77,1.49,2.16])column(d*a,.86,-3.64,2.43,.24);
    const x=d*2.67;
    box(x,2.28,-3.82,.57,1.98,.09,wine);skull(x,2.48,-3.74,.35);
    for(const k of [-1,1])beam(x+k*.28,1.23,-3.72,x,1.46,-3.72,.054,gold)
   }
   gable(0,3.32,-3.55,5.14,1.06);skull(0,3.76,-3.37,.61);
   for(let j=0;j<10;j++){
    const z=-2.56-j*.13,h=.045+j*.085;
    box(0,h,z,3.12,.1,.14,ivory);
    box(0,h+.016,z,1.23,.11,.14,wine);
    for(const d of [-1,1])box(d*.62,h+.018,z,.07,.111,.14,gold)
   }
   for(const d of [-1,1]){
    const x=d*1.97;
    box(x,.49,-3.19,.71,1,1.19,rose);box(x,1,-3.19,.8,.14,1.28,ivory);
    part('ball',x,1.3,-3.21,.62,.55,.97,ivory);
    part('stone',x,1.65,-2.95,.59,.63,.54,'#b78362');orb(x,1.62,-2.74,.39,ivory);
    for(const k of [-1,1]){orb(x+k*.18,1.14,-2.73,.22,ivory);orb(x+k*.1,1.67,-2.57,.055,shadow)}
   }
  }
  // Bürgermeisterdenkmal mit Lorbeerkranz.
  for(const [r,h,y,col] of [[2.19,.12,.06,rose],[1.41,.2,.2,ivory],[1.23,.65,.59,brick],[1.33,.15,.97,ivory],[.88,.16,1.12,gold]])post(0,y,4.21,r*2,h,r*2,col);
  for(let j=0;j<44;j++){
   const a=j*Math.PI/22,x=2.1*Math.sin(a),z=4.21+1.88*Math.cos(a);
   box(x,.22,z,.32,.38,.32,leaf,a);
   if(j%3===0)orb(x,.44,z,.16,j%2?'#be1334':'#e44134')
  }
  for(const d of [-1,1]){
   beam(.26*d,1.29,4.22,.19*d,1.94,4.21,.29,gold);
   part('ball',d*.26,1.27,4.35,.37,.22,.49,glint);
   part('stone',d*.37,1.94,4.03,.49,1.44,.37,'#bc6719',0,d*.42)
  }
  part('ball',0,2.19,4.22,1.26,1.17,1.01,gold);
  orb(0,2.97,4.17,.83,'#b56218');orb(.063,2.92,4.34,.74,glint);
  orb(.15,2.96,4.69,.13,gold);
  for(const d of [-1,1]){
   orb(.11+d*.125,3.05,4.666,.055,shadow);
   part('ball',.13+d*.13,2.87,4.67,.29,.12,.1,'#af5a13',0,d*.29);
   beam(d*.42,2.61,4.45,0,2.16,4.74,.081,glint)
  }
  orb(0,2.16,4.76,.22,glint);
  for(const d of [-1,1]){
   for(let i=0;i<8;i++){
    const a=i*.21;
    part('stone',d*.44*Math.sin(a),.89-.51*Math.cos(a),5.41,.1,.18,.1,gold,0,d*.6)
   }
   for(let j=0;j<9;j++){
    const x=d*(.52+j*.08),z=4.21+Math.sqrt(1.59-x*x);
    box(x,.67+.095*Math.cos(j*.75),z,.147,.45,.12,wine,Math.asin(x/1.26))
   }
  }
  beam(-.42,2.53,4.2,-.81,2.12,4.24,.29,gold);beam(-.81,2.12,4.24,-.45,2,4.5,.24,glint);
  beam(.42,2.51,4.25,.84,2.96,4.3,.286,gold);orb(.86,2.99,4.3,.29,glint);
  beam(.6,1.68,4.26,.94,3.32,4.3,.069,gold);
  for(const d of [-1,1])for(let i=0;i<7;i++){
   const a=i*.38;
   part('stone',.94+d*.34*Math.sin(a),3.65-.36*Math.cos(a),4.3,.13,.23,.09,glint,0,d*(a-1))
  }
  for(const d of [-1,1]){
   for(const [u,z] of [[8,-1],[8,4],[2,3],[2,5.5]]){
    cypress(u*d,z,z===4?1.58:1.04);urn(u*d-.29*d,.01,z+.33)
   }
   for(let j=0;j<7;j++){
    const x=(4.76+.15*j)*d;
    orb(x,.21,3.8,.27,leaf);orb(x,.34,3.83,.125,j%2?'#ed1339':'#ab223a')
   }
   for(let j=-3;j<=6;j++){
    box(9.42*d,.23,j,.43,.48,.99,rose);box(9.42*d,.5,j,.54,.1,1,ivory);
    if(j%3===0)lantern(9.42*d,j,1.41)
   }
   for(let j=0;j<7;j++){
    box(d*(7.98-j*.21),.19,4.39,.23,.37,.24,leaf);
    box(d*(4.73+j*.14),.19,3.95,.23,.37,.22,leaf)
   }
   for(const [u,z,h] of [[5,-5.3,4.88],[9.4,-2,3.1]]){
    post(u*d,h/2,z,.074,h,.074,gold);orb(u*d,h,z,.19,glint)
   }
   rail(d*3.23,0,7.12,6.42);urn(d*1.67,0,6.29)
  }
 }
 function hallMotion(){
  for(const d of [-1,1])for(const [u,z,h] of [[5,-5.3,4.88],[9.4,-2,3.1]]){
   for(let i=0;i<14;i++){
    const t=i/14,a=t*7-clock*3,x=d*(u+(u>8?-1:1)*t*1.56),y=h-.55+.11*Math.sin(a)*t,Z=z+.13*Math.cos(a);
    box(x,y,Z,.14,.78,.078,'#a21030');
    for(const k of [-1,1])box(x,y+k*.39,Z,.14,.049,.083,'#f2ad40')
   }
  }
 }
 const chemicalScene=new T.Group();scene.add(chemicalScene);
 const waste=new T.Mesh(new T.PlaneGeometry(17,13),new T.ShaderMaterial({
  uniforms:{time:{value:0}},
  vertexShader:`varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float time;
   void main(){
    float t=time*.75;
    vec2 a=vec2(p.x-.101*p.y*p.y,p.y+t);
    float v=sin(a.x*6.+sin(a.y*3.+t)+.64*sin(a.y*7.-t))+cos(4.*a.y+sin(7.*p.x+t))*.56;
    float w=sin(14.*a.x+2.7*sin(a.y*4.)+sin(a.x*5.-t));
    vec3 col=mix(vec3(.29,.48,.008),vec3(.75,.99,.025),.46+.33*v);
    col+=vec3(.58,.42,.18)*smoothstep(.72,1.,w)*smoothstep(-.4,.74,v);
    gl_FragColor=vec4(col,1.);
   }`
 }));
 waste.position.y=-.83;waste.rotation.x=-Math.PI/2;chemicalScene.add(waste);
 const vatGlass=new T.Mesh(new T.CylinderGeometry(1.48,1.48,2.52,40,1,true),new T.MeshPhongMaterial({color:0xc2ff23,transparent:true,opacity:.21,shininess:85,depthWrite:false}));
 vatGlass.position.set(7.3,2.1,-.68);chemicalScene.add(vatGlass);
 const fumes=[];
 function chemicalPlant(){
  const ink='#251931',steel='#584161',edge='#946993',purple='#813e91',yellow='#f5b925',acid='!#cbff14';
  function pipe(points,r,col=steel){
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j];
    beam(...a,...b,r,col);orb(...a,r, col);
    for(const f of [.18,.8]){
     const v=a.map((n,k)=>n+f*(b[k]-n)),u=v.map((n,k)=>n+.075*Math.sign(b[k]-a[k]));
     beam(...v,...u,r*1.22,ink)
    }
   }
  }
  function valve(x,h,z,r){
   for(let i=0;i<12;i++){
    const v=j=>[x+r*Math.cos(j*Math.PI/6),h+r*Math.sin(j*Math.PI/6),z];
    beam(...v(i),...v(i+1),.065,yellow);
    if(i%4===0)beam(x,h,z,...v(i),.05,yellow)
   }
   orb(x,h,z,.15,copper)
  }
  // Unter den Laufstegen bleibt der Kanal offen.
  box(0,-1.34,0,21,.58,16.7,ink);
  for(const [x,z] of tiles){
   const lane=walls.has(key(x,z));
   if(effluent(x,z)&&!lane)continue;
   if(!lane)box(x,-.57,z,.998,1.1,.998,steel);
   else{
    box(x,-.115,z,1,.21,1,ink);
    for(const d of [-1,1])for(const k of [-1,1])post(x+d*.4,-.54,z+k*.4,.088,.93,.088,ink);
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(walls.has(key(x+u,z+v)))continue;
     const X=x+u*.48,Z=z+v*.48;
     box(X,.21,Z,u?.048:1,.06,v?.048:1,yellow);
     box(X,-.055,Z,u?.08:1,.095,v?.08:1,edge);
     for(const m of [-.42,0,.42])post(X+m*v,.095,Z+m*u,.043,.245,.043,ink);
     if(effluent(x,z)){
      for(const d of [-1,1])beam(X-v*.4,-.8,Z-u*.4,X+v*.4,-.19,Z+u*.4,.073,steel);
      if(v===1){box(X,-.21,Z,.21,.096,.12,amber);shine(X,-.23,Z,.8,0xffcb38)}
     }
    }
   }
  }
  for(let x=-8;x<=8;x++)if(!effluent(x,6)){
   box(x,-.48,6.53,.91,.85,.1,steel);
   box(x,-.51,6.59,.66,.42,.045,ink);
   for(let j=0;j<4;j++)box(x,-.66+j*.098,6.63,.57,.031,.045,edge)
  }
  for(const [x,z] of chemicalDrums)for(const d of [-1,1]){
   const X=x+.214*d,Z=z+.13*d;
   post(X,.29,Z,.38,.58,.38,yellow);
   for(const h of [.05,.31,.56])post(X,h,Z,.404,.037,.404,'#a06314');
   post(X+.084,.592,Z,.08,.026,.08,ink)
  }
  function silo(x,z,r,h){
   post(x,h*.5-.34,z,2*r,h+.65,2*r,purple);
   part('ball',x,h-.1,z,2*r,r*1.22,2*r,'#a557a8');
   post(x,h+r*.47,z,.59,.18,.59,ink);
   for(const H of [.13,h*.51,h-.075])post(x,H,z,2.05*r,.094,2.05*r,steel);
   for(let j=0;j<20;j++){
    const v=n=>[x+r*1.13*Math.sin(n*Math.PI/10),.62,z+r*1.13*Math.cos(n*Math.PI/10)];
    beam(...v(j),...v(j+1),.048,yellow);
    const [X,H,Z]=v(j);post(X,.41,Z,.042,.46,.042,yellow);
    if(j%4===0)beam(x+(X-x)*.89,.16,z+(Z-z)*.89,x+(X-x)*.89,h,z+(Z-z)*.89,.042,steel)
   }
   for(let n=0;n<6;n++){
    const a=.1*n-.45,l=.11+rand()*.63;
    post(x+r*Math.sin(a),h-l/2,z+r*Math.cos(a),.075,l,.075,'#acd01c')
   }
  }
  silo(2.7,-5.75,1.02,2.47);silo(5.1,-5.77,1.13,2.96);
  silo(8.15,-5.91,1.39,3.54);silo(-6.48,-7.77,1.08,1.98);
  silo(9.86,5.88,1.14,1.46);silo(-8.99,7.44,.95,1.21);
  for(const z of [-7.2,7.52])for(let n=0;n<3;n++)pipe([[-10,.01+n*.47,z],[-4,.01+n*.47,z],[-3,-.56,z],[8,-.56,z],[10,.42,z]],.34);
  for(const x of [-9.6,9.52])for(let n=0;n<3;n++)pipe([[x+n*.37,.42,-7],[x+n*.37,.42,6.65]],.31);
  pipe([[-2,1.66,-8.37],[-2,2.14,-8.37],[-6.52,2.14,-8.37]],.88,purple);
  for(const [x,z] of [[-2,-5.77],[-6,0]]){
   const d=x===-6?1:0;
   const a=[x-2.27*d,1.66,z-2.6*(1-d)],b=[x-.31*d,1.66,z-.31*(1-d)];
   pipe([a,b],1.04,purple);
   beam(...b,x,1.66,z,1.2,edge);beam(x,1.66,z,x+d*.04,1.66,z+(1-d)*.04,1,ink);
   beam(x,1.5,z,x+.25*d,1.41,z+.25*(1-d),.69,acid);
   shine(x,1.12,z,1.52,0xc0ff00)
  }
  // Mutantentank mit Glaswand, Kontrollraum und Zulauf.
  if(!hq){
   const X=7.3,Z=-.68;
   post(X,.14,Z,3.8,1.49,3.8,steel);
   post(X,.89,Z,3.03,.095,3.03,acid);
   for(const h of [.81,3.36,3.86])post(X,h,Z,3.38,.19,3.38,ink);
   post(X,3.61,Z,3,.43,3,'!#deff30');
   post(X,3.98,Z,2.49,.18,2.49,edge);
   post(X,4.4,Z,.81,.92,.81,acid);post(X,4.82,Z,1.16,.27,1.16,steel);
   pipe([[X,4.84,Z],[X,4.84,-5.76],[8.15,4.84,-5.76],[8.15,4.1,-5.76]],.54);
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,u=Math.sin(a),v=Math.cos(a);
    box(X+1.53*u,3.64,Z+1.53*v,.085,.57,.16,steel,a);
    if(i%4===2)post(X+u*1.5,2.09,Z+v*1.5,.15,2.53,.15,ink);
    if(v<-.18)box(X+u*1.4,2.07,Z+v*1.4,.59,2.41,.054,'!#94be0b',a)
   }
   for(const d of [-1,1]){
    const x=X+d*1.87;
    pipe([[X+d*1.39,3.56,Z],[x,3.56,Z],[x,1.15,Z],[x+d*.44,1.15,Z],[x+d*.44,-.67,Z]],.29);
    post(x,1.82,Z,.44,1.38,.44,acid);
    for(const y of [1.13,2.51])post(x,y,Z,.54,.17,.54,steel);
    box(6.6+d*1.06,.62,1.32,.52,1.21,.08,purple);
    box(6.6+d*1.06,1.21,1.32,.65,.061,.14,yellow)
   }
   box(5.62,.39,0,.98,.85,1.09,ink);
   box(5.55,.88,0,.98,.14,1.17,edge);
   box(5.35,.61,.58,.31,.59,.056,acid);
   box(5.12,.4,0,.06,.74,.72,acid);
   shine(5.06,.4,.22,1.25,0xc3ff03);
   box(6.6,.47,1.1,1.47,1.1,1,ink);box(6.6,.46,1.63,.93,.91,.08,acid);
   for(let n=0;n<5;n++)box(6.6,.047*n,2.15-n*.11,1,.068,.14,steel);
   shine(6.6,.5,1.68,1.7,0xbaff12);
  }
  pipe([[-8.23,1.66,0],[-8.23,.42,0],[-9.55,.42,0]],.78);
  for(const [x,z,h] of [[2.7,-5.75,2.47],[5.1,-5.77,2.96],[8.15,-5.91,3.54],[-6.48,-7.77,1.98]]){
   for(const d of [-1,1])post(x-.64+.19*d,h*.55,z+.96,.05,h*1.15,.05,yellow);
   for(let j=0;j<h*4;j++)box(x-.64,j*.25+.1,z+.96,.41,.057,.055,yellow);
   pipe([[x,h+.47,z],[x,h+.93,z],[x-1.42,h+.93,z],[x-1.42,.19,z]],.205)
  }
  for(const x of [-9.29,9.64]){
   pipe([[x,-.69,3],[x,1.07,3],[x,1.07,-1],[x,2.24,-1],[x,2.24,-6]],.38);
   valve(x,1.11,3.19,.28)
  }
  for(let n=0;n<9;n++){
   shine(0,0,0,1,0xb9cc32);const puff=lights.children.at(-1);
   puff.material.opacity=.51;fumes.push(puff)
  }
 }
 function chemicalMotion(){
  waste.material.uniforms.time.value=clock;
  for(let n=0;n<fumes.length;n++){
   const t=clock*.46+n*3.93;
   fumes[n].position.set(-5.4+Math.sin(t)*1.25+.1*(n-4)**2,.09+Math.sin(t)*.18,(n-4)*1.51);
   fumes[n].scale.set(3.43+Math.cos(t),1.53,1)
  }
  for(const [x,z] of [[-2,-5.77],[-6,0]]){
   const d=x===-6?1:0;
   for(let j=0;j<8;j++){
    const t=j/8,u=(j+1)/8;
    const point=a=>[x+d*(.16+.5*a),1.43-2.25*a*a,z+(1-d)*(.16+.5*a)];
    beam(...point(t),...point(u),.57+.065*Math.sin(clock*8-j),'!#c4f81a')
   }
   for(let j=0;j<18;j++){
    const t=(clock*1.7+j*.39)%1;
    orb(x+.66*d+.63*t*Math.cos(j),-.72+1.3*t*(1-t),z+.66*(1-d)+.59*t*Math.sin(j),.105,'!#fbff94')
   }
  }
  if(!hq){
   // Schwebender Mutant im Tank.
   const x=7.3,h=1.69+.09*Math.sin(clock*1.8),z=.055,skin='#7da33c';
   part('ball',x,h,z,1.48,1.46,1.24,skin);
   orb(x-.15,h+.74,z+.21,.96,'#b3d552');
   for(const d of [-1,1])orb(x-.15+d*.42,h+.79,z+.33,.26,skin);
   for(const d of [-1,1]){
    orb(x+d*.61,h+.37,z,.71,skin);
    beam(x+d*.67,h+.34,z,x+d*.81,h-.15,z+.35,.5,skin);
    beam(x+d*.81,h-.15,z+.35,x+d*.29,h+.11,z+.72,.4,'#b4ce41');
    orb(x+d*.29,h+.11,z+.72,.44,'#c7dd56');
    orb(x+d*.38,h-.32,z+.51,.57,skin);
    orb(x-.15+d*.18,h+.79,z+.62,.24,'#243317');
    orb(x-.15+d*.18,h+.8,z+.728,.12,'!#faff48')
   }
   box(x-.15,h+.53,z+.61,.36,.076,.075,'#354118');
   for(let j=0;j<17;j++){
    const t=(j*.32+clock*.27)%1,a=j*2.39;
    orb(x+1.21*Math.sin(a),1+t*2.25,-.68+1.21*Math.cos(a),.05+.075*t,'!#edff81')
   }
  }
 }
 const locomotiveSmoke=[],yardMist=[];
 const duskCanvas=document.createElement('canvas');
 duskCanvas.width=1024;duskCanvas.height=640;
 const dusk=new T.CanvasTexture(duskCanvas);dusk.encoding=T.sRGBEncoding;
 function railway(){
  const p=duskCanvas.getContext('2d'),fade=p.createLinearGradient(0,0,0,640);
  fade.addColorStop(0,'#444058');fade.addColorStop(.4,'#75738b');fade.addColorStop(1,'#17192a');
  p.fillStyle=fade;p.fillRect(0,0,1024,640);
  for(let n=0;n<260;n++){
   const x=rand()*1024,y=rand()*640,r=rand()*110+16;
   const cloud=p.createRadialGradient(x,y,0,x,y,r);
   cloud.addColorStop(0,n%3?'#a6abca36':'#15172b5c');cloud.addColorStop(1,'#40445b00');
   p.fillStyle=cloud;p.fillRect(x-r,y-r,2*r,2*r)
  }
  dusk.needsUpdate=true;
  for(let i=0;i<18;i++){
   shine(0,.35,0,1,0x9395b1);
   const fog=lights.children.at(-1);fog.material.opacity=.35;fog.material.blending=T.NormalBlending;yardMist.push(fog)
  }
  const ink='#1c1c2a',iron='#384153',teal='#30505b',gold='#c4904c',wood='#754634',red='#873339',lamp='!#ffbe60';
  box(0,-.52,0,21,.95,17.4,ink);
  for(const d of [-1,1]){
   for(let j=0;j<21;j++){
    const x=j-10,z=d*8.46;
    post(x,.38,z,.079,.81,.079,ink);peak(x,.86,z,.18,.28,.18,ink);
    for(let i=1;i<5;i++)post(x+i*.2,.36,z,.034,.74,.034,ink);
    if(j%5===1)lantern(x,z,1.27)
   }
   for(const h of [.12,.66])box(0,h,d*8.46,20.87,.063,.078,ink)
  }box(0,-.16,0,20.86,.24,17.28,'#484550');
  function track(x,z,w){
   box(x,-.025,z,w,.16,1.32,'#393742');
   for(let j=.1;j<w;j+=.28)box(x-w/2+j,.085,z,.16,.08,.99,wood);
   for(const k of [-1,1])box(x,.15,z+k*.32,w,.084,.08,'#a99787')
  }
  function wagon(x,z,coal){
   box(x,.49,z,2.88,.21,1.19,ink);
   for(const d of [-1,1]){
    for(const k of [-1,1]){
     beam(x+k*.97,.32,z+d*.44,x+k*.97,.32,z+d*.64,.42,ink);
     orb(x+k*.97,.32,z+d*.65,.16,slate)
    }
    box(x,.61,z+.61*d,2.85,.14,.08,iron)
   }
   const h=coal?.57:1.04;
   box(x,.57+h/2,z,2.76,h,1.08,'#64303a');
   for(let j=-5;j<=5;j++)box(x+j*.251,.57+h/2,z,.046,h,1.13,wood);
   for(const d of [-1,1]){
    box(x+d*1.35,.57+h/2,z,.08,h,1.17,ink);
    box(x,.57+h,z,2.83,.07,1.21,iron);
    beam(x+d*1.31,.61,z+.575,x+d*.53,.54+h,z+.575,.06,iron)
   }
   if(coal){
    for(let n=0;n<40;n++)part('stone',x+rand()*2.38-1.19,1.18+rand()*.16,z+rand()*.86-.43,.39,.33,.41,ink,rand()*3)
   }else{
    for(let j=-2;j<=2;j++)box(x,1.76-j*j*.034,z+j*.245,2.88,.105,.27,'#644754');
    for(let j=-1;j<=1;j++)box(x+j*1.3,1.75,z,.072,.126,1.17,iron)
   }
  }
  track(-5.46,-7.2,9.78);track(-4.75,7.65,11.38);
  wagon(-8.14,-7.2);wagon(-3.48,-7.2);wagon(-6.8,7.65);wagon(-3.32,7.65,true);
  for(const [x,z] of freight){
   box(x,.34,z,.87,.68,.78,wood);
   for(const d of [-1,1]){
    box(x+d*.34,.35,z,.085,.73,.85,'#ae805e');box(x,.33,z+d*.37,.91,.68,.04,wood)
   }
   beam(x-.37,.07,z+.414,x+.37,.62,z+.414,.079,'#bc8964')
  }
  // Bahnsteig, Rundbogendach und Bahnhofsuhr.
  box(4.72,.17,-5.97,10.43,.45,4.76,'#73616a');
  box(4.72,.42,-3.69,10.42,.09,.19,'#cfb596');
  function concourse(x,w){
   box(x,1.36,-6.69,w,1.92,1.8,iron);
   for(let j=0;j<w-.2;j+=.51){
    box(x-w/2+.26+j,1.32,-5.76,.42,1.49,.051,lamp);
    box(x-w/2+.26+j,1.53,-5.7,.45,.07,.058,ink)
   }
   for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=a+Math.PI/14;
    const v=(u,k)=>[x+k,2.44+1.23*Math.sin(u),-6+1.97*Math.cos(u)];
    for(const k of [-w/2,-w/4,0,w/4,w/2])beam(...v(a,k),...v(b,k),.112,ink);
    if(i%3===0)beam(...v(a,-w/2),...v(a,w/2),.098,iron);
    const mid=(a+b)/2;
    box(x,2.44+1.23*Math.sin(mid),-6+1.97*Math.cos(mid),Math.hypot(1.97*Math.sin(mid),1.23*Math.cos(mid))*.23,.065,w,'#667487',Math.PI/2,Math.atan2(1.23*Math.cos(mid),1.97*Math.sin(mid)))
   }
   for(const k of [-1,0,1]){
    const X=x+k*w*.486;
    post(X,1.42,-4.05,.14,2.1,.14,ink);
    for(const d of [-1,1])beam(X,1.95,-4.05,X+d*.45,2.43,-4.05,.077,ink);
    lantern(X+.15,-4.07,1.81)
   }
   box(x,2.41,-4.05,w,.14,.15,ink)
  }
  concourse(2.06,5);concourse(8.17,3.54);
  box(5.5,2.24,-4.66,1.67,3.92,1.62,'#59454c');
  for(const h of [.61,2.43,4.16])box(5.5,h,-4.66,1.91,.145,1.82,iron);
  for(const d of [-1,1])box(5.5+d*.72,2.22,-3.81,.11,3.68,.17,'#aa8e75');
  box(5.5,1.39,-3.81,.79,1.42,.07,lamp);
  box(5.5,1.39,-3.74,.06,1.5,.07,ink);
  for(let i=0;i<3;i++)box(5.5,1+i*.36,-3.73,.79,.05,.05,ink);
  part('pyramid',5.5,4.77,-4.66,1.91,1.17,1.91,teal);orb(5.5,5.43,-4.66,.22,gold);
  beam(5.5,3.31,-3.85,5.5,3.31,-3.7,1.32,gold);
  beam(5.5,3.31,-3.7,5.5,3.31,-3.65,1.19,'!#ffe4a3');
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6;
   box(5.5+.49*Math.sin(a),3.31+.49*Math.cos(a),-3.61,.043,.115,.04,ink,0,-a)
  }
  for(const d of [-1,1])beam(5.5,3.31,-3.57,5.5+d*.29,3.54+(d+1)*.056,-3.57,.055,ink);
  for(const x of [1,3.4,6.65,8.85]){
   box(x,.71,-4.95,1.24,.09,.39,wood);box(x,.97,-5.13,1.24,.42,.09,wood);
   for(const d of [-1,1])box(x+d*.45,.55,-4.96,.07,.31,.32,ink)
  }
  for(const [x,z] of railSignals){
   const Z=z+.2;
   post(x,.64,Z,.086,1.34,.086,iron);box(x,.13,Z,.26,.25,.25,ink);
   beam(x,1.25,Z,x+.66,1.46,Z,.12,red);
   for(const n of [1,3])box(x+.13*n,1.25+.041*n,Z,.12,.135,.12,bone,0,.31);
   orb(x+.67,1.46,Z,.19,'!#ff3028');shine(x+.67,1.46,Z,.62,0xff2200)
  }
  // Radiale Bohlen und genieteter Außenring der Drehscheibe.
  const X=6.5,Z=2.45;
  post(X,.05,Z,6.03,.22,6.03,ink);
  for(let j=0;j<60;j++){
   const a=j*Math.PI/30,u=Math.sin(a),v=Math.cos(a);
   box(X+u*1.88,.18,Z+v*1.88,.236,.13,1.93,j%2?'#845a46':'#724332',a);
   box(X+u*2.88,.26,Z+v*2.88,.306,.17,.26,iron,a);
   orb(X+u*2.88,.36,Z+v*2.88,.067,gold)
  }
  for(const j of [2,10,19,26,38,53])lantern(X+3.04*Math.sin(j*Math.PI/30),Z+3.04*Math.cos(j*Math.PI/30),1.27);
  const a=-.455,s=Math.sin(a),q=Math.cos(a);
  function P(x,y,z){return [X+q*x+s*z,y,Z-s*x+q*z]}
  function B(x,y,z,w,h,l,col,t=0){box(...P(x,y,z),w,h,l,col,a,t)}
  function rod(x,y,z,u,v,w,r,col){beam(...P(x,y,z),...P(u,v,w),r,col)}
  function ball(x,y,z,r,col){orb(...P(x,y,z),r,col)}
  if(!hq){
   B(0,.35,0,1.82,.22,5.59,ink);
  }
  for(const d of [-1,1]){
   B(d*1.21,.56,1.79,.4,.78,.42,slate);
   ball(d*1.21,1.23,1.79,.28,bone);
   B(d*1.21,.99,1.79,.22,.33,.2,slate);
   for(const k of [-1,1])B(d*1.21+k*.18,1.15,1.76,.14,.53,.12,slate,k*.45)
  }
  for(let j=0;j<11;j++)B(0,.13,3+j*.31,1,.15,.15,wood);
  for(const d of [-1,1]){
   B(d*.34,.24,4.58,.075,.08,3.53,slate);
   if(!hq){
    B(d*.76,.94,0,.11,.14,4.67,gold);
    for(let j=-1;j<=2;j++){
     const z=j*.91-.21;
     rod(d*.57,.76,z,d*.84,.76,z,.81,ink);
     rod(d*.85,.76,z,d*.91,.76,z,.63,gold);
     rod(d*.92,.76,z,d*.94,.76,z,.48,teal)
    }
    rod(d*.96,.67,-1.23,d*.96,.67,1.73,.09,gold);
   }
  }
  if(!hq){
   B(0,1.08,0,1.96,.25,4.52,iron);
   rod(0,1.91,-1.35,0,1.91,1.68,1.59,teal);
   for(let i=0;i<6;i++)rod(0,1.91,-1.24+i*.57,0,1.91,-1.14+i*.57,1.69,i%2?gold:ink);
   B(0,2.11,-1.58,1.88,2.04,1.46,iron);
   for(const d of [-1,1]){
    B(d*.96,2.47,-1.58,.055,.82,.96,green);B(d,2.47,-1.58,.09,.9,.085,ink);
    B(d*.51,2.73,-.84,.58,.74,.05,green);
    B(d*.57,3.39,-1.58,1.41,.13,1.89,teal,-d*.54);
    B(d*.96,1.44,-1.91,.065,1.22,.46,red);
    for(const z of [-2.4,-.78])rod(d*1.04,2.78,z,d*1.04,3.63,z,.06,gold)
   }
   rod(0,2.37,1.01,0,3.51,1.01,.42,ink);
   for(const y of [2.78,3.34,3.55])rod(0,y,1.01,0,y+.11,1.01,.59,gold);
   // Totenkopf mit leuchtenden Augen, Zähnen und Schienenräumer.
   part('ball',...P(0,2.08,1.89),1.85,1.56,1.09,bone,a);
   B(0,1.41,2.08,1.39,.95,.53,ink);B(0,1.29,2.38,1.11,.58,.08,green);
   for(const d of [-1,1]){
    ball(d*.39,2.12,2.34,.61,ink);ball(d*.39,2.11,2.51,.39,green);
    shine(...P(d*.39,2.11,2.7),1.04,0x93ff12);
    B(d*.39,2.43,2.48,.76,.16,.13,bone,d*.3);
    ball(d*.75,1.42,2.04,.22,amber);
    B(d*.71,1.49,2.19,.17,.86,.23,bone)
   }
   ball(0,1.89,2.47,.24,ink);
   for(let j=-3;j<=3;j++){
    B(j*.158,1.66,2.44,.125,.23+(j%2===0?.12:0),.16,bone);
    rod(j*.226,1,2.36,j*.32,.41,2.81,.099,slate)
   }
   for(const d of [-1,1]){
    for(let n=0;n<3;n++)B(d*.92,1.84-n*.24,-1.44,.05,.085,.39,gold);
    rod(d*.95,1.31,-.7,d*.95,1.31,1.56,.061,gold);
    ball(d*.76,1.47,2.19,.17,amber)
   }
   B(0,.4,2.82,2.17,.12,.1,gold);shine(...P(0,1.21,2.53),1.47,0x91ff12);
  }
  for(let j=0;j<32;j++){
   shine(0,0,0,1,0xb7bdca);
   const sprite=lights.children.at(-1);sprite.material.blending=T.NormalBlending;sprite.material.opacity=.39;locomotiveSmoke.push(sprite)
  }
 }
 function railMotion(){
  for(const [i,fog] of yardMist.entries()){
   const t=clock*.18+i;
   fog.position.set((i%9-4)*2.48+Math.sin(t),.67+.29*Math.sin(t*.6),i<9?-7.4:7.46);
   fog.scale.set(6,2.1+.5*Math.cos(t),1)
  }
  for(const [j,puff] of locomotiveSmoke.entries()){
   const t=(clock*.245+j/32)%1;
   puff.position.set(6.05+t*3.48+Math.sin(j*19)*t*.65,3.66+3.71*t,3.35-.84*t+Math.cos(j*11)*t*.41);
   puff.scale.setScalar((.66+t*2.48)*(1-t**6))
  }
 }
 const watchPosts=[[-9.2,-4.65],[9.2,-4.65],[-1.42,9.12]];
 const searchlights=watchPosts.map(()=>{
  const cone=new T.Mesh(new T.ConeGeometry(1,1,24,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:`varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float v;void main(){gl_FragColor=vec4(1.,.79,.42,.18*v+.025);}`
  }));
  const pool=new T.Mesh(new T.PlaneGeometry(3.2,3.2),new T.MeshBasicMaterial({map:halo,color:0xffc15a,transparent:true,opacity:.73,depthWrite:false,blending:T.AdditiveBlending}));
  pool.rotation.x=-Math.PI/2;scene.add(pool,cone);return {cone,pool}
 });
 function barracks(){
  const ink='#212131',steel='#505363',sand='#b58a54',olive='#686536',wood='#654933',cement='#85796e',rim='#b2a08a',lamp='!#fff2b0';
  box(0,-.69,0,26,1.22,21,'#19212b');
  box(0,-.23,0,20.7,.39,17.96,'#3f412c');
  function pine(x,z,h){
   post(x,h*.24,z,.19,h*.53,.19,wood);
   for(let j=0;j<3;j++)peak(x,h*(.42+j*.23),z,h*(.59-j*.112),h*.63,h*(.59-j*.112),['#142831','#20393b','#2d4640'][j])
  }
  for(let i=0;i<88;i++){
   const x=rand()*28-14,z=rand()*24-12;
   if(Math.abs(x)>10.68||z< -8.6||z>10.2)pine(x,z,1.76+rand()*2.2)
  }
  for(const d of [-1,1]){
   for(let j=0;j<12;j++)pine(d*(1.9+j*.96),-8.6-rand(),1.72+rand()*2.21);
   for(let j=0;j<8;j++)pine(d*(3.25+j*1.1),9.74+rand(),1.1+rand()*1.41)
  }
  function wall(x,z,X,Z){
   const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),a=Math.atan2(-dz,dx);
   for(const h of [.14,.44])box((x+X)/2,h,(z+Z)/2,len,.28,.26,wood,a);
   for(let i=0;i<=Math.ceil(len);i++){
    const t=i/Math.ceil(len);box(x+t*dx,.36,z+t*dz,.17,.84,.39,ink,a)
   }
   for(let t=0;t<len;t+=.27)part('coil',x+t*dx/len,.79,z+t*dz/len,.44,.44,.44,steel,a+1.12)
  }
  for(const d of [-1,1]){
   wall(d*.96,-7.41,d*8.46,-7.41);wall(d*8.46,-7.41,d*9.88,-5.7);
   wall(d*9.88,-5.7,d*9.88,5.2);wall(d*9.88,5.2,d*8.73,5.59);
   wall(d*6.79,7.63,d*3.92,8.48);wall(d*3.92,8.48,0,8.48)
  }
  function bags(x,z,a,n){
   for(let j=0;j<2;j++)for(let i=0;i<n-j;i++){
    const u=(i-(n-j-1)/2)*.49;
    part('ball',x+u*Math.cos(a),.13+j*.2,z-u*Math.sin(a),.59,.28,.34,(i+j)%2?sand:'#967448',a)
   }
  }
  for(const [x,z] of watchPosts){
   for(const d of [-1,1])for(const k of [-1,1]){
    beam(x+d*.65,0,z+k*.65,x+d*.42,2.4,z+k*.42,.116,wood);
    for(let i=0;i<2;i++){
     const w=.63-i*.1;
     beam(x+d*w,.1+i*1.1,z+k*w,x-d*(w-.11),1.2+i*1.1,z+k*(w-.11),.086,wood);
     beam(x+d*w,.1+i*1.1,z+k*w,x+d*(w-.11),1.2+i*1.1,z-k*(w-.11),.086,wood)
    }
   }
   box(x,2.38,z,1.48,.13,1.46,ink);box(x,2.76,z,1.08,.77,1.03,wood);
   for(const d of [-1,0,1]){
    box(x+d*.31,2.85,z+.527,.25,.32,.034,amber);
    for(const k of [-1,1])box(x+k*.55,2.85,z+d*.31,.034,.32,.25,amber)
   }
   for(const d of [-1,1])box(x+d*.33,3.31,z,.78,.105,1.29,steel,0,-d*.41);
   for(const h of [2.52,2.79])box(x,h,z+.7,1.43,.05,.05,wood);
   for(const d of [-1,0,1])post(x+d*.65,2.61,z+.7,.062,.5,.062,wood)
  }
  function crate(x,z){
   box(x,.26,z,.59,.51,.51,'#4e5238');
   for(const d of [-1,1])box(x+d*.217,.26,z,.066,.54,.56,sand)
  }
  function tent(x,z,w,l){
   box(x,.38,z,w,.73,l,olive);
   for(const k of [-1,1]){
    box(x+k*w*.25,.99,z,w*.67,.073,l+.18,'#807441',0,-k*.63);
    for(const d of [-1,1])beam(x+k*w*.51,.6,z+d*l*.49,x+k*w*.65,.015,z+d*l*.6,.024,sand);
    beam(x,1.35,z+l*.505,x+k*w*.53,.64,z+l*.505,.059,wood);
    box(x+k*w*.37,.52,z+l*.51,w*.21,1,.045,'#94864a',0,k*.22)
   }
   box(x,.47,z+l*.504,w*.53,.92,.032,ink);
   box(x,.42,z+l*.51,w*.29,.83,.03,'!#c78633');
   lantern(x-.45,z+l*.5+.15,.66)
  }
  tent(-7.71,.32,1.85,1.91);tent(7.7,.41,1.84,1.88);
  tent(-4.5,-6.27,1.82,1.21);tent(3.6,6.4,1.92,1.26);
  for(const [x,z] of [[-8.86,1.73],[8.94,1.25],[-6,-6.46],[-5.37,6.5],[5,7.25],[-2.42,-.8],[2.46,.11]])crate(x,z);
  for(const k of [-1,1]){
   const x=k*4.86+.68,z=-k*6.25;
   for(const d of [-1,1]){
    box(x,.33,z+d*.56,2.28,.6,.36,ink);
    for(let j=-2;j<=2;j++){
     beam(x+j*.42,.32,z+d*.69,x+j*.42,.32,z+d*.78,.35,olive);
     orb(x+j*.42,.32,z+d*.79,.105,ink)
    }
   }
   box(x,.68,z,2.18,.34,1.34,olive);post(x,1,z,1.18,.41,1.12,'#858049');
   post(x+.19,1.25,z,.49,.079,.52,ink);
   beam(x,1,z,x-k*1.94,1.19,z+.34,.122,olive);beam(x-k*1.78,1.17,z+.31,x-k*2.03,1.2,z+.36,.18,ink)
  }
  // Schranken neben den drei Zufahrten.
  for(const [x,z,a] of [[0,-5.93,0],[-6.78,4.78,-.76],[6.78,4.78,.76]]){
   for(const d of [-1,1]){
    const X=x+d*.97*Math.cos(a),Z=z-d*.97*Math.sin(a);
    box(X,.35,Z,.61,.74,.58,cement,a);
    box(X,.77,Z,.49,.15,.46,rim,a);
    lantern(X,Z,1.13);
    bags(X+d*.32*Math.cos(a),Z-d*.32*Math.sin(a),a,2)
   }
   for(let i=-5;i<=5;i++)box(x+i*.137*Math.cos(a),.49,z-i*.137*Math.sin(a),.138,.105,.093,i%2?'#cc3533':bone,a)
  }
  for(const d of [-1,1]){
   bags(d*1.89,1.72,d*.31,3);bags(d*6.99,-2.16,d*1.29,4);
   for(const [x,z] of [[8.9,3.22],[7.49,-5.9],[2.57,7.55]]){
    for(const k of [-1,1])box(x*d,.48,z,.155,1.35,.17,ink,0,k*.78);
    beam(x*d,.09,z-.63,x*d,.85,z+.6,.16,steel)
   }
  }
  for(const d of [-1,1]){
   for(let j=0;j<10;j++){
    const a=j*.152+.05,x=d*6.63*Math.sin(a),z=-.35-5.22*Math.cos(a);
    const X=d*6.63*Math.sin(a+.152),Z=-.35-5.22*Math.cos(a+.152);
    if(j<2||j===3||j===4||j===8)continue;
    for(let n=0;n<3;n++){
     const t=n/3;
     part('ball',x+t*(X-x),.14,z+t*(Z-z),.52,.27,.32,sand,-d*a)
    }
   }
   if(!hq){
    for(let j=0;j<4;j++)box(d*(1.26+j*.24),1.96,.29,.12,.11,.73,ink,0,-.17*d);
   }
   for(const [x,z] of [[8.79,-2],[6.79,6.56],[2.28,-6.8]]){
    for(let n=0;n<3;n++)part('stone',d*x+rand()*.63,.14,z+rand()*.59,.58,.47,.47,steel,rand()*3)
   }
  }
  // Abgeschrägte Betonpanzerung, Sehschlitze und gepanzerte Doppeltür.
  if(!hq){
   const bunkerZ=-.32;
   part('fort',0,.91,bunkerZ,5.38,1.9,4.37,'#5d5c58');
   part('fort',0,1.91,bunkerZ,4.56,.23,3.59,cement);
   post(0,2.11,-.61,2.02,.29,2.02,ink);
   post(0,2.51,-.61,1.67,.67,1.67,'!#92df24');
   for(let j=0;j<14;j++){
    const a=j*Math.PI/7;
    box(.836*Math.sin(a),2.52,-.61+.836*Math.cos(a),.087,.66,.095,steel,a)
   }
   post(0,2.91,-.61,1.91,.24,1.91,steel);
   post(0,3.07,-.61,1.51,.112,1.51,'#3b3e40');
   post(0,3.16,-.61,.64,.084,.64,cement);
   shine(0,2.47,.21,2.3,0x71ed19);
   for(const d of [-1,1]){
    const a=d*.78;
    for(let j=-1;j<=1;j++){
     const X=1.77*d+j*.257,Z=1.03-d*j*.257;
     box(X,.96,Z,.37,.67,.23,ink,a);
     box(X+d*.093,.96,Z+.094,.251,.43,.037,green,a)
    }
    for(let j=0;j<3;j++){
     box(d*.97,.31+j*.53,1.91,.32,.022,.03,ink);
     box(d*(1.12+.32*j),1.98,1.12-j*.21,.27,.092,.17,rim,d*.58)
    }
    box(d*.96,.88,1.67,.32,1.81,.46,cement);
    box(d*.96,.85,1.92,.1,.76,.04,green);
    box(d*.389,.81,1.82,.744,1.57,.14,'#413e34');
    for(let j=0;j<4;j++)orb(d*.62,.26+j*.396,1.918,.079,rim);
    beam(d*.99,1.69,1.72,d*.69,2.03,1.72,.34,cement);
    box(d*1.28,2.14,-.24,.62,.34,.58,olive);
    for(let n=0;n<3;n++)box(d*1.28,2.11+n*.071,.058,.42,.03,.044,ink)
   }
   box(0,1.97,1.67,1.56,.31,.44,cement);
   part('ball',0,1.09,1.97,1,.93,.34,bone);
   for(const d of [-1,1])box(d*.209,1.11,2.131,.29,.198,.064,ink,0,d*.31);
   orb(0,.91,2.137,.13,ink);
   for(let n=-2;n<=2;n++)box(n*.112,.721,2.063,.09,.26,.119,bone);
   box(0,.039,2.28,1.59,.076,.49,ink);
   for(let j=-3;j<=3;j++)box(j*.207,.09,2.28,.107,.04,.5,'#f6b931',.36);
   for(let n=0;n<8;n++){
    const a=n*Math.PI/4;orb(.74*Math.sin(a),3.14,-.61+.74*Math.cos(a),.089,ink)
   }
   for(const d of [-1,1])beam(1.34+d*.18,2,-.91,1.34,3.84,-.91,.055,ink);
   post(1.34,3.6,-.91,.047,1.78,.047,steel);orb(1.34,4.51,-.91,.096,'!#ff5340');
   for(let j=0;j<4;j++)box(1.34,2.67+j*.35,-.91,.43-j*.054,.048,.048,steel);
   post(-1.35,2.34,-.88,.085,.69,.085,ink);
   part('ball',-1.35,2.77,-.88,.27,1.02,1.02,steel,.47,-.51);
   beam(-1.35,2.77,-.88,-1.88,3.13,-.58,.045,ink)
  }
 }
 function patrol(){
  watchPosts.forEach(([x,z],i)=>{
   const a=Math.sin(clock*.53+i*2.45),X=i===2?3.7+a*2.64:x*.47,Z=i===2?6.48:-1.26+a*2.26;
   const target=new T.Vector3(X,.035,Z),source=new T.Vector3(x,2.88,z);
   const v=source.clone().sub(target),dir=v.clone().normalize();
   source.addScaledVector(dir,-.86);
   const {pool,cone}=searchlights[i];
   cone.position.lerpVectors(target,source,.5);cone.scale.set(1.16,source.distanceTo(target),1.16);
   cone.quaternion.setFromUnitVectors(up,dir);pool.position.copy(target);
   beam(x,2.88,z,source.x,source.y,source.z,.5,dark);
   const end=source.clone().addScaledVector(dir,-.062);
   beam(source.x,source.y,source.z,end.x,end.y,end.z,.42,'!#fff2af')
  })
 }
 const dust=[];
 function quarry(){
  const wood='#804127',iron='#352734',gold='#efa028',rock=['#633039','#893b2d','#ad5130','#d47338','#f5a751'];
  // Gestufte Felskanten und tiefer, durchgehender Talboden
  box(0,-4,0,6,.4,13,'#41202a');
  function cliff(x,z,h,w){
   for(let i=0;i<5;i++){
    const r=w*(1.15-.06*i+rand()*.1);
    part('fort',x,h-(4-i)*.37-.2,z,r,.46,r,rock[i],rand()*.6)
   }
  }
  for(const [x,z] of tiles){
   if(quarryGap(x,z))continue;
   box(x,-1.92,z,1,3.8,1,'#6c322b');
   if(Math.abs(x)<=3){
    for(let i=0;i<3;i++){
     const a=x-Math.sign(x)*.41,b=z+i*.34-.34;
     cliff(a,b,-.07,.59);cliff(a,b,-1.94,.83)
    }
   }
   if(quarryBlocked(x,z)&&!(x<=-6&&z>=4)){
    cliff(x,z,z===-6&&x>3?.45:rand()*.39,1.08)
   }
   if(!walls.has(key(x,z))){
    for(let i=0;i<4;i++)part('stone',x+rand()-.5,.015,z+rand()-.5,.14*rand(),.08,.12,rock[i],rand()*3);
    if(rand()<.18)for(let k=-2;k<=2;k++)peak(x+.3+k*.045,.1,z+.3,.075,.22+rand()*.2,.08,'#9b8a36',0,-k*.35)
   }
  }
  for(let i=-10;i<=10;i++)for(const d of [-1,1]){
   cliff(i,d*7.33,d<0?.45+rand()*1.25:rand()*.5,1.66);
   if(d<0)cliff(i,-8.5,1+rand()*1.7,2);
   if(Math.abs(i)<8&&!(d===1&&[-4,0,5].includes(i)))cliff(d*9.24,i,rand()*.9,1.52)
  }
  for(let i=0;i<26;i++){
   shine(rand()*2-1,-1.5,i*.5-6,3,0xffac66);
   const p=lights.children.at(-1);p.material.opacity=.14;dust.push(p)
  }
  for(const z of [-4,0,4]){
   for(const d of [-1,1]){
    const b=z+d*.44;
    box(0,-.15,b,3.7,.24,.14,wood);
    for(let i=-1;i<=1;i++){
     const x=i*1.43;
     post(x,-1.7,b,.16,4.1,.16,wood);
     post(x,.27,b,.18,.09,.18,iron);
     if(i<1){
      for(const s of [-1,1])beam(x,-1+s*.87,b,x+1.43,-1-s*.87,b,.13,wood);
      beam(x,.24,b,x+1.43,.24,b,.045,'#efbc7d')
     }else lantern(x,b,.49)
    }
   }
   for(let i=-8;i<=8;i++)box(i*.208,0,z,.195,.11,1.04+rand()*.1,['#ae5d31','#da904d','#e4a462'][Math.floor(rand()*3)],rand()*.06)
  }
  // Schädelportal mit leuchtenden Augen und Stollenschienen
  const cx=-6.43;
  if(!hq){
   for(let i=0;i<18;i++)cliff(-8+rand()*2.9,-2.75+rand()*1.7,.72+rand()*1.29,1.53);
   part('stone',cx,2,-1.05,3.42,3.45,2.77,'#dfad72');
   part('stone',cx,2.75,-.72,2.84,1.92,2.21,'#ffd895');
   part('ball',cx,.55,.13,1.97,1.98,.8,'#21152a');
   for(const d of [-1,1]){
    const x=cx+d*.69;
    part('stone',x,2.32,.19,1.21,1.19,.67,iron,0,d*.28);
    part('stone',x,2.32,.48,.84,.64,.19,green,0,d*.28);
    shine(x,2.35,.61,1.95,0x82ff13);
    part('stone',x,2.84,.39,1.39,.38,.48,bone,0,d*.32);
    part('stone',cx+d*1.09,1.38,.05,.79,1.14,.91,'#efbd82');
    box(cx+d*.95,.68,.49,.24,1.36,.26,wood);
    lantern(cx+d*1.16,.68,.94);
    for(let i=0;i<3;i++)box(cx+d*(.16+i*.32),1.44,.52,.28,.39+i*.05,.29,bone);
    post(cx+d*1.59,1.36,-.65,.085,2.72,.085,iron);
    box(cx+d*1.59,1.98,-.61,.54,1.13,.08,'#892699');
    box(cx+d*1.59,2,-.55,.28,.28,.08,amber,0,.78)
   }
   peak(cx,1.94,.54,.49,.55,.31,iron);
  }
  for(let i=0;i<6;i++)box(cx,.04,.5+i*.18,.95,.08,.105,wood);
  for(let d of [-1,1])box(cx+d*.31,.1,.96,.06,.09,1.17,iron);
  // Lorenbahn
  for(let i=0;i<17;i++)box(-8.45+i*.19,.04,5,.11,.08,.94,wood);
  for(let d of [-1,1])box(-7,.11,5+d*.3,3.3,.09,.08,iron);
  for(let x of [-8,-7,-6]){
   box(x,.49,5,.85,.53,.73,'#754243');
   box(x,.74,5,.93,.1,.8,iron);
   for(let i=0;i<6;i++)part('stone',x+rand()*.58-.29,.84,4.8+rand()*.4,.39,.42,.4,i%3?slate:gold);
   for(let d of [-1,1])beam(x+d*.29,.24,4.6,x+d*.29,.24,5.4,.31,iron)
  }
  // Kettenbagger und Förderanlage
  for(let i=-8;i<=-5;i++)cliff(i,-5,1.16,1.42);
  for(let z of [-5.46,-4.58])box(-7,1.48,z,2,.56,.45,iron);
  box(-7,1.89,-5,2,.48,1.34,gold);
  box(-7.35,2.45,-5,.86,.84,1.2,gold);
  box(-7.35,2.55,-5,.89,.53,1.23,'#284254');
  box(-7.35,2.91,-5,.99,.14,1.34,gold);
  for(let i=0;i<6;i++)box(-6.9+i*.13,1.91,-4.31,.06,.28,.03,iron);
  beam(-6.63,1.91,-5,-5.7,3.48,-5,.36,gold);
  beam(-5.7,3.48,-5,-4.66,1.38,-5,.29,gold);
  beam(-6.55,2.31,-4.8,-5.4,2.91,-4.8,.1,iron);
  box(-4.8,1.34,-5,.78,.62,.85,iron,0,-.42);
  for(let i=0;i<23;i++){
   const x=4+i*.2,h=.84+i*.065;
   box(x,h,-6,.19,.16,.82,iron,0,.31);
   if(i%4===0)box(x,h/2,-6,.12,h,.65,wood);
   if(i%3===0)part('stone',x,h+.19,-6,.41,.42,.39,slate)
  }
  for(let z of [-3,3]){
   for(let x of [5,6,7,8])cliff(x,z,.49+rand()*.36,1.05);
   post(7,.94,z,.36,1.86,.36,wood);
   beam(7,1.58,z,5.52,2.14,z,.18,gold);
   beam(7,.8,z,6.1,1.89,z,.13,wood);
   beam(5.55,2.12,z,5.55,1.28,z,.04,iron);
   box(5.55,1.18,z,.54,.46,.5,wood)
  }
 }
 function quarryMotion(){
  dust.forEach((p,i)=>{p.position.y=-1.52+.49*Math.sin(clock*.58+i);p.position.x=.86*Math.cos(clock*.37+i*7)})
 }
 const beacons=[];
 function radioStation(){
  const snow='#b7c8f7',blue='#465489',steel='#394566',red='#cb2342',ice='#9beafa';
  function ridge(x,z,w,h){
   part('stone',x,-.44,z,w,h,w,'#6474a6',rand());
   part('stone',x,h*.23-.26,z,w*.98,h*.49,w*.98,snow,rand())
  }
  function pine(x,z,h){
   post(x,h*.22,z,.13,h*.5,.13,steel);
   for(let j=0;j<3;j++){
    const y=h*(.34+.23*j),w=h*(.62-j*.113);
    peak(x,y,z,w,h*.48,w,'#254967');
    peak(x,y+h*.064,z,w*.88,h*.42,w*.88,snow)
   }
  }
  function beacon(x,y,z){
   post(x,y,z,.17,.19,.17,steel);beacons.push([x,y+.17,z]);
   shine(x,y+.17,z,.92,0xff2659)
  }
  function hut(x,z,w,l,h){
   box(x,h/2,z,w,h,l,blue);
   box(x,h,z,w+.14,.14,l+.12,steel);
   box(x,h+.1,z,w+.18,.13,l+.16,snow);
   for(let i=-1;i<=1;i++)box(x+i*w*.26,h*.57,z+l*.5,.19,.28,.05,amber)
  }
  // Verschneite Bergketten und Gletschersee
  box(0,-1.25,0,36,2,34,blue);
  for(let i=0;i<80;i++){
   const x=rand()*30-15,z=8+rand()*7;
   ridge(x,z,2+rand()*2,2+rand()*2.5);
   if(i%2===0&&Math.abs(x)>2.3)pine(x,z,2+rand()*2)
  }
  for(let j=0;j<52;j++){
   const x=j*.5-13;
   shine(x,3.8+Math.sin(j*.32)*.65,-9.6,3.2,j%16<9?0x16c7a6:0x9a42d9);
   lights.children.at(-1).material.opacity=.23
  }
  for(let i=0;i<42;i++){
   const x=i%21*1.65-16,z=i<21?-12:-9.2,h=1.35+rand()*2.7,w=3+rand()*3;
   peak(x,h*.35,z,w,h,w,'#414979',i);
   peak(x,h*.61,z,w*.5,h*.5,w*.5,snow,i)
  }
  box(9,.016,-6.3,9,.027,7.6,'#186199');
  for(let i=0;i<45;i++){
   let x=4.8+rand()*7,z=-9+rand()*5.6;
   for(let j=0;j<4;j++){
    const X=x+rand()*.41,Z=z+rand()*.4-.1;
    beam(x,.036,z,X,.036,Z,.025,'!#87eeff');x=X;z=Z
   }
  }
  for(const d of [-1,1]){
   for(let i=-12;i<=12;i++){
    if(d===1)ridge(i,7.43,2.1,Math.abs(i)<2?1.2:1.3+rand()*1.35);
    if(d===1&&i<5)ridge(i,-6.45,2,2+rand()*1.85);
    if(i>=-2||d<0)ridge(d*9.38,i,2,1.4+rand()*1.8);
    if(i>=-1||d<0)ridge(d*11.1,i,3.8,3+rand()*3)
   }
   for(let i=0;i<24;i++){
    const z=rand()*11-5;
    if(Math.abs(z-2)>1&&(d<0||z>=-2))pine(d*(9+rand()*1.3),z,1+rand()*1.95)
   }
   for(let x=4;x<=8;x++)pine(x*d,6.12,1+rand()*.81);
   for(let i=0;i<9;i++)pine(d*(2.45+rand()*2),-5.3-rand(),1+rand()*1.6)
  }
  for(let x=-8;x<5;x++)ridge(x,-5.56,1.65,1.38+rand());
  // Funkgruft mit Spitzbogen und vereistem Giebel
  if(!hq){
   hut(0,-4,4.52,2.4,1.24);
   box(0,1,-3.38,2.68,2,1.74,steel);
   part('pyramid',0,2.28,-3.38,3.27,1.05,2.4,blue);
   for(let d of [-1,1]){
    box(d*.77,2.3,-2.39,1.94,.18,.37,snow,0,-d*.52);
    box(d*1.67,.82,-2.71,.56,1.64,.52,blue);
    box(d*1.67,1.68,-2.71,.65,.15,.65,snow);
    beacon(d*1.67,1.81,-2.71);
    for(let j=0;j<7;j++)peak(d*(.14+j*.21),2.55-j*.12,-2.24,.105,.19+rand()*.38,.105,ice,0,Math.PI);
    box(d*.53,.66,-2.44,.15,1.33,.16,blue);
    beam(d*.54,1.28,-2.44,0,1.93,-2.44,.15,ice);
    for(let j=0;j<3;j++)box(d*(.09+j*.15),.62,-2.47,.12,1.22,.11,'!#36ddc8')
   }
   part('pyramid',0,1.52,-2.46,1,.75,.19,'!#55ffe1');
   shine(0,.68,-2.08,2.23,0x3effcd);
   orb(0,2.15,-2.37,.46,bone);
   for(let d of [-1,1])orb(.092*d,2.19,-2.16,.11,dark);
  }
  // Rot-weißer Gittermast
  function mast(x,h,z,k){
   for(let i=0;i<4;i++){
    const a=(.68-i*.135)*k,b=a-.135*k,y=h+i*.82*k,Y=y+.82*k,col=i%2?snow:red;
    for(const d of [-1,1])for(const e of [-1,1]){
     beam(x+a*d,y,z+a*e,x+b*d,Y,z+b*e,.1*k,col);
     beam(x+a*d,y,z+a*e,x-b*d,Y,z+b*e,.056*k,col);
     beam(x+a*d,y,z+a*e,x+b*d,Y,z-b*e,.056*k,col)
    }
    box(x,Y,z,2*b+.11*k,.076*k,2*b+.11*k,col)
   }
   beacon(x,h+3.38*k,z)
  }
  if(!hq){
   mast(0,2.24,-3.91,.91);
  }
  for(let d of [-1,1]){
   if(!hq){
    for(let j=0;j<4;j++)box(d*(1.17+j*.29),1.46-j*.13,-2.61,.3,.22,.52,snow);
    for(let j=0;j<5;j++)box(d*1.1,.12+j*.23,-2.46,.31,.2,.24,blue);
   }
   pine(d*7.9,-1,1.71);
   pine(d*6.79,-2.17,1.43);
   ridge(d*7.83,0,1.13,1.62)
  }
  for(const d of [-1,1]){
   const x=d*5.25,z=-3.63;
   hut(x,z,2.21,1.56,.84);
   post(x,1.32,z,.29,.88,.29,steel);
   const axis=new T.Vector3(-d*.55,.76,.35).normalize();
   const q=new T.Quaternion().setFromUnitVectors(up,axis);
   part('ball',x,1.84,z,2.13,.32,2.13,steel,0,0,q);
   part('post',x+axis.x*.14,1.84+axis.y*.14,z+axis.z*.14,2,.09,2,snow,0,0,q);
   for(let j=0;j<8;j++){
    const v=new T.Vector3(Math.cos(j*Math.PI/4),.18,Math.sin(j*Math.PI/4)).applyQuaternion(q);
    beam(x+v.x,1.84+v.y,z+v.z,x+axis.x*.73,1.84+axis.y*.73,z+axis.z*.73,.041,blue)
   }
   orb(x+axis.x*.75,1.84+axis.y*.75,z+axis.z*.75,.25,steel);
   beacon(x+d*.87,1.07,z+.51);
   for(let j=0;j<4;j++)ridge(d*(6.9+rand()),-3.54+rand(),1.72,1.67)
  }
  hut(-5.6,4.56,2.58,1.65,1);
  part('ball',-5.6,1.02,4.56,2.76,1.42,1.89,snow);
  hut(5.6,4.62,1.78,1.29,.87);mast(5.6,1,4.62,.39);
  for(let d of [-1,1])pine(d*7.61,4.19,1.64);
  // Pistenraupe
  for(let x of [3.58,4.42]){
   box(x,.19,3,.34,.39,1.13,dark);
   for(let j=0;j<5;j++)box(x,.2,2.54+j*.22,.38,.42,.07,steel);
   box(x,.56,3.36,.16,.13,.09,amber)
  }
  box(4,.46,3,1,.36,.91,red);
  box(4,.79,3,.83,.43,.7,'#244267');
  box(4,.77,3.35,.07,.45,.04,red);
  box(4,1,3,.95,.12,.8,red);
  box(4,.2,3.59,1.51,.39,.09,blue,-.11);
  orb(4,1.15,3,.19,amber)
 }
 function radioMotion(){
  for(const [x,y,z] of beacons)orb(x,y,z,.19,Math.sin(clock*4)>.22?'!#ff465b':'#aa1238');
  for(let i=0;i<235;i++){
   const x=(i*17.53+clock*.7)%23-11.5,z=i*13.39%17-8.5;
   orb(x,6-(clock*(.54+i%5*.08)+i*1.621)%6,z,.028+i%3*.013,'!#ffffff')
  }
 }
 const fires=[];
 function cityBorder(){
  const rust='#96462b',iron='#3d3037',tarmac='#514450',cement='#9c8175',gold='#ffac2d',purple='#792870';
  function fire(x,z,s){
   fires.push({x,z,s,phase:rand()*6});
   shine(x,s*.54,z,3.8*s,0xff540a)
  }
  function ruin(x,z,w,h){
   box(x,h*.48,z,w,h,1.52,'#372835');
   for(let j=0;j<3;j++){
    const a=x+(j-1)*w*.32;
    box(a,h*.53,z+.83,.12,h*(1+rand()*.32),.18,'#69423b');
    for(let i=0;i<h-.65;i+=.83){
     box(a+.22,i+.43,z+.78,.31,.52,.06,rand()<.31?'!#ff7124':'#171524')
    }
   }
   for(let i=1;i<h;i+=.83)box(x,i,z+.81,w+.13,.1,.18,iron)
  }
  function wreck(x,z){
   box(x,.31,z,1.55,.47,.77,rust);
   box(x,.65,z,.88,.34,.7,iron);
   box(x,.86,z,.94,.09,.78,'#ac4130',0,.1);
   for(let d of [-1,1])beam(x+d*.53,.23,z-.45,x+d*.53,.23,z+.45,.45,'#251d29');
   fire(x+.45,z,.84)
  }
  box(0,-.8,0,35,1.49,31,'#64382f');
  for(let i=-8;i<=8;i++){
   ruin(i*1.95,-11,1.92,2+rand()*5);
   fire(i*1.95,-9.6,1+rand()*1.7)
  }
  for(const d of [-1,1]){
   for(let j=-9;j<=10;j+=2){
    ruin(d*(11+rand()),j,1.82,j<0?2+rand()*3:.68+rand()*2);
    fire(d*(9.6+rand()),j,1+rand()*1.38)
   }
   for(let j=0;j<170;j++){
    const x=rand()*14,z=rand()*18-8;
    if(x<5&&z>6)continue;
    if(x<8.6&&z<6.7&&(x<3||z>-5.5))continue;
    part('stone',d*x,.07,z,.55+rand(),rand()*.89,.41+rand(),j%2?iron:cement,rand()*3)
   }
   // Abgerissene Hochstraße
   for(let j=0;j<5;j++){
    const x=d*(3.46+j*1.94),z=-6.93+j*.51,h=2.24-j*.28;
    box(x,h*.48,z,.57,h,1.08,cement);
    box(x,h,z,2.1,.39,1.66,tarmac,-d*.255,-d*.14);
    box(x,h+.22,z,1.06,.035,.092,bone,-d*.255,-d*.14);
    for(let k of [-1,1])box(x,h+.28,z+k*.78,2.08,.24,.14,cement,-d*.255,-d*.14)
   }
   for(let j=0;j<7;j++)beam(d*2.59,2.35,-7.8+j*.24,d*(1.9+rand()*.39),1.25+rand(),-7.9+j*.24,.06,iron);
   for(let j=0;j<14;j++)part('stone',d*(3+rand()*5),.09,-5.7+rand()*.52,.8,.82,1,cement,rand()*3);
   wreck(d*7.61,1.92);wreck(d*6.79,5.86);wreck(d*9.39,7.49);
   for(let j=0;j<3;j++)beam(d*5+(j-1)*.28,.19,-3.39,d*5+(j-1)*.28,.19,-2.61,.3,cement);
   // Ampeln an den seitlichen Auffahrten
   post(d*7.88,.8,-.81,.1,1.6,.1,iron);
   beam(d*7.88,1.6,-.81,d*6.99,1.89,-.81,.09,iron);
   box(d*7,1.65,-.81,.26,.65,.22,iron);
   for(let j=0;j<3;j++)orb(d*7,1.86-j*.2,-.68,.145,j?'#653a25':'!#ff3217');
   for(let j=0;j<5;j++)box(d*(3.13+j*.55),.14,2.77,.5,.31,.25,cement,.14);
   for(let j=0;j<5;j++)box(d*1.83,.13,-6+j*.53,.2,.29,.45,cement);
   if(!hq){
    // Zwei Busse pro Flanke, mit Panzerplatten und Stahlspitzen
    for(let j=0;j<2;j++){
     const x=d*(2.24+j*.88),z=6.73+j*1.22;
     box(x,.72,z,2.48,1.12,.91,j?'#a43929':'#de822b');
     box(x,1.32,z,2.51,.13,.98,'#dec099');
     box(x,.6,z+.47,2.47,.12,.06,bone);
     for(let k=-3;k<=3;k++)box(x+k*.34,.97,z+.47,.29,.41,.06,'#221e2c');
     for(let k of [-1,1])beam(x+k*.75,.25,z-.47,x+k*.75,.25,z+.51,.52,iron);
     for(let k=0;k<6;k++){
      const a=x+(k-2.5)*.43;
      peak(a,1.55,z,.095,.46,.095,iron,0,rand()*.4-.2);
      if(k%2===0)box(a,.49,z+.57,.43,1.03,.12,tarmac,0,rand()*.6-.3)
     }
    }
    const a=1.52*d;
    post(a,1.21,7.38,.14,2.56,.14,iron);
    lantern(a,7.47,2.34);
    post(d*2.83,1.25,6.87,.06,2.54,.06,gold);
    box(d*3.2,2.22,6.87,.75,.49,.055,purple,0,d*.12);
    box(d*1.55,.42,8.57,.93,.87,.19,iron);
    for(let j=-1;j<=1;j++)box(d*1.55+j*.27,.42,8.68,.13,.81,.04,gold,0,-.36)
   }
  }
  if(!hq){
   // Thron über dem Schädeltor
   box(0,1.03,7.33,2.94,2.07,1.46,iron);
   box(0,2.12,7.38,2.77,.14,1.44,gold);
   box(0,2.57,7.81,.81,1.2,.36,'#aa164f');
   box(0,2.32,8.15,.94,.2,.68,'#dc3566');
   for(let d of [-1,1]){
    post(d*.49,2.51,8.18,.13,.71,.13,gold);
    orb(d*.49,2.91,8.18,.19,gold);
    box(d*.97,2.67,7.84,.54,1.24,.39,purple,0,d*.17);
    box(d*.62,3.3,7.98,1.42,.19,1.22,purple,0,-d*.24);
    box(d*.62,3.36,8.61,1.42,.086,.07,gold,0,-d*.24)
   }
   orb(0,3.53,8.61,.21,gold);
   part('stone',0,1.54,8.16,2.87,2.11,1.41,'#dfba80');
   box(0,.54,8.37,1.33,1.11,.47,'#162220');
   for(let d of [-1,1]){
    part('stone',d*.57,1.62,8.67,1.02,.92,.44,iron,0,d*.35);
    part('stone',d*.57,1.62,8.87,.69,.52,.23,green,0,d*.35);
    shine(d*.57,1.62,9.02,1.42,0x88ff00);
    part('stone',d*.68,2.02,8.64,1.28,.37,.45,bone,0,d*.36);
    for(let j=0;j<3;j++)box(d*(.115+j*.23),.91,8.71,.21,.33+rand()*.2,.21,bone)
   }
   peak(0,1.35,8.83,.44,.51,.21,iron);
   shine(0,.36,8.78,2.27,0x86ff00);
  }
  box(0,-.038,10.6,6,.06,8.2,tarmac);
  box(1,-.04,-8.5,1.52,.07,4,tarmac);
  for(let j=0;j<4;j++)box(1,.01,-7-j*.78,.09,.019,.39,bone);
  for(let d of [-1,1]){
   for(let j=0;j<6;j++){
    box(d*(2.15+j*.41),.32,4.24+j*.34,.57,.65,.38,iron,-d*.62);
    peak(d*(2.15+j*.41),.89,4.24+j*.34,.11,.58,.11,cement)
   }
  }
  for(let j=0;j<5;j++)box(0,.013,9.5+j*1.2,.11,.022,.7,bone);
  for(let d of [-1,1])for(let j=0;j<6;j++){
   box(d*(2.6+j*.44),.17,7.4+j,.23,.49,1.12,cement,d*.42);
   if(j%2===0)fire(d*(4.4+j*.61),7.6+j*.83,1.12)
  }
 }
 function borderMotion(){
  for(const {x,z,s,phase} of fires){
   for(let j=0;j<3;j++){
    const t=clock*5+phase+j,h=s*(1+.33*Math.sin(t));
    peak(x+(j-1)*s*.26,h*.55,z,s*.66,h*1.46,s*.7,j===1?'!#ffe54e':'!#ff6215',0,.23*Math.cos(t));
    const u=(clock*.45+phase+j/3)%1;
    part('ball',x+u*.58,s*(.92+u*1.9),z-.31,s*u*.73,1.17*s*u,s*u*.73,'#492f38');
    orb(x+.54*Math.sin(t*.37),u*3.8*s,z+.37,.071,'!#ffbe39')
   }
  }
 }
 // x, z, Maßstab, Drehung, Bodenhöhe. Die Wege enden jeweils vor dem Portal.
 const plots=[[0,0,.62],[-5,-6.45,.98],[5,-4.65,1.26],[2.46,9.5,1,0,-.17],
  [0,-5.24,1.31],[0,-5.16,1.44],[7.3,-.48,1.25],[6.5,2.45,1,-.455,.14],
  [0,-.32,1.24],[-6.43,-1,1.08],[0,-3.85,1.08],[0,7.36,1.29]];
 const bases=[];
 let hq=null;
 async function loadBase(i,encoded){
  const {scene:model}=await parseModel(encoded);
  const [x,z,k,angle=0,y=0]=plots[i];
  model.scale.setScalar(k);model.position.set(x,y,z);model.rotation.y=angle;
  model.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});
  bases[i]=model
 }
 function moveBase(){
  if(!hq)return;
  if(mission===1)hq.getObjectByName('Herz').scale.setScalar(1+.085*Math.max(0,Math.sin(clock*5))**5);
  if(mission===3){hq.position.y=-.17+.053*Math.sin(clock*1.35);hq.rotation.x=.021*Math.cos(clock*1.35)}
  if(mission===6)hq.getObjectByName('Mutant').position.y=2.14+.09*Math.sin(clock*1.8);
  if(mission===10)orb(0,5.63,-4.44,.32,Math.sin(clock*4)>.22?'!#ff3333':'#931329');
  if(mission===11)for(const d of [-1,1]){
   const h=.74+.14*Math.sin(clock*6+d);
   peak(d*1.99,4.36+h*.46,6.56,.54,h,.55,'!#ff641c',0,.17*d);
   peak(d*1.99,4.36+h*.26,6.7,.34,h*.68,.32,'!#ffe349')
  }
 }
 function rebuild(){
  if(hq)scene.remove(hq);
  hq=bases[mission]||null;
  if(hq)scene.add(hq);
  clear(scenery);lights.clear();seed=749+mission;texture.needsUpdate=true;
  water.visible=mission===3;meadow.visible=!water.visible&&mission!==1;
  chemicalScene.visible=mission===6;fumes.length=0;
  locomotiveSmoke.length=0;yardMist.length=0;
  for(const {pool,cone} of searchlights)pool.visible=cone.visible=mission===8;
  dust.length=0;beacons.length=0;fires.length=0;
  sun.color.setHex(mission===11?0xffab71:0xffedc4);
  sun.intensity=mission===10?.32:.85;
  moon.intensity=mission===10?.29:.54;
  lawn.material.color.setHex(mission===10?0x8491e2:0xffffff);
  scene.background=mission===11?new T.Color('#b63c22'):mission===10?new T.Color('#374471'):mission===9?new T.Color('#803e2c'):mission===8?new T.Color('#101827'):mission===7?dusk:mission===6?new T.Color('#21182d'):mission===5?sunset:mission===2?storm:null;
  clinicEffects.length=0;
  lawn.material.alphaTest=.5;lawn.material.needsUpdate=true;
  if(mission===11){cityBorder();commit();return}
  if(mission===10){radioStation();commit();return}
  if(mission===9){quarry();commit();return}
  if(mission===8){barracks();commit();return}
  if(mission===7){railway();commit();return}
  if(mission===6){chemicalPlant();commit();return}
  if(mission===5){townHall();commit();return}
  if(mission===4){oldTown();commit();return}
  if(mission===2){station();commit();return}
  if(mission===1){clinic();commit();return}
  if(water.visible){harbor();commit();return}
  box(0,-.4,0,19.5,.67,15.5,'#27263c');
  box(0,-.102,0,19.42,.16,15.42,'#21413f');
  for(let d of [-1,1]){
   for(let j=-9;j<=9;j++){
    if(j%2===0)grave(j,d*6.96);
    if(j%2===1&&j%4!==1)lantern(j+.5,d*7.28);
    if(j%4===-1||j===7)sceneryTree(j,d*7.12)
   }
   for(let j=-6;j<=6;j+=2){
    if(d===-1&&routes.some(r=>Math.abs(route[r[0]][1]-j)<1.2))continue;
    if(j%4===0)sceneryTree(d*9,j);else grave(d*9,j)
   }
   for(let i=-37;i<=37;i++){
    const x=i*.25,h=i%4===0?.85:.57;
    box(x,h/2,d*7.49,.045,h,.045,dark);
    peak(x,h,d*7.49,.105,.18,.105,dark)
   }
   for(let h of [.16,.42])box(0,h,d*7.49,18.6,.045,.045,dark)
  }
  for(const r of routes){
   const [x,z]=route[r[0]];
   for(const a of [-1,1]){
    shine(x-.33,1.62,z+a*.69,1.4,0xff361b);
    box(x-.33,.65,z+a*.69,.42,1.3,.41,slate);
    box(x-.33,1.33,z+a*.69,.57,.16,.54,dark);
    orb(x-.33,1.56,z+a*.69,.29,'!#ff5c33')
   }
   box(x-.33,1.23,z,.13,.15,1.35,dark)
  }
  if(!hq)crypt(baseX,baseY);
  commit()
 }

 const crew=[];
 function decodeBytes(encoded){
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);
  return bytes
 }
 function parseModel(encoded){
  return new Promise((resolve,reject)=>{
   const bytes=typeof encoded==='string'?decodeBytes(encoded):encoded;
   new T.GLTFLoader().parse(bytes.buffer,'',resolve,reject)
  })
 }
 // Gemeinsame Daten einmal entpacken, pro Modell nur dessen GLB zusammensetzen.
 async function unpackTowers(pack){
  const stream=new Blob([decodeBytes(pack.geometry)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw=new Uint8Array(await new Response(stream).arrayBuffer());
  const chunks=pack.table.map(entry=>entry<0?decodeBytes(pack.textures[-entry-1]):raw.subarray(entry[0],entry[0]+entry[1]));
  return name=>{
   const order=pack.layouts[name];
   const bytes=new Uint8Array(order.reduce((n,id)=>n+chunks[id].length,0));
   let cursor=0;
   for(const id of order){bytes.set(chunks[id],cursor);cursor+=chunks[id].length}
   return bytes
  }
 }
 async function loadWorkers(){
  const pending=parseModel(window.workerGLB);
  delete window.workerGLB;
  const model=await pending;
   for(let i=0;i<2;i++){
    let root=i?T.SkeletonUtils.clone(model.scene):model.scene;
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});root.scale.setScalar(.52);scene.add(root);
    let mixer=new T.AnimationMixer(root);
    crew.push({root,mixer,actions:['Walk_Loop','Working','Idle'].map(n=>mixer.clipAction(T.AnimationClip.findByName(model.animations,n)))})
   }
 }
 function worker(w,i){
  let person=crew[i];if(!person){actor({...w,unit:true,i:6});return}
  let {root,actions,mixer}=person;
  root.position.set(w.x,0,w.y);root.rotation.y=w.heading;
  let action=actions[w.clip];
  if(person.active!==action){mixer.stopAllAction();action.play();person.active=action}
  action.time=action.getClip().duration*w.phase/16;mixer.update(0)
 }
 function actor(m){
  const x=m.x,z=m.y,i=m.i,b=m.boss?1.52:i===11?1.28:i===10?.85:1;
  let a=m.unit?Math.atan2(m.x-(m.prevX??m.x),m.y-(m.prevZ??m.y)):0;
  if(m.track){
   const j=Math.min(m.track.length-2,Math.floor(m.d)),p=route[m.track[j]],q=route[m.track[j+1]];
   a=Math.atan2(q[0]-p[0],q[1]-p[1])
  }else if(!m.moving)a=m.facing||0;
  if(m.kind==='boss'&&m.truck&&m.track){
   const p=railPoint(m.track,Math.max(0,m.d-.15)),q=railPoint(m.track,Math.min(m.track.length-1,m.d+.15));
   a=Math.atan2(q[0]-p[0],q[1]-p[1])
  }
  m.prevX=x;m.prevZ=z;m.facing=a;
  const dx=Math.cos(a),dz=Math.sin(a);
  function B(X,h,Z,w,H,l,col){box(x+(dx*X+dz*Z)*b,h*b,z+(dx*Z-dz*X)*b,w*b,H*b,l*b,col,a)}
  if(m.kind==='boss'&&m.truck){
   const paint='#191622',trim='#eaa238';
   B(0,.25,0,.81,.32,1.66,paint);
   B(0,.48,-.08,.72,.24,1.08,'#374055');
   B(0,.64,-.08,.76,.09,1.12,paint);
   B(0,.68,-.08,.66,.03,1.01,trim);
   B(0,.7,-.08,.59,.03,.94,paint);
   for(const d of [-1,1]){
    B(d*.41,.24,0,.04,.055,1.61,trim);
    B(d*.3,.29,.84,.16,.12,.04,'!#fff090');
    for(let j=-1;j<=1;j++)B(d*.37,.5,j*.46-.08,.055,.23,.05,trim);
    for(const z of [-.54,.54])B(d*.41,.14,z,.14,.27,.3,dark)
   }
   for(let j=-2;j<=2;j++)B(j*.066,.24,.85,.041,.22,.04,trim);
   B(0,.47,.68,.12,.11,.08,trim);
   B(0,.79,0,.37,.09,.33,paint);
   B(0,.92,0,.25,.23,.24,paint);
   B(0,.86,0,.27,.05,.26,trim);
   return
  }
  const skin=m.unit?'#87c961':m.regen?'#50d7ae':'#ffb880',
  shirt=m.unit?types[i][2]:m.medic?'#ffffff':m.ice?'#55cbff':m.shield||m.commander?'#344661':m.priest?dark:m.fast||m.suit?'#ffbf2c':m.runner?'#ff5db7':m.boss?'#9b4789':'#fb622a';
  let walk=Math.sin(clock*13+(m.d||0))*.105;
  for(let d of [-1,1]){
   B(.09*d,.115,walk*d,.13,.23,.17,dark);
   B(.199*d,.34,-walk*d,.102,.22,.13,skin)
  }
  B(0,.35,0,.32,.32,.23,shirt);
  B(0,.61,0,.389,.326,.33,skin);
  for(let d of [-1,1])B(.084*d,.63,.17,.061,.072,.024,dark);
  B(0,.534,.17,.135,.04,.021,dark);
  B(0,.785,0,.435,.1,.4,m.unit?'#764177':m.boss?dark:m.medic?'#fff':'#ffbf2d');
  if(m.kind==='boss')B(0,.92,0,.33,.23,.32,dark);
  if(m.shield||i===6)B(.12,.35,.23,.32,.43,.075,slate);
  if(m.medic){B(0,.78,.21,.18,.05,.03,'#ff3344');B(0,.78,.21,.05,.17,.03,'#ff3344')}
  if(m.chief){B(0,.82,0,.49,.14,.45,'#bc2d2c');B(0,.32,.13,.35,.06,.02,amber)}
  if(m.priest){B(0,.79,0,.42,.16,.4,dark);B(0,.36,.15,.035,.16,.02,amber);B(0,.4,.15,.12,.035,.02,amber)}
  if(m.commander){B(0,.88,0,.46,.18,.44,slate);B(0,.89,.23,.09,.08,.04,amber)}
  if(m.ice)for(let k of [-.14,0,.14])peak(x+dx*k,.96,z-dz*k,.16,.3,.16,'!#8eefff');
  if(m.officer||m.jammer||i===12){B(.24,.62,0,.04,1,.04,dark);B(.32,1,0,.24,.2,.08,m.jammer?'!#d984ff':'#fa5132')}
  if(m.truck||m.roller)B(0,.2,.13,m.truck?.8:.4,.3,.85,m.boss?dark:'#ff8732');
  if(m.ice||m.suit||m.mirror)B(0,.65,.19,.4,.14,.04,m.suit?dark:'!#80faff');
  if(m.brute||m.sapper)B(0,.39,.18,.46,.22,.16,m.sapper?'#f02a2a':slate)
 }
 // Die drei GLBs verwenden gemeinsame Exportkoordinaten. Jedes Fundament
 // definiert den lokalen Nullpunkt, auch bei versetzt exportierten Türmen.
 const towerModels=[],aimByTower=new WeakMap();
 const heights={0:1.07,1:1.5,2:1.48,3:1.84,4:1.52,5:1.31,7:1.12,8:1.51,9:1.48,[prison]:1.52,[catcher]:1.61};
 const modelNames=['Nagelschleuder','Giftwerfer','TeslaSpule','Schrottplatz','Beinhaus','Generator',null,'Harpune','Seuchenmoerser','Kettenblitz'];
 modelNames[prison]='Gefaengnis';
 modelNames[catcher]='Fangturm';
 const modelScale=i=>i===3?.59:i===9?.275:i===5||i===prison?.30:.325;
 async function loadTowerModel(i,name,bytes){
   const {scene:root}=await parseModel(bytes);
   root.updateMatrixWorld(true);
   const base=root.getObjectByProperty('name',name+'_Foundation');
   if(!base)throw Error('Fundament fehlt: '+name);
   const anchor=base.getWorldPosition(new T.Vector3()),parts=[];
   const origin=new T.Matrix4().makeTranslation(-anchor.x,-anchor.y,-anchor.z);
   const bounds=new T.Box3();
   root.traverse(node=>{
    if(!node.isMesh)return;
    let group=node;
    while(group.parent!==root.children[0]&&group.parent)group=group.parent;
    const name=group.name;
    const jet=/Poison_Jet|_Vapor/.test(name);
    const turns=i===0?/Gun_Carriage|Cannon_Housing|Rotary_Drum|Nail_Barrels/.test(name):
      i===7?/RetrievalCable|TimberCarriage|Winch|RatchetGear|LaunchRail|BowArms|Harpoon/.test(name):
      i===8?/MortarMount|MortarBarrel|MuzzleDecoration|PlagueCharge|ToxicVapor/.test(name):
      i===catcher?/CranePedestal|ExposedGears|CraneBoom|CablePulley|HoistCable|ClawHub|GrappleJaws/.test(name):
      i===1&&/Pressure_Nozzle|Poison_Jet|_Vapor/.test(name);
    const material=node.material;
    if(material.transparent)material.depthWrite=false;
    // Ein Satz Geometrien und Texturen pro Turmtyp für alle belegten Felder.
    const mesh=new T.InstancedMesh(node.geometry,material,tiles.length);
    enableBuild(mesh);
    if(!jet)bounds.expandByObject(node);
    mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
    mesh.castShadow=!material.transparent;mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parts.push({mesh,turns,jet,local:new T.Matrix4().multiplyMatrices(origin,node.matrixWorld)})
   });
   for(const part of parts)scene.add(part.mesh);
   heights[i]=.02+(bounds.max.y-anchor.y)*modelScale(i);
   towerModels[i]=parts
 }
 // Ein animiertes Gelenkmodell pro Truppentyp, ein gemeinsamer Zeichenaufruf pro Körperteil.
 const characters=new Map();
 async function loadCharacter(id,encoded){
  const {scene:rig,animations}=await parseModel(encoded);
  const mixer=new T.AnimationMixer(rig),actions={},parts=[];
  for(const clip of animations){
   const action=mixer.clipAction(clip).play();
   action.paused=true;action.weight=0;
   actions[clip.name]=action
  }
  rig.traverse(node=>{
   if(!node.isMesh)return;
   const mesh=new T.InstancedMesh(node.geometry,node.material,tiles.length*2);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
   scene.add(mesh);parts.push({node,mesh})
  });
  rig.scale.setScalar(({6:.61,10:.53,11:.78,12:.59,fast:.46,runner:.46,brute:.57,regen:.55,priest:.73,chief:.73,commander:.69,boss:.69,truck:.56,limo:.67})[id]??.49);
  characters.set(id,{rig,mixer,actions,parts,special:animations[6]?.name})
 }
 function zombie(u,deathTime=null){
  const model=characters.get(u.i);
  if(!model){if(deathTime===null)actor(u);return}
  const {actions}=model;
  const elapsed=clock-(u.attackTime??-10);
  const attacking=elapsed<actions.Attack.getClip().duration;
  const pose=deathTime!==null?'Death':u.hit>0?'Hit':attacking?'Attack':u.moving?(u.running?'Run':'Walk'):'Idle';
  const duration=actions[pose].getClip().duration;
  const time=deathTime??(pose==='Hit'?(.16-u.hit)*duration/.16:attacking?elapsed:(clock+u.homeD*.173)%duration);
  poseCharacter(model,u,pose,time,attacking?u.attackAngle:u.moving?u.heading??0:u.attackAngle??u.heading??.28)
 }
 function enemy(m,death=null,caught=false){
  const model=characters.get(m.kind==='boss'&&m.truck?'limo':m.kind);
  if(!model){if(death===null)actor(m);return}
  const age=m.age||0,hit=age-(m.hitAt??-1),attack=age-(m.lastAttack??-1);
  const sprint=m.phase==='sprint'||m.runner&&age%4<1||m.roller&&m.d>m.track.length/2;
  // Match gestures to the simulation clock so pauses freeze them too.
  let specialTime=null;
  if(m.frostCD>6.9)specialTime=8-m.frostCD;
  else if(m.phase==='blessing'||m.phase==='guards')specialTime=(age+1.5-(m.phase==='guards'?m.guardsUntil:m.signalUntil))*1.1/1.5;
  else if(m.phase==='shield')specialTime=age%9*1.1/3;
  else if(m.phase==='sprint')specialTime=age%1;
  else if(m.runner&&sprint)specialTime=age%4;
  else if(m.fast&&age<1.1)specialTime=age;
  else if((m.shield||m.suit||m.mirror)&&hit<.6)specialTime=hit*1.8;
  else if(m.sapper||m.truck&&!m.boss){
   const remaining=m.track.length-1-m.d;
   if(remaining<1)specialTime=(1-remaining)*1.1
  }else if(age%3<1.1&&(m.jammer||m.roller&&sprint||m.regen&&m.life<m.max||
   (m.medic||m.officer)&&mobs.some(a=>a!==m&&dist(m,a)<1.6)))specialTime=age%3;
  let pose=sprint||m.fast?'Run':'Walk',time=age,yaw=m.heading??0;
  if(death!==null){pose='Death';time=death}
  else if(caught)pose='Idle';
  else if(attack<.5){pose=m.basic||m.brute?model.special:'Attack';time=attack*model.actions[pose].getClip().duration/.5;yaw=m.attackAngle}
  else if(hit<.18){pose='Hit';time=hit}
  else if(specialTime!==null){pose=model.special;time=Math.max(0,specialTime)}
  else if(m.blocked){pose='Idle';yaw=m.attackAngle}
  poseCharacter(model,m,pose,time%model.actions[pose].getClip().duration,yaw)
 }
 function poseCharacter(model,u,pose,time,yaw){
  const {rig,mixer,actions,parts}=model,action=actions[pose];
  action.time=time;
  action.weight=1;
  mixer.update(0);
  action.weight=0;
  rig.position.set(u.x,.012,u.y);
  rig.rotation.y=yaw;
  rig.updateMatrixWorld(true);
  for(const {node,mesh} of parts)mesh.setMatrixAt(mesh.count++,node.matrixWorld)
 }
 async function preload(report){
  if(!T.GLTFLoader)return;
  const jobs=[['Bauarbeiter',loadWorkers,'workers']];
  for(const [key,encoded] of Object.entries(window.zombieGLB||{})){
   jobs.push([types[key][0],()=>loadCharacter(Number(key),encoded),'troops'])
  }
  delete window.zombieGLB;
  for(const [key,encoded] of Object.entries(window.enemyGLB||{})){
   jobs.push([key==='limo'?'Dienstwagen':enemyBook[key][0],()=>loadCharacter(key,encoded),'enemies'])
  }
  delete window.enemyGLB;
  (window.hqGLB||[]).forEach((encoded,i)=>jobs.push(['Hauptquartier '+(i+1),()=>loadBase(i,encoded),'bases']));
  delete window.hqGLB;
  if(window.towerPack){
   let unpack;
   jobs.push(['Modellpaket',async()=>{
    try{unpack=await unpackTowers(window.towerPack)}
    finally{delete window.towerPack}
   },'buildings']);
   modelNames.forEach((name,i)=>{
    if(name)jobs.push([types[i][0],()=>unpack&&loadTowerModel(i,name,unpack(name)),'buildings'])
   })
  }
  for(const [index,[name,load,section]] of jobs.entries()){
   report(index/jobs.length,name,section);
   try{await load()}catch(error){console.warn('Ersatzmodell für '+name,error)}
  }
 }
 const platform=new T.Matrix4(),head=new T.Matrix4(),joint=new T.Matrix4(),matrix=new T.Matrix4();
 function drawTowerModel(g){
  const parts=towerModels[g.i];
  if(!parts)return false;
  const shot=tower(g.i)&&fx.find(f=>f.a===g&&f.kind!=='burst');
  if(shot)aimByTower.set(g,Math.atan2(shot.b.x-g.x,shot.b.y-g.y));
  const rest=g.i===catcher||g.i===7?Math.PI/2:g.i===0?.52:g.i===8?.98:.77;
  const angle=aimByTower.get(g)??rest;
  const towerScale=modelScale(g.i);
  platform.makeScale(towerScale,towerScale,towerScale).setPosition(g.x,.02,g.y);
  // Die Düse sitzt seitlich am Haupttank, das Nagelgeschütz auf dem Drehteller.
  const dx=g.i===1?-.18:0,dz=g.i===1?.12:0;
  head.copy(platform).multiply(joint.makeTranslation(dx,0,dz))
   .multiply(joint.makeRotationY(angle-rest))
   .multiply(joint.makeTranslation(-dx,0,-dz));
  for(const {mesh,turns,jet,local} of parts){
   if(jet&&!shot)continue;
   mesh.geometry.attributes.buildHeight.setX(mesh.count,buildLine);
   mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(turns?head:platform,local))
  }
  return true
 }
 function shotOrigin(g){
  if(!towerModels[g.i]||!guns.includes(g))return [g.x,g.y,1];
  if(g.i===catcher){
   const yaw=aimByTower.get(g)??Math.PI/2;
   return [g.x+.62*Math.sin(yaw),g.y+.62*Math.cos(yaw),.52]
  }
  if(g.i===2)return [g.x,g.y,1.04];
  if(g.i===9)return [g.x,g.y,heights[9]];
  if(g.i===7||g.i===8){
   const yaw=aimByTower.get(g)??0,r=g.i===7?.74:.2;
   return [g.x+Math.sin(yaw)*r,g.y+Math.cos(yaw)*r,1]
  }
  const angle=aimByTower.get(g)??0,r=g.i===1?.54:.49;
  return [g.x+Math.sin(angle)*r,g.y+Math.cos(angle)*r,.86]
 }
 function building(g){
  if(g.work)buildLine=heights[g.i]*(1-g.work/g.duration);
  drawBuilding(g);
  buildLine=100
 }
 function drawBuilding(g){
  let {x,y:z,i}=g;
  if(drawTowerModel(g))return;
  const col=types[i][2],lit='!'+col;
  if(!tower(i)){
   const k=i===3?1.75:1;
   box(x,.4,z,.89*k,.8,.82*k,i===3?'#ac5540':slate);
   box(x,.43,z+.418*k,.35*k,.6,.05,dark);
   if(i===5){
    for(let d of [-1,1]){
     post(x+d*.23,.99,z,.29,.58,.29,copper);
     for(let j=0;j<3;j++)post(x+d*.23,.92+j*.14,z,.36,.06,.36,lit)
    }
   }else{
    part('pyramid',x,1.08,z,1.12*k,.65,1.05*k,i===3?'#8f4325':dark);
    box(x+.25*k,1.13,z,.16,.78,.19,slate);
    if(i===3){beam(x-.6,.2,z,x-.6,1.8,z,.12,col);beam(x-.6,1.78,z,x+.65,1.78,z,.12,col)}
    if(i===prison)for(let k=-1;k<=1;k++)box(x+.12*k,.46,z+.46,.045,.58,.04,col);
    if(i===4)orb(x,.94,z+.42,.28,bone)
   }
   for(let d of [-1,1])box(x+.31*k,.45,z+d*.42*k,.13,.22,.035,lit);
   return
  }
  post(x,.14,z,.91,.28,.91,dark);
  post(x,.39,z,.67,.46,.67,slate);
  post(x,.6,z,.74,.1,.74,col);
  if(i===2||i===9){
   for(let a of i===2?[0]:[-.18,.18]){
    post(x+a,.97,z,.105,.76,.105,copper);
    for(let j=0;j<3;j++)post(x+a,.8+.15*j,z,.37-.04*j,.062,.37-.04*j,lit);
    orb(x+a,1.34,z,.27,lit)
   }
  }else if(i===1||i===8){
   orb(x,.88,z,.54,lit);post(x,1.13,z,.27,.12,.27,dark);
   if(i===8)beam(x,.86,z,x+.32,1.35,z,.29,slate);
   orb(x+.04,1.35+.09*Math.sin(clock*3),z,.12,lit)
  }else if(i===catcher){
   for(let a of [-.22,.22])post(x+a,1.03,z,.085,.9,.085,dark);
   orb(x,1.31,z,.4,lit);post(x,1.55,z,.62,.11,.62,col)
  }else{
   box(x,.84,z,.48,.4,.46,copper);
   beam(x,.93,z,x+.57,1.02,z,.18,dark);
   box(x+.4,1,z,.1,.14,i===7?.86:.33,col)
  }
 }
 // Transparente Bodenmodelle als richtungsabhängige Sprites mit Tiefentest.
 const atlas=new T.Texture(groundSheet);
 atlas.encoding=T.sRGBEncoding;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;
 function vegetation(){
  if(!groundSheet.naturalWidth)return;
  if(!atlas.version)atlas.needsUpdate=true;
  const taken=new Set();
  for(let g of guns)if(!g.unit){
   if(g.i===3)for(let a of [-.5,.5])for(let b of [-.5,.5])taken.add(key(g.x+a,g.y+b));
   else taken.add(key(g.x,g.y))
  }
  // Ein gemeinsames Mesh für alle Pflanzen.
  let n=0;
  for(let p of plants){
   if(taken.has(key(p.tx,p.ty))||blockedGround(p.tx,p.ty))continue;
   const d=Math.round(angle*16/Math.PI+p.turn)&31;
   for(let j=0;j<6;j++){
    const u=[0,1,1,0,1,0][j],v=[0,0,1,0,1,1][j];
    const side=(u-.5)*p.size,forward=(.5-v)*p.size/.62;
    xyz.setXYZ(n,p.x+side*A+forward*B,.018,p.y-side*B+forward*A);
    uv.setXY(n++,((d%8)+.006+.988*u)/8,1-(p.kind*4+Math.floor(d/8)+.994-.988*v)/16)
   }
  }
  patch.setDrawRange(0,n);xyz.needsUpdate=uv.needsUpdate=true
 }
 const patch=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(600*18),3),uv=new T.BufferAttribute(new Float32Array(600*12),2);
 patch.setAttribute('position',xyz);patch.setAttribute('uv',uv);
 const meadow=new T.Mesh(patch,new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false,side:T.DoubleSide}));
 meadow.frustumCulled=false;scene.add(meadow);
 let prior=null;
 function draw(){
  if(prior!==routes){prior=routes;rebuild()}
  renderer.shadowMap.enabled=config.shadows;
  for(const group of [fumes,locomotiveSmoke,yardMist,dust]){
   for(const sprite of group)sprite.visible=config.particles
  }
  water.material.uniforms.time.value=clock;
  if(canvas.width!==cv.width||canvas.height!==cv.height)renderer.setSize(cv.width,cv.height,false);
  const x=(-panX*A-panY*B/.62)/S,z=(panX*B-panY*A/.62)/S;
  camera.left=-W/2/S;camera.right=-camera.left;camera.top=H*.51/S;camera.bottom=-H*.49/S;
  camera.position.set(x+50*B*Math.sqrt(1-.62**2),31,z+50*A*Math.sqrt(1-.62**2));
  camera.lookAt(x,0,z);camera.updateProjectionMatrix();
  clear(live);
  for(let i=0;i<2;i++)for(const mesh of Object.values(wards[i]))mesh.visible=mission===1&&(i?B<.02:A>-.02);
  const rimVisible=[A>-.12,B>-.15,B<.15,A<-.12||Math.abs(B)<.13];
  for(let i=0;i<4;i++)for(const mesh of Object.values(townRim[i]))mesh.visible=mission===4&&rimVisible[i];
  moveBase();
  if(mission===11)borderMotion();
  if(mission===10)radioMotion();
  if(mission===9)quarryMotion();
  if(mission===8)patrol();
  if(mission===7)railMotion();
  if(mission===6)chemicalMotion();
  if(mission===5)hallMotion();
  if(mission===4)townMotion();
  if(mission===1)clinicMotion();
  if(mission===2)stationMotion();
  // Die Tiefenprüfung hält Gebäude vor der Tormarkierung sichtbar.
  const upcoming=wave===0||wait>=0;
  for(const track of routes){
   const [gx,gz]=route[track[0]];
   const boss=upcoming&&wavePlan[wave].some(m=>m.boss&&m.track[0]===track[0]);
   box(gx,.012,gz,.92,.018,.92,boss?'!#ff1238':upcoming?'!#f9b555':'!#e25348')
  }
  for(const parts of towerModels)if(parts)for(const {mesh} of parts)mesh.count=0;
  for(const {parts} of characters.values())for(const {mesh} of parts)mesh.count=0;
  for(let g of guns)if(g.unit)zombie(g);else building(g);
  for(const f of fx)if(f.kind==='fallen')zombie(f.unit,.72-f.t);
  for(const m of mobs)enemy(m);
  for(const f of fx)if(f.kind==='net')enemy(f.b,null,true);else if(f.kind==='defeated')enemy(f.unit,.72-f.t);
  for(const {parts} of characters.values())for(const {mesh} of parts){
   mesh.visible=mesh.count>0;
   if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
  }
  for(const parts of towerModels)if(parts)for(const {mesh} of parts){
   mesh.visible=mesh.count>0;
   if(mesh.visible){
    mesh.instanceMatrix.needsUpdate=true;
    mesh.geometry.attributes.buildHeight.needsUpdate=true
   }
  }

  workers.forEach(worker);commit();if(meadow.visible)vegetation();renderer.render(scene,camera)
 }
 return {draw,shotOrigin,heights,preload,refreshGround(){texture.needsUpdate=true}}
}
