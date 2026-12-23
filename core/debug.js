(function (Q) {
  const examples = {
    pair:[6,6,1,3,4], two:[3,3,6,6,1], triple:[5,5,5,1,2], small:[1,2,3,4,6],
    full:[2,2,2,6,6], four:[5,5,5,5,1], large:[2,3,4,5,6], yacht:[6,6,6,6,6]
  };
  function change(battle, updates) {
    if (!battle.ready) return;
    for (const name of ['hero','enemy']) {
      const unit = battle[name];
      const hp = updates[name+'Hp'];
      const block = updates[name+'Block'];
      if (Number.isInteger(hp)) unit.hp = Math.min(unit.max, Math.max(0, hp));
      if (Number.isInteger(block)) unit.block = Math.max(0, block);
    }
    const {dice, left, index} = updates;
    if (Number.isInteger(left)) battle.left = Math.max(0, left);
    if (Number.isInteger(index) && battle.enemy.pattern[index]) battle.index = index;
    if (dice?.length === Q.rules.dice && dice.every(n => Number.isInteger(n) && n>=1 && n<=Q.rules.sides))
      battle.dice.values = [...dice];
    battle.recordDice('테스트 설정');
    battle.record('행동 설정', {intent:Q.describe(battle.intent)});
    battle.checkResult();
  }
  function build(battle, action, id, slot) {
    if (!battle.ready) return false;
    const equipment=battle.build;
    let swap;
    switch (action) {
      case 'addRelic':
        if (!Q.addRelic(equipment,id)) return false;
        if (!battle.extra && battle.stats.turns===1) Q.firstTurnRelics(battle);
        break;
      case 'removeRelic':
        if (!equipment.relics.includes(id)) return false;
        equipment.relics=equipment.relics.filter(item=>item!==id);
        break;
      case 'addPotion':
        if (equipment.potions.length>=Q.expedition.potionLimit || !Q.addPotion(equipment,id)) return false;
        break;
      case 'clearPotions':
        equipment.potions=[];
        break;
      case 'swapSkill':
        swap=Q.replaceSkill(equipment,id,slot);
        if (!swap) return false;
        break;
      case 'restoreSkills':
        equipment.skills=Q.skills.map(s=>s.id);
        break;
      default: return false;
    }
    battle.record('테스트 설정',{action,id,...swap});
    if (swap) battle.record('스킬 교체',{...swap,test:true});
    return true;
  }
  function move(run,area,routeId,position,showRoutes=false) {
    const route=run.areas[area]?.find(r=>r.id===routeId);
    const boss=area===run.areas.length && !run.training;
    const stage=boss?Q.adventure.boss:route?.stages[position];
    if ((showRoutes && !run.areas[area]) || (!showRoutes && !stage)) return false;
    run.record({type:'테스트 설정',action:'stage-jump',targetArea:area+1,routeId,position});
    run.testAdjusted=true;
    if (run.phase==='battle') {
      run.hp=run.battle.hero.hp;
      run.build=Q.loadout(run.battle.build);
      run.pausedMs+=run.battle.pausedDuration;
    }
    run.area=area;
    run.route=showRoutes?null:route;
    run.position=position;
    if (showRoutes) {run.site=null;run.phase='routes';}
    else run.travel(stage);
    return true;
  }
  function setSite(run,key,value) {
    if (key==='gold') {
      if (!Number.isSafeInteger(value) || value<0) return false;
      run.gold=value;
    } else if (run.phase!=='site') return false;
    else if (key==='event' && run.site.kind==='event' && Q.adventure.events[value]) {
      run.site=Q.eventSite(run,value);
    } else if (key.startsWith('stock-') && run.site.kind==='shop') {
      const [,item,slotText]=key.split('-'), slot=Number(slotText), config=Q.adventure.shop[item];
      if (!config || slot<0 || slot>=config.count || !Q.candidates(run.build,item).includes(value)) return false;
      const rows=run.site.choices.filter(c=>c.item===item);
      if (rows.some((c,i)=>i!==slot && c.options.includes(value))) return false;
      const row={id:item+'-'+value,item,options:[value],price:config.price};
      if (rows[slot]) run.site.choices.splice(run.site.choices.indexOf(rows[slot]),1,row);
      else run.site.choices.push(row);
    } else return false;
    run.testAdjusted=true;
    run.record({type:'테스트 설정',action:key,value});
    return true;
  }
  Q.debug = {examples,change,build,move,setSite};
})(DQ);
