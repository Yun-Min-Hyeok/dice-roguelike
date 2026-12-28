(function (Q) {
  function damage(target, amount, pierce = false) {
    const absorbed = pierce ? 0 : Math.min(target.block, amount);
    const lost = Math.min(target.hp, amount - absorbed);
    target.block -= absorbed;
    target.hp -= lost;
    return { amount, absorbed, lost, pierce };
  }
  function recover(target, amount) {
    const gained = target.hp > 0 ? Math.min(amount, target.max - target.hp) : 0;
    target.hp += gained;
    return gained;
  }
  function status() {
    return {counter:0,bonus:0,power:0,nextAttack:0,
      nextBlock:0,keepBlock:false,nextRolls:0};
  }
  function applyEnemyDebuff(battle,id,target=battle.enemy) {
    const debuff = Q.statusEffects[id];
    if (target.hp>0 && battle.intentOf(target).damage && debuff) target.effects[id] = debuff.attackReduction;
  }
  function applySkill(battle, skill, targets) {
    const { hero, effects } = battle;
    const block = skill.block || 0;
    hero.block += block;
    const healed = battle.heal(skill.heal || 0);
    if (skill.counter) effects.counter = skill.counter;
    if (skill.bonus) effects.bonus = Math.min(Q.rules.maxBonus, effects.bonus+skill.bonus);
    if (skill.nextAttack) effects.nextAttack=skill.nextAttack;
    if (skill.nextBlock) effects.nextBlock=skill.nextBlock;
    if (skill.keepBlock) effects.keepBlock=true;
    if (skill.nextRolls) effects.nextRolls=skill.nextRolls;
    for (const enemy of targets.filter(unit=>unit.hp>0)) {
      if (skill.debuff) applyEnemyDebuff(battle,skill.debuff,enemy);
      if (skill.cancel && battle.intentOf(enemy).damage) enemy.effects.cancel=true;
    }
    return {block, healed, counter:effects.counter, weak:Math.max(0,...targets.map(enemy=>enemy.effects.weak)),
      cancel:targets.some(enemy=>enemy.effects.cancel),
      bonus:effects.bonus, nextAttack:skill.nextAttack||0,nextBlock:skill.nextBlock||0,
      keepBlock:!!skill.keepBlock,nextRolls:skill.nextRolls||0};
  }
  function expire(effects) {
    effects.weak = 0;
    effects.cancel = false;
  }
  Object.assign(Q, { damage, recover, status, applyEnemyDebuff, applySkill, expire });
})(DQ);
