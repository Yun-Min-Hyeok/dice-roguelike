const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../data/balance');
require('../data/expedition');
for (const mod of ['dice','hands','effects','loadout','items','monster','battle-log','battle','expedition','debug']) require('../core/'+mod);
const Q=globalThis.DQ;
const make=(enemy='slime',random=()=>0,now=()=>0)=>{
  const b=new Q.Battle(enemy,random,now);
  b.settle();
  return b;
};
const set=(b,hand,values={})=>Q.debug.change(b,{dice:Q.debug.examples[hand],...values});
function play(b,id) {
  const events=b.use(id);
  assert.ok(events,id+' 사용 가능');
  const steps=[...events];
  b.settle();
  return steps;
}
test('스킬 12종의 기본 위력과 전투 적용 수치',()=>{
  const expected = {
    slash:[5], guard:[0,8], bash:[8], shieldBash:[8,5], weaken:[8], pierce:[12],
    flurry:[5,0,0,0,3], counter:[0,16,0,10], will:[0,8,8],
    disarm:[16], flow:[16], dominate:[25]
  };
  for (const skill of Q.skills) {
    const base = expected[skill.id];
    assert.deepEqual([skill.damage||0,skill.block||0,skill.heal||0,skill.counter||0,skill.hits||1],
      [base[0],base[1]||0,base[2]||0,base[3]||0,base[4]||1]);
    const b=make('minotaur');
    set(b,skill.hand,{heroHp:30});
    const preview=b.skills.find(s=>s.id===skill.id);
    play(b,skill.id);
    const total=b.exportLog().balance.skills[skill.id];
    assert.equal(total.uses,1);
    assert.equal(total.damage,(preview.damage||0)*(preview.hits||1)+(preview.counter||0));
    assert.equal(total.block,preview.block||0);
    assert.equal(total.healing,preview.heal||0);
  }
});
test('고정, 해제, 전체 고정, 남은 횟수와 중복 굴림',()=>{
  let calls=0;
  const b=make('slime',()=>calls++<5?0:.99);
  b.toggle(0); b.toggle(1); b.toggle(1);
  assert.equal(b.reroll(),true);
  assert.equal(b.reroll(),false);
  assert.equal(b.use('slash'),null);
  assert.deepEqual(b.dice.values,[1,6,6,6,6]);
  assert.equal(calls,9);
  b.settle();
  for(let i=1;i<5;i++) b.toggle(i);
  assert.equal(b.reroll(),false);
  assert.equal(b.left,1);
  b.toggle(0); b.reroll(); b.settle();
  assert.equal(b.reroll(),false);
  assert.equal(b.stats.rerolls,2);
  play(b,'slash');
  assert.ok(!b.dice.locked.includes(true));
  assert.equal(b.left,2);
});
test('7,776개 순열과 모든 부분집합을 대조해 족보 및 최강 조합 검증',()=>{
  const sum=a=>a.reduce((x,y)=>x+y,0);
  for(let k=0;k<6**5;k++) {
    const dice=Array.from({length:5},(_,i)=>1+Math.floor(k/(6**i))%6);
    const expected={};
    for(let mask=1;mask<32;mask++) {
      const d=dice.filter((v,i)=>mask & 1<<i).sort();
      const n=d.length, distinct=new Set(d).size;
      const freq=d.filter(v=>v===d[0]).length;
      let key;
      if(distinct===1) key=[null,null,'pair','triple','four','yacht'][n];
      if(distinct===2&&freq===2&&n===4) key='two';
      if(distinct===2&&[2,3].includes(freq)&&n===5) key='full';
      if(distinct===n&&d[n-1]-d[0]===n-1&&n>=4) key=n===4?'small':'large';
      if(key&&(!expected[key]||sum(d)>sum(expected[key]))) expected[key]=d;
    }
    const actual=Q.combinations(dice);
    assert.deepEqual(actual,expected);
    for (const s of Q.skills) {
      const p=Q.preview(s,actual,false,dice);
      const d=expected[s.hand];
      assert.equal(p.enabled,!s.hand||!!d);
      assert.equal(new Set(p.slots).size,p.slots.length);
      assert.deepEqual(p.slots.map(i=>dice[i]).sort(),d||[]);
      if(!d) continue;
      for(const key of ['damage','block','counter','heal']) {
        // 정수 분수식으로 부동 소수점 반올림 오차도 검출한다.
        if(s[key]) assert.equal(p[key],Math.floor((s[key]*(65*d.length+10*sum(d))+50*d.length)/(100*d.length)));
      }
    }
  }
});
test('풀 하우스 중첩과 주사위 평균',()=>{
  const b=make();
  set(b,'full');
  assert.deepEqual(b.hands,{pair:[6,6],two:[2,2,6,6],triple:[2,2,2],full:[2,2,2,6,6]});
  assert.deepEqual(b.skills.slice(1,5).map(s=>s.average),[6,6,4,2]);
  assert.equal(b.skills[7].average,3.6);
  assert.equal(b.skills[2].damage,10);
  assert.equal(b.skills[0].damage,5);
  assert.equal(b.use('dominate'),null);
});
test('중복 명령을 잠그고 한 턴에 한 번만 공격',()=>{
  const b=make();
  const steps=b.use('slash');
  assert.equal(b.use('slash'),null);
  assert.equal(b.reroll(),false);
  assert.equal([...steps].filter(e=>e.type==='impact').length,2);
  assert.equal(b.use('slash'),null);
  assert.equal(b.stats.turns,2);
  assert.equal(b.hero.hp,45);
});
test('방패 방어, 강타, 방패 강타 및 일반 턴의 방어력 소멸',()=>{
  const b=make('goblin');
  set(b,'pair');
  play(b,'guard');
  assert.deepEqual([b.hero.hp,b.hero.block],[50,0]);
  set(b,'pair');play(b,'bash');
  assert.equal(b.enemy.hp,40);
  set(b,'two');play(b,'shieldBash');
  // 3,3,6,6 평균 4.5 → 110% 적용 후 방어 6, 피해 9.
  assert.equal(b.hero.hp,44);
  assert.equal(b.enemy.hp,31);
});
test('반격은 방어 초과 피해를 받아도 한 번 발생',()=>{
  const b=make('minotaur');
  set(b,'full',{index:2});
  play(b,'counter');
  assert.equal(b.hero.hp,42);
  assert.equal(b.enemy.hp,150);
  assert.equal(b.effects.counter,0);
});
test('다단 공격을 전부 막아도 반격은 한 번',()=>{
  const b=make('goblin');
  set(b,'full',{index:2});
  play(b,'counter');
  assert.equal(b.hero.hp,50);
  assert.equal(b.log.filter(e=>e.type==='반격').length,1);
  assert.equal(b.enemy.hp,40);
});
test('반격으로 처치하면 즉시 전투 종료',()=>{
  const b=make('slime');
  set(b,'full',{enemyHp:1});
  play(b,'counter');
  assert.equal(b.result,'승리');
  assert.equal(b.stats.turns,1);
  assert.equal(b.stats.dealt,1);
  assert.equal(b.index,0);
  assert.equal(b.log.at(-1).type,'승리');
});
test('방어나 힘 모으기에는 반격하지 않고 상태 만료',()=>{
  for(const id of ['goblin','slime']) {
    const b=make(id);
    set(b,'full',{index:1});
    play(b,'counter');
    assert.equal(b.stats.dealt,0);
    assert.equal(b.effects.counter,0);
  }
});
test('집중 타격은 기존 방어력을 보존한 채 체력에 피해',()=>{
  const b=make();
  set(b,'triple',{enemyBlock:10});
  const steps=b.use('pierce');
  for(const e of steps) if(e.type==='impact') break;
  assert.equal(b.enemy.block,10);
  assert.equal(b.enemy.hp,16);
});
test('3연타의 개별 흡수, 초과 피해 및 처치 시 조기 종료',()=>{
  const b=make();
  set(b,'small',{enemyBlock:6});
  const combo=play(b,'flurry').filter(e=>e.who==='hero');
  assert.deepEqual(combo.map(e=>e.type),['windup','impact','impact','impact']);
  assert.deepEqual(combo.slice(1).map(e=>e.comboHit),[1,2,3]);
  assert.deepEqual(b.log.filter(e=>e.who==='hero').map(e=>e.lost),[0,4,5]);
  set(b,'large',{enemyHp:1,index:2});
  const impacts=play(b,'flurry').filter(e=>e.type==='impact');
  assert.equal(impacts.length,1);
  assert.equal(impacts[0].comboHit,1);
  assert.equal(b.stats.dealt,10);
  assert.equal(b.hero.hp,45);
  assert.equal(b.result,'승리');
});
test('무장 해제는 공격만 취소하며 패턴은 앞으로 진행',()=>{
  for(const [id,index,block] of [['skeleton',2,5],['goblin',2,0],['slime',1,5],['minotaur',1,0]]) {
    const b=make(id);
    set(b,'four',{index});
    play(b,'disarm');
    assert.equal(b.hero.hp,50);
    assert.equal(b.enemy.block,block);
    assert.equal(b.index,(index+1)%b.enemy.pattern.length);
    assert.equal(b.enemy.effects.cancel,false);
  }
});
test('약화는 한 행동에서 타격별로 적용한 뒤 소멸',()=>{
  const b=make('goblin');
  set(b,'triple',{index:1});
  Q.applyEnemyDebuff(b,'weak');
  assert.equal(b.enemy.effects.weak,0);
  set(b,'triple',{index:2});
  Q.applyEnemyDebuff(b,'weak');
  Q.applyEnemyDebuff(b,'weak');
  assert.equal(b.enemy.effects.weak,0.25);
  const events=play(b,'weaken');
  assert.equal(events.find(e=>e.type==='intent').text,'연속 공격 5 × 2');
  assert.equal(b.stats.taken,10);
  assert.equal(b.enemy.effects.weak,0);
  play(b,'slash');
  assert.equal(b.stats.taken,18);
});
test('굴림별 족보 변화, 스킬별 실적과 턴별 리롤을 내보낸다',()=>{
  const rolls=[.99,.99,0,.2,.4,.99,.6,.8];
  const b=make('minotaur',()=>rolls.shift()??0);
  b.toggle(0); b.toggle(1);
  b.reroll(); b.settle();
  const {handChanges}=b.log.find(e=>e.type==='다시 굴리기');
  assert.deepEqual(handChanges,{before:['원 페어'],after:['원 페어','트리플'],gained:['트리플'],lost:[]});
  play(b,'pierce');
  set(b,'yacht'); play(b,'dominate');
  set(b,'full',{heroHp:30}); play(b,'will');
  const {balance}=b.exportLog();
  assert.deepEqual(balance.turns.slice(0,3),[
    {turn:1,extra:false,rerolls:1,skillId:'pierce',remainingAtUse:1},
    {turn:2,extra:false,rerolls:0,skillId:'dominate',remainingAtUse:2},
    {turn:2,extra:true,rerolls:0,skillId:'will',remainingAtUse:2}
  ]);
  assert.deepEqual(balance.hands.triple,{name:'트리플',completions:4,uses:1});
  assert.deepEqual(balance.hands.full,{name:'풀 하우스',completions:0,uses:1});
  assert.equal(balance.skills.pierce.damage,15);
  assert.equal(balance.skills.will.healing,8);
  assert.equal(balance.testAdjusted,true);
});
test('적 방어력은 다음 적 행동까지 유지',()=>{
  const b=make('skeleton');
  play(b,'slash');
  assert.equal(b.enemy.block,10);
  play(b,'slash');
  assert.equal(b.enemy.hp,90);
  assert.equal(b.enemy.block,0);
  assert.equal(b.hero.hp,38);
});
test('회복 상한 및 사망 후 회복 불가',()=>{
  const b=make();
  set(b,'full',{heroHp:49});
  play(b,'will');
  assert.equal(b.hero.hp,50);
  assert.equal(b.log.find(e=>e.type==='효과').healed,1);
  assert.equal(Q.recover({hp:0,max:50},50),0);
});
test('추가 리롤은 다음 턴에만 사용',()=>{
  const b=make();
  set(b,'large');
  play(b,'flow');
  assert.equal(b.left,3);
  assert.equal(b.effects.bonus,0);
  play(b,'slash');
  assert.equal(b.left,2);
});
test('추가 턴은 효과와 예고 유지, 연쇄 발동 금지, 다음 주기에는 재사용',()=>{
  const b=make('minotaur');
  set(b,'yacht',{heroBlock:9,left:0});
  b.toggle(1);
  play(b,'dominate');
  assert.equal(b.index,0);
  assert.equal(b.hero.block,9);
  assert.equal(b.hero.hp,50);
  assert.equal(b.stats.extraTurns,1);
  assert.equal(b.left,2);
  assert.ok(!b.dice.locked.includes(true));
  assert.equal(b.use('dominate'),null);
  play(b,'bash');
  assert.equal(b.hero.hp,47);
  assert.equal(b.index,1);
  assert.equal(b.stats.turns,2);
  play(b,'dominate');
  assert.equal(b.stats.extraTurns,2);
});
test('사망 시 후속타, 반격, 새 턴 없음',()=>{
  const b=make('minotaur');
  set(b,'full',{heroHp:1,index:2});
  play(b,'counter');
  assert.equal(b.result,'패배');
  assert.equal(b.stats.dealt,0);
  assert.equal(b.stats.turns,1);
  assert.equal(b.use('slash'),null);
  const g=make('goblin');
  set(g,'pair',{heroHp:3,index:2});
  play(g,'slash');
  assert.equal(g.log.filter(e=>e.who==='enemy').length,1);
});

