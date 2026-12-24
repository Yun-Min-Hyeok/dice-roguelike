(function (Q) {
  function eventSite(run,id) {
    const event=Q.adventure.events[id];
    return {kind:'event',id,name:event.name,choices:event.choices.map(choice=>({...choice,
      options:choice.item ? Q.draw(Q.candidates(run.build,choice.item),choice.item==='skill'?3:1,run.random) : []
    }))};
  }
  function openSite(run,kind) {
    if (kind==='shop') {
      const choices=Object.entries(Q.adventure.shop).flatMap(([item,rule])=>
        Q.draw(Q.candidates(run.build,item),rule.count,run.random).map(id=>({id:item+'-'+id,item,options:[id],price:rule.price})));
      return {kind,name:'여행 상점',choices};
    }
    if (kind==='event') {
      const id=Q.draw(run.stage?.candidates || Object.keys(Q.adventure.events),1,run.random)[0];
      return eventSite(run,id);
    }
    if (kind==='rest') return {kind,name:'모닥불 휴식',choices:[{id:'rest',label:'모닥불에서 쉬기',
      heal:Math.round(Q.warrior.hp*Q.adventure.restRate)}]};
    return {kind,name:'보물 상자',opened:false,choices:Q.adventure.treasure.map(choice=>({...choice,
      options:choice.item ? Q.draw(Q.candidates(run.build,choice.item),1,run.random) : []
    }))};
  }
  function available(run,choice) {
    return run.phase==='site' && !!choice && (run.site.kind!=='treasure' || run.site.opened) &&
      !choice.sold && run.gold>=(choice.price || 0) && run.hp>(choice.hpCost || 0) &&
      (!choice.item || choice.options.some(id=>Q.candidates(run.build,choice.item).includes(id)));
  }
  function resolveSite(run,key,itemId,slot) {
    const choice=run.site?.choices.find(item=>item.id===key);
    if (!available(run,choice)) return null;
    const before={gold:run.gold,hp:run.hp};
    let reward;
    if (choice.item) {
      if (!choice.options.includes(itemId)) return null;
      reward=Q.receive(run.build,choice.item,itemId,slot);
      if (!reward) return null;
    }
    const goldDelta=(choice.gold || 0)-(choice.price || 0);
    run.gold+=goldDelta;
    run.hp-=choice.hpCost || 0;
    const healed=Math.min(choice.heal || 0,Q.warrior.hp-run.hp);
    run.hp+=healed;
    run.record({type:run.site.kind==='shop'?'상점 구매':run.site.kind==='rest'?'휴식':'탐험 선택',
      site:run.site.id || run.site.kind,choice:key,itemId,goldDelta,balance:run.gold,hpCost:choice.hpCost || 0,healed});
    if (reward) run.record(reward);
    if (run.site.kind==='shop') choice.sold=true;
    else run.phase='advance';
    return {healed,reward,before,after:{gold:run.gold,hp:run.hp},
      healing:!!choice.heal,goldGained:choice.gold || 0,price:choice.price || 0,hpCost:choice.hpCost || 0,
      potionSlot:choice.item==='potion' ? (reward.replaced ? slot : run.build.potions.length-1) : null};
  }
  function skipSite(run) {
    if (run.phase!=='site' || !['shop','event'].includes(run.site.kind)) return false;
    run.record({type:'떠나기',site:run.site.id || run.site.kind});
    run.phase='advance';
    return true;
  }
  function openTreasure(run) {
    if (run.phase!=='site' || run.site.kind!=='treasure' || run.site.opened) return false;
    run.site.opened=true;
    run.record({type:'보물 상자 열기'});
    return true;
  }
  Object.assign(Q,{openSite,eventSite,available,resolveSite,skipSite,openTreasure});
})(DQ);
