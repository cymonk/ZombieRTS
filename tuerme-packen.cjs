'use strict';
// node tuerme-packen.cjs im Projektordner. Die Original-GLBs bleiben unverändert.
// Jede bufferView und jeder Zwischenraum wird nur einmal gespeichert.
const fs=require('node:fs');
const {gzipSync,gunzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
const names=['Nagelschleuder','Giftwerfer','TeslaSpule','Fangturm','Harpune','Seuchenmoerser','Kettenblitz','Schrottplatz','Beinhaus','Generator','Gefaengnis'];
const output='tuerme-glb.js',chunks=[],layouts={},ids=new Map();
function add(bytes){
 const key=bytes.toString('base64');
 if(!ids.has(key))ids.set(key,chunks.push(bytes)-1);
 return ids.get(key)
}
for(const name of names){
 const file=fs.readFileSync(name+'.glb');
 assert.equal(file.toString('ascii',0,4),'glTF');
 assert.equal(file.readUInt32LE(8),file.length);
 const start=28+file.readUInt32LE(12);
 const json=JSON.parse(file.toString('utf8',20,start-8));
 const order=layouts[name]=[];
 let cursor=0;
 for(const view of json.bufferViews.sort((a,b)=>(a.byteOffset||0)-(b.byteOffset||0))){
  const pos=start+(view.byteOffset||0),end=pos+view.byteLength;
  assert(view.buffer===0&&pos>=cursor&&end<=file.length,name);
  if(cursor<pos)order.push(add(file.subarray(cursor,pos)));
  order.push(add(file.subarray(pos,end)));
  cursor=end
 }
 if(cursor<file.length)order.push(add(file.subarray(cursor)))
}
// PNGs sind bereits komprimiert. Nur die übrigen Daten gemeinsam komprimieren.
const textures=[],other=[],table=[];
let offset=0;
for(const bytes of chunks){
 if(bytes.length>=8&&bytes.toString('hex',0,8)==='89504e470d0a1a0a'){
  table.push(-textures.push(bytes.toString('base64')))
 }else{
  table.push([offset,bytes.length]);other.push(bytes);offset+=bytes.length
 }
}
const geometry=gzipSync(Buffer.concat(other),{level:9}).toString('base64');
const data={layouts,table,geometry,textures};
const script='// Erzeugt mit node tuerme-packen.cjs\nwindow.towerPack='+JSON.stringify(data)+';\n';
const size=Buffer.byteLength(script);
assert(size<20000000,'Paket zu groß: '+size);
const raw=gunzipSync(Buffer.from(geometry,'base64'));
for(const [name,order] of Object.entries(layouts)){
 const result=Buffer.concat(order.map(i=>{
  const entry=table[i];
  return entry<0?Buffer.from(textures[-entry-1],'base64'):raw.subarray(entry[0],entry[0]+entry[1])
 }));
 assert(result.equals(fs.readFileSync(name+'.glb')),name)
}
fs.writeFileSync(output,script);
require('./ladegroessen.cjs');
console.log(names.length+' Modelle bytegleich, '+textures.length+' PNGs, '+size+' Bytes')

