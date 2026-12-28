const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../data/balance');
require('../data/expedition');
require('../data/adventure');
require('../data/tutorial');
for (const module of ['dice','hands','effects','loadout','items','monster','battle-log','battle','expedition','sites','tutorial','debug'])
  require('../core/'+module);
const Q=globalThis.DQ;
function equip(...ids) {
  const build=Q.loadout();
  for (const id of ids) assert.ok(Q.replaceSkill(build,id,Q.skillSlots(build,id)[0]));
  return build.skills;
}
function battle(initial={},id='minotaur') {
  const b=new Q.Battle(id,()=>0,()=>0,initial);
  b.settle();
  return b;
}
function hand(b,id,edits={}) {
  Q.debug.change(b,{dice:Q.debug.examples[id],...edits});
}
function play(b,id) {
  const action=b.use(id);
  assert.ok(action,id);
  const events=[...action];
  b.settle();
  return events;
}
const preview=(b,id)=>b.skills.find(s=>s.id===id);

test('첫 턴 유물은 초기화 후 한 번 발동하고 다음 전투에서 다시 발동한다',()=>{
  const b=battle({relics:['bastion','loaded']});
  assert.deepEqual([b.hero.block,b.left],[8,3]);
  hand(b,'yacht');
  play(b,'dominate');
  assert.deepEqual([b.hero.block,b.left,b.extra],[8,2,true]);
  play(b,'slash');
  assert.deepEqual([b.hero.block,b.left,b.stats.turns],[0,2,2]);
  assert.equal(b.log.filter(e=>e.type==='유물 발동').length,2);
  assert.equal(battle(b.build).hero.block,8);
  assert.equal(Q.addRelic(b.build,'bastion'),false);
});

test('트리플 인장과 원 페어 방패 끈은 사용한 스킬 조건으로 발동한다',()=>{
  const b=battle({relics:['seal','strap']});
  hand(b,'full');
  assert.equal(preview(b,'bash').relicBlock,0);
  assert.equal(preview(b,'pierce').relicBlock,3);
  assert.equal(preview(b,'guard').relicBlock,3);
  play(b,'guard');
  assert.equal(b.hero.hp,50); // 강한 원 페어의 방어 10 + 끈 3
  assert.deepEqual(b.log.filter(e=>e.relicId).map(e=>e.relicId),['strap']);
  hand(b,'full');
  play(b,'pierce');
  assert.equal(b.exportLog().balance.skills.pierce.block,3);
});

test('질풍 반지, 용기 목걸이, 힘 포션은 증가율을 합산해 각 타격에 적용한다',()=>{
  const b=battle({hp:15,relics:['gale','courage'],potions:['power']});
  hand(b,'small',{index:1});
  assert.equal(preview(b,'flurry').damage,6);
  assert.equal(preview(b,'bash').modifiers.some(m=>m.id==='gale'),false);
  assert.ok(b.usePotion(0));
  assert.equal(preview(b,'flurry').damage,9);
  const hits=play(b,'flurry').filter(e=>e.type==='impact');
  assert.deepEqual(hits.map(e=>e.amount),[9,9,9]);
  assert.equal(b.effects.power,0);
  assert.equal(b.log.filter(e=>e.relicId==='gale').length,1);
  assert.equal(b.log.filter(e=>e.relicId==='courage').length,1);
  assert.equal(preview(battle({hp:16,relics:['courage']}),'slash').damage,5);
});

test('결투자 휘장의 기본 피해와 모험가 부적의 승리 회복',()=>{
  const b=battle({hp:48,relics:['duel','charm']});
  hand(b,'four',{enemyHp:22});
  assert.equal(preview(b,'disarm').damage,22);
  play(b,'disarm');
  assert.equal(b.result,'승리');
  assert.equal(b.stats.healing,2);
  assert.equal(b.hero.hp,50);
  assert.deepEqual(b.log.filter(e=>e.relicId).map(e=>e.relicId),['duel','charm']);
  const dead=battle({hp:1,relics:['charm']});
  play(dead,'slash');
  assert.equal(dead.stats.healing,0);
});

