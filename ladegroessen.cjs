// Nach Asset-Änderungen mit node ladegroessen.cjs aktualisieren.
// file:// liefert in vielen Browsern keine Resource-Timing-Größen.
const fs=require('fs');
const files=new Set(['ladescreen.png','stadt-recycling.png','Sieg.png','Niederlage.png','arbeiter.png']);
for(const [,path] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+\.js)"/g)){
 if(path!=='ladegroessen.js')files.add(path)
}
for(const dir of ['icons','icons/bau','icons/gegner','Missionskonzepte']){
 for(const file of fs.readdirSync(dir)){
  if(dir==='Missionskonzepte'?/^\d\d-.*\.(png|webp)$/.test(file):file.endsWith('.png'))files.add(dir+'/'+file)
 }
}
const sizes=Object.fromEntries([...files].sort().map(path=>[path,fs.statSync(path).size]));
fs.writeFileSync('ladegroessen.js','// node ladegroessen.cjs\nwindow.assetBytes='+JSON.stringify(sizes,null,1)+';\n')
