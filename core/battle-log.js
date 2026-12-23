(function (Q) {
  function summarizeBattle(events) {
    const hands = Object.fromEntries(Object.entries(Q.hands).map(([id, name]) =>
      [id, {name, completions:0, uses:0}]));
    const handByName = Object.fromEntries(Object.values(hands).map(hand => [hand.name, hand]));
    const skills = Object.fromEntries(Object.values(Q.skillCatalog).map(({id, name, hand}) =>
      [id, {name, hand:hand || null, uses:0, damage:0, block:0, healing:0}]));
    const turns = [];
    let turn, skill, testAdjusted = false;
    for (const event of events) {
      switch (event.type) {
        case '턴 시작':
          turn = {turn:event.turn, extra:event.extra, rerolls:0, skillId:null, remainingAtUse:null};
          turns.push(turn);
          skill = null;
          break;
        case '다시 굴리기':
          turn.rerolls++;
          // Falls through to count the rolled result as well.
        case '첫 굴림':
          for (const name of event.hands) handByName[name].completions++;
          break;
        case '테스트 설정':
          testAdjusted = true;
          break;
        case '스킬':
          skill = skills[event.skillId];
          turn.skillId = event.skillId;
          turn.remainingAtUse = event.remaining;
          skill.uses++;
          if (skill.hand) hands[skill.hand].uses++;
          break;
        case '타격':
        case '반격':
          if (skill && event.who === 'hero') skill.damage += event.lost;
          break;
        case '효과':
          if (skill) {
            skill.block += event.block;
            skill.healing += event.healed;
          }
          break;
        case '유물 발동':
          if (skill && event.source==='skill') skill.block+=event.block;
          break;
      }
    }
    return {hands, skills, turns, totalTurns:turns.length, testAdjusted};
  }
  Q.summarizeBattle = summarizeBattle;
})(DQ);