test('포션 슬롯과 소모, 체력 상한, 추가 턴 중복 제한, 다음 턴 초기화',()=>{
  const b=battle({hp:45,potions:['health','shield','luck']});
  assert.equal(Q.addPotion(b.build,'power'),false);
  assert.ok(b.usePotion(0));
  assert.deepEqual([b.hero.hp,b.stats.healing,b.build.potions.length,b.ready],[50,5,2,true]);
  hand(b,'yacht');
  play(b,'dominate');
  assert.equal(b.usePotion(0),false);
  play(b,'slash');
  assert.ok(b.usePotion(0));
  assert.equal(b.hero.block,12);
  play(b,'slash');
  assert.equal(b.hero.block,0);
  assert.ok(b.usePotion(0));
  assert.equal(b.left,3);
  play(b,'slash');
  assert.equal(b.left,2);
});

test('변화 포션은 확정 전 소모하지 않고 고정 눈과 미리보기를 갱신한다',()=>{
  const b=battle({potions:['change']});
  hand(b,'small',{dice:[1,2,3,4,4]});
  b.toggle(4);
  assert.equal(preview(b,'flow').enabled,false);
  assert.equal(b.usePotion(0),false);
  assert.equal(b.usePotion(0,{index:4,face:7}),false);
  assert.equal(b.build.potions.length,1);
  assert.ok(b.usePotion(0,{index:4,face:5}));
  assert.equal(b.dice.locked[4],true);
  assert.equal(preview(b,'flow').enabled,true);
  assert.equal(b.build.potions.length,0);
});

test('힘 포션이 방어 스킬에서 소멸하고 반격 및 추가 턴에는 남지 않는다',()=>{
  const b=battle({potions:['power','power']});
  b.usePotion(0);
  hand(b,'full');
  const counter=play(b,'counter').find(e=>e.counter && e.type==='impact');
  assert.equal(counter.amount,10);
  assert.equal(b.effects.power,0);
  b.usePotion(0);
  hand(b,'yacht');
  assert.equal(preview(b,'dominate').damage,47);
  play(b,'dominate');
  assert.equal(b.effects.power,0);
  assert.equal(preview(b,'slash').damage,5);
});

test('스킬 교체는 장착 수와 족보 슬롯을 유지하고 빠진 기본 스킬은 후보로 돌아온다',()=>{
  const build=Q.loadout();
  assert.equal(Q.replaceSkill(build,'firstAid',0),null);
  assert.equal(Q.replaceSkill(build,'slash',1),null);
  assert.equal(Q.replaceSkill(build,'crush',1),null);
  const slot=Q.skillSlots(build,'firstAid')[0];
  assert.ok(Q.replaceSkill(build,'firstAid',slot));
  assert.equal(build.skills.length,12);
  assert.equal(Q.replaceSkill(build,'firstAid',2),null);
  assert.ok(Q.skillSlots(build,'guard').includes(slot));
  assert.ok(Q.replaceSkill(build,'guard',slot));
  assert.equal(build.skills[0],'slash');
});

test('응급처치와 철벽 자세에 족보 보정을 적용한다',()=>{
  const b=battle({hp:30,skills:equip('firstAid','ironStance')});
  hand(b,'pair',{index:1});
  assert.equal(preview(b,'firstAid').heal,5);
  play(b,'firstAid');
  assert.equal(b.hero.hp,35);
  hand(b,'two',{index:0});
  assert.equal(preview(b,'ironStance').block,13);
  play(b,'ironStance');
  assert.equal(b.hero.hp,35);
});

test('맹렬한 일격은 공격에서만 소비하고 재사용 시 한 번 갱신한다',()=>{
  const b=battle({skills:equip('fury')});
  hand(b,'triple',{index:1});
  play(b,'fury');
  hand(b,'pair',{index:1});
  play(b,'guard');
  assert.equal(b.effects.nextAttack,0.4);
  hand(b,'triple',{index:1});
  assert.equal(preview(b,'fury').damage,16);
  play(b,'fury');
  assert.equal(b.effects.nextAttack,0.4);
  assert.equal(preview(b,'slash').damage,7);
  play(b,'slash');
  assert.equal(b.effects.nextAttack,0);
});

