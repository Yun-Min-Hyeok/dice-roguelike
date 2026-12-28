(function (Q) {
  Q.relics = {
    seal:{name:'전사의 인장', icon:'seal', text:'트리플 스킬 사용 시 방어력 3을 얻습니다.', hands:['triple'], block:3},
    gale:{name:'질풍의 반지', icon:'ring', text:'스몰·라지 스트레이트 스킬의 공격 피해가 20% 증가합니다.', hands:['small','large'], attack:0.2},
    bastion:{name:'철벽의 문장', icon:'bastion', text:'매 전투 첫 턴에 방어력 8을 얻습니다.', firstBlock:8},
    loaded:{name:'숙련자의 주사위', icon:'goldDie', text:'매 전투 첫 턴에 리롤을 1회 더 할 수 있습니다.', firstRoll:1},
    courage:{name:'용기의 목걸이', icon:'necklace', text:'현재 체력이 최대 체력의 30% 이하이면 공격 피해가 20% 증가합니다.', lowHp:0.3, attack:0.2},
    charm:{name:'모험가의 부적', icon:'charm', text:'전투에서 승리할 때 체력을 4 회복합니다.', winHeal:4},
    strap:{name:'방패의 끈', icon:'strap', text:'원 페어 스킬로 방어력을 얻을 때 방어력을 3 추가합니다.', hands:['pair'], needsBlock:true, block:3},
    duel:{name:'결투자의 휘장', icon:'medal', text:'포카인드 공격 스킬에 기본 피해 3을 더합니다.', hands:['four'], flatDamage:3}
  };
  Q.potions = {
    health:{name:'체력 회복 포션', icon:'potionHealth', text:'체력을 15 회복합니다.', heal:15},
    shield:{name:'방어 포션', icon:'potionShield', text:'방어력 12를 얻습니다.', block:12},
    luck:{name:'행운 포션', icon:'potionLuck', text:'현재 턴에 리롤을 1회 더 할 수 있습니다.', rolls:1},
    change:{name:'변화 포션', icon:'potionChange', text:'주사위 하나의 눈을 1~6 중 원하는 값으로 바꿉니다. 고정은 유지됩니다.', change:true},
    power:{name:'힘의 포션', icon:'potionPower', text:'이번 스킬의 공격 피해가 50% 증가합니다. 반격에는 적용되지 않습니다.', attack:0.5}
  };
  Q.replacementSkills = [
    {id:'firstAid',target:'self',name:'응급처치',hand:'pair',heal:4,icon:'heart'},
    {id:'ironStance',target:'self',name:'철벽 자세',hand:'two',block:12,icon:'shield'},
    {id:'fury',target:'single',name:'맹렬한 일격',hand:'triple',damage:10,nextAttack:0.4,icon:'sword'},
    {id:'charge',target:'single',name:'돌진',hand:'small',damage:10,nextBlock:5,icon:'wind'},
    {id:'oath',target:'self',name:'수호자의 맹세',hand:'full',block:10,keepBlock:true,icon:'shield'},
    {id:'crush',target:'single',name:'분쇄',hand:'four',damage:18,breakBlock:true,icon:'hammer'},
    {id:'regroup',target:'self',name:'전열 정비',hand:'large',block:12,nextRolls:2,icon:'die'},
    {id:'unyielding',target:'single',name:'불굴의 전사',hand:'yacht',damage:20,heal:15,icon:'crown'}
  ];
  Q.skillCatalog = Object.fromEntries([...Q.skills,...Q.replacementSkills].map(skill=>[skill.id,skill]));
  Q.expedition = {
    potionLimit:3, offerCount:3
  };
})(DQ);
