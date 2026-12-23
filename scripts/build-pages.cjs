const fs=require('node:fs');
const path=require('node:path');

const root=fs.realpathSync(path.join(__dirname,'..'));
const output=path.join(root,'dist');
const groups={
  assets:['actors.png','campfire.png','dummy.png','hall.png','route-0.png','route-1.png',
    'route-2.png','route-3.png','route-4.png','route-5.png','shop.png','title.png',
    'training.png','treasure.png','valley.png','weak.png'],
  core:['battle-log.js','battle.js','dice.js','effects.js','expedition.js','hands.js',
    'items.js','loadout.js','monster.js','sites.js','tutorial.js'],
  data:['adventure.js','balance.js','expedition.js','tutorial.js'],
  ui:['adventure.css','adventure.js','animation.js','art.js','battle.css','expedition.css',
    'expedition.js','game.css','game.js','overlays.js','panels.js']
};
const manifest=Object.entries(groups).flatMap(([dir,files])=>files.map(file=>dir+'/'+file));
const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
const debugScript='<script defer src="core/debug.js"></script>';
const debugButton=/^ *<button class="small" data-act="debug">[^\r\n]+<\/button>\r?\n/m;
if (!source.includes(debugScript) || !debugButton.test(source)) {
  throw new Error('Update the Pages build to match the developer controls in index.html.');
}
const html=source.replace(debugScript,'<meta name="dq-build" content="pages">').replace(debugButton,'');
for (const [,url] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
  if (!manifest.includes(url)) throw new Error(`Unexpected entry page resource: ${url}`);
}
for (const file of manifest) {
  const sourceFile=path.join(root,file);
  if (fs.realpathSync(sourceFile)!==sourceFile || !fs.statSync(sourceFile).isFile()) {
    throw new Error(`Invalid Pages source file: ${file}`);
  }
}
const existing=fs.lstatSync(output,{throwIfNoEntry:false});
if (path.dirname(output)!==root || (existing && (!existing.isDirectory() || fs.realpathSync(output)!==output))) {
  throw new Error('Pages output must be a regular dist directory in the project.');
}
fs.rmSync(output,{recursive:true,force:true});
for (const dir of Object.keys(groups)) fs.mkdirSync(path.join(output,dir),{recursive:true});
for (const file of manifest) fs.copyFileSync(path.join(root,file),path.join(output,file));
fs.writeFileSync(path.join(output,'index.html'),html);
console.log(`Built ${manifest.length+1} Pages files in dist/`);