test('돌진과 수호자의 맹세는 다음 일반 턴에 적용되고 한 번 소모된다',()=>{
  const b=battle({skills:equip('charge','oath')});
  hand(b,'small',{index:1,heroBlock:9});
  const expected=preview(b,'charge').nextBlock;
  play(b,'charge');
  assert.equal(b.hero.block,expected);
  hand(b,'full',{index:0});
  play(b,'oath');
  assert.equal(b.hero.block,expected+10-12);
  play(b,'slash');
  assert.equal(b.hero.block,0);
});

test('분쇄는 방어력을 제거하고 전열 정비는 다음 일반 턴 리롤을 2회 준다',()=>{
  const b=battle({skills:equip('crush','regroup')});
  hand(b,'four',{index:1,enemyBlock:30});
  const amount=preview(b,'crush').damage;
  play(b,'crush');
  assert.equal(b.stats.dealt,amount);
  assert.equal(b.log.find(e=>e.type==='방어력 제거').removed,30);
  hand(b,'large',{index:1});
  play(b,'regroup');
  assert.equal(b.left,4);
  play(b,'slash');
  assert.equal(b.left,2);
});

test('불굴의 전사는 결정타에서도 회복하고 추가 턴을 만들지 않는다',()=>{
  const b=battle({hp:20,skills:equip('unyielding'),relics:['charm']});
  hand(b,'yacht',{enemyHp:2,dice:[6,6,6,6,6]});
  play(b,'unyielding');
  assert.deepEqual([b.result,b.hero.hp,b.stats.healing,b.stats.extraTurns],['승리',43,23,0]);
  assert.equal(b.exportLog().balance.skills.unyielding.healing,19);
});

