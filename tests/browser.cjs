// 선택 사항. 로컬 Chrome과 Playwright가 있을 때 실행한다.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const p=await browser.newPage({viewport:{width:1920,height:1080}});
    const seedCompleted=page=>page.addInitScript(()=>{
      if (!localStorage.getItem('dice-quest-v03')) localStorage.setItem('dice-quest-v03',JSON.stringify({requiredTutorialV1:'complete'}));
    });
    await seedCompleted(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(4500);
    const act=a=>p.locator('[data-act="'+a+'"]:visible').first();
    const click=a=>act(a).click();
    const edit=(key,value)=>p.locator('[data-edit="'+key+'"]').selectOption(String(value));
    const number=async(key,n)=>{
      const field=p.locator('[data-edit="'+key+'"]');
      await field.fill(String(n)); await field.press('Tab');
    };
    const skill=id=>p.locator('.skill[data-id="'+id+'"]');
    const play=id=>skill(id).click();
    const shot=async name=>{
      if(process.env.SCREENSHOTS) await p.screenshot({path:path.join(__dirname,name+'.png')});
    };
    const ready=()=>p.waitForSelector('.skill:enabled');
    const body=async sel=>(await p.locator(sel).innerText()).trim();
    const die=i=>p.locator('.die-button').nth(i);
    const start=async id=>{await p.locator('.foe[data-id="'+id+'"]').click();await ready();};
    const highlighted=()=>p.locator('.die-button.contributes').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.id)));
    async function checkLayout() {
      const bounds=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const battle=rect('#battle'), arena=rect('#arena'), skills=document.querySelector('#skills');
        return {
          ratio:Math.abs(arena.height/battle.height-.7)<.001,
          actorsFit:[...document.querySelectorAll('.actor')].every(el=>{
            const r=el.getBoundingClientRect();
            return r.top>=arena.top && r.bottom<=arena.bottom;
          }),
          statusFit:[...document.querySelectorAll('.fighter')].every(fighter=>{
            const r=sel=>fighter.querySelector(sel).getBoundingClientRect();
            const actor=r('.actor'), status=r('.status'), intent=r('.intent');
            const fraction=Number(getComputedStyle(fighter).getPropertyValue('--actor-visible-height'));
            const gap=actor.bottom-actor.height*fraction-status.bottom;
            return gap>=8 && gap<=35 && Math.abs((status.left+status.right)/2-(actor.left+actor.right)/2)<1 &&
              (!intent.height || intent.bottom<status.top);
          }),
          skillsFit:skills.scrollHeight<=skills.clientHeight+1 && skills.scrollWidth<=skills.clientWidth+1,
          buttonsFit:rect('#moves footer').bottom<=battle.bottom && rect('#tray .pixel').bottom<=battle.bottom,
          noPageScroll:document.documentElement.scrollHeight===innerHeight
        };
      });
      assert.deepEqual(bounds,{ratio:true,actorsFit:true,statusFit:true,skillsFit:true,buttonsFit:true,noPageScroll:true});
    }
    async function checkTooltips() {
      for (const button of await p.locator('.skill').all()) {
        await button.hover();
        const tip=p.locator('#tooltip');
        await tip.waitFor({state:'visible'});
        const {x,y,width,height}=await tip.boundingBox();
        const viewport=p.viewportSize();
        assert.ok(x>=0&&y>=0&&x+width<=viewport.width&&y+height<=viewport.height);
      }
    }
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await p.waitForLoadState('load');
    await shot('home');
    await click('settings'); await click('guide');
    assert.equal(await p.locator('.guide-hand .dice-example').count(),8);
    assert.equal(await p.locator('.guide-hand').last().locator('.face.n6').count(),5);
    await shot('guide'); await click('resume');
    await click('select'); await shot('select');
    await start('minotaur');
    await checkLayout();
    await checkTooltips();
    const barBounds=()=>Promise.all(['hero','enemy'].map(who=>p.locator('#'+who+' .bar').boundingBox()));
    const barsAtZero=await barBounds();
    assert.equal(await p.locator('.block-badge:visible').count(),0);
    assert.equal(await p.locator('.skill').count(),12);
    await die(0).click();
    const face=await die(0).getAttribute('aria-label');
    await click('roll'); await ready();
    assert.equal(await die(0).getAttribute('aria-label'),face);
    assert.match(await body('#rolls'),/1회/);
    for(let i=1;i<5;i++) await die(i).click();
    assert.ok(await act('roll').isDisabled());
    await die(2).click();await click('roll');await ready();
    assert.ok(await act('roll').isDisabled());
    await click('debug');
    await edit('hand','full');
    assert.equal(await p.locator('#hands span').count(),4);
    assert.match(await skill('bash').innerText(),/10/);
    assert.ok(await skill('dominate').isDisabled());
    await edit('die3',2);
    assert.ok(await skill('disarm').isEnabled());
    await edit('hand','full');
    await edit('index',2);
    await number('heroBlock',1);
    await number('enemyBlock',1);
    for (const who of ['hero','enemy']) {
      const badge=p.locator('#'+who+' .block-badge');
      assert.equal(await badge.getAttribute('aria-label'),'방어력 1');
      const shield=await badge.boundingBox();
      const bar=await p.locator('#'+who+' .bar').boundingBox();
      assert.ok(shield.x>=0 && shield.x+shield.width<bar.x);
      assert.ok(Math.abs(shield.y+shield.height/2-bar.y-bar.height/2)<0.1);
    }
    assert.deepEqual(await barBounds(),barsAtZero);
    await number('left',3);
    await shot('debug');
    assert.ok(await p.locator('#drawer').evaluate(el=>el.clientHeight>=el.scrollHeight),'테스트 패널 높이');
    await click('close');
    await skill('bash').hover();
    assert.deepEqual(await highlighted(),[3,4]);
    await skill('pierce').hover();
    assert.deepEqual(await highlighted(),[0,1,2]);
    assert.equal(await p.locator('#tooltip.dq-tip img[src$="/pierce.png"]').count(),1);
    assert.match(await body('#tooltip'),/기본 위력\s+피해 12[\s\S]*평균 눈\s+2[\s\S]*85%[\s\S]*최종 적용 위력\s+피해 10/);
    await p.mouse.move(1,1);
    assert.deepEqual(await highlighted(),[]);
    await skill('dominate').hover();
    await p.waitForSelector('#tooltip:visible');
    assert.match(await body('#tooltip'),/야추/);
    await p.mouse.move(1,1);await shot('battle');
    await skill('counter').evaluate(el=>{el.click();el.click();});
    await p.waitForFunction(()=>document.querySelector('#hero .block-badge').textContent==='17');
    await click('pause');
    assert.equal(await p.locator('#turn time').count(),0);
    const paused=await body('#turn strong');
    await p.waitForTimeout(800);
    assert.equal(await body('#turn strong'),paused);
    await click('resume');
    await ready();
    assert.match(await body('#turn strong'),/^2턴/);
    assert.equal(await body('#hero .bar span'),'43 / 50');
    assert.equal(await body('#enemy .bar span'),'150 / 160');
    assert.equal(await p.locator('.block-badge:visible').count(),0);
    assert.deepEqual(await barBounds(),barsAtZero);
    await click('log');assert.match(await body('#entries'),/반격/);
    await p.locator('#log-summary summary').click();
    assert.match(await body('#log-summary'),/풀 하우스\s+완성 \d+ \/ 사용 1/);
    await click('close');
    console.log('PASS 조작, 고정, 중복 입력 차단, 일시정지, 반격, 전투 로그');
    await click('debug');
    await edit('speed',0);
    await edit('hand','yacht');
    await play('dominate');await ready();
    assert.match(await body('#turn strong'),/추가/);
    await edit('hand','yacht');
    assert.ok(await skill('dominate').isDisabled());
    assert.ok(await skill('disarm').isEnabled());
    await number('enemyHp',2);
    await play('slash');
    await p.waitForSelector('#caption.won');
    await shot('result');
    const pending=p.waitForEvent('download');
    await click('download');
    const dl=await pending;
    const log=JSON.parse(await fs.readFile(await dl.path(),'utf8'));
    assert.equal(log.stats.extraTurns,1);
    assert.equal(log.stats.rerolls,2);
    assert.equal(log.result,'승리');
    assert.equal(log.events.filter(e=>e.type==='몬스터 행동').length,1);
    assert.equal(log.events.filter(e=>e.type==='스킬').length,3);
    assert.deepEqual(log.balance.skills.counter,{name:'반격 태세',hand:'full',uses:1,damage:10,block:16,healing:0});
    assert.equal(log.balance.turns[0].remainingAtUse,3);
    assert.equal(log.balance.turns[0].rerolls,2);
    assert.equal(log.balance.totalTurns,log.stats.turns+log.stats.extraTurns);
    assert.ok(log.events.filter(e=>e.type==='다시 굴리기').every(e=>e.handChanges.before && e.handChanges.after));
    await click('start'); await ready();
    assert.equal(await body('#enemy .bar span'),'160 / 160');
    assert.equal(await body('#hero .bar span'),'50 / 50');
    assert.equal(await body('#turn strong'),'1턴');
    assert.equal(await p.locator('.held').count(),0);
    await click('debug');await number('heroHp',1);
    await play('slash');await p.waitForSelector('#caption.lost');
    await click('select');
    console.log('PASS 야추, 추가 턴, 승패, JSON 파일, 재도전 초기화');
    await p.setViewportSize({width:1280,height:720});
    await start('skeleton');
    await checkLayout(); await checkTooltips();
    await play('slash');await ready();
    assert.equal(await body('#enemy .block-badge'),'10');
    await click('reset');await click('start');await ready();
    assert.equal(await p.locator('#enemy .block-badge').isVisible(),false);
    await click('debug');await click('win');
    await click('select');await start('goblin');
    await click('debug');
    await edit('speed',1);
    await edit('index',1);
    await click('close');
    await p.locator('[data-tip=charge]').hover();
    assert.match(await body('#tooltip'),/이번 턴은 공격 없이[\s\S]*연속 공격 6 × 2/);
    await click('debug');
    await edit('index',2);
    await edit('hand','triple');
    await click('close');
    await skill('weaken').hover();
    assert.match(await body('#tooltip'),/약화 부여/);
    await p.evaluate(()=>{
      window.enemyCombo=[];
      document.addEventListener('animationstart',event=>{
        if(event.target.matches('#enemy .actor') && event.animationName==='swing')
          window.enemyCombo.push(event.animationName);
        if(event.target.matches('#hero .actor.hit .combat-fx') && event.animationName==='flash')
          window.enemyCombo.push('slash');
      });
    });
    await play('weaken');
    const marker=p.locator('#enemy .status [data-tip=weak]');
    await marker.waitFor({state:'visible'});
    assert.equal(await p.locator('#hero [data-tip=weak]').count(),0);
    assert.deepEqual(await marker.locator('img').evaluate(img=>[img.naturalWidth,img.naturalHeight]),[40,32]);
    assert.equal(await body('#enemy .intent'),'연속 공격 5 × 2');
    await marker.hover();
    assert.equal(await body('#tooltip'),'약화: 공격으로 가하는 피해량이 25% 감소합니다.');
    const weakTip=await p.locator('#tooltip').boundingBox();
    const enemyStatus=await p.locator('#enemy .status').boundingBox();
    assert.ok(weakTip.x+weakTip.width<enemyStatus.x && weakTip.y>enemyStatus.y+enemyStatus.height);
    await shot('weakness');
    await p.waitForSelector('#hero .numbers .attack');
    assert.match(await p.locator('#hero .numbers .attack').first().innerText(),/−5/);
    await ready();
    assert.deepEqual(await p.evaluate(()=>window.enemyCombo),['swing','slash','slash']);
    assert.equal(await body('#hero .bar span'),'40 / 50');
    assert.equal(await marker.count(),0);
    assert.equal(await p.locator('#tooltip').isVisible(),false);
    await click('debug');
    await edit('hand','small');
    await click('close');
    const barsBeforeCombo=await barBounds();
    await p.evaluate(()=>{
      window.combo=[];
      window.comboBars=[];
      document.addEventListener('animationstart',event=>{
        if(event.target.matches('#hero .actor') && event.animationName==='swing') {
          window.combo.push(event.animationName);
          window.comboBars.push([...document.querySelectorAll('.fighter .bar')].map(el=>{
            const {x,y,width,height}=el.getBoundingClientRect();
            return {x,y,width,height};
          }));
        }
        if(event.target.matches('#enemy .actor.hit .combat-fx') && event.animationName==='flash')
          window.combo.push('slash');
      });
    });
    await play('flurry'); await ready();
    assert.deepEqual(await p.evaluate(()=>window.combo),['swing','slash','slash','slash']);
    assert.deepEqual(await p.evaluate(()=>window.comboBars),[barsBeforeCombo]);
    console.log('PASS 70:30 배치, 주사위 강조, 족보 예시, 힘 모으기, 약화, 연속 베기');
    await click('debug');await click('lose');
    await click('select');await start('slime');
    await click('debug');await edit('speed',4);await click('close');
    await p.setViewportSize({width:1366,height:768});
    await checkLayout();
    await shot('slime');
    for(let i=0;i<9;i++) {
      if(await p.locator('#caption.won').isVisible()) break;
      await play('slash');
      await p.waitForSelector('.skill:enabled,#caption.won');
    }
    await p.waitForSelector('#caption.won');
    console.log('PASS 몬스터 4종, 전투 재시작, 강제 승패, 슬라임 전투 완주, 페이지 오류 없음');

    const openDebug=async()=>{
      if (!await p.locator('#drawer').isVisible()) await click('debug');
      if (!await p.locator('#debug-extra').evaluate(el=>el.open)) await p.locator('#debug-extra summary').click();
    };
    const pick=id=>p.locator('[data-act="reward-pick"][data-id="'+id+'"]').click();
    const go=async()=>{await click('advance');await ready();};
    const win=async()=>{await openDebug();await click('win');};
    const checkInside=async sel=>{
      const box=await p.locator(sel).boundingBox();
      const viewport=p.viewportSize();
      assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=viewport.width && box.y+box.height<=viewport.height,sel);
    };

    await click('select');
    await start('slime');
    await openDebug();
    await edit('speed',0);
    await edit('debugSkill','firstAid');
    await click('reward-slot'); await click('reward-confirm');
    assert.equal(await skill('firstAid').count(),1);
    assert.equal(await skill('firstAid').locator('img[src$="/firstAid.png"]').count(),1);
    await click('restoreSkills');
    assert.equal(await skill('guard').count(),1);
    await edit('debugReward','relic');
    assert.equal(await p.locator('#dialog.dq-popup.dq-reward:visible').count(),1);
    await click('reward-pick');
    assert.equal(await p.locator('#relics .inventory-slot').count(),1);
    const heldRelic=await p.locator('#relics .inventory-slot').getAttribute('data-id');
    await edit('removeRelic',heldRelic);
    assert.equal(await p.locator('#relics .inventory-slot').count(),0);
    await edit('addPotion','luck');
    await click('clearPotions');
    assert.equal(await p.locator('#potions .empty').count(),3);
    await click('pause'); await click('select'); await click('home');
    console.log('PASS 개별 전투에서 유물 추가·제거, 스킬 교체·복원, 포션 보관함 초기화, 강제 보상');

    await p.setViewportSize({width:1920,height:1080});
    const modal=act=>p.locator('#dialog [data-act="'+act+'"]').first();
    const chooseRegion=async (id,name)=>{
      await p.locator('[data-act=region-pick][data-id="'+id+'"]').click();
      assert.equal(await p.locator('[data-act=region-pick][aria-pressed=true]').getAttribute('data-id'),id);
      assert.equal(await body('.region-detail h3'),name+' 지도 미리보기');
      assert.equal(await p.locator('.region-detail .map-node').count(),9);
      await checkInside('.region-detail');
      await click('region-enter');
      assert.equal(await body('.explore-header h2'),name+' 지도');
      await checkInside('.region-map');
    };
    const mapNode=id=>p.locator('[data-act=map-move][data-id="'+id+'"]');
    const move=id=>mapNode(id).click();
    const siteAction=id=>p.locator('[data-act=site-choice][data-id="'+id+'"]');
    const gold=()=>body('#resource-gold strong');
    const waitSite=label=>p.getByRole('heading',{name:label,exact:true}).waitFor();
    const editExplore=(key,value)=>p.locator('[data-explore-edit="'+key+'"]').selectOption(String(value));
    const setGold=async n=>{
      const input=p.locator('[data-explore-edit=gold]');
      await input.fill(String(n));
      await input.press('Tab');
    };
    const guide=p.locator('#lesson');
    const shade=p.locator('#lesson-shade');
    const clickGeometry=async (selector,count=1)=>{
      const {x,y,width,height}=await p.locator(selector).first().boundingBox();
      await p.mouse.click(x+width/2,y+height/2,{clickCount:count});
    };
    const highlightedDice=()=>p.locator('.die-button.lesson-target').evaluateAll(nodes=>nodes.map(el=>el.dataset.id));
    const judgeGuide=async text=>{
      await guide.waitFor({state:'visible'});
      assert.match(await guide.innerText(),text);
      await p.waitForFunction(()=>{
        const canvas=document.querySelector('#lesson-shade');
        const rect=canvas.getBoundingClientRect();
        const ctx=canvas.getContext('2d');
        if (canvas.hidden || !rect.width || canvas.width!==Math.round(rect.width*devicePixelRatio)) return false;
        const at=(x,y)=>ctx.getImageData(Math.floor((x-rect.left)*canvas.width/rect.width),
          Math.floor((y-rect.top)*canvas.height/rect.height),1,1).data[3];
        const targets=[...document.querySelectorAll('.lesson-target')];
        return at(rect.left+20,rect.top+200)===153 && targets.length>0 && targets.every(el=>{
          const box=el.getBoundingClientRect();
          return at(box.left+box.width/2,box.top+box.height/2)===0;
        });
      });
      const guideBox=await guide.boundingBox();
      for (const target of await p.locator('.lesson-target').all()) {
        const box=await target.boundingBox();
        assert.ok(guideBox.x+guideBox.width<=box.x || box.x+box.width<=guideBox.x ||
          guideBox.y+guideBox.height<=box.y || box.y+box.height<=guideBox.y);
      }
    };
    const stageSkill=async id=>{
      await skill(id).click();
      assert.equal(await guide.isVisible(),false);
      assert.equal(await shade.isVisible(),false);
      assert.equal(await p.locator('.lesson-target').count(),0);
    };

    await click('settings');
    await p.locator('[data-pref=combatSpeed]').selectOption('1');
    await p.locator('[data-pref=travelSpeed]').selectOption('0');
    await click('tutorial-test');
    await click('tutorial-progress-reset');
    await judgeGuide(/턴 시작에/);
    await clickGeometry('#dice');
    await ready();
    await judgeGuide(/원 페어/);
    assert.equal(await p.locator('#enemy .dummy').count(),1);
    assert.equal(await p.locator('[data-act=lesson-start],[data-act=lesson-skip],[data-act=lesson-next]').count(),0);
    await shot('tutorial-basic');
    await p.evaluate(()=>{
      window.trainingActor=document.querySelector('#enemy .actor');
      window.studyOverlap=false;
      const check=()=>{
        if ((!document.querySelector('#lesson').hidden || !document.querySelector('#lesson-shade').hidden) &&
            !document.querySelector('#lesson').classList.contains('free-practice') &&
            document.querySelector('.actor.swing,.actor.hit,.actor.parry,.die-button.rolling'))
          window.studyOverlap=true;
      };
      new MutationObserver(check).observe(document.querySelector('#battle'),{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
    });
    await stageSkill('bash');
    await judgeGuide(/적의 행동 예고/);
    assert.equal(await body('#turn strong'),'2턴');
    assert.equal(await body('#hero .bar span'),'48 / 50');
    assert.equal(await body('#enemy .bar span'),'35 / 43');
    await p.locator('[data-act=lesson-inspect][data-id=intent]').click();
    await judgeGuide(/방패 방어/);
    await stageSkill('guard');
    await p.waitForFunction(()=>document.querySelector('#hero .block-badge').textContent==='3');
    assert.equal(await guide.isVisible(),false);
    await judgeGuide(/주사위를 클릭하면/);
    await shot('tutorial-lock');
    assert.equal(await body('#turn strong'),'3턴');
    assert.equal(await body('#hero .bar span'),'48 / 50');
    assert.deepEqual(await highlightedDice(),['0','1']);
    await p.setViewportSize({width:1280,height:720});
    await judgeGuide(/주사위를 클릭하면/);
    assert.deepEqual(await highlightedDice(),['0','1']);
    await p.setViewportSize({width:1920,height:1080});
    await judgeGuide(/주사위를 클릭하면/);
    assert.ok(await die(2).isDisabled());
    assert.ok(await act('roll').isDisabled());
    await die(0).click();
    assert.deepEqual(await highlightedDice(),['1']);
    await die(1).click();
    await judgeGuide(/고정된 주사위를 다시 클릭하면/);
    assert.deepEqual(await highlightedDice(),['0']);
    await die(0).click();
    await judgeGuide(/다시 눌러 고정/);
    assert.equal(await die(0).getAttribute('aria-pressed'),'false');
    await die(0).click();
    await judgeGuide(/매 턴에는 기본적으로 2회의 추가 리롤/);
    assert.match(await body('#rolls'),/2회/);
    await p.mouse.click(14,170);
    await judgeGuide(/고정하지 않은 주사위만 새로운 숫자/);
    await shot('tutorial-reroll');
    await click('roll');
    await p.waitForSelector('.die-button.rolling');
    assert.deepEqual(await p.locator('.die-button.rolling').evaluateAll(nodes=>nodes.map(el=>el.dataset.id)),['2','3','4']);
    assert.equal(await guide.isVisible(),false);
    assert.equal(await shade.isVisible(),false);
    await judgeGuide(/트리플을 완성했습니다/);
    assert.match(await body('#rolls'),/1회/);
    assert.match(await body('#hands'),/트리플/);
    await click('guide');
    assert.equal(await p.locator('.guide-hand .dice-example').count(),8);
    await click('resume');
    await judgeGuide(/집중 타격을 클릭/);
    await stageSkill('pierce');
    await ready();
    assert.equal(await body('#turn strong'),'4턴');
    assert.equal(await body('#enemy .bar span'),'22 / 43');
    assert.equal(await body('#lesson'),'나무인형을 처치하세요.');
    assert.equal(await shade.isVisible(),false);
    assert.equal(await p.locator('.lesson-target').count(),0);
    assert.equal(await p.evaluate(()=>window.trainingActor===document.querySelector('#enemy .actor') && !window.studyOverlap),true);
    for(let i=0;i<5;i++) {await play('slash');await p.waitForSelector('.skill:enabled,#explore [data-act=region-enter]');}
    await p.locator('#lesson-shade.explanation').waitFor();
    await p.setViewportSize({width:1280,height:720});
    await checkInside('#lesson');
    assert.equal(await p.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'regions');
    assert.equal(await p.locator('.region-card:disabled').count(),3);
    assert.equal(await p.locator('[data-act=region-enter]').isDisabled(),true);
    assert.equal(await p.locator('#home').isVisible(),false);
    assert.match(await body('#lesson'),/스테이지를 시작하기 전에/);
    await clickGeometry('.region-card',2);
    assert.match(await body('#lesson'),/지역마다 서로 다른 특성/);
    assert.equal(await p.locator('.region-card[aria-pressed=true]').count(),0);
    await p.reload();
    await p.locator('#home').waitFor();
    await click('adventure');
    await p.locator('#lesson-shade.explanation').waitFor();
    assert.equal(await p.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'regions');
    await p.mouse.click(14,170);
    await p.waitForTimeout(430);
    await clickGeometry('#lesson');
    assert.match(await body('#lesson'),/모험을 진행할 지역/);
    await p.mouse.click(14,170);
    assert.match(await body('#lesson'),/모험을 진행할 지역/);
    await p.locator('[data-act=region-pick][data-id=road]').click();
    assert.match(await body('#lesson'),/원하는 지역을 선택한 후 \[지역 입장\]/);
    assert.equal(await p.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'regions');
    await clickGeometry('[data-act=region-enter]',2);
    assert.equal(await p.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'complete');
    assert.equal(await p.locator('#explore').getAttribute('data-view'),'regions');
    assert.equal(await guide.isVisible(),false);
    assert.equal(await shade.isVisible(),false);
    assert.equal(await p.locator('.region-card[aria-pressed=true]').getAttribute('data-id'),'road');
    await p.locator('[data-act=region-pick][data-id=mine]').click();
    await click('region-enter');
    await p.getByRole('heading',{name:'폐광 지도',exact:true}).waitFor();
    assert.equal(await p.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'complete');
    await p.reload(); await p.waitForLoadState('load');
    assert.equal(await p.locator('#home').isVisible(),true);
    await p.setViewportSize({width:1920,height:1080});
    await click('tutorial');
    await p.locator('#lesson-shade.explanation').waitFor();
    await p.mouse.click(14,170);
    await ready();
    await click('lesson-exit');
    assert.equal(await p.locator('#home').isVisible(),true);
    console.log('PASS 튜토리얼 완주, 바깥 60% 암도, 다중 강조, 1280·1920 경계 재계산, 연출과 자유 전투 중 제거');

    await click('settings');
    await p.locator('[data-pref=combatSpeed]').selectOption('0');
    await click('resume');
    await p.evaluate(()=>{Math.random=()=>0;});
    await click('adventure');
    assert.equal(await p.locator('[data-act=region-pick]').count(),3);
    assert.match(await body('.explore-hp'),/50 \/ 50/);
    assert.equal(await gold(),'30');
    assert.equal(await p.locator('#potions .empty').count(),3);
    const hudBounds=await p.locator('#resource-hud').boundingBox();
    const resourceX=async()=>Promise.all(['#resource-gold','.potion-group','.relic-group'].map(async sel=>(await p.locator(sel).boundingBox()).x));
    const resourceOrder=await resourceX();
    assert.ok(resourceOrder[0]<resourceOrder[1] && resourceOrder[1]<resourceOrder[2]);
    assert.equal(await p.locator('#caption').isVisible(),false);
    await shot('regions');
    await click('explore-build');
    assert.match(await body('#dialog'),/장착 스킬/);
    await click('resume');
    await chooseRegion('road','옛 교역로');
    assert.equal(await p.locator('.map-node.next').count(),3);
    await mapNode('s1a').hover();
    await checkInside('.map-node.next:hover .map-tip');
    assert.equal(await mapNode('s2a').getAttribute('aria-disabled'),'true');
    await mapNode('s2a').evaluate(el=>el.click());
    assert.equal(await body('.explore-header h2'),'옛 교역로 지도');
    await move('s1a');
    await waitSite('방랑하는 대장장이');
    assert.equal(await p.locator('#console').isVisible(),false);
    await click('explore-debug');await editExplore('event','cache');await click('resume');
    await waitSite('버려진 보물 상자'); await siteAction('open').click();
    assert.match(await body('[data-reward=gold]'),/\+20 G[\s\S]*30 → 50 G/);
    assert.equal(await gold(),'50');
    await p.keyboard.press('Escape');
    assert.ok(await p.locator('#site-rewards').isVisible());
    await siteAction('open').evaluate(el=>el.click());
    assert.equal(await gold(),'50');
    await click('site-continue');
    assert.equal(await mapNode('s1a').getAttribute('aria-current'),'location');
    assert.equal(await mapNode('s1b').getAttribute('aria-disabled'),'true');
    assert.equal(await mapNode('s2c').getAttribute('aria-disabled'),'true');
    await move('s2a');
    await waitSite('여행 상점'); await checkInside('.site-board');
    assert.equal(await gold(),'50');
    assert.ok(await siteAction('relic-seal').isDisabled());
    assert.match(await body('[data-act=site-choice][data-id=skill-firstAid]'),/원 페어[\s\S]*회복 4/);
    assert.doesNotMatch(await body('.site-board'),/undefined/);
    await shot('v03-shop');
    await click('explore-debug'); await setGold(140); await click('resume');
    await siteAction('skill-firstAid').click();
    await click('deal-cancel');
    assert.equal(await gold(),'140');
    await siteAction('skill-firstAid').click(); await click('reward-slot'); await click('reward-confirm');
    assert.equal(await gold(),'95');
    assert.ok(await siteAction('skill-firstAid').isDisabled());
    await siteAction('potion-health').click();
    const beforeRelic=await resourceX();
    await siteAction('relic-seal').click();
    assert.deepEqual(await resourceX(),beforeRelic);
    assert.equal(await gold(),'10');
    await p.locator('#potions [data-id=health]').hover();
    assert.match(await body('#tooltip'),/체력 회복 포션[\s\S]*15 회복/);
    assert.equal(await p.locator('#potions .empty').count(),2);
    await click('site-leave'); await move('s3a'); await ready(); await checkLayout();
    assert.match(await body('#enemy .status'),/고블린/);
    assert.equal(await gold(),'10');
    assert.deepEqual(await p.locator('#resource-hud').boundingBox(),hudBounds);
    assert.equal(await skill('firstAid').count(),1);
    await openDebug();await number('heroHp',21);await number('heroBlock',17);
    await edit('addPotion','luck'); await edit('addPotion','shield'); await click('win');
    await p.locator('[data-act=reward-pick][data-id=guard]').waitFor();
    assert.equal(await p.locator('[data-act=reward-pick][data-id=guard]').count(),1);
    await click('reward-skip');await click('reward-skip');
    await move('exit');
    assert.match(await body('.region-progress'),/2 \/ 2/);
    assert.equal(await gold(),'35');
    await chooseRegion('mine','폐광');await move('s1a');await ready();
    assert.match(await body('#enemy .status'),/해골 기사/);
    assert.equal(await body('#hero .bar span'),'21 / 50');
    assert.equal(await p.locator('#hero .block-badge').isVisible(),false);
    await win();
    assert.equal(await p.locator('[data-act=reward-pick][data-id=seal]').count(),0);
    await pick('gale');await move('s2a');
    await waitSite('보물 상자');await click('open-treasure');
    await siteAction('potion').click();await click('deal-cancel');
    assert.equal(await p.locator('#site-rewards:visible').count(),0);
    assert.equal(await p.locator('#potions [data-slot="1"]').getAttribute('data-id'),'luck');
    await siteAction('potion').click();await p.locator('[data-act=deal-replace][data-slot="1"]').click();
    assert.match(await body('[data-reward=potion]'),/포션 획득![\s\S]*×1[\s\S]*행운 포션 → 체력 회복 포션/);
    assert.equal(await p.locator('#potions [data-slot="1"]').getAttribute('data-id'),'health');
    await click('site-continue');
    await move('s3a');await ready();
    assert.match(await body('#enemy .status'),/해골 기사/);
    await win();await click('reward-skip');await move('exit');
    await ready();
    assert.match(await body('#enemy .status'),/미노타우로스/);
    assert.equal(await body('#hero .bar span'),'21 / 50');
    assert.equal(await gold(),'125');
    await win();
    assert.equal(await body('#caption'),'던전 공략 성공');
    const runFile=p.waitForEvent('download');
    await click('run-download');
    const runLog=JSON.parse(await fs.readFile(await (await runFile).path(),'utf8'));
    assert.deepEqual(runLog.routes,['road','mine']);
    assert.deepEqual(runLog.battles.map(b=>b.enemy),['고블린','해골 기사','해골 기사','미노타우로스']);
    assert.deepEqual(runLog.events.filter(e=>e.type==='스테이지 이동').map(e=>e.kind),['event','shop','battle','battle','treasure','battle','battle']);
    assert.equal(runLog.gold,125);
    assert.deepEqual(runLog.regions.map(region=>region.stages.map(stage=>stage.nodeId)),[['s1a','s2a','s3a'],['s1a','s2a','s3a']]);
    assert.equal(runLog.finalLocation.nodeId,'boss');
    assert.equal(runLog.skillChanges[0].skillId,'firstAid');
    assert.equal(runLog.events.find(e=>e.type==='포션 획득'&&e.replaced).replaced,'luck');
    assert.equal(runLog.remainingHp,21);
    await click('dungeon');
    assert.match(await body('.explore-hp'),/50 \/ 50/);
    assert.equal(await gold(),'30');
    await click('explore-debug'); await editExplore('area',2);await click('debug-jump');await ready();
    assert.match(await body('#enemy .status'),/미노타우로스/);
    await openDebug();await click('lose');
    assert.equal(await body('#caption'),'던전 공략 실패');
    await click('dungeon');
    assert.match(await body('.region-progress'),/1 \/ 2/);
    assert.equal(errors.length,0,errors.join('\n'));
    console.log('PASS 두 지역의 지도 분기, 잠긴 경로, 상점과 보물, 상태 계승, 보스, JSON과 재도전');

    await chooseRegion('forest','안개숲');
    await move('s1b');
    await click('explore-debug');await editExplore('event','altar');await click('resume');
    await siteAction('offering').click();
    assert.match(await body('[data-reward=relic]'),/유물 획득![\s\S]*전사의 인장[\s\S]*방어력 3/);
    assert.match(await body('.site-cost'),/체력 −10 \(50 → 40\)/);
    assert.match(await body('.explore-hp'),/40 \/ 50/);
    assert.equal(await body('#relic-count'),'1');
    await click('site-continue');
    await p.locator('#relics [data-id=seal]').hover();
    assert.match(await body('#tooltip'),/전사의 인장[\s\S]*방어력 3/);
    await move('s2b');
    await waitSite('치유의 샘');
    await siteAction('drink').click();
    assert.match(await body('[data-reward=heal]'),/체력 회복![\s\S]*\+10[\s\S]*40 → 50 \/ 50/);
    assert.match(await body('.explore-hp'),/50 \/ 50/);
    await click('site-continue');
    await click('explore-debug');await editExplore('region','road');await click('debug-jump');
    await waitSite('방랑하는 대장장이');
    await siteAction('lesson').click();
    await p.locator('[data-act=deal-pick][data-id=firstAid]').click();
    await click('deal-cancel');
    assert.equal(await gold(),'30');
    assert.equal(await p.locator('#site-rewards:visible').count(),0);
    await siteAction('lesson').click();
    await p.locator('[data-act=deal-pick][data-id=firstAid]').click();
    await click('reward-slot');await click('reward-confirm');
    assert.match(await body('[data-reward=skill]'),/스킬 교체 완료![\s\S]*응급처치[\s\S]*→ 응급처치[\s\S]*회복 4/);
    assert.match(await body('.site-cost'),/골드 −30 G \(30 → 0 G\)/);
    assert.equal(await p.locator('.changed-skill').count(),1);
    assert.equal(await gold(),'0');
    await click('site-continue');
    await click('explore-build');
    assert.match(await body('#dialog'),/응급처치/);
    await click('resume');
    assert.deepEqual(errors,[]);
    console.log('PASS 골드, 유물, 포션, 스킬 교체, 체력 회복 결과와 HUD, 중복 지급 및 취소 검사');

    const skipPage=await browser.newPage({viewport:{width:1280,height:720}});
    await seedCompleted(skipPage);
    await skipPage.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const runTransition=async (action,expected)=>{
      await skipPage.evaluate(()=>{
        const layer=document.querySelector('#stage-fade');
        const game=document.querySelector('#game');
        const visible=()=>[...game.querySelectorAll('.screen:not([hidden])')].map(el=>
          el.id==='explore'?(el.querySelector('.site-board h2')?.textContent || el.dataset.view):el.id);
        const start=visible().join(',');
        const audit=window.fadeAudit={start,swaps:[],blocked:false,time:0};
        let before=start,began=null;
        const sample=()=>{
          if (!layer.hidden && began===null) {
            began=performance.now();
            audit.blocked=Number(getComputedStyle(layer).zIndex)>20 &&
              game.querySelector('#overlay').inert && [...game.querySelectorAll('.screen')].every(el=>el.inert);
          }
          const screens=visible().join(',');
          if (screens!==before) {
            before=screens;
            audit.swaps.push({screens,black:Number(getComputedStyle(layer).opacity),hidden:layer.hidden});
          }
          if (layer.hidden && began!==null) {
            audit.time=performance.now()-began;
            observer.disconnect();
          }
        };
        const observer=new MutationObserver(sample);
        observer.observe(game,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-view']});
      });
      await action();
      await skipPage.waitForFunction(()=>window.fadeAudit.time>0);
      const result=await skipPage.evaluate(()=>window.fadeAudit);
      assert.ok(result.blocked);
      assert.deepEqual(result.swaps,[{screens:expected,black:1,hidden:false}]);
      assert.ok(result.time>=500 && result.time<=850,'페이드 '+result.time+'ms');
      assert.equal(await skipPage.locator('.walk-hero,.walk-land').count(),0);
    };
    const skAct=id=>skipPage.locator('[data-act="'+id+'"]:visible').first();
    const skMove=id=>skipPage.locator('[data-act=map-move][data-id="'+id+'"]').click();
    await skipPage.evaluate(()=>{Math.random=()=>0;});
    await runTransition(()=>skAct('adventure').click(),'regions');
    await skipPage.locator('[data-act=region-pick][data-id=road]').click();
    await runTransition(()=>skAct('region-enter').evaluate(el=>{
      el.click();
      el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    }),'map');
    await runTransition(()=>skMove('s1a'),'방랑하는 대장장이');
    await runTransition(()=>skAct('site-leave').click(),'map');
    await runTransition(()=>skMove('s2a'),'여행 상점');
    await runTransition(()=>skAct('site-leave').click(),'map');
    await runTransition(()=>skMove('s3a'),'battle');
    await skipPage.locator('.skill:enabled').first().waitFor();
    await skAct('debug').click();
    await skipPage.locator('[data-edit=speed]').selectOption('0');
    await skAct('win').click();
    await skAct('reward-skip').click();
    await runTransition(()=>skAct('reward-skip').click(),'map');
    await runTransition(()=>skMove('exit'),'regions');
    async function jumpSite(route,index,expected) {
      if (await skipPage.locator('#battle:visible').count()) {
        if (!await skipPage.locator('#drawer:visible').count()) await skAct('debug').click();
        await skipPage.locator('#debug-extra summary').click();
      }
      await skAct('explore-debug').click();
      await skipPage.locator('[data-explore-edit=area]').selectOption('0');
      await skipPage.locator('[data-explore-edit=region]').selectOption(route);
      await skipPage.locator('[data-explore-edit=stage]').selectOption(index);
      await runTransition(()=>skAct('debug-jump').click(),expected);
    }
    await jumpSite('forest','s2a','모닥불 휴식');
    await jumpSite('mine','s2a','보물 상자');
    await skipPage.reload();
    await skipPage.locator('[data-act=adventure]').click();
    await skipPage.locator('[data-act=region-pick]').first().waitFor({state:'visible'});
    assert.equal(await skipPage.locator('#caption').isVisible(),false);
    console.log('PASS 경로·이벤트·상점·전투·휴식·보물에 동일한 암전, 완전 암전에서만 교체, 중복 입력 제한, 최초 안내 저장');

    await skipPage.evaluate(()=>{
      const Battle=DQ.Battle;
      DQ.Battle=class extends Battle {
        constructor(id) {super(id,()=>.99,undefined,{enemies:[DQ.enemies.slime,DQ.enemies.goblin]});}
      };
    });
    await skAct('home').click();await skAct('exit-home').click();
    await skAct('select').click();
    await skipPage.locator('.foe[data-id=slime]').click();
    const command=id=>skipPage.locator('.skill[data-id='+id+']');
    const targets=skipPage.locator('.target-select:visible');
    await command('slash').click();
    assert.equal(await targets.count(),2);
    assert.match(await skipPage.locator('#preview').innerText(),/대상을 선택하세요/);
    assert.match(await targets.first().innerText(),/예상 피해 5/);
    await skipPage.keyboard.press('Escape');
    assert.equal(await targets.count(),0);
    assert.equal(await skipPage.locator('#turn strong').innerText(),'1턴');
    assert.match(await skipPage.locator('#rolls').innerText(),/2회/);
    await command('slash').click();await command('slash').click();
    assert.equal(await targets.count(),0);
    await command('slash').click();await command('bash').click();
    assert.match(await skipPage.locator('#preview').innerText(),/강타/);
    await targets.nth(1).click();
    assert.equal(await targets.count(),0);
    await skipPage.waitForFunction(()=>document.querySelector('#turn strong').textContent==='2턴');
    assert.equal(await skipPage.locator('#enemy .hp-text').innerText(),'30 / 30');
    assert.equal(await skipPage.locator('#enemy-2 .hp-text').innerText(),'40 / 50');
    console.log('PASS 테스트 개체 두 마리의 대상 선택, ESC·재클릭 취소, 스킬 교체와 확정');

    const learner=await browser.newPage({viewport:{width:1280,height:720}});
    await learner.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    assert.equal(await learner.locator('#home').isVisible(),true);
    const beginTraining=async()=>{
      await learner.locator('#home [data-act=adventure]').click();
      await learner.locator('#lesson-shade.explanation').waitFor();
      await learner.mouse.click(14,170);
    };
    await beginTraining();
    const lSkill=learner.locator('.skill[data-id=bash]');
    await lSkill.click();
    await learner.locator('[data-act=lesson-inspect]').waitFor();
    await learner.keyboard.press('Escape');
    assert.equal(await learner.locator('[data-act=home]:visible').count(),0);
    assert.equal(await learner.locator('[data-act=lesson-exit]:visible').count(),0);
    await learner.evaluate(()=>document.querySelector('#home [data-act=adventure]').click());
    assert.equal(await learner.locator('#explore').isVisible(),false);
    await learner.reload();
    await beginTraining();
    await lSkill.waitFor();
    assert.equal(await learner.locator('#turn strong').innerText(),'1턴');
    assert.equal(await learner.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'battle');
    await learner.evaluate(()=>DQ.saveSettings({tutorialCompleted:true,promptSeen:true,openingCleared:true,combatHints:['dice'],combatSpeed:0,travelSpeed:0}));
    await learner.reload();
    await beginTraining();
    await lSkill.waitFor();
    assert.equal(await learner.locator('#home').isVisible(),false);
    assert.equal(await learner.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'battle');
    console.log('PASS 첫 접속의 필수 전투, 미완료 재접속, 일반 모험 우회 차단과 구버전 이력 구분');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
