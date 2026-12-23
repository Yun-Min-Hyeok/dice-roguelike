(function (Q) {
  function intentFor(enemy, index) {
    return enemy.pattern[index % enemy.pattern.length];
  }
  function attackPower(intent, effects) {
    if (!intent.damage || effects.cancel) return 0;
    const raw = intent.damage*(1-effects.weak);
    return effects.weak ? Math[Q.rules.weakRound](raw) : raw;
  }
  function describe(action) {
    const parts = [];
    if (action.damage) {
      const verb = action.strong ? '강력한 공격' : action.hits > 1 ? '연속 공격' : '공격';
      parts.push(verb+' '+action.damage+(action.hits > 1 ? ' × '+action.hits : ''));
    }
    if (action.block) parts.push('방어 '+action.block);
    if (action.charge) parts.push('힘 모으기');
    return parts.join(' + ');
  }
  function describeIntent(intent, effects) {
    if (effects.cancel) return ['공격 취소', describe({...intent, damage:0})].filter(Boolean).join(' + ');
    return describe({...intent, damage:attackPower(intent, effects)});
  }
  function* act(battle) {
    const { enemy, effects, intent } = battle;
    enemy.block = 0;
    const amount = attackPower(intent, effects);
    battle.record('몬스터 행동', {action:describe(intent), attack:amount, ...effects});
    yield { type:'intent', text:describeIntent(intent, effects) };
    if (intent.block || intent.charge) {
      enemy.block += intent.block || 0;
      yield { type:'buff', who:'enemy', block:intent.block, charge:intent.charge };
    }
    if (amount) {
      const hits=intent.hits || 1;
      for (let i=0; i<hits; i++) {
        yield* battle.strike('enemy',amount,false,false,hits>1?{index:i,hits}:null);
        if (battle.result) return;
      }
      if (effects.counter) {
        yield* battle.strike('hero', effects.counter, false, true);
        if (battle.result) return;
      }
    }
    Q.expire(effects);
    battle.index = (battle.index+1) % enemy.pattern.length;
  }
  Object.assign(Q, {intentFor, attackPower, describe, describeIntent, act});
})(DQ);
