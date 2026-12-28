(function (Q) {
  const {icon,die}=Q;
  const {button,caption,list,time,power,skillEffect}=Q.panels;
  const itemIcon=item=>item.id && Q.skillCatalog[item.id] ? Q.skillIcon(item) : icon(item.icon);
  const itemMark=item=>'<span class="item-mark">'+itemIcon(item)+'</span>';
  const skillName=id=>Q.skillCatalog[id].name;
  const names=(ids,catalog)=>ids.length ? ids.map(id=>catalog[id].name).join(', ') : '없음';
  function choice(act,label,id='',slot='',pressed=null) {
    const state=pressed===null ? '' : ' aria-pressed="'+pressed+'"';
    return '<button class="reward-option" data-act="'+act+'" data-id="'+id+'" data-slot="'+slot+'"'+state+'>'+label+'</button>';
  }
  function skillCard(id) {
    const s=Q.skillCatalog[id];
    return itemMark(s)+'<span><strong>'+s.name+'</strong><small>'+(Q.hands[s.hand]||'조건 없음')+
      '</small><span class="reward-power">'+power(s)+'</span><small>'+skillEffect(s)+'</small></span>';
  }
  function itemCard(item) {
    return itemMark(item)+'<span><strong>'+item.name+'</strong><small>'+item.text+'</small></span>';
  }
  function difference(previous,next) {
    const fields=[['damage','피해'],['hits','타격 수'],['block','방어'],['heal','회복'],
      ['counter','반격'],['nextBlock','다음 턴 방어']];
    return fields.flatMap(([key,name])=>{
      const fallback=key==='hits' ? 1 : 0;
      const before=previous[key] ?? fallback, after=next[key] ?? fallback;
      return before===after ? [] : [name+' '+before+' → '+after];
    }).join(' · ') || '기본 수치 동일';
  }
  function compare(build,id,slot,test) {
    const slots=Q.skillSlots(build,id);
    const chosen=slots.includes(slot);
    const cards=slots.map(index=>'<div class="swap-cell">'+
      choice('reward-slot',skillCard(build.skills[index]),id,index,slot===index)+
      '<small>'+difference(Q.skillCatalog[build.skills[index]],Q.skillCatalog[id])+'</small></div>').join('');
    const confirm=chosen ? button('reward-confirm','교체 확정',true) :
      '<button class="pixel primary" data-act="reward-confirm" disabled>교체 확정</button>';
    return caption('스킬 교체')+'<div class="swap-layout"><div><h3>신규 스킬</h3><div class="reward-option preview-card">'+skillCard(id)+'</div></div>'+
      '<div><h3>교체할 스킬</h3><div class="swap-slots">'+cards+'</div></div></div>'+
      '<div class="actions">'+button('reward-cancel','취소')+confirm+(test?'':button('reward-skip','건너뛰기'))+'</div>';
  }
  function reward(rewards, selection, test) {
    const kind=rewards.kind;
    if (kind==='skill' && selection.id) return compare(rewards.build,selection.id,selection.slot,false);
    if (kind==='potion' && selection.id) {
      const cards=rewards.build.potions.map((id,index)=>
        choice('potion-replace',itemCard(Q.potions[id]),selection.id,index)).join('');
      return caption('포션 교체')+'<p>'+Q.potions[selection.id].name+'을(를) 받으려면 교체할 포션을 고르세요.</p>'+
        '<div class="reward-grid">'+cards+'</div><div class="actions">'+button('reward-cancel','취소')+button('reward-skip','획득 포기')+'</div>';
    }
    const labels={skill:'스킬 보상',relic:'정예 유물 보상',potion:'포션 보상'};
    const options=rewards.options.map(id=>{
      const card=kind==='skill' ? skillCard(id) : itemCard((kind==='relic'?Q.relics:Q.potions)[id]);
      return choice('reward-pick',card,id);
    }).join('');
    const hint=kind==='skill'?'같은 족보의 스킬을 골라 교체할 수 있습니다.':kind==='relic'?'유물 하나를 골라 공략에 사용하세요.':'포션을 받아 다음 전투에서 사용할 수 있습니다.';
    return caption(labels[kind])+'<p>'+(options?hint:'선택할 수 있는 보상이 없습니다.')+'</p>'+
      '<div class="reward-grid">'+options+'</div><div class="actions">'+button('reward-skip','건너뛰기')+
      (test?button('resume','테스트 닫기'):'')+'</div>';
  }
  function loadoutView(build) {
    const relics=build.relics.map(id=>'<div class="inventory-card">'+itemCard(Q.relics[id])+'</div>').join('');
    const skills=build.skills.map(id=>{
      const s=Q.skillCatalog[id];
      return '<div class="inventory-card">'+itemMark(s)+'<span><strong>'+s.name+'</strong><small>'+
        (Q.hands[s.hand]||'조건 없음')+' · '+power(s)+'</small></span></div>';
    }).join('');
    return '<h3 class="loadout-heading">보유 유물</h3>'+(relics?'<div class="loadout-grid">'+relics+'</div>':'<p>보유 유물이 없습니다.</p>')+
      '<h3 class="loadout-heading">장착 스킬</h3><div class="loadout-grid">'+skills+'</div>';
  }
  function result(run) {
    const data=run.exportLog(), won=run.result==='승리';
    const swaps=changes=>changes.map(e=>skillName(e.previous)+' → '+skillName(e.skillId)).join('<br>') || '없음';
    const final=data.finalLocation;
    const finalName=final?.regionId?run.regionPool.find(region=>region.id===final.regionId)?.name:'';
    const regions=data.regions.map(region=>'<section class="region-result"><h3>'+region.area+'지역 · '+region.name+
      (region.test?' · 테스트':'')+'</h3>'+list([
        ['방문한 스테이지',region.stages.map(stage=>Q.stageName(stage)+(stage.enemy?' · '+Q.enemies[stage.enemy].name:'')).join(' → ') || '없음'],
        ['전투 시간',time(region.battleMs)],
        ['체력 변화',region.hpBefore+' → '+region.hpAfter+' / '+Q.warrior.hp],
        ['획득 유물',names(region.relicsAcquired,Q.relics)],
        ['획득 포션',names(region.potionsAcquired,Q.potions)],
        ['스킬 교체',swaps(region.skillChanges)]
      ])+'</section>').join('');
    return '<h2 id="caption" class="'+(won?'won':'lost')+'">'+(won?'던전 공략 성공':'던전 공략 실패')+'</h2>'+
      '<div class="run-summary">'+list([
        ['방문한 스테이지',data.stage],
        ['남은 골드',data.gold+' G'],
        ['지역 방문 순서',data.regions.map(region=>region.name).join(' → ') || '없음'],
        ['최종 도달',final?[finalName,Q.stageName(final)].filter(Boolean).join(' · '):'없음'],
        ['총 플레이 시간',time(data.elapsedMs)],
        ['전체 전투 턴',data.turns],
        ['가한 피해 / 받은 피해',data.dealt+' / '+data.taken],
        ['전체 회복량',data.healing],
        ['최종 체력',data.remainingHp+' / '+Q.warrior.hp]
      ])+list([
        ...data.battles.map(b=>[b.stage+'단계 · '+b.enemy,time(b.elapsedMs)]),
        ['획득한 유물',names(data.relicsAcquired,Q.relics)],
        ['획득한 포션',names(data.potionsAcquired,Q.potions)],
        ['사용한 포션',names(data.potionsUsed,Q.potions)],
        ['스킬 교체',swaps(data.skillChanges)]
      ])+'</div><div class="region-results">'+regions+'</div><div class="actions">'+button('home','메인 화면')+button('dungeon','새 도전',true)+'</div>'+
      '<div class="intermission-log">'+button('run-download','던전 기록 저장 (JSON)')+'</div>';
  }
  function potionDialog(battle,selection) {
    const current=selection.index;
    const faces=Array.from({length:Q.rules.sides},(_,i)=>choice('potion-face',die(i+1),'',i+1,selection.face===i+1)).join('');
    const dice=battle.dice.values.map((v,i)=>choice('potion-die',die(v)+'<small>'+(i+1)+'번'+(battle.dice.locked[i]?' · 고정':'')+'</small>','',i,current===i)).join('');
    const canConfirm=Number.isInteger(current) && Number.isInteger(selection.face);
    return caption('변화 포션')+'<p>변경할 주사위와 새 눈을 고르세요.</p><div class="potion-dice">'+
      '<div>'+dice+'</div><div>'+faces+'</div></div>'+
      '<div class="actions">'+button('resume','취소')+
      (canConfirm?button('potion-confirm','변경 확정',true):'<button class="pixel primary" disabled>변경 확정</button>')+'</div>';
  }
  function inventory(build,battle) {
    const relics=build.relics.map(id=>{
      const r=Q.relics[id];
      return '<span class="inventory-slot" tabindex="0" role="img" aria-label="'+r.name+'" data-tip="relic" data-id="'+id+'">'+icon(r.icon)+'</span>';
    }).join('') || '<span class="relic-empty">없음</span>';
    const potions=Array.from({length:Q.expedition.potionLimit},(_,slot)=>{
      const id=build.potions[slot], p=Q.potions[id];
      if (!p) return '<span class="inventory-slot empty" role="img" aria-label="'+(slot+1)+'번 포션 슬롯 비어 있음"></span>';
      const attrs=' class="inventory-slot" data-tip="potion" data-id="'+id+'" data-slot="'+slot+'" aria-label="'+p.name+'"';
      return (battle ? '<button data-act="potion" aria-disabled="'+!battle.canUsePotion(slot)+'"'+attrs+'>' :
        '<span tabindex="0" role="img"'+attrs+'>')+icon(p.icon)+(battle?'</button>':'</span>');
    }).join('');
    return {relics,potions};
  }
  function siteResult(result,build) {
    const {reward,before,after,healed,healing,goldGained,price,hpCost}=result;
    const card=(kind,label,item,quantity,detail,target='')=>'<article class="site-reward" data-reward="'+kind+'">'+
      '<span class="item-mark"'+(target?' data-reward-target="'+target+'"':'')+'>'+itemIcon(item)+'</span>'+
      '<div><small>'+label+'</small><h3>'+item.name+' <b class="reward-quantity">'+quantity+'</b></h3><p>'+detail+'</p></div></article>';
    const cards=[];
    let slots='';
    if (reward?.type==='유물 획득') {
      const item=Q.relics[reward.id];
      cards.push(card('relic','유물 획득!',item,'×1',item.text,'#relics [data-id='+reward.id+']'));
    } else if (reward?.type==='포션 획득') {
      const item=Q.potions[reward.id];
      const replaced=reward.replaced ? '<small>교체: '+Q.potions[reward.replaced].name+' → '+item.name+'</small>' : '';
      cards.push(card('potion','포션 획득!',item,'×1',item.text+replaced,'#potions .inventory-slot:nth-child('+(result.potionSlot+1)+')'));
    } else if (reward?.type==='스킬 교체') {
      const skill=Q.skillCatalog[reward.skillId];
      cards.push(card('skill','스킬 교체 완료!',skill,'×1',skillName(reward.previous)+' → '+skill.name+
        '<small>'+power(skill)+' · '+skillEffect(skill)+'</small>'));
      slots='<div class="result-skill-slots" aria-label="현재 장착 스킬">'+build.skills.map((id,index)=>{
        const item=Q.skillCatalog[id];
        return '<span class="item-mark'+(index===reward.slot?' changed-skill':'')+'" title="'+(index+1)+'번 · '+item.name+'">'+itemIcon(item)+'</span>';
      }).join('')+'</div>';
    }
    if (goldGained) cards.push(card('gold','골드 획득!',{name:'골드',icon:'coin'},'+'+goldGained+' G','보유 골드 '+before.gold+' → '+after.gold+' G'));
    if (healing) cards.push(card('heal',healed?'체력 회복!':'체력 회복',{name:'체력',icon:'heart'},'+'+healed,'체력 '+before.hp+' → '+after.hp+' / '+Q.warrior.hp));
    const costs=[price && '골드 −'+price+' G ('+before.gold+' → '+after.gold+' G)',
      hpCost && '체력 −'+hpCost+' ('+before.hp+' → '+(before.hp-hpCost)+')'].filter(Boolean);
    return caption('획득 결과')+'<div id="site-rewards">'+cards.join('')+slots+
      (costs.length?'<div class="site-cost">지불한 비용 · '+costs.join(' · ')+'</div>':'')+'</div>'+
      '<div class="actions">'+button('site-continue','지역 지도로',true)+'</div>';
  }
  function debugTools(b,option) {
    const row=(label,key,options)=>'<label>'+label+'<select data-edit="'+key+'">'+option('','선택',true)+
      options.map(([id,name])=>option(id,name,false)).join('')+'</select></label>';
    const items=catalog=>Object.entries(catalog).map(([id,item])=>[id,item.name]);
    return row('유물 획득','addRelic',items(Q.relics).filter(([id])=>!b.build.relics.includes(id)))+
      row('유물 제거','removeRelic',items(Q.relics).filter(([id])=>b.build.relics.includes(id)))+
      row('포션 획득','addPotion',b.build.potions.length<Q.expedition.potionLimit?items(Q.potions):[])+
      row('스킬 강제 교체','debugSkill',Q.replacementSkills.filter(s=>Q.skillSlots(b.build,s.id).length).map(s=>[s.id,s.name]))+
      row('보상 강제 열기','debugReward',[['skill','스킬'],['relic','유물'],['potion','포션']])+
      '<button class="small" data-act="explore-debug">탐험 테스트</button>'+
      '<div class="line"><button class="small" data-act="clearPotions">포션 초기화</button><button class="small" data-act="restoreSkills">스킬 복원</button></div>'+
      '<div class="line"><button class="small" data-act="dungeon-reset">던전 초기화</button><button class="small" data-act="tutorial-test">튜토리얼 초기화</button></div>';
  }
  Q.expeditionUI={reward,compare,loadoutView,result,potionDialog,inventory,siteResult,debugTools,choice,skillCard,itemCard};
})(DQ);
