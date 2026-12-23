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

  function reachable(region,start) {
    const seen=new Set();
    function follow(id) {
      if (seen.has(id) || !region.nodes[id]) return;
      seen.add(id);
      region.nodes[id].next.forEach(follow);
    }
    follow(start);
    return seen;
  }
  function validateRegion(region) {
    const {nodes,start,end}=region;
    const errors=[];
    if (nodes[start]?.nodeType!=='entry' || nodes[end]?.nodeType!=='exit') errors.push('입구 또는 출구 누락');
    const reachableFromStart=reachable(region,start);
    for (const [id,node] of Object.entries(nodes)) {
      if (node.nodeId!==id || node.regionId!==region.id || !reachableFromStart.has(id) ||
          !reachable(region,id).has(end)) errors.push(id+' · 입구 또는 출구 연결 오류');
      if (new Set(node.next).size!==node.next.length ||
          node.next.some(next=>nodes[next]?.stageIndex!==node.stageIndex+1) || (id===end && node.next.length))
        errors.push(id+' · 다음 단계 연결 오류');
      if (!Q.stageName(node) || ![node.x,node.y].every(value=>Number.isFinite(value) && value>=0 && value<=100))
        errors.push(id+' · 지도 표시 데이터 오류');
      if (['normal','elite','event'].includes(node.nodeType)) {
        const catalog=node.nodeType==='event'?Q.adventure.events:Q.enemies;
        if (!node.candidates.length || node.candidates.some(candidate=>!catalog[candidate]))
          errors.push(id+' · 콘텐츠 후보 오류');
      }
    }
    return errors;
  }

  class Expedition {
    constructor(random=Math.random, now=()=>performance.now(), options={}) {
      this.random=random;
      this.now=now;
      this.started=now();
      this.regionPool=options.regions || Q.adventure.regions;
      this.regionCount=options.regionCount ?? Q.adventure.regionCount;
      this.index=-1;
      this.area=0;
      this.hp=options.hp ?? Q.warrior.hp;
      this.gold=options.gold ?? Q.adventure.gold.start;
      this.build=Q.loadout();
      this.phase='regions';
      this.regions=[];
      this.offerRegions();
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
      this.events.push({ms:Math.round(this.elapsed),stage:this.index+1,...this.location,...event});
    }
    get location() {
      return {area:this.area+1,regionId:this.region?.id ?? null,visitId:this.regionVisit?.visitId ?? null,
        nodeId:this.stage?.nodeId ?? this.nodeId ?? null,nodeType:this.stage?.nodeType ?? this.region?.nodes[this.nodeId]?.nodeType ?? null,
        stageIndex:this.stage?.stageIndex ?? this.region?.nodes[this.nodeId]?.stageIndex ?? null,
        fromNodeId:this.stage?.fromNodeId ?? null};
    }
    offerRegions() {
      this.offers=this.regionPool.length>Q.adventure.offerCount ?
        draw(this.regionPool,Q.adventure.offerCount,this.random) : [...this.regionPool];
    }
    enterRegion(id,options={}) {
      if (this.phase!=='regions') return false;
      const region=(options.test?this.regionPool:this.offers).find(item=>item.id===id);
      if (!region) return false;
      this.region=region;
      this.nodeId=region.start;
      this.stage=this.site=this.currentVisit=null;
      this.regionVisit={visitId:this.regions.length+1,area:this.area+1,regionId:id,name:region.name,
        hpBefore:this.hp,hpAfter:this.hp,completed:false,test:!!options.test,stages:[]};
      this.regions.push(this.regionVisit);
      this.phase='map';
      this.record({type:'지역 선택',id});
      return true;
    }
    get nextNodes() {
      return this.phase==='map' ? this.region.nodes[this.nodeId].next.map(id=>this.region.nodes[id]) : [];
    }
    get reachableNodes() {return this.region ? reachable(this.region,this.nodeId) : new Set();}
    moveTo(id) {
      const node=this.nextNodes.find(candidate=>candidate.nodeId===id);
      if (!node) return false;
      if (id===this.region.end) {
        const fromNodeId=this.nodeId;
        this.nodeId=id;
        this.record({type:'경로 선택',fromNodeId,toNodeId:id});
        return this.finishRegion();
      }
      this.enterNode(node);
      return true;
    }
    enterNode(node,test=false) {
      const fromNodeId=this.nodeId;
      const {nodeType,candidates}=node;
      const battle=['normal','elite'].includes(nodeType);
      const stage={...node,fromNodeId,kind:battle?'battle':nodeType};
      if (battle) {
        stage.enemy=draw(candidates,1,this.random)[0];
        stage.reward=nodeType==='elite'?'relic':'skill';
      }
      this.nodeId=node.nodeId;
      this.currentVisit={nodeId:node.nodeId,fromNodeId,nodeType,stageIndex:node.stageIndex,
        hpBefore:this.hp,hpAfter:this.hp,enemy:stage.enemy,complete:false,test};
      this.regionVisit.stages.push(this.currentVisit);
      this.travel(stage);
      this.record({type:'경로 선택',fromNodeId,toNodeId:node.nodeId,test});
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
      if (this.currentVisit) this.currentVisit.contentId=this.site.id || this.site.kind;
      return null;
    }
    startBattle() {
      if (this.phase!=='travel' || this.stage.kind!=='battle') return null;
      this.battle=new Q.Battle(this.stage.enemy,this.random,this.now,{hp:this.hp,...this.build,
        expedition:{...this.location,stage:this.index+1,testAdjusted:this.testAdjusted}});
      this.phase='battle';
      return this.battle;
    }
    conclude(battle) {
      if (this.phase!=='battle' || this.battle!==battle || !battle.result) return false;
      this.hp=battle.hero.hp;
      this.build=Q.loadout(battle.build);
      this.battles.push(battle.exportLog());
      if (this.currentVisit) Object.assign(this.currentVisit,{hpAfter:this.hp,result:battle.result});
      if (this.regionVisit) this.regionVisit.hpAfter=this.hp;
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
      if (this.currentVisit) Object.assign(this.currentVisit,{hpAfter:this.hp,complete:true});
      if (this.regionVisit) this.regionVisit.hpAfter=this.hp;
      this.stage=this.site=this.currentVisit=null;
      this.phase='map';
      return true;
    }
    finishRegion() {
      this.regionVisit.completed=true;
      this.regionVisit.hpAfter=this.hp;
      this.record({type:'지역 완료'});
      this.area++;
      this.clearRegion();
      if (this.area<this.regionCount) this.offerRegions();
      else this.travel(Q.adventure.boss);
      return true;
    }
    clearRegion() {
      this.region=this.regionVisit=this.nodeId=this.stage=this.site=this.currentVisit=null;
      this.phase='regions';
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
      const regionHistory=this.regions.map(region=>{
        const events=this.events.filter(e=>e.visitId===region.visitId);
        const hpAfter=this.regionVisit===region ? (this.phase==='battle'?this.battle.hero.hp:this.hp) : region.hpAfter;
        return {...region,hpAfter,hpDelta:hpAfter-region.hpBefore,
          stages:region.stages.map(stage=>({...stage})),
          battleMs:this.battles.filter(b=>b.visitId===region.visitId).reduce((sum,b)=>sum+b.elapsedMs,0),
          relicsAcquired:events.filter(e=>e.type==='유물 획득').map(e=>e.id),
          potionsAcquired:events.filter(e=>e.type==='포션 획득').map(e=>e.id),
          skillChanges:events.filter(e=>e.type==='스킬 교체')};
      });
      return {result:this.result || '진행 중',stage:this.index+1,area:Math.min(this.area+1,this.regionCount),
        elapsedMs:Math.round(this.elapsed),...totals,remainingHp:this.hp,gold:this.gold,...Q.loadout(this.build),
        regions:regionHistory,regionsCompleted:regionHistory.filter(region=>region.completed).length,
        routes:regionHistory.map(region=>region.regionId),
        pathChoices:this.events.filter(e=>e.type==='경로 선택'),
        finalLocation:this.location.nodeId ? this.location : this.events.findLast(e=>e.type==='지역 완료') || null,
        relicsAcquired:this.events.filter(e=>e.type==='유물 획득').map(e=>e.id),
        potionsAcquired:this.events.filter(e=>e.type==='포션 획득').map(e=>e.id),
        potionsUsed:this.battles.flatMap(b=>b.events.filter(e=>e.type==='포션 사용').map(e=>e.potionId)),
        skillChanges:this.events.filter(e=>e.type==='스킬 교체'),
        testAdjusted:this.testAdjusted || this.battles.some(b=>b.balance.testAdjusted),
        battles:this.battles,events:[...this.events]};
    }
  }
  Object.assign(Q,{draw,candidates,receive,Rewards,Expedition,validateRegion});
})(DQ);