test('던전은 보상과 휴식을 거치고 체력과 빌드만 계승한다',()=>{
  let t=0;
  const run=new Q.Expedition(()=>0,()=>t);
  assert.ok(run.enterRegion('forest'));
  assert.equal(run.enterRegion('mine'),false);
  assert.equal(run.moveTo('s2a'),false);
  assert.ok(run.moveTo('s1a'));
  let b=run.arrive();
  assert.equal(b.id,'slime');
  assert.equal(run.advance(),false);
  b.settle();
  b.pause(true);
  t+=500;
  b.pause(false);
  t+=1000;
  hand(b,'pair',{heroHp:24,heroBlock:40,enemyHp:0});
  assert.ok(run.conclude(b));
  assert.equal(run.conclude(b),false);
  assert.equal(run.elapsed,1000);
  assert.equal(run.advance(),false);
  assert.equal(run.gold,55);
  const reward=run.reward;
  assert.equal(new Set(reward.options).size,3);
  assert.ok(reward.options.every(id=>!run.build.skills.includes(id)));
  const skill=reward.options[0], slot=Q.skillSlots(run.build,skill)[0];
  assert.equal(run.claim(skill,0),false);
  assert.ok(run.claim(skill,slot));
  assert.equal(run.advance(),false);
  assert.ok(run.claim(reward.options[0]));
  assert.ok(run.advance());
  assert.equal(run.moveTo('s1b'),false);
  assert.equal(run.moveTo('s2c'),false);
  assert.ok(run.moveTo('s2a'));
  run.arrive();
  assert.equal(run.site.kind,'rest');
  assert.equal(Q.resolveSite(run,'rest').healed,15);
  assert.equal(Q.resolveSite(run,'rest'),null);
  assert.ok(run.advance());
  assert.ok(run.moveTo('s3a'));
  b=run.arrive();
  assert.equal(b.id,'slime');
  assert.deepEqual([b.hero.hp,b.hero.block,b.left,b.build.skills[slot],b.build.potions.length],[39,0,2,skill,1]);
  b.settle();
  assert.ok(b.usePotion(0));
  hand(b,'pair',{heroHp:20,enemyHp:0});
  assert.ok(run.conclude(b));
  assert.ok(run.claim());
  assert.ok(run.claim());
  assert.ok(run.advance());
  assert.ok(run.moveTo('exit'));
  assert.equal(run.phase,'regions');
  assert.ok(run.enterRegion('mine'));
  assert.ok(run.moveTo('s1a'));
  b=run.arrive();
  assert.equal(b.id,'skeleton');
  b.settle();
  hand(b,'pair',{enemyHp:0});
  assert.ok(run.conclude(b));
  const relic=run.reward.options[0];
  assert.ok(run.claim(relic));
  assert.ok(run.advance());
  assert.ok(run.moveTo('s2a'));
  run.arrive();
  assert.equal(run.site.kind,'treasure');
  assert.equal(Q.resolveSite(run,'gold'),null);
  assert.ok(Q.openTreasure(run));
  assert.equal(Q.openTreasure(run),false);
  assert.ok(Q.resolveSite(run,'gold'));
  assert.ok(run.advance());
  assert.ok(run.moveTo('s3a'));
  b=run.arrive();
  assert.equal(b.id,'skeleton');
  b.settle();
  hand(b,'pair',{enemyHp:0});
  assert.ok(run.conclude(b));
  assert.ok(run.claim());
  assert.ok(run.advance());
  assert.ok(run.moveTo('exit'));
  b=run.arrive();
  assert.equal(b.id,'minotaur');
  assert.equal(b.hero.hp,20);
  assert.ok(b.build.relics.includes(relic));
  b.settle();
  hand(b,'pair',{enemyHp:0});
  assert.ok(run.conclude(b));
  const log=run.exportLog();
  assert.equal(log.result,'승리');
  assert.equal(log.battles.length,5);
  assert.equal(log.skillChanges.length,1);
  assert.equal(log.potionsUsed.length,1);
  assert.equal(log.stage,7);
  assert.equal(log.healing,26);
  assert.equal(log.gold,200);
  assert.deepEqual(log.routes,['forest','mine']);
  assert.equal(log.regionsCompleted,2);
  assert.deepEqual(log.regions.map(r=>[r.hpBefore,r.hpAfter]),[[50,20],[20,20]]);
  assert.equal(log.regions[0].battleMs,1000);
  assert.equal(log.regions[0].skillChanges[0].skillId,skill);
  assert.deepEqual(log.regions[1].relicsAcquired,[relic]);
  assert.deepEqual(log.battles.map(b=>b.nodeId),['s1a','s3a','s1a','s3a','boss']);
  assert.equal(log.finalLocation.nodeId,'boss');
  assert.equal(log.finalLocation.area,3);
  assert.equal(log.pathChoices.at(-1).fromNodeId,'s3a');
});

test('세 지역의 모든 경로가 출구에 연결되고 같은 지역을 다시 시작할 수 있다',()=>{
  for (const region of Q.adventure.regions) {
    assert.deepEqual(Q.validateRegion(region),[]);
    function paths(id) {
      if (id===region.end) return 1;
      assert.ok(region.nodes[id].next.length);
      return region.nodes[id].next.reduce((sum,next)=>sum+paths(next),0);
    }
    assert.equal(paths(region.start),7);
  }
  const run=new Q.Expedition(()=>0,()=>0,{regionCount:3,hp:22});
  for (let area=0;area<3;area++) {
    assert.equal(run.offers.length,3);
    assert.ok(run.enterRegion('road'));
    assert.equal(run.nodeId,'entry');
    assert.equal(run.regionVisit.stages.length,0);
    for (const nodeId of ['s1a','s2a','s3a']) {
      assert.ok(run.moveTo(nodeId));
      assert.equal(run.moveTo('exit'),false);
      const battle=run.arrive();
      if (battle) {
        battle.settle();
        hand(battle,'pair',{enemyHp:0});
        assert.ok(run.conclude(battle));
        assert.ok(run.claim());
        assert.ok(run.claim());
      } else if (run.site.kind==='event') {
        assert.equal(run.site.id,'smith');
        assert.ok(Q.skipSite(run));
      } else {
        assert.equal(run.site.kind,'shop');
        assert.ok(Q.skipSite(run));
      }
      assert.ok(run.advance());
    }
    assert.ok(run.moveTo('exit'));
  }
  assert.equal(run.arrive().hero.hp,22);
  assert.deepEqual(run.exportLog().routes,['road','road','road']);
  assert.equal(run.exportLog().testAdjusted,true);
});

