(function (Q) {
  function boostPreview(skill,battle) {
    const modifiers=[];
    let attackRate=0, flatDamage=0, relicBlock=0;
    for (const id of battle.build.relics) {
      const relic=Q.relics[id];
      if (relic.hands && !relic.hands.includes(skill.hand)) continue;
      if (relic.lowHp && battle.hero.hp>battle.hero.max*relic.lowHp) continue;
      if (relic.needsBlock && !skill.block) continue;
      const rate=skill.damage ? relic.attack || 0 : 0;
      const flat=skill.damage ? relic.flatDamage || 0 : 0;
      const block=relic.block || 0;
      if (!(rate || flat || block)) continue;
      modifiers.push({id,name:relic.name,rate,flat,block});
      attackRate+=rate;
      flatDamage+=flat;
      relicBlock+=block;
    }
    if (skill.damage) {
      if (battle.effects.power) modifiers.push({name:Q.potions.power.name,rate:battle.effects.power});
      if (battle.effects.nextAttack) modifiers.push({name:Q.skillCatalog.fury.name,rate:battle.effects.nextAttack});
      attackRate+=battle.effects.power+battle.effects.nextAttack;
    }
    const damage=skill.damage && (attackRate || flatDamage) ?
      Math.round((skill.base.damage+flatDamage)*skill.factor*(1+attackRate)+1e-10) : skill.damage;
    return {...skill, damage, modifiers, relicBlock};
  }
  function firstTurnRelics(battle) {
    for (const id of battle.build.relics) {
      const {name,firstBlock,firstRoll}=Q.relics[id];
      if ((!firstBlock && !firstRoll) || battle.firstRelicsApplied.has(id)) continue;
      battle.firstRelicsApplied.add(id);
      battle.hero.block+=firstBlock || 0;
      battle.left+=firstRoll || 0;
      battle.record('유물 발동',{relicId:id,name,block:firstBlock || 0,rolls:firstRoll || 0});
    }
  }
  function skillRelics(battle,skill) {
    for (const mod of skill.modifiers) {
      if (!mod.id) continue;
      battle.hero.block+=mod.block;
      battle.record('유물 발동',{relicId:mod.id,name:mod.name,source:'skill',
        block:mod.block,attackRate:mod.rate,flatDamage:mod.flat});
    }
  }
  function victoryRelics(battle) {
    for (const id of battle.build.relics) {
      const {name,winHeal}=Q.relics[id];
      if (!winHeal) continue;
      battle.record('유물 발동',{relicId:id,name,healed:battle.heal(winHeal)});
    }
  }
  function usePotion(battle, slot, change) {
    if (!battle.canUsePotion(slot)) return false;
    const id=battle.build.potions[slot], potion=Q.potions[id];
    if (potion.change) {
      if (!Number.isInteger(change?.index) || change.index<0 || change.index>=battle.dice.values.length ||
          !Number.isInteger(change.face) || change.face<1 || change.face>Q.rules.sides) return false;
      battle.dice.values[change.index]=change.face;
    }
    battle.build.potions.splice(slot,1);
    battle.potionUsed=true;
    battle.hero.block+=potion.block || 0;
    battle.left+=potion.rolls || 0;
    if (potion.attack) battle.effects.power=potion.attack;
    const healed=battle.heal(potion.heal || 0);
    battle.recordDice('포션 사용',{potionId:id,name:potion.name,healed,
      block:potion.block || 0,rolls:potion.rolls || 0,attackRate:potion.attack || 0,
      change:potion.change ? {...change} : null});
    return true;
  }
  Object.assign(Q,{boostPreview,firstTurnRelics,skillRelics,victoryRelics,usePotion});
})(DQ);
