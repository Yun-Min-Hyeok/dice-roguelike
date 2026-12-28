(function (Q) {
  const { icon } = Q;
  const button = (action,text,primary=false) => '<button class="pixel '+(primary?'primary':'')+'" data-act="'+action+'">'+text+'</button>';
  const caption = text => '<h2 id="caption">'+text+'</h2>';
  const list = rows => '<div class="list">'+rows.map(([a,b])=>'<div><span>'+a+'</span><strong>'+b+'</strong></div>').join('')+'</div>';
  const time = ms => [Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
  const percent = v => Number((v*100).toFixed(3))+'%';
  const diceRow = dice => '<span class="dice-example" role="img" aria-label="주사위 '+dice.join(', ')+'">'+dice.map(Q.die).join('')+'</span>';
  const guideHands = {
    pair:[[6,6],'같은 눈 2개 이상'],
    two:[[3,3,6,6],'서로 다른 페어 2쌍'],
    triple:[[5,5,5],'같은 눈 3개 이상'],
    small:[[1,2,3,4],'연속된 눈 4개'],
    full:[[2,2,2,6,6],'같은 눈 3개와 다른 눈 2개'],
    four:[[5,5,5,5],'같은 눈 4개 이상'],
    large:[[2,3,4,5,6],'연속된 눈 5개'],
    yacht:[[6,6,6,6,6],'같은 눈 5개']
  };
  function modal(type,b,run) {
    if (type==='pause') return caption('일시정지')+'<div class="stack">'+button('resume','계속하기',true)+
      button('reset',run?'도전 재시작':'전투 재시작')+(run?button('home','메인 화면'):button('select','몬스터 선택'))+'</div>';
    if (type==='reset') return caption(run?'도전 재시작':'전투 재시작')+
      '<p>'+(run?'현재 모험을 초기화하고 첫 탐험 구간부터 다시 시작합니다.':'현재 전투 기록이 초기화됩니다.<br>같은 몬스터와 다시 싸울까요?')+
      '</p><div class="actions">'+button('resume','취소')+button(run?'dungeon':'start','재시작',true)+'</div>';
    if (type==='guide') return caption('플레이 방법')+
      '<p>적의 행동 예고를 보고, 주사위를 클릭해 고정하거나 해제하세요.<br>고정하지 않은 주사위는 매 턴 '+Q.rules.rerolls+'번까지 다시 굴릴 수 있습니다.<br>완성한 족보에 맞춰 스킬 하나를 사용하면 적이 행동합니다.</p>'+
      '<div class="guide-list">'+Object.entries(guideHands).map(([id,[dice,rule]])=>
        '<div class="guide-hand"><strong>'+Q.hands[id]+'</strong>'+diceRow(dice)+'<small>'+rule+'</small></div>').join('')+'</div>'+
      '<p>족보에 쓰인 눈의 평균이 높을수록 위력이 커집니다.<br>가능한 조합 중 가장 강한 조합을 자동으로 적용합니다.</p>'+button('resume','확인',true);
    const s = b.stats;
    return '<img class="result-emblem" alt="" src="assets/ui-v2/adventure/'+(b.hero.hp?'won':'lost')+'.png"><h2 id="caption" class="'+(b.hero.hp?'won':'lost')+'">'+b.result+'</h2>'+b.enemy.name+' · '+b.enemy.grade+
      list([['총 전투 시간',time(b.elapsed)],['전체 턴',s.turns+s.extraTurns],['일반 턴',s.turns],['추가 턴',s.extraTurns],
        ['가한 피해량',s.dealt],['받은 피해량',s.taken],['사용한 리롤',s.rerolls+'회'],['남은 체력',b.hero.hp+' / '+b.hero.max]])+
      '<div class="actions">'+button('select','몬스터 선택')+button('start','재도전',true)+'</div><br><button data-act="download">'+icon('save')+'전투 로그 저장 (JSON)</button>';
  }
  function power(value) {
    return [
      value.damage && '피해 '+value.damage+(value.hits ? ' × '+value.hits+'회' : ''),
      (value.block||value.relicBlock) && '방어 '+((value.block||0)+(value.relicBlock||0)),
      value.heal && '회복 '+value.heal,
      value.counter && '반격 '+value.counter,
      value.nextBlock && '다음 턴 방어 '+value.nextBlock
    ].filter(Boolean).join(' / ');
  }
  function skillEffect(s,extra=false) {
    let effect = '적을 한 번 공격합니다.';
    if (!s.hand) effect = '족보에 관계없이 고정 위력으로 공격합니다.';
    if (s.block) effect = '다음 일반 턴 시작까지 방어력을 얻습니다.';
    if (s.debuff) effect = Q.statusEffects[s.debuff].name+' 부여';
    if (s.pierce) effect = '적의 방어력을 무시하고 체력을 깎습니다.';
    if (s.hits) effect = '각 타격마다 방어와 피해를 따로 계산합니다.';
    if (s.counter) effect = '이번 적 공격이 끝나면 한 번 반격합니다. 전부 막아도 반격합니다.';
    if (s.heal) effect = s.block?'체력을 회복하고 방어력을 얻습니다.':
      s.damage?'적에게 피해를 주고 체력을 회복합니다.':'자신의 체력을 회복합니다.';
    if (s.cancel) effect = '이번 적 행동에서 공격만 취소합니다.';
    if (s.bonus) effect = '다음 턴에 리롤을 '+s.bonus+'회 더 할 수 있습니다.';
    if (s.extra) effect = extra ? '추가 턴에는 다시 사용할 수 없습니다.' : '적이 행동하기 전에 추가 턴을 얻습니다.';
    if (s.nextAttack) effect='다음 공격 스킬의 피해가 '+percent(s.nextAttack)+' 증가합니다.';
    if (s.nextBlock) effect='다음 일반 턴 시작 시 방어력을 얻습니다.';
    if (s.keepBlock) effect='다음 일반 턴 시작에 남은 방어력을 한 번 유지합니다.';
    if (s.breakBlock) effect='피해를 주기 전에 적의 방어력을 모두 제거합니다.';
    if (s.nextRolls) effect='다음 일반 턴에 리롤을 '+s.nextRolls+'회 더 할 수 있습니다.';
    return effect;
  }
  function details(s,b) {
    const actual = [];
    if (s.enabled && s.damage && (b.enemy.block || b.enemy.hp < s.damage*(s.hits||1))) {
      const target={...b.enemy,block:s.breakBlock?0:b.enemy.block};
      for (let i=0;target.hp>0 && i<(s.hits||1);i++) Q.damage(target,s.damage,s.pierce);
      actual.push('예상 체력 피해 '+(b.enemy.hp-target.hp));
    }
    if (s.enabled && s.heal && s.heal > b.hero.max-b.hero.hp)
      actual.push('예상 실제 회복 '+(b.hero.max-b.hero.hp));
    const average = s.dice.length ? Number(s.average.toFixed(3)) : '—';
    const values = list([
      ['기본 위력',power(s.base)],
      ['사용 주사위',s.dice.length ? diceRow(s.dice) : s.hand ? '족보 미완성' : '없음'],
      ['평균 눈',average],
      ['위력 보정계수',!s.hand || s.dice.length ? percent(s.factor) : '—'],
      ['최종 적용 위력',s.enabled ? power(s) : '사용 불가']
    ]);
    return '<strong>'+s.name+' · '+(Q.hands[s.hand]||'조건 없음')+'</strong>'+values+
      (actual.length ? '<small>'+actual.join(' · ')+'</small>' : '')+'<p>'+skillEffect(s,b.extra)+'</p>'+
      (s.enabled && s.modifiers.length ? '<small>적용 중 · '+s.modifiers.map(m=>m.name).join(', ')+'</small>' : '');
  }
  function logText(e) {
    if (e.type==='유물 발동' || e.type==='포션 사용') return [e.name,
      e.block && '방어 +'+e.block,e.healed && '회복 +'+e.healed,e.rolls && '리롤 +'+e.rolls,
      e.attackRate && '공격 +'+percent(e.attackRate),e.flatDamage && '기본 피해 +'+e.flatDamage,
      e.change && (e.change.index+1)+'번 주사위 → '+e.change.face].filter(Boolean).join(' · ');
    if (e.type==='스킬 교체') return Q.skillCatalog[e.previous].name+' → '+Q.skillCatalog[e.skillId].name;
    if (e.type==='방어력 제거') return '적 방어력 −'+e.removed;
    if (e.hands) {
      const roll = e.dice.join(' ')+' · '+(e.hands.join(', ')||'족보 없음')+' · 리롤 '+e.remaining+'회 남음';
      const change = e.handChanges;
      return roll+(change ? '<small>'+(change.before.join(', ')||'족보 없음')+
        ' → '+(change.after.join(', ')||'족보 없음')+'</small>' : '');
    }
    if (e.intent) return e.intent;
    if (e.action) return e.action+(e.cancel?' · 공격 취소':e.weak?' · 약화 후 '+e.attack:'');
    if (e.skill) return e.skill+' · '+percent(e.factor)+(e.used.length?' ('+e.used.join(', ')+')':'')+' · 리롤 '+e.remaining+'회 남음';
    if (e.who) return (e.who==='hero'?'전사':'적')+' → 피해 '+e.lost+' · 흡수 '+e.absorbed+(e.pierce?' · 관통':'');
    if (e.type==='효과') return [e.block?'방어 +'+e.block:'', e.healed?'회복 +'+e.healed:'',
      e.counter?'반격 '+e.counter:'',e.weak?'약화 '+percent(e.weak):'',e.cancel?'공격 취소':'',e.bonus?'다음 리롤 +'+e.bonus:''].filter(Boolean).join(' · ')||'추가 효과 없음';
    return '전투 종료';
  }
  function entries(b) {
    return b.log.map(e=>'<div><small>'+time(e.ms)+' · '+e.turn+'턴 '+(e.extra?'추가':'일반')+'</small><span>'+e.type+'</span> '+logText(e)+'</div>').join('');
  }
  function logSummary(b) {
    const {hands, skills, turns, totalTurns, testAdjusted} = Q.summarizeBattle(b.log);
    const rows = [
      ['전체 턴 / 소요 시간',totalTurns+'턴 / '+time(b.elapsed)],
      ...Object.values(hands).map(h=>[h.name,'완성 '+h.completions+' / 사용 '+h.uses]),
      ...Object.values(skills).map(s=>[s.name,s.uses+'회 · 피해 '+s.damage+' / 방어 '+s.block+' / 회복 '+s.healing]),
      ...turns.map(t=>[t.turn+'턴'+(t.extra?' 추가':''),'리롤 '+t.rerolls+'회'])
    ];
    return '<details id="log-summary"><summary>밸런스 집계'+(testAdjusted?' · 테스트 설정 포함':'')+'</summary>'+list(rows)+'</details>';
  }
  function drawer(type,b,speed) {
    const top = '<header>'+(type==='debug'?'개발자 테스트':'전투 로그')+'<button aria-label="닫기" data-act="close">'+icon('close')+'</button></header>';
    if (type==='log') return top+logSummary(b)+'<div id="entries">'+entries(b)+'</div>'+button('download','JSON 저장');
    const option = (value,name,selected) => '<option value="'+value+'" '+(selected?'selected':'')+'>'+name+'</option>';
    const input = (label,key,val,max) => '<label>'+label+'<input type="number" min="0" '+(max?'max="'+max+'"':'')+' data-edit="'+key+'" value="'+val+'"></label>';
    return top+'<label>애니메이션<select data-edit="speed">'+[1,2,4,0].map(v=>option(v,v?v+'배속':'생략',speed===v)).join('')+'</select></label>'+
      '<fieldset '+(b.ready?'':'disabled')+'><div class="edits">'+input('전사 체력','heroHp',b.hero.hp,b.hero.max)+input('전사 방어력','heroBlock',b.hero.block)+
      input('몬스터 체력','enemyHp',b.enemy.hp,b.enemy.max)+input('몬스터 방어력','enemyBlock',b.enemy.block)+'</div>'+input('남은 리롤','left',b.left)+
      '<label>행동<select data-edit="index">'+b.enemy.pattern.map((a,i)=>option(i,(i+1)+'. '+Q.describe(a),i===b.index)).join('')+'</select></label>'+
      '<div class="line">'+b.dice.values.map((n,i)=>'<select aria-label="주사위 '+(i+1)+'" data-edit="die'+i+'">'+Array.from({length:Q.rules.sides},(_,j)=>option(j+1,j+1,n===j+1)).join('')+'</select>').join('')+'</div>'+
      '<label>족보 강제 완성<select data-edit="hand">'+option('','선택',true)+Object.entries(Q.hands).map(([k,n])=>option(k,n)).join('')+'</select></label>'+
      '<div class="line"><button class="small" data-act="win">즉시 승리</button><button class="small" data-act="lose">즉시 패배</button><button class="small" data-act="battle-reset">초기화</button></div>'+
      '<details id="debug-extra"><summary>유물 · 포션 · 스킬 · 던전</summary>'+Q.expeditionUI.debugTools(b,option)+'</details></fieldset>';
  }
  function download(b, label=b.id) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(b.exportLog(),null,2)],{type:'application/json'}));
    link.download='dice-quest-'+label+'-'+Date.now()+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  Q.panels = {modal, details, drawer, entries, time, percent, download, button, caption, list, power, skillEffect};
})(DQ);
