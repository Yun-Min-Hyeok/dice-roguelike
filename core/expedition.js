(function (Q) {
  function draw(candidates, count, random) {
    const pool=[...candidates], choices=[];
    while (pool.length && choices.length<count)
      choices.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
    return choices;
  }
  function candidates(build,kind) {
    if (kind==='skill') return Object.keys(Q.skillCatalog).filter(id=>Q.skillSlots(build,id).length);
    if (kind==='relic') return Object.keys(Q.relics).filter(id=>!build.relics.includes(id));
    return Object.keys(Q.potions);
  }
  function receive(build,kind,id,slot) {
    if (kind==='skill') {
      const change=Q.replaceSkill(build,id,slot);
      return change && {type:'스킬 교체',...change};
    }
    if (kind==='relic') return Q.addRelic(build,id) ? {type:'유물 획득',id} : null;
    if (kind==='potion') {
      const replaced=build.potions.length===Q.expedition.potionLimit ? build.potions[slot] : undefined;
      return Q.addPotion(build,id,slot) ? {type:'포션 획득',id,replaced} : null;
    }
    return null;
  }
  class Rewards {
    constructor(kind, build, random=Math.random) {
      this.build=build;
      this.random=random;
      this.show(kind);
    }
    show(kind) {
      this.kind=kind;
      this.options=draw(candidates(this.build,kind),kind==='potion'?1:Q.expedition.offerCount,this.random);
    }
    choose(id, slot) {
      if (this.kind==='done' || (id && !this.options.includes(id))) return null;
      const event=id ? receive(this.build,this.kind,id,slot) : {type:'보상 건너뛰기',kind:this.kind};
      if (!event) return null;
      if (this.kind==='skill') this.show('potion');
      else {this.kind='done'; this.options=[];}
      return event;
    }
  }

  class Expedition {
    constructor(random=Math.random, now=()=>performance.now(), options={}) {
      this.random=random;
      this.now=now;
      this.started=now();
      this.areas=options.areas || Q.adventure.areas;
      this.training=!!options.training;
      this.index=-1;
      this.area=0;
      this.hp=options.hp ?? Q.warrior.hp;
      this.gold=options.gold ?? Q.adventure.gold.start;
      this.build=Q.loadout();
      this.phase='routes';
      this.battles=[];
      this.events=[];
      this.pausedMs=0;
      this.testAdjusted=false;
    }
    get elapsed() {
      const activePause=this.phase==='battle' ? this.battle.pausedDuration : 0;
      return Math.max(0,(this.ended ?? this.now())-this.started-this.pausedMs-activePause);
    }
    record(event) {
      this.events.push({ms:Math.round(this.elapsed),stage:this.index+1,area:this.area+1,route:this.route?.id,...event});
    }
    enterRoute(id) {
      if (this.phase!=='routes') return false;
      const route=this.areas[this.area]?.find(r=>r.id===id);
      if (!route) return false;
      this.route=route;
      this.position=0;
      this.record({type:'경로 선택',id,order:route.stages.map(Q.stageName)});
      this.travel(route.stages[0]);
      return true;
    }
    travel(stage) {
      this.index++;
      this.stage=stage;
      this.site=null;
      this.phase='travel';
      this.record({type:'스테이지 이동',kind:stage.kind,enemy:stage.enemy});
    }
    arrive() {
      if (this.phase!=='travel') return null;
      if (this.stage.kind==='battle') return this.startBattle();
      this.phase='site';
      this.site=Q.openSite(this,this.stage.kind);
      return null;
    }
    startBattle() {
      if (this.phase!=='travel' || this.stage.kind!=='battle') return null;
      this.battle=new Q.Battle(this.stage.enemy,this.random,this.now,{hp:this.hp,...this.build});
      this.phase='battle';
      return this.battle;
    }
    conclude(battle) {
      if (this.phase!=='battle' || this.battle!==battle || !battle.result) return false;
      this.hp=battle.hero.hp;
      this.build=Q.loadout(battle.build);
      this.battles.push({stage:this.index+1,area:this.area+1,route:this.route?.id,...battle.exportLog()});
      this.pausedMs+=battle.pausedDuration;
      if (battle.result==='패배' || !this.stage.reward) {
        this.result=battle.result;
        this.ended=battle.ended;
        this.phase='done';
      } else {
        this.gold+=Q.adventure.gold[this.stage.reward];
        this.record({type:'전투 골드',gold:Q.adventure.gold[this.stage.reward],balance:this.gold});
        this.phase='reward';
        this.reward=new Rewards(this.stage.reward,this.build,this.random);
      }
      return true;
    }
    claim(id,slot) {
      if (this.phase!=='reward') return false;
      const event=this.reward.choose(id,slot);
      if (!event) return false;
      this.record(event);
      if (this.reward.kind==='done') this.phase='advance';
      return true;
    }
    advance() {
      if (this.phase!=='advance') return false;
      if (++this.position < this.route.stages.length) this.travel(this.route.stages[this.position]);
      else {
        this.area++;
        this.route=null;
        if (this.area<this.areas.length) this.phase='routes';
        else if (this.training) {
          this.phase='done';
          this.result='완료';
          this.ended=this.now();
        } else this.travel(Q.adventure.boss);
      }
      return true;
    }
    restartBattle() {
      if (this.phase!=='battle') return null;
      this.record({type:'테스트 설정',action:'battle-reset'});
      this.testAdjusted=true;
      this.pausedMs+=this.battle.pausedDuration;
      this.phase='travel';
      return this.startBattle();
    }
    exportLog() {
      const totals={turns:0,dealt:0,taken:0,healing:0};
      for (const battle of this.battles) {
        totals.turns+=battle.balance.totalTurns;
        for (const key of ['dealt','taken','healing']) totals[key]+=battle.stats[key];
      }
      for (const event of this.events) totals.healing+=event.healed || 0;
      return {result:this.result || '진행 중',stage:this.index+1,area:this.area+1,
        elapsedMs:Math.round(this.elapsed),...totals,remainingHp:this.hp,gold:this.gold,...Q.loadout(this.build),
        routes:this.events.filter(e=>e.type==='경로 선택').map(e=>e.id),
        relicsAcquired:this.events.filter(e=>e.type==='유물 획득').map(e=>e.id),
        potionsAcquired:this.events.filter(e=>e.type==='포션 획득').map(e=>e.id),
        potionsUsed:this.battles.flatMap(b=>b.events.filter(e=>e.type==='포션 사용').map(e=>e.potionId)),
        skillChanges:this.events.filter(e=>e.type==='스킬 교체'),
        testAdjusted:this.testAdjusted || this.battles.some(b=>b.balance.testAdjusted),
        battles:this.battles,events:[...this.events]};
    }
  }
  Object.assign(Q,{draw,candidates,receive,Rewards,Expedition});
})(DQ);
