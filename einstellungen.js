'use strict';
const configKey='letzteRuhe.settings.1';
const config={music:false,effects:false,volume:45,quality:2,shadows:true,particles:true,fps:0,
 speed:1,autoWave:true,bars:true,numbers:false,arrows:true,zoom:1,rotation:1};
const settings=document.getElementById('settings');
const configFields=[...settings.querySelectorAll('[name]')];
const damageLabels=[];
const soundtrack=new Audio();
soundtrack.loop=true;
soundtrack.preload='none';
soundtrack.src='friedhof.wav';
let audioContext,lastTone=0;
const shotBuffers=new Map();
let shotVolume;
function prepareShots(){
 const limiter=audioContext.createDynamicsCompressor();
 limiter.threshold.value=-12;
 limiter.ratio.value=8;
 limiter.attack.value=.003;
 limiter.release.value=.15;
 shotVolume=audioContext.createGain();
 shotVolume.gain.value=0;
 limiter.connect(shotVolume).connect(audioContext.destination);
 if(typeof towerSounds==='undefined')return;
 for(const [id,encoded] of Object.entries(towerSounds)){
  const raw=atob(encoded);
  const buffer=audioContext.createBuffer(1,raw.length/2,32000);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++){
   const word=raw.charCodeAt(2*i)+256*raw.charCodeAt(2*i+1);
   samples[i]=(word>=32768?word-65536:word)/32768
  }
  shotBuffers.set(Number(id),{buffer,limiter,last:-1})
 }
}
function playTowerShot(id){
 if(!config.effects||!config.volume||audioContext?.state!=='running')return;
 const clip=shotBuffers.get(id),now=audioContext.currentTime;
 // Zeitgleiche Salven baugleicher Türme bündeln, andere Typen bleiben hörbar.
 if(!clip||now-clip.last<.045)return;
 clip.last=now;
 const source=audioContext.createBufferSource();
 source.buffer=clip.buffer;
 source.playbackRate.value=.965+Math.random()*.07;
 source.connect(clip.limiter);
 source.start()
}
function storeConfig(){
 try{localStorage.setItem(configKey,JSON.stringify(config))}
 catch{$('configMessage').textContent='Speichern nicht möglich. Änderungen gelten nur für diese Sitzung.'}
}
function setTempo(value){
 speed=config.speed=value;
 storeConfig()
}
function playCue(frequency){
 if(!config.effects||!config.volume||!audioContext||audioContext.state!=='running')return;
 const t=audioContext.currentTime;
 if(t-lastTone<.08)return;
 lastTone=t;
 const osc=audioContext.createOscillator(),gain=audioContext.createGain();
 osc.type='triangle';osc.frequency.setValueAtTime(frequency,t);
 osc.frequency.exponentialRampToValueAtTime(frequency*.42,t+.1);
 gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(config.volume*.0015,t+.005);
 gain.gain.exponentialRampToValueAtTime(.0001,t+.14);
 osc.connect(gain).connect(audioContext.destination);osc.start(t);osc.stop(t+.15)
}
function updateAudio(){
 const AudioAPI=window.AudioContext||window.webkitAudioContext;
 if(config.effects&&AudioAPI){
  if(!audioContext){audioContext=new AudioAPI();prepareShots()}
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})
 }
 if(shotVolume)shotVolume.gain.setTargetAtTime(config.effects&&!document.hidden?config.volume*.006:0,audioContext.currentTime,.01);
 soundtrack.volume=config.volume/100;
 if(config.music&&soundtrack.src&&!document.hidden){
  if(soundtrack.paused)soundtrack.play().catch(()=>{})
 }else soundtrack.pause()
}
// Musik bleibt im lokalen Browserprofil. Die Spielstanddatei enthält keine Audiodaten.
function musicStorage(file){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('letzteRuhe.audio',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('music');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('music',file===undefined?'readonly':'readwrite');
   const store=tx.objectStore('music'),op=file===null?store.delete('track'):file?store.put(file,'track'):store.get('track');
   tx.oncomplete=()=>{db.close();resolve(op.result)};
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function useMusic(file){
 if(soundtrack.src.startsWith('blob:'))URL.revokeObjectURL(soundtrack.src);
 soundtrack.src=file?URL.createObjectURL(file):'friedhof.wav';
 $('trackName').textContent=file?file.name:'Spielmusik · Friedhof';
 $('defaultMusic').hidden=!file;
 updateAudio()
}
function validateProgress(raw){
 const expected=freshSave();
 const validRank=n=>Number.isInteger(n)&&n>=0&&n<=3;
 const ranks=(row,ref)=>Array.isArray(row)&&row.length===ref.length&&row.every(validRank);
 const stage=n=>Number.isInteger(n)&&n>=0&&n<missions.length;
 if(!raw||!Number.isSafeInteger(raw.brains)||raw.brains<0||!stage(raw.mission)||
    !Array.isArray(raw.won)||!raw.won.every(stage)||new Set(raw.won).size!==raw.won.length||
    !ranks(raw.custody,expected.custody)||!Array.isArray(raw.research)||
    raw.research.length!==expected.research.length||!expected.research.every((row,i)=>ranks(raw.research[i],row)))
  throw Error('Ungültiger Spielstand');
 return Object.fromEntries(Object.keys(expected).map(key=>[key,raw[key]]))
}
function setupConfig(){
 const gear=document.createElement('button');
 gear.className='gear';gear.title='Einstellungen';gear.setAttribute('aria-label',gear.title);
 gear.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 12 12)" stroke-width="4" d="M12 1v4"/>').join('')+'</svg>';
 document.querySelector('header').append(gear);
 const cityGear=gear.cloneNode(true);
 cityGear.id='cityGear';$('city').append(cityGear);
 function sync(){
  for(const field of configFields){
   if(field.type==='checkbox')field.checked=config[field.name];
   else field.value=config[field.name]
  }
 }
 gear.onclick=cityGear.onclick=()=>{
  sync();settings.showModal();settings.scrollTop=0
 };
 $('closeSettings').onclick=()=>settings.close();
 settings.onclick=e=>{
  if(e.target!==settings)return;
  const b=settings.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)settings.close()
 };
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(configKey))||{}}catch{}
 for(const field of configFields){
  const key=field.name,v=saved[key];
  if(typeof v===typeof config[key]&&(typeof v==='boolean'||(field.options?
    [...field.options].some(o=>Number(o.value)===v):v>=Number(field.min)&&v<=Number(field.max))))config[key]=v;
  field.oninput=()=>{
   config[key]=field.type==='checkbox'?field.checked:Number(field.value);
   if(key==='speed')speed=config.speed;
   if(key==='arrows'){prepareGround();world?.refreshGround()}
   if(key==='numbers')damageLabels.length=0;
   storeConfig();
   if(['effects','music','volume'].includes(key)){updateAudio();if(key==='effects')playCue(570)}
  }
 }
 sync();
 $('chooseMusic').onclick=()=>$('musicFile').click();
 $('defaultMusic').onclick=()=>{
  useMusic(null);
  musicStorage(null).catch(()=>{$('trackName').textContent='Spielmusik · Nur diese Sitzung'})
 };
 $('musicFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  config.music=true;useMusic(file);sync();storeConfig();
  try{await musicStorage(file)}catch{$('trackName').textContent=file.name+' · Nur diese Sitzung'}
 };
 soundtrack.onerror=()=>{
  $('trackName').textContent='Datei nicht abspielbar. Bitte andere Musik wählen.';
  config.music=false;sync();storeConfig()
 };
 musicStorage().then(file=>{if(file&&!soundtrack.src.startsWith('blob:'))useMusic(file)}).catch(()=>{});
 document.addEventListener('click',updateAudio);
 document.addEventListener('visibilitychange',updateAudio);
 $('clearGame').onclick=()=>$('wipe').click();
 $('exportGame').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  link.download='Letzte-Ruhe-Spielstand.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 };
 $('importGame').onclick=()=>$('saveFile').click();
 $('saveFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  let next;
  try{
   if(file.size>65536)throw Error();
   next=validateProgress(JSON.parse(await file.text()))
  }catch{alert('Diese Datei ist kein gültiger Spielstand für Letzte Ruhe.');return}
  if(!settings.open||!confirm('Spielstand ersetzen und laufendes Gefecht beenden?'))return;
  data=next;storageError=false;settings.close();reset();save();city(-1);
  if(storageError)alert('Der importierte Spielstand gilt nur für diese Sitzung.')
 }
}