test('탐험 테스트의 지도 이동, 완료, 초기화는 기록에 표시된다',()=>{
  const run=new Q.Expedition(()=>0,()=>0,{regionCount:1,hp:30});
  assert.ok(Q.debug.move(run,0,'mine','s2c','jump'));
  run.arrive();
  assert.equal(run.site.kind,'treasure');
  assert.ok(Q.openTreasure(run));
  assert.ok(Q.debug.move(run,0,'mine',null,'reset'));
  assert.equal(run.nodeId,'entry');
  assert.equal(run.regionVisit.stages.length,0);
  assert.ok(Q.debug.move(run,0,'mine',null,'complete'));
  assert.equal(run.arrive().id,'minotaur');
  assert.ok(run.exportLog().testAdjusted);
  assert.ok(run.exportLog().regions.every(region=>region.test));
});

test('포션 한도에서 교체 확정이 필요하며 중복 유물이 후보에서 빠진다',()=>{
  const build=Q.loadout({potions:['health','luck','power'],relics:Object.keys(Q.relics).slice(0,7)});
  const relicReward=new Q.Rewards('relic',build,()=>0);
  assert.deepEqual(relicReward.options,['duel']);
  assert.ok(relicReward.choose('duel'));
  assert.deepEqual(new Q.Rewards('relic',build,()=>0).options,[]);
  const potionReward=new Q.Rewards('potion',build,()=>0.65);
  const id=potionReward.options[0];
  assert.equal(potionReward.choose(id),null);
  assert.deepEqual(build.potions,['health','luck','power']);
  assert.equal(potionReward.choose(id,1).replaced,'luck');
  assert.equal(build.potions[1],id);
  assert.equal(build.potions.length,3);
});

test('패배하면 보상 없이 종료하고 새 도전은 처음 상태에서 시작한다',()=>{
  const run=new Q.Expedition(()=>0);
  run.enterRegion('forest');
  run.moveTo('s1a');
  const b=run.arrive();
  b.settle();
  Q.debug.build(b,'addRelic','seal');
  Q.debug.build(b,'addPotion','change');
  hand(b,'pair',{heroHp:0});
  assert.ok(run.conclude(b));
  assert.equal(run.result,'패배');
  assert.equal(run.advance(),false);
  assert.equal(run.claim(),false);
  const rerun=new Q.Expedition(()=>0);
  assert.equal(rerun.gold,30);
  rerun.enterRegion('forest');
  rerun.moveTo('s1a');
  const fresh=rerun.arrive();
  assert.equal(fresh.id,'slime');
  assert.equal(fresh.hero.hp,50);
  assert.deepEqual(fresh.build,Q.loadout());
});

test('현재 전투의 테스트 초기화는 전투 진입 시점의 체력과 포션을 복원한다',()=>{
  const run=new Q.Expedition(()=>0);
  run.hp=35;
  run.build.potions.push('shield');
  run.enterRegion('forest');
  run.moveTo('s1a');
  const b=run.arrive();
  b.settle();
  b.usePotion(0);
  play(b,'slash');
  const reset=run.restartBattle();
  assert.deepEqual([reset.id,reset.hero.hp,reset.hero.block,reset.left],['slime',35,0,2]);
  assert.deepEqual(reset.build.potions,['shield']);
  assert.equal(run.testAdjusted,true);
});

test('일반 모험의 첫 교전은 원본 몬스터 수치와 보상을 사용한다',()=>{
  const run=new Q.Expedition(()=>0,()=>0);
  run.enterRegion('mine');
  run.moveTo('s1a');
  const b=run.arrive();
  assert.equal(b.enemy.hp,95);
  assert.deepEqual(b.enemy.pattern,[{block:10},{damage:12},{damage:8,block:5}]);
  assert.equal(run.stage.reward,'relic');
  assert.equal(run.restartBattle().enemy.hp,95);
});