test('개체별 대상 검증은 선택 확정 전 자원을 소비하지 않는다',()=>{
  const b=new Q.Battle('slime',()=>0,()=>0,{enemies:[Q.enemies.slime,Q.enemies.goblin]});
  b.settle();
  set(b,'triple');
  const ids=b.enemies.map(enemy=>enemy.unitId);
  const before=b.dice.values.slice(), left=b.left;
  assert.deepEqual(b.targetPlan(Q.skillCatalog.weaken),{ids,manual:true});
  assert.equal(b.use('weaken'),null);
  assert.equal(b.use('weaken','unknown'),null);
  assert.deepEqual([b.dice.values,b.left,b.ready],[before,left,true]);
  const events=b.use('weaken',ids[1]);
  assert.equal(b.use('slash',ids[0]),null);
  const hits=[...events].filter(event=>event.type==='impact');
  assert.equal(hits[0].target,ids[1]);
  assert.deepEqual(hits.filter(event=>event.target==='hero').map(event=>event.amount),[5,6]);
  assert.deepEqual(b.enemies.map(enemy=>enemy.actionIndex),[1,1]);
  assert.deepEqual(b.enemies.map(enemy=>enemy.effects.weak),[0,0]);
  b.enemies[0].hp=0;
  b.settle();
  assert.equal(b.use('slash',ids[0]),null);
  assert.deepEqual(b.targetPlan(Q.skillCatalog.slash),{ids:[ids[1]],manual:false});
  assert.ok(b.use('slash'));
});

