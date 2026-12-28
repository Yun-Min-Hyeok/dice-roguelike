const fs=require('node:fs');
const path=require('node:path');

const root=fs.realpathSync(path.join(__dirname,'..'));
const output=path.join(root,'dist');
const groups={
  'assets/ui-v2':['wood.png','wood-frame.png','button-frame.png','die-classic-white.png','lock.png'],
  'assets/ui-v2/adventure':["entry.png","elite.png","shop.png","rest.png","event.png","treasure.png","exit.png","done.png","next.png","won.png","lost.png","play.png","pause.png","expand.png","shrink.png","back.png","close.png","book.png","log.png","tools.png","reset.png","save.png","target.png","hit.png","heavy.png","block.png","heal.png","charge.png","weak.png","altarForest.webp","altarMine.webp","cacheMine.webp","cacheRoad.webp","fountain.webp","herbalist.webp","smith.webp","open.webp"],
  'assets/ui-v2/hud':['heart','sword','shield','weak','counter','cancel','charge','heavy-attack','dual-attack','attack-defense','hp-frame'].map(id=>id+'.png'),
  'assets/ui-v2/items':['gold','potionHealth','potionShield','potionLuck','potionChange','potionPower','seal','ring','bastion','goldDie','necklace','charm','strap','medal'].map(id=>id+'.png'),
  'assets/ui-v2/popups':['popups.css'],
  'assets/ui-v2/skills':['firstAid','ironStance','fury','charge','oath','crush','regroup','unyielding','slash','guard','bash','shieldBash','weaken','pierce','flurry','counter','will','disarm','flow','dominate'].map(id=>id+'.png'),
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