function visit(kind,{gold=30,hp=50,build={}}={}) {
  const run=new Q.Expedition(()=>0,()=>0,{gold,hp});
  run.build=Q.loadout(build);
  run.travel({kind});
  run.arrive();
  return run;
}
test('상점은 고정 재고, 골드, 장착·보유 제한을 지키며 확정 때만 결제한다',()=>{
  const run=visit('shop',{gold:140,build:{potions:['health','luck','shield'],relics:['seal']}});
  const {choices}=run.site;
  assert.deepEqual(choices.map(c=>c.item),['relic','potion','potion','skill','skill']);
  assert.ok(choices.every(c=>!['seal','slash'].includes(c.options[0])));
  const potion=choices[1], skill=choices[3];
  assert.equal(Q.resolveSite(run,potion.id,potion.options[0]),null);
  assert.equal(run.gold,140);
  assert.equal(Q.resolveSite(run,skill.id,skill.options[0],0),null);
  assert.equal(run.gold,140);
  assert.ok(Q.resolveSite(run,potion.id,potion.options[0],1));
  assert.equal(run.gold,115);
  assert.equal(Q.resolveSite(run,potion.id,potion.options[0],1),null);
  assert.ok(Q.resolveSite(run,skill.id,skill.options[0],Q.skillSlots(run.build,skill.options[0])[0]));
  assert.equal(run.gold,70);
  assert.ok(Q.resolveSite(run,choices[0].id,choices[0].options[0]));
  assert.equal(run.gold,10);
  assert.equal(Q.resolveSite(run,choices[2].id,choices[2].options[0],0),null);
  assert.equal(run.site.choices,choices);
  assert.ok(Q.skipSite(run));
  assert.equal(Q.resolveSite(run,choices[2].id,choices[2].options[0],0),null);
});

test('랜덤 이벤트의 비용과 후보, 보물 보상, 휴식의 상한과 1회 제한',()=>{
  const altar=visit('event',{hp:10,gold:29});
  assert.equal(altar.site.id,'altar');
  assert.equal(Q.resolveSite(altar,'offering',altar.site.choices[0].options[0]),null);
  assert.equal(Q.resolveSite(altar,'prayer'),null);
  assert.deepEqual([altar.hp,altar.gold],[10,29]);
  const full=visit('event',{hp:10,build:{relics:Object.keys(Q.relics)}});
  assert.equal(full.site.choices[0].options.length,0);
  const prayer=Q.resolveSite(full,'prayer');
  assert.deepEqual([prayer.before,prayer.after,prayer.price,prayer.healed],[{gold:30,hp:10},{gold:0,hp:25},30,15]);
  assert.equal(full.hp,25);
  assert.equal(Q.resolveSite(full,'prayer'),null);
  const smith=visit('event',{gold:30});
  assert.ok(Q.debug.setSite(smith,'event','smith'));
  const option=smith.site.choices[0];
  assert.equal(option.options.length,3);
  assert.equal(Q.resolveSite(smith,option.id,option.options[0],0),null);
  assert.equal(smith.gold,30);
  assert.ok(Q.resolveSite(smith,option.id,option.options[0],Q.skillSlots(smith.build,option.options[0])[0]));
  assert.equal(smith.gold,0);
  const chest=visit('treasure',{build:{potions:['power','shield','luck']}});
  Q.openTreasure(chest);
  assert.equal(Q.resolveSite(chest,'potion','health'),null);
  const potion=Q.resolveSite(chest,'potion','health',2);
  assert.deepEqual([potion.reward.id,potion.reward.replaced,potion.potionSlot,chest.build.potions[2]],['health','luck',2,'health']);
  assert.equal(Q.resolveSite(chest,'gold'),null);
  assert.equal(chest.gold,30);
  const rest=visit('rest',{hp:47});
  assert.equal(Q.resolveSite(rest,'rest').healed,3);
  assert.equal(rest.hp,50);
  assert.equal(Q.resolveSite(rest,'rest'),null);
});

