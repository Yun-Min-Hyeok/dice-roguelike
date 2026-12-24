(function (Q) {
  const $=s=>document.querySelector(s);
  const {icon,sprite,panels:P,expeditionUI:E,adventureUI:A}=Q;
  const preferences=Q.loadSettings();
  let battle=null, dialog='', panel='', selected='', speed=preferences.combatSpeed;
  let run=null, testReward=null, rewardChoice={}, potionChoice={};
  let regionChoice='', dealChoice={}, lesson=null, debugRun=null, exploreEdit={}, screenToken=0;
  const fade=new Q.StageFade($('#stage-fade'),syncInput);
  const spotlight=new Q.Spotlight($('#battle'),$('#lesson-shade'),$('#lesson'));
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  $('#enemies').innerHTML=Object.entries(Q.enemies).map(([id,e])=>
    '<button class="foe" data-act="start" data-id="'+id+'"><span class="grade">'+e.grade+'</span><div class="ground">'+sprite(e.sprite)+'</div><strong>'+e.name+'</strong><span class="hp">'+icon('heart')+' '+e.hp+'</span><p>'+e.trait+'</p></button>').join('');
  $('#lights').innerHTML=Array.from({length:40},(_,i)=>'<i style="left:'+Math.random()*97+'%;bottom:'+Math.random()*34+'%;animation-delay:-'+Math.random()*8+'s;animation-duration:'+(4+i%5)+'s"></i>').join('');

  function syncInput() {
    document.querySelectorAll('.screen,#fullscreen,#resource-hud').forEach(el=>el.inert=fade.active || !!dialog);
    $('#overlay').inert=fade.active;
  }
  function screen(id) {
    screenToken++;
    dialog=panel=selected='';
    battle=null;
    testReward=null;
    rewardChoice={};
    potionChoice={};
    if (id!=='battle' && id!=='explore') {run=null;lesson=null;}
    clearTooltip(false);
    spotlight.show([]);
    $('#lesson').hidden=true;
    $('#drawer').hidden=$('#overlay').hidden=$('#banner').hidden=true;
    $('#game').classList.remove('paused');
    $('#lights').hidden=['select','explore'].includes(id);
    $('#lights').style.bottom=id==='battle'?'var(--console-height)':'0';
    document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!==id);
    $('#resource-hud').hidden=!['battle','explore'].includes(id);
    syncInput();
  }
  function showModal(type,result) {
    if (battle) battle.pause(!!type);
    dialog=type;
    clearTooltip();
    $('#game').classList.toggle('paused',!!type && type!=='result');
    $('#overlay').hidden=!type;
    syncInput();
    if (battle) renderResources();
    if (type) {
      let markup;
      switch (type) {
        case 'overview':
          markup=P.caption('현재 빌드')+E.loadoutView(battle?.build || run.build)+P.button('resume','닫기',true);
          break;
        case 'reward': markup=E.reward(testReward || run.reward,rewardChoice,!!testReward); break;
        case 'debugSkill':
          markup=E.compare(battle.build,rewardChoice.id,rewardChoice.slot,true);
          break;
        case 'runResult': markup=E.result(run); break;
        case 'potion': markup=E.potionDialog(battle,potionChoice); break;
        case 'settings': markup=A.settings(preferences); break;
        case 'firstAdventure':
          markup=P.caption('첫 모험')+'<p>훈련장에서 주사위 전투의 기본 조작을 익힐 수 있습니다.</p>'+
            '<div class="actions">'+P.button('tutorial','튜토리얼 시작')+P.button('dungeon','바로 모험 시작',true)+'</div>';
          break;
        case 'siteDeal': markup=A.deal(run,dealChoice); break;
        case 'siteResult': markup=E.siteResult(result,run.build); break;
        case 'exploreDebug': markup=A.debugView(debugRun,exploreEdit); break;
        case 'lessonDone':
          markup=P.caption('훈련 완료')+'<p>나무 인형을 쓰러뜨렸습니다.</p>'+P.button('home','메인 화면',true);
          break;
        case 'lessonPause':
          markup=P.caption('훈련 일시정지')+'<div class="actions">'+P.button('home','훈련 종료')+
            P.button('resume','계속하기',true)+'</div>';
          break;
        case 'lessonReset':
          markup=P.caption('훈련 재시작')+'<div class="actions">'+P.button('resume','취소')+
            P.button('tutorial','처음부터 시작',true)+'</div>';
          break;
        case 'abandon':
          markup=P.caption('모험 종료')+'<p>메인 화면으로 돌아가면 현재 모험을 종료합니다.</p>'+
            '<div class="actions">'+P.button('resume','계속하기',true)+P.button('exit-home','종료')+'</div>';
          break;
        default: markup=P.modal(type,battle,run);
      }
      $('#dialog').innerHTML=markup;
      $('#dialog .primary')?.focus({preventScroll:true});
    }
    if (lesson && battle) renderLesson();
  }
  function renderDrawer() {
    $('#drawer').hidden=!panel;
    if (panel) {
      const summaryOpen=$('#log-summary')?.open;
      const extraOpen=$('#debug-extra')?.open;
      const previousScroll=$('#drawer').scrollTop;
      $('#drawer').innerHTML=P.drawer(panel,battle,speed);
      if (summaryOpen && $('#log-summary')) $('#log-summary').open=true;
      if (extraOpen && $('#debug-extra')) $('#debug-extra').open=true;
      $('#drawer').scrollTop=previousScroll;
      const entries=$('#entries');
      if (entries) entries.scrollTop=entries.scrollHeight;
    }
  }
  function fighter(who) {
    const u=battle[who];
    return '<div class="fighter" id="'+who+'" style="--size:'+(u.size||1)+'"><div class="actor">'+sprite(u.sprite)+'</div>'+
      '<div class="fighter-hud"><div class="status"><h3>'+icon('heart')+u.name+'<small>'+(u.grade||'')+'</small><span class="conditions"></span></h3>'+
      '<div class="bar"><i></i><span class="hp-text"></span><div class="block-badge" role="img" hidden><b aria-hidden="true"></b></div></div></div>'+
      '<div class="intent"></div></div><div class="numbers"></div></div>';
  }
  function condition(who, id, active) {
    const area=$('#'+who+' .conditions');
    const marker=area.querySelector('[data-tip="'+id+'"]');
    if (active && !marker) {
      const effect=Q.statusEffects[id];
      area.insertAdjacentHTML('beforeend','<span class="condition" role="img" tabindex="0" aria-label="'+effect.name+'" data-tip="'+id+'">'+
        '<img src="'+effect.icon+'" alt=""></span>');
    } else if (!active && marker) {
      if (tipAnchor===marker) clearTooltip();
      marker.remove();
    }
  }
  function status() {
    const b=battle, e=b.effects;
    $('#turn strong').textContent=b.stats.turns+'턴'+(b.extra?' · 추가':'');
    $('time').textContent=P.time(b.elapsed);
    $('#stage').hidden=!run;
    if (run) {
      $('#stage').textContent=run.region ? (run.area+1)+'지역 · '+run.region.name+' · '+run.stage.stageIndex+'단계' : '최종 보스';
    }
    for (const who of ['hero','enemy']) {
      const u=b[who];
      const bar=$('#'+who+' .bar');
      bar.querySelector('i').style.width=u.hp/u.max*100+'%';
      bar.querySelector('.hp-text').textContent=u.hp+' / '+u.max;
      const badge=bar.querySelector('.block-badge');
      badge.hidden=u.block<=0;
      badge.setAttribute('aria-label','방어력 '+u.block);
      badge.querySelector('b').textContent=u.block;
    }
    condition('enemy','weak',e.weak>0 && !b.result);
    $('#hero .intent').textContent=[
      e.counter?'반격 '+e.counter:'',
      e.bonus||e.nextRolls?'다음 리롤 +'+(e.bonus+e.nextRolls):'',
      e.power?'힘의 포션':'',e.nextAttack?'다음 공격 +'+P.percent(e.nextAttack):'',
      e.nextBlock?'다음 턴 방어 +'+e.nextBlock:'',e.keepBlock?'방어 유지':''
    ].filter(Boolean).join(' · ');
    const a=b.intent;
    const target=$('#enemy .intent');
    const description=icon(a.damage?'sword':a.charge?'wind':'shield')+' '+Q.describeIntent(a,e);
    const content=lesson?.phase==='intent' && b.ready ?
      '<button class="intent-check" data-act="lesson-inspect" data-id="intent">'+description+'</button>' :
      a.charge ? '<span tabindex="0" data-tip="charge">'+description+'</span>' : description;
    if (target.intentMarkup !== content) {
      if (tipAnchor && target.contains(tipAnchor)) clearTooltip();
      target.innerHTML=content;
      target.intentMarkup=content;
    }
  }
  function values(s) {
    if (!s.enabled) return '';
    if (s.relicBlock) s={...s,block:(s.block||0)+s.relicBlock};
    return [['damage','sword','attack'],['block','shield','block'],['counter','counter','block'],['heal','heart','heal']]
      .filter(([k])=>s[k]).map(([k,id,color])=>'<span class="value '+color+'">'+icon(id)+s[k]+(k==='damage' && s.hits?'×'+s.hits:'')+'</span>').join('');
  }
  function renderResources() {
    const activeBattle=battle && (!run || run.phase==='battle') ? battle : null;
    const build=activeBattle?.build || run?.build;
    if (!build) return;
    const items=E.inventory(build,activeBattle);
    for (const [id,markup] of Object.entries(items)) {
      const element=$('#'+id);
      if (element.resourceMarkup===markup) continue;
      if (element.contains(tipAnchor)) clearTooltip();
      element.innerHTML=markup;
      element.resourceMarkup=markup;
    }
    $('#relic-count').textContent=build.relics.length;
    $('#potion-count').textContent=build.potions.length+'/'+Q.expedition.potionLimit;
    $('#resource-gold').hidden=!run;
    if (run) $('#resource-gold strong').textContent=run.gold;
  }
  function controls(refreshDrawer=true) {
    const b=battle, disabled=!b.ready?' disabled':'';
    clearTooltip(false);
    renderResources();
    const rolls='남은 리롤　<b>'+b.left+'회</b>';
    $('#rolls').innerHTML=lesson?.phase==='count' && b.ready ?
      '<button data-act="lesson-inspect" data-id="count">'+rolls+'</button>' : rolls;
    $('#dice').innerHTML=b.dice.values.map((n,i)=>{
      const held=b.dice.locked[i];
      const dieDisabled=lesson && !lesson.canToggle(i) ? ' disabled' : disabled;
      return '<button data-act="toggle" data-id="'+i+'" class="die-button '+(held?'held':'')+'" aria-pressed="'+held+'" aria-label="'+(i+1)+'번 주사위 '+n+' · '+(held?'고정 해제':'고정')+'"'+dieDisabled+'>'+Q.die(n)+icon(held?'locked':'unlocked')+'</button>';
    }).join('');
    $('[data-act="roll"]').disabled=lesson?!lesson.canRoll():!b.canRoll;
    const hands=b.hands;
    $('#hands').innerHTML=Object.keys(Q.hands).filter(h=>hands[h]).map(h=>'<span>'+Q.hands[h]+'</span>').join('')||'완성된 족보가 없습니다';
    const skills=b.skills;
    const chosen=skills.find(s=>s.id===selected && s.enabled);
    if (!chosen) selected='';
    $('#skills').innerHTML=skills.map(s=>'<button class="skill" data-act="pick" data-id="'+s.id+'" aria-pressed="'+(selected===s.id)+'" '+(!b.ready||!s.enabled||(lesson&&!lesson.canSkill(s.id))?'disabled':'')+'>'+icon(s.icon)+'<span class="skill-label">'+s.name+'<small>'+(Q.hands[s.hand]||'조건 없음')+'</small></span><span class="skill-values">'+values(s)+'</span></button>').join('');
    $('#preview').innerHTML=chosen?'<strong>'+chosen.name+'</strong>　'+(chosen.dice.length?chosen.dice.join(' · ')+'　위력 '+P.percent(chosen.factor):'공격 피해 '+chosen.damage):
      b.ready?'주사위를 클릭해 고정하거나 사용할 스킬을 선택하세요.':b.phase==='rolling'?'주사위를 굴리는 중…':'전투 진행 중…';
    $('[data-act="use"]').disabled=!b.ready||!chosen;
    highlight(chosen?.slots || []);
    if (lesson) renderLesson();
    if (refreshDrawer) renderDrawer();
  }
  function animator(b) {
    return new Q.Animator(()=>battle===b,()=>b.pausedAt!==null,speed);
  }
  async function roll(b) {
    selected='';
    status();
    controls();
    await animator(b).roll();
    if (battle===b) {
      b.settle();
      if (lesson) status();
      controls();
    }
  }
  function mount(nextBattle,deferRoll=false) {
    if (!nextBattle) return;
    screen('battle');
    battle=nextBattle;
    const arena=$('#arena');
    arena.classList.toggle('training',battle.training);
    arena.style.backgroundImage=run?.region?'linear-gradient(#070c2890,transparent 48%),url('+A.art(run.region)+')':'';
    $('#lesson').hidden=true;
    $('[data-act="lesson-exit"]').hidden=!battle.training;
    const debugButton=$('#battle [data-act="debug"]');
    if (debugButton) debugButton.hidden=battle.training || !Q.debug;
    $('#fighters').innerHTML=fighter('hero')+fighter('enemy');
    if (deferRoll) {status();controls();}
    else roll(battle);
  }
  function start(id) {
    run=null;
    lesson=null;
    mount(new Q.Battle(id));
  }
  function startDungeon() {
    lesson=null;
    run=new Q.Expedition();
    regionChoice='';
    showRunStage();
  }
  function updateExplore() {
    const view=$('#explore');
    const {phase}=run;
    view.dataset.view=['regions','map'].includes(phase)?phase:'site';
    view.innerHTML=phase==='regions'?A.regionList(run,regionChoice):phase==='map'?A.mapScene(run):A.siteScene(run);
    renderResources();
  }
  function renderExplore() {
    screen('explore');
    updateExplore();
  }
  function movementTime(ms) {
    return preferences.travelSpeed && !matchMedia('(prefers-reduced-motion: reduce)').matches ?
      ms/preferences.travelSpeed : 0;
  }
  function showRunStage() {
    fade.change(movementTime(Q.motion.stageFade),()=>{
      if (run.phase==='regions' || run.phase==='map') {
        renderExplore();
        return {images:run.phase==='map'?[A.art(run.region),'assets/actors.png']:run.offers.map(A.art)};
      }
      const upcoming=run.arrive();
      if (upcoming) {
        mount(upcoming,true);
        return {images:[run.region?A.art(run.region):'assets/hall.png','assets/actors.png'],after:()=>roll(upcoming)};
      }
      renderExplore();
      return {images:[A.siteArt(run),...(run.site.kind==='rest'?['assets/actors.png']:[])]};
    });
  }
  function continueRun() {
    if (!run.advance()) return;
    showRunStage();
  }
  async function transact(id,item,slot) {
    const result=Q.resolveSite(run,id,item,slot);
    if (!result) return;
    dealChoice={};
    rewardChoice={};
    if (run.phase==='site') {
      showModal('');
      updateExplore();
      return;
    }
    if (['event','treasure'].includes(run.site.kind)) {
      updateExplore();
      showModal('siteResult',result);
      celebrateSiteReward();
      return;
    }
    if (run.site.kind==='rest') {
      const current=run, token=screenToken, duration=movementTime(Q.motion.rest);
      updateExplore();
      if (duration) await new Promise(resolve=>setTimeout(resolve,duration));
      if (run!==current || screenToken!==token) return;
    }
    continueRun();
  }
  function celebrateSiteReward() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const source of document.querySelectorAll('[data-reward-target]')) {
      const target=$(source.dataset.rewardTarget);
      if (!target) continue;
      const from=source.getBoundingClientRect(), to=target.getBoundingClientRect();
      const ghost=source.cloneNode(true);
      delete ghost.dataset.rewardTarget;
      ghost.classList.add('reward-flight');
      ghost.setAttribute('aria-hidden','true');
      Object.assign(ghost.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});
      $('#game').append(ghost);
      const dx=to.left+to.width/2-from.left-from.width/2, dy=to.top+to.height/2-from.top-from.height/2;
      const flight=ghost.animate([{opacity:0,transform:'scale(1)'},{opacity:1,transform:'scale(1.1)',offset:.18},
        {opacity:1,transform:'translate('+dx+'px,'+dy+'px) scale(.65)',offset:.92},
        {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.55)'}],{duration:650,delay:350,easing:'ease-in-out'});
      flight.finished.then(()=>ghost.remove(),()=>ghost.remove());
    }
  }
  function chooseSite(id) {
    const option=run.site.choices.find(c=>c.id===id);
    if (!Q.available(run,option)) return;
    const item=option.options?.[0];
    const needsPotionSlot=option.item==='potion' && run.build.potions.length===Q.expedition.potionLimit;
    if (option.item==='skill' || needsPotionSlot) {
      dealChoice={key:id};
      if (option.options.length===1) prepareDeal(item);
      else showModal('siteDeal');
    } else transact(id,item);
  }
  function prepareDeal(id) {
    const slots=Q.skillSlots(run.build,id);
    Object.assign(dealChoice,{id,slot:slots.length===1?slots[0]:null});
    showModal('siteDeal');
  }
  function openExploreDebug() {
    if (!Q.debug || (battle && !battle.ready)) return;
    debugRun=run || new Q.Expedition();
    if (!run && battle) {debugRun.battle=battle;debugRun.phase='battle';}
    const area=Math.min(debugRun.area,debugRun.regionCount);
    const region=debugRun.region || debugRun.regionPool[0];
    const currentNode=debugRun.stage?.nodeId;
    exploreEdit={area,region:region.id,stage:region.nodes[currentNode]?currentNode:region.nodes[region.start].next[0],
      speed:preferences.travelSpeed};
    showModal('exploreDebug');
  }
  function debugMove(action) {
    const {area,region,stage}=exploreEdit;
    if (!Q.debug?.move(debugRun,area,region,stage,action)) return;
    run=debugRun;
    regionChoice='';
    showRunStage();
  }
  function remember() {Q.saveSettings(preferences);}
  function startLesson() {
    lesson=new Q.Tutorial();
    run=null;
    mount(lesson.battle);
  }
  function renderLesson() {
    const guide=$('#lesson'), phase=lesson.phase;
    document.querySelectorAll('.lesson-target').forEach(el=>el.classList.remove('lesson-target'));
    const hide=!battle.ready || !!dialog || !lesson.message || selected===lesson.skill;
    const message=hide ? '' : lesson.message;
    guide.hidden=hide;
    if (guide.textContent!==message) guide.textContent=message;
    if (hide) {spotlight.show([]);return;}
    if (['hold','release','relock'].includes(phase)) {
      for (const i of Q.tutorial.lock) {
        if (lesson.canToggle(i)) $('[data-act="toggle"][data-id="'+i+'"]').classList.add('lesson-target');
      }
    } else if (phase==='roll') $('[data-act="roll"]').classList.add('lesson-target');
    else if (phase==='intent') $('#enemy .intent').classList.add('lesson-target');
    else if (phase==='count') $('#rolls').classList.add('lesson-target');
    else if (lesson.skill) $('[data-act="pick"][data-id="'+lesson.skill+'"]').classList.add('lesson-target');
    spotlight.show([...document.querySelectorAll('.lesson-target')]);
  }
  function completeLesson() {
    preferences.tutorialCompleted=true;
    remember();
    showModal('lessonDone');
  }
  async function finish(b) {
    if (b!==battle) return;
    panel='';
    status();
    controls();
    await animator(b).event({type:'death',who:b.hero.hp?'enemy':'hero'});
    if (b!==battle) return;
    if (lesson) completeLesson();
    else if (run && run.conclude(b)) showModal(run.result?'runResult':'reward');
    else showModal('result');
  }
  async function use(b) {
    const skill=selected;
    if (lesson && !lesson.canSkill(skill)) return;
    const events=b.use(skill);
    if (!events) return;
    selected='';
    controls();
    const animation=animator(b);
    for (const event of events) {
      if (battle!==b) return;
      status();
      if (panel==='log') renderDrawer();
      await animation.event(event);
      if (battle!==b) return;
    }
    if (b.result) finish(b);
    else {
      if (lesson) lesson.afterSkill(skill);
      roll(b);
    }
  }
  function debug(updates,refreshDrawer=true) {
    if (!battle?.ready) return;
    Q.debug.change(battle,updates);
    if (battle.result) finish(battle);
    else { status(); controls(refreshDrawer); }
  }
  function debugBuild(key,id,slot) {
    if (Q.debug.build(battle,key,id,slot)) {status();controls();}
  }
  function claim(id,slot) {
    if (testReward) {
      const event=testReward.choose(id,slot);
      if (!event) return;
      battle.record('테스트 설정',{reward:event.type});
      if (event.type!=='보상 건너뛰기') battle.record(event.type,{...event,test:true});
      if (event.type==='유물 획득' && battle.stats.turns===1 && !battle.extra) Q.firstTurnRelics(battle);
      rewardChoice={};
      if (testReward.kind==='done') {
        testReward=null;
        showModal('');
        status();
        controls();
      } else showModal('reward');
    } else if (run?.claim(id,slot)) {
      rewardChoice={};
      renderResources();
      if (run.phase==='reward') showModal('reward'); else continueRun();
    }
  }
  function chooseReward(id) {
    const reward=testReward || run?.reward;
    if (!reward?.options.includes(id)) return;
    if (reward.kind==='skill' || (reward.kind==='potion' && reward.build.potions.length===Q.expedition.potionLimit)) {
      const slots=Q.skillSlots(reward.build,id);
      rewardChoice={id,slot:slots.length===1?slots[0]:null};
      showModal('reward');
    } else claim(id);
  }
  function consume(slot,change) {
    if (battle.usePotion(slot,change)) {status();controls();}
  }
  $('#drawer').addEventListener('change',event=>{
    if (fade.active) return;
    const el=event.target, key=el.dataset.edit;
    if (!key) return;
    if (el.value==='') { renderDrawer(); return; }
    const n=Number(el.value);
    if (key==='speed') speed=n;
    else if (['addRelic','removeRelic','addPotion'].includes(key)) debugBuild(key,el.value);
    else if (key==='debugSkill' && battle.ready) {
      const slots=Q.skillSlots(battle.build,el.value);
      rewardChoice={id:el.value,slot:slots.length===1?slots[0]:null};
      showModal('debugSkill');
    } else if (key==='debugReward' && battle.ready) {
      testReward=new Q.Rewards(el.value,battle.build);
      rewardChoice={};
      showModal('reward');
    } else if (key==='hand') debug({dice:Q.debug.examples[el.value]});
    else if (key.startsWith('die')) {
      const dice=[...battle.dice.values];
      dice[Number(key.slice(3))]=n;
      debug({dice});
    } else if (el.type==='number') {
      const value=Math.min(Number(el.max||Number.MAX_SAFE_INTEGER),Math.max(0,Math.trunc(n)));
      el.value=String(value);
      debug({[key]:value},false);
    } else debug({[key]:Math.trunc(n)});
  });
  $('#dialog').addEventListener('change',event=>{
    if (fade.active) return;
    const el=event.target;
    const pref=el.dataset.pref;
    const edit=el.dataset.exploreEdit;
    if (pref) {
      preferences[pref]=Number(el.value);
      if (pref==='combatSpeed') speed=preferences.combatSpeed;
      remember();
    } else if (edit) {
      if (edit==='area') {
        exploreEdit.area=Number(el.value);
      } else if (edit==='region') {
        exploreEdit.region=el.value;
        const region=debugRun.regionPool.find(item=>item.id===el.value);
        exploreEdit.stage=region.nodes[region.start].next[0];
      } else if (edit==='stage') exploreEdit.stage=el.value;
      else if (edit==='speed') {
        exploreEdit.speed=preferences.travelSpeed=Number(el.value);
        remember();
      } else {
        const value=edit==='gold'?Math.min(999999,Math.max(0,Math.trunc(Number(el.value)))):el.value;
        Q.debug.setSite(debugRun,edit,value);
      }
      showModal('exploreDebug');
      if (debugRun===run && !battle) updateExplore();
      if (debugRun===run && battle) {status();renderResources();}
    }
  });
  let tipAnchor=null;
  function highlight(slots) {
    document.querySelectorAll('.die-button').forEach((button,i)=>{
      button.classList.toggle('contributes',slots.includes(i));
    });
  }
  function clearTooltip(restoreSelection=true) {
    tipAnchor?.removeAttribute('aria-describedby');
    tipAnchor=null;
    $('#tooltip').hidden=true;
    if (restoreSelection) highlight(battle?.skills.find(s=>s.id===selected)?.slots || []);
  }
  function tooltip(event) {
    const anchor=event.target.closest('.skill,[data-tip]');
    if (!anchor || dialog) return clearTooltip();
    const itemTip=['relic','potion'].includes(anchor.dataset.tip);
    if (!battle && !itemTip) return clearTooltip();
    if (anchor===tipAnchor) return;
    clearTooltip();
    const tip=$('#tooltip');
    if (anchor.classList.contains('skill')) {
      if (!battle.ready) return;
      const skill=battle.skills.find(s=>s.id===anchor.dataset.id);
      highlight(skill.slots);
      tip.innerHTML=P.details(skill,battle);
    } else if (anchor.dataset.tip==='charge') {
      const next=Q.intentFor(battle.enemy,battle.index+1);
      tip.innerHTML='<strong>힘 모으기</strong><p>이번 턴은 공격 없이 다음 행동을 준비합니다. 별도의 피해 배율은 없습니다.</p><small>다음 행동 · '+Q.describe(next)+'</small>';
    } else if (itemTip) {
      const isPotion=anchor.dataset.tip==='potion';
      const item=(isPotion?Q.potions:Q.relics)[anchor.dataset.id];
      const unavailable=isPotion && (!battle || !battle.canUsePotion(Number(anchor.dataset.slot)));
      tip.innerHTML='<strong>'+item.name+'</strong><p>'+item.text+'</p>'+
        (unavailable?'<small>현재 사용할 수 없습니다.</small>':'');
    } else {
      const effect=Q.statusEffects[anchor.dataset.tip];
      tip.textContent=effect.name+': 공격으로 가하는 피해량이 '+P.percent(effect.attackReduction)+' 감소합니다.';
    }
    tipAnchor=anchor;
    anchor.setAttribute('aria-describedby','tooltip');
    tip.hidden=false;
    const box=anchor.getBoundingClientRect();
    const above=box.top-tip.offsetHeight-10;
    const statusBox=anchor.closest('.status')?.getBoundingClientRect();
    const x=statusBox ? statusBox.left-tip.offsetWidth-10 : box.left+(box.width-tip.offsetWidth)/2;
    const y=statusBox ? statusBox.bottom+8 : above>=8 ? above : box.bottom+10;
    tip.style.left=Math.max(8,Math.min(x,innerWidth-tip.offsetWidth-8))+'px';
    tip.style.top=Math.max(8,Math.min(y,innerHeight-tip.offsetHeight-8))+'px';
  }
  for (const area of [$('#skills'),$('#fighters'),$('#relics'),$('#potions')]) {
    area.addEventListener('pointermove',tooltip);
    area.addEventListener('focusin',tooltip);
    area.addEventListener('pointerleave',()=>clearTooltip());
    area.addEventListener('focusout',()=>clearTooltip());
  }
  window.addEventListener('resize',()=>clearTooltip());
  document.addEventListener('fullscreenchange',()=>{
    $('#fullscreen').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    $('#fullscreen').title=document.fullscreenElement?'전체 화면 종료':'전체 화면';
  });
  if (!document.fullscreenEnabled) $('#fullscreen').hidden=true;
  document.addEventListener('click',event=>{
    if (fade.active) return;
    const btn=event.target.closest('button[data-act]');
    if (!btn||btn.disabled||btn.inert||btn.closest('[inert]')) return;
    const {act,id}=btn.dataset, slot=Number(btn.dataset.slot);
    const b=battle;
    if (b?.result&&!dialog) return;
    switch (act) {
      case 'fullscreen': if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); break;
      case 'home':
        if (run && !run.result) showModal('abandon');
        else screen('home');
        break;
      case 'exit-home': screen('home'); break;
      case 'select': screen('select'); break;
      case 'start': start(id||b.id); break;
      case 'adventure':
        if (!preferences.promptSeen && !preferences.tutorialCompleted) {
          preferences.promptSeen=true;
          remember();
          showModal('firstAdventure');
        } else startDungeon();
        break;
      case 'dungeon': startDungeon(); break;
      case 'settings': showModal('settings'); break;
      case 'tutorial': startLesson(); break;
      case 'lesson-exit': screen('home'); break;
      case 'lesson-inspect':
        if (lesson?.inspect(id)) {status();controls();}
        break;
      case 'region-pick':
        regionChoice=id;
        updateExplore();
        if (event.detail===0) $('.region-card[aria-pressed=true]')?.focus();
        break;
      case 'region-enter':
        if (run.enterRegion(regionChoice)) {regionChoice='';showRunStage();}
        break;
      case 'map-move': if (run.moveTo(id)) showRunStage(); break;
      case 'explore-build': showModal('overview'); break;
      case 'site-choice': chooseSite(id); break;
      case 'site-leave': if (Q.skipSite(run)) continueRun(); break;
      case 'site-continue':
        if (dialog==='siteResult') {
          document.querySelectorAll('.reward-flight').forEach(element=>element.remove());
          continueRun();
        }
        break;
      case 'open-treasure': if (Q.openTreasure(run)) updateExplore(); break;
      case 'deal-pick': prepareDeal(id); break;
      case 'deal-replace': transact(dealChoice.key,id,slot); break;
      case 'deal-cancel': dealChoice={};showModal('');break;
      case 'explore-debug': openExploreDebug(); break;
      case 'debug-regions': debugMove('regions'); break;
      case 'debug-map': debugMove('map'); break;
      case 'debug-complete': debugMove('complete'); break;
      case 'debug-path-reset': debugMove('reset'); break;
      case 'debug-jump': debugMove('jump'); break;
      case 'build': showModal('overview'); break;
      case 'battle-reset':
        if (run) mount(run.restartBattle()); else start(b.id);
        break;
      case 'dungeon-reset': startDungeon(); break;
      case 'log': case 'debug': panel=panel===act?'':act; renderDrawer(); break;
      case 'close': panel=''; renderDrawer(); break;
      case 'resume':
        testReward=null; rewardChoice={}; potionChoice={};
        showModal('');
        if (panel==='debug') renderDrawer();
        break;
      case 'reset': showModal(lesson?'lessonReset':'reset'); break;
      case 'pause': showModal(lesson?'lessonPause':'pause'); break;
      case 'guide': showModal(act); break;
      case 'toggle':
        if (lesson) lesson.toggle(Number(id)); else b.toggle(Number(id));
        controls();
        break;
      case 'roll': if (lesson?lesson.reroll():b.reroll()) roll(b); break;
      case 'pick':
        selected=id;
        controls();
        if (event.detail===0) $('.skill[aria-pressed=true]')?.focus({preventScroll:true});
        break;
      case 'use': use(b); break;
      case 'win': debug({enemyHp:0}); break;
      case 'lose': debug({heroHp:0}); break;
      case 'clearPotions': case 'restoreSkills': debugBuild(act); break;
      case 'potion':
        if (!b.canUsePotion(slot)) break;
        if (Q.potions[b.build.potions[slot]].change) {
          potionChoice={slot};
          showModal('potion');
        } else consume(slot);
        break;
      case 'potion-die': potionChoice.index=slot; showModal('potion'); break;
      case 'potion-face': potionChoice.face=slot; showModal('potion'); break;
      case 'potion-confirm':
        showModal('');
        consume(potionChoice.slot,potionChoice);
        potionChoice={};
        break;
      case 'reward-pick': chooseReward(id); break;
      case 'reward-slot':
        if (dialog==='siteDeal') dealChoice.slot=slot; else rewardChoice.slot=slot;
        showModal(dialog);
        break;
      case 'reward-confirm':
        if (dialog==='siteDeal') transact(dealChoice.key,dealChoice.id,dealChoice.slot);
        else if (dialog==='debugSkill') {
          showModal('');
          debugBuild('swapSkill',rewardChoice.id,rewardChoice.slot);
          rewardChoice={};
        } else claim(rewardChoice.id,rewardChoice.slot);
        break;
      case 'reward-cancel':
        rewardChoice={};
        if (dialog==='debugSkill') {showModal('');renderDrawer();} else showModal('reward');
        break;
      case 'potion-replace': claim(id,slot); break;
      case 'reward-skip': claim(); break;
      case 'download': P.download(b); break;
      case 'run-download': P.download(run,'dungeon'); break;
    }
  });
  document.addEventListener('keydown',event=>{
    if (fade.active||event.key!=='Escape'||event.repeat||battle?.result||dialog==='siteResult') return;
    if (dialog) {testReward=null; rewardChoice={}; dealChoice={}; potionChoice={}; showModal('');}
    else if (panel) {panel='';renderDrawer();}
    else if (battle) showModal(lesson?'lessonPause':'pause');
    else if (run?.phase==='travel') return;
    else if (run) showModal('abandon');
    else screen('home');
  });
  setInterval(()=>{if(battle && !battle.result) $('time').textContent=P.time(battle.elapsed);},200);
})(DQ);
