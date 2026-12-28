// 브라우저에서 파일을 직접 열 수 있도록 고전 스크립트로 로드한다.
globalThis.DQ = {
  rules: { dice: 5, sides: 6, rerolls: 2, center: 3.5, slope: 0.1, weakRound: 'round', maxBonus: 1 },
  statusEffects: {
    weak: { name:'약화', attackReduction:0.25, icon:'assets/weak.png' }
  },
  warrior: { name: '전사', hp: 50, sprite: 0 },
  hands: {
    pair: '원 페어', two: '투 페어', triple: '트리플', small: '스몰 스트레이트',
    full: '풀 하우스', four: '포카인드', large: '라지 스트레이트', yacht: '야추'
  },
  skills: [
    { id:'slash', target:'single', name:'베기', damage:5, icon:'sword' },
    { id:'guard', target:'self', name:'방패 방어', hand:'pair', block:8, icon:'shield' },
    { id:'bash', target:'single', name:'강타', hand:'pair', damage:8, icon:'hammer' },
    { id:'shieldBash', target:'single', name:'방패 강타', hand:'two', damage:8, block:5, icon:'shield' },
    { id:'weaken', target:'debuff', name:'무력화 타격', hand:'triple', damage:8, debuff:'weak', icon:'broken' },
    { id:'pierce', target:'single', name:'집중 타격', hand:'triple', damage:12, pierce:true, icon:'spear' },
    { id:'flurry', target:'single', name:'연속 베기', hand:'small', damage:5, hits:3, icon:'claw' },
    { id:'counter', target:'self', name:'반격 태세', hand:'full', block:16, counter:10, icon:'counter' },
    { id:'will', target:'self', name:'전장의 의지', hand:'full', heal:8, block:8, icon:'heart' },
    { id:'disarm', target:'debuff', name:'무장 해제', hand:'four', damage:16, cancel:true, icon:'broken' },
    { id:'flow', target:'single', name:'전투의 흐름', hand:'large', damage:16, bonus:1, icon:'wind' },
    { id:'dominate', target:'single', name:'전장의 지배자', hand:'yacht', damage:25, extra:true, icon:'crown' }
  ],
  enemies: {
    slime: { name:'슬라임', grade:'일반', hp:30, sprite:1, size:0.77, trait:'공격 사이에 방어를 굳힌다.',
      pattern:[{ damage:5 }, { block:5 }, { damage:8 }] },
    goblin: { name:'고블린', grade:'일반', hp:50, sprite:2, size:0.94, trait:'힘을 모아 두 번 연속 공격한다.',
      pattern:[{ damage:8 }, { charge:true }, { damage:6, hits:2 }] },
    skeleton: { name:'해골 기사', grade:'정예', hp:95, sprite:3, size:1.09, trait:'단단한 방어와 공격을 겸한다.',
      pattern:[{ block:10 }, { damage:12 }, { damage:8, block:5 }] },
    minotaur: { name:'미노타우로스', grade:'보스', hp:160, sprite:4, size:1.24, trait:'힘을 모은 뒤 강력한 일격을 날린다.',
      pattern:[{ damage:12 }, { charge:true }, { damage:24, strong:true }, { block:12 }] }
  }
};