test('전체, 무작위, 자신 대상이 같은 스킬 명령 경로를 사용한다',()=>{
  for (const [type,targets] of [['all',['enemy','enemy-2']],['random',['enemy-2']],['self',['hero']]]) {
    const b=new Q.Battle('slime',()=>.9,()=>0,{enemies:[Q.enemies.slime,Q.enemies.slime]});
    const original=type==='self'?Q.skillCatalog.guard:Q.skillCatalog.slash;
    // 가상의 유형을 적용하는 테스트이며 게임 데이터에 스킬을 추가하지 않는다.
    Object.defineProperty(b,'skills',{value:[{...original,target:type,enabled:true,dice:[],factor:1,modifiers:[]}]});
    b.settle();
    [...b.use(original.id)];
    assert.deepEqual(b.log.find(event=>event.type==='스킬').targets,targets);
    assert.deepEqual(b.log.filter(event=>event.type==='타격' && event.who==='hero').map(event=>event.target),
      type==='self'?[]:targets);
  }
});
test('테스트 설정, 일시정지 제외, 종료 시 시간 고정, 로그 내보내기와 초기화',()=>{
  let t=10;
  const b=make('slime',()=>0,()=>t);
  t+=2345; b.pause(true); t+=5000;
  assert.equal(b.use('slash'),null);
  b.pause(false); t+=1000;
  set(b,'full',{heroHp:2,heroBlock:30,enemyBlock:2,left:4,index:2});
  assert.equal(b.left,4);
  Q.debug.change(b,{enemyHp:0});
  t+=400;
  const data=JSON.parse(JSON.stringify(b.exportLog()));
  assert.equal(data.elapsedMs,3345);
  assert.equal(data.events.at(-1).type,'승리');
  const fresh=make();
  assert.deepEqual([fresh.hero.hp,fresh.hero.block,fresh.enemy.hp,fresh.enemy.block,fresh.index,fresh.stats.turns,fresh.left,fresh.elapsed],[50,0,30,0,0,1,2,0]);
});