test('한 훈련 전투에서 안내를 완료하고 실제 모험과 다른 굴림을 사용한다',()=>{
  const tutorial=new Q.Tutorial(()=>0.99);
  const b=tutorial.battle;
  const act=id=>{
    assert.ok(tutorial.canSkill(id));
    play(b,id);
    tutorial.afterSkill(id);
  };
  b.settle();
  assert.equal(tutorial.phase,'rollIntro');
  assert.ok(tutorial.advanceExplanation());
  assert.equal(tutorial.advanceExplanation(),false);
  assert.equal(tutorial.canSkill('slash'),false);
  act('bash');
  assert.deepEqual([b.stats.turns,b.hero.hp,b.enemy.hp],[2,48,35]);
  assert.equal(tutorial.inspect('count'),false);
  assert.ok(tutorial.inspect('intent'));
  act('guard');
  assert.deepEqual([b.stats.turns,b.hero.hp,b.enemy.hp],[3,48,35]);
  assert.deepEqual(b.dice.values,[4,4,1,3,6]);
  assert.equal(tutorial.canRoll(),false);
  assert.equal(tutorial.toggle(4),false);
  assert.ok(tutorial.toggle(0));assert.ok(tutorial.toggle(1));
  assert.equal(tutorial.phase,'release');
  assert.ok(tutorial.toggle(0));
  assert.equal(b.dice.locked[0],false);
  assert.equal(tutorial.phase,'relock');
  assert.ok(tutorial.toggle(0));
  assert.equal(b.left,2);
  assert.equal(tutorial.canRoll(),false);
  assert.ok(tutorial.advanceExplanation());
  assert.ok(tutorial.reroll());
  assert.equal(tutorial.canRoll(),false);
  b.settle();
  assert.deepEqual(b.dice.values,[4,4,4,2,5]);
  assert.deepEqual(b.dice.locked,[true,true,false,false,false]);
  assert.equal(b.left,1);
  assert.equal(tutorial.phase,'handGuide');
  assert.equal(tutorial.canSkill('pierce'),false);
  assert.ok(tutorial.inspect('handGuide'));
  assert.equal(tutorial.phase,'finishHand');
  act('pierce');
  assert.equal(tutorial.phase,'free');
  assert.equal(tutorial.message,undefined);
  assert.deepEqual([b.stats.turns,b.hero.hp,b.enemy.hp],[4,46,22]);
  assert.deepEqual(b.dice.values,[6,6,6,6,6]);
  assert.ok(tutorial.canRoll());
  b.hero.hp=1;
  for (let i=0;i<5 && !b.result;i++) {
    assert.equal(b.intent.damage,4);
    act('slash');
  }
  assert.equal(b.hero.hp,1);
  assert.equal(b.result,'승리');
  const real=new Q.Expedition(()=>0);
  real.enterRegion('forest');
  real.moveTo('s1a');
  assert.deepEqual(real.arrive().dice.values,[1,1,1,1,1]);
  assert.deepEqual(real.build,Q.loadout());
  assert.equal(real.gold,30);
});

test('몬스터의 제자리 연속 공격이 끝난 뒤 반격한다',()=>{
  const b=battle({},'goblin');
  hand(b,'full',{index:2,heroBlock:0});
  const events=play(b,'counter');
  assert.deepEqual(events.filter(e=>e.who==='enemy').map(e=>e.type),['windup','impact','impact']);
  const hits=events.filter(e=>e.who==='enemy' && e.type==='impact');
  assert.deepEqual(hits.map(e=>[e.amount,e.absorbed,e.comboHit]),[[6,6,1],[6,6,2]]);
  assert.ok(events.indexOf(hits[1])<events.findIndex(e=>e.type==='windup' && e.counter===true));
  const doomed=battle({hp:4},'goblin');
  hand(doomed,'pair',{index:2});
  const fatal=play(doomed,'slash').filter(e=>e.type==='impact' && e.who==='enemy');
  assert.equal(fatal.length,1);
  assert.equal(fatal[0].comboHit,1);
  assert.equal(doomed.result,'패배');
});
