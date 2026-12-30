'use strict';
// Gelenkmodelle mit farbigen Eckpunkten und eingebetteten glTF-Animationen.
const T=require('./vendor/three.min.js');
module.exports=function figure(simple=false){
 const nodes=[],parts=[];
 function joint(n,parent,x=0,y=0,z=0){
  const node={name:n,translation:[x,y,z]},j=nodes.push(node)-1;
  if(parent!=null)(nodes[parent].children??=[]).push(j);
  parts[j]={p:[],n:[],c:[],indices:[]};return j
 }
 let part=0;
 const geos=new Map(),V=(...v)=>new T.Vector3(...v);
 function geo(key,make){if(!geos.has(key))geos.set(key,make());return geos.get(key)}
 function shape(g,x,y,z,w,h,d,color,rot=[0,0,0]){
  const m=new T.Matrix4().compose(V(x,y,z),rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(w,h,d));
  const nm=new T.Matrix3().getNormalMatrix(m),a=parts[part],base=a.p.length/3,vec=V(),col=new T.Color(color).convertSRGBToLinear();
  for(let i=0;i<g.attributes.position.count;i++){
   vec.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);a.p.push(...vec.toArray());
   vec.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(nm);a.n.push(...vec.toArray());
   const tone=.84+.16*vec.y;
   a.c.push(...col.toArray().map(c=>Math.min(255,Math.round(c*tone*255))),255)
  }
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)a.indices.push(base+(g.index?g.index.getX(i):i))
 }
 const orb=(x,y,z,w,h,d,c,r)=>shape(geo('orb',()=>new T.SphereGeometry(.5,simple?8:10,simple?5:7)),x,y,z,w,h,d,c,r);
 const box=(...a)=>shape(geo('box',()=>new T.BoxGeometry()),...a);
 const tube=(x,y,z,w,h,d,c,r,top=1)=>shape(geo('tube'+top,()=>new T.CylinderGeometry(.5*top,.5,1,simple?8:10)),x,y,z,w,h,d,c,r);
 function line(a,b,width,col,taper=1){
  const v=V(...b).sub(V(...a)),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());
  tube(...V(...a).lerp(V(...b),.5).toArray(),width,v.length(),width,col,q,taper)
 }
 function ring(x,y,z,w,h,d,col,r=[0,0,0]){
  shape(geo('ring',()=>new T.TorusGeometry(.385,.115,5,10)),x,y,z,w,h,d,col,r)
 }
 function plate(x,y,z,pts,d,col){
  const path=new T.Shape(pts.map(p=>new T.Vector2(...p)));
  const g=new T.ExtrudeGeometry(path,{depth:d,bevelSegments:1,bevelSize:.009,bevelThickness:.008});
  shape(g,x,y,z,1,1,1,col)
 }

 function encode(root,body,clips,pose){
 const scene={asset:{version:'2.0',generator:'Letzte Ruhe'},scene:0,scenes:[{nodes:[root]}],nodes,meshes:[],materials:[{name:'Handpaint',pbrMetallicRoughness:{metallicFactor:.04,roughnessFactor:.78},doubleSided:true}],accessors:[],bufferViews:[],animations:[]};
 const chunks=[];let offset=0;
 function accessor(array,type,componentType=5126,bounds=false){
  const n={SCALAR:1,VEC3:3,VEC4:4}[type],C=componentType===5126?Float32Array:componentType===5123?Uint16Array:Uint8Array;
  const values=new C(array),bytes=Buffer.from(values.buffer);
  const bufferView=scene.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;
  const a={bufferView,componentType,count:values.length/n,type};
  if(componentType===5121)a.normalized=true;
  if(bounds){
   a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity);
   values.forEach((v,i)=>{a.min[i%n]=Math.min(a.min[i%n],v);a.max[i%n]=Math.max(a.max[i%n],v)})
  }
  const pad=(4-bytes.length%4)%4;chunks.push(bytes,Buffer.alloc(pad));offset+=bytes.length+pad;
  return scene.accessors.push(a)-1
 }
 for(const [i,p] of parts.entries())if(p.p.length){
  const attributes={POSITION:accessor(p.p,'VEC3',5126,true),NORMAL:accessor(p.n,'VEC3'),COLOR_0:accessor(p.c,'VEC4',5121)};
  let material=0;
  if(p.glass)material=scene.materials.push({name:'Glas',alphaMode:'BLEND',pbrMetallicRoughness:{baseColorFactor:[1,1,1,.29],metallicFactor:.1,roughnessFactor:.22}})-1;
  nodes[i].mesh=scene.meshes.push({primitives:[{attributes,indices:accessor(p.indices,'SCALAR',5123),material}]})-1
 }
 for(const [clip,duration] of Object.entries(clips)){
  const channels=[],samplers=[],times=Array.from({length:17},(_,j)=>duration*j/16);
  const input=accessor(times,'SCALAR',5126,true);
  function track(i,path,values){
   const output=accessor(values.flat(),path==='rotation'?'VEC4':'VEC3');
   channels.push({sampler:samplers.push({input,output,interpolation:'LINEAR'})-1,target:{node:i,path}})
  }
  const frames=times.map((_,j)=>pose(clip,j));
  track(body,'translation',frames.map(f=>f.pos));
  for(let i=1;i<nodes.length;i++){
   const values=frames.map(f=>new T.Quaternion().setFromEuler(new T.Euler(...(f.rot[nodes[i].name]||[0,0,0]),'YXZ')).toArray());
   track(i,'rotation',values)
  }
  scene.animations.push({name:clip,channels,samplers})
 }
 if(!scene.animations.length)delete scene.animations;
 scene.buffers=[{byteLength:offset}];
 const json=Buffer.from(JSON.stringify(scene)),length=(json.length+3)&~3;
 const header=Buffer.alloc(20+length+8,32);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length+offset,8);
 header.writeUInt32LE(length,12);header.write('JSON',16);json.copy(header,20);
 header.writeUInt32LE(offset,20+length);header.writeUInt32LE(0x004e4942,24+length);
 const glb=Buffer.concat([header,...chunks]);

 return glb
 }
 return {joint,orb,box,tube,line,ring,plate,parts,encode,set part(i){part=i}}
}
