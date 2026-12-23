(function (Q) {
  const {icon,sprite}=Q;
  const {button,caption,percent}=Q.panels;
  const {choice,skillCard,itemCard}=Q.expeditionUI;
  const art=route=>'assets/route-'+(route?.art ?? 3)+'.png';
  const stockItem=(kind,id)=>kind==='relic'?Q.relics[id]:kind==='potion'?Q.potions[id]:Q.skillCatalog[id];
  function summary(run) {
    const items=(ids,catalog,fallback)=>ids.length ? ids.map(id=>{
      const item=catalog[id];
      return '<span title="'+item.name+'" aria-label="'+item.name+'">'+icon(item.icon)+'</span>';
    }).join('') : '<small>'+fallback+'</small>';
    const hp=run.phase==='battle'?run.battle.hero.hp:run.hp;
    const build=run.phase==='battle'?run.battle.build:run.build;
    return '<div class="explore-summary"><span class="explore-hp">'+icon('heart')+' '+hp+' / '+Q.warrior.hp+
      '</span><strong class="gold">'+run.gold+' G</strong><div>유물 '+items(build.relics,Q.relics,'없음')+
      '</div><div>포션 '+items(build.potions,Q.potions,'없음')+'</div></div>';
  }
  function routeList(run,selected) {
    const cards=run.areas[run.area].map(route=>{
      const stages=route.stages.map(s=>'<li><strong>'+Q.stageName(s)+'</strong>'+
        (s.enemy?'<small>'+Q.enemies[s.enemy].name+'</small>':'')+'</li>').join('');
      return '<button class="route-card" data-act="route-pick" data-id="'+route.id+'" aria-pressed="'+(selected===route.id)+'">'+
        '<img src="'+art(route)+'" alt=""><div class="route-text"><h3>'+route.name+'</h3><p>'+route.text+'</p><ol>'+stages+'</ol></div></button>';
    }).join('');
    return header(run.training?'탐험 훈련':'탐험 구간 '+(run.area+1)+' / '+run.areas.length,run)+
      '<div class="route-grid">'+cards+'</div><div class="explore-actions">'+
      (selected?button('route-enter','경로 입장',true):'<button class="pixel primary" disabled>경로 입장</button>')+'</div>';
  }
  function header(title,run) {
    return '<header class="explore-header"><div><h2>'+title+'</h2>'+summary(run)+'</div>'+
      '<div class="explore-tools">'+button(run.training?'tutorial':'home',run.training?'훈련장':'메인 화면')+
      (Q.debug?button('explore-debug','테스트'):'')+'</div></header>';
  }
  function siteArt(run) {
    return ({shop:'assets/shop.png',rest:'assets/campfire.png',treasure:'assets/treasure.png'})[run.site.kind] || art(run.route);
  }
  function siteScene(run) {
    const site=run.site;
    const path=siteArt(run);
    if (site.kind==='rest' && run.phase==='advance') {
      const event=run.events.at(-1);
      return '<div class="site-back" style="background-image:url('+path+')"></div><div class="camp-hero resting">'+
        sprite(Q.warrior.sprite)+'</div><div class="travel-sign"><h2>휴식 완료</h2><p>체력 +'+event.healed+'</p></div>';
    }
    const shop=site.kind==='shop';
    const options=site.choices.map(option=>{
      const item=shop?stockItem(option.item,option.options[0]):null;
      const label=shop ? (option.item==='skill'?skillCard(option.options[0]):itemCard(item)) :
        '<strong>'+option.label+'</strong>';
      const affordable=Q.available(run,option);
      const reason=option.sold?'품절':run.gold<(option.price||0)?'골드 부족':run.hp<=(option.hpCost||0)?'체력 부족':!affordable?'선택 가능 보상 없음':'';
      const note=shop?'<span class="offer-price">'+(option.sold?'품절':option.price+' G'+(reason?' · '+reason:''))+'</span>':
        (reason?'<small class="offer-price">'+reason+'</small>':'');
      return '<button class="reward-option site-option" data-act="site-choice" data-id="'+option.id+'" '+(!affordable?'disabled':'')+'>'+label+note+'</button>';
    }).join('');
    const leave=['shop','event'].includes(site.kind)?button('site-leave',shop?'상점 떠나기':'그냥 떠나기'):'';
    const unopened=site.kind==='treasure'&&!site.opened;
    const instruction=run.training ? ({shop:'골드로 유물, 스킬이나 포션을 살 수 있습니다. 구매하거나 떠나세요.',
      rest:'휴식은 최대 체력의 30%를 회복합니다.',event:'선택지의 비용과 결과를 읽고 하나를 고르세요.'})[site.kind] : '';
    return '<div class="site-back" style="background-image:url('+path+')"></div>'+
      (site.kind==='rest'?'<div class="camp-hero">'+sprite(Q.warrior.sprite)+'</div>':'')+
      header(run.route?.name || '탐험',run)+'<section class="site-board panel"><h2>'+site.name+'</h2>'+
      (instruction?'<p class="site-help">'+instruction+'</p>':'')+
      (unopened?button('open-treasure','상자 열기',true):'<div class="site-options '+(shop?'shop-options':'')+'">'+options+'</div>')+
      (leave?'<footer>'+leave+'</footer>':'')+'</section>';
  }
  function deal(run,selection) {
    const option=run.site.choices.find(c=>c.id===selection.key);
    const item=selection.id && stockItem(option.item,selection.id);
    const cost=option.price?option.price+' G':run.site.kind==='treasure'?'보물 보상':'이벤트 보상';
    if (!item) {
      return caption('교체할 새 스킬 선택')+'<p>'+cost+'</p><div class="reward-grid">'+option.options.map(id=>
        choice('deal-pick',skillCard(id),id)).join('')+'</div>'+button('deal-cancel','취소');
    }
    if (option.item==='skill') {
      return Q.expeditionUI.compare(run.build,selection.id,selection.slot,true).replace(
        '</h2>','</h2><p>'+cost+'</p>').replace('data-act="reward-cancel"','data-act="deal-cancel"');
    }
    const cards=run.build.potions.map((id,index)=>choice('deal-replace',itemCard(Q.potions[id]),selection.id,index)).join('');
    return caption('포션 교체')+'<p>'+item.name+' · '+cost+'<br>교체할 포션을 고르세요.</p>'+
      '<div class="reward-grid">'+cards+'</div>'+button('deal-cancel','취소');
  }
  function settings(pref) {
    const speeds=(key,value)=>'<select data-pref="'+key+'">'+[1,2,4,0].map(v=>
      '<option value="'+v+'" '+(v===value?'selected':'')+'>'+(v?v+'배속':'생략')+'</option>').join('')+'</select>';
    return caption('설정')+'<div class="settings-list"><label>전투 연출 '+speeds('combatSpeed',pref.combatSpeed)+
      '</label><label>화면 전환 '+speeds('travelSpeed',pref.travelSpeed)+'</label></div>'+
      '<div class="actions">'+button('guide','족보 안내')+button('resume','닫기',true)+'</div>';
  }
  function debugView(run,selection) {
    const areas=run.areas;
    const routes=areas[selection.area] || [];
    const route=routes.find(r=>r.id===selection.route) || routes[0];
    const select=(key,rows,current)=>'<select data-explore-edit="'+key+'">'+rows.map(([id,name])=>'<option value="'+id+'" '+
      (String(id)===String(current)?'selected':'')+'>'+name+'</option>').join('')+'</select>';
    const stages=route?.stages || [Q.adventure.boss];
    const site=run.site;
    return caption('탐험 테스트')+'<div class="settings-list">'+
      '<label>골드<input data-explore-edit="gold" type="number" min="0" max="999999" value="'+run.gold+'"></label>'+
      '<label>탐험 구간'+select('area',[...areas.map((_,i)=>[i,(i+1)+'구간']),...(run.training?[]:[[areas.length,'보스']])],selection.area)+'</label>'+
      (route?'<label>경로'+select('route',routes.map(r=>[r.id,r.name]),route.id)+'</label>':'')+
      '<label>스테이지'+select('stage',stages.map((s,i)=>[i,(i+1)+'. '+Q.stageName(s)]),selection.stage)+'</label>'+
      '<label>화면 전환'+select('speed',[[1,'1배속'],[2,'2배속'],[4,'4배속'],[0,'생략']],selection.speed)+'</label>'+
      (site?.kind==='event'?'<label>이벤트 직접 지정'+select('event',Object.entries(Q.adventure.events).map(([id,e])=>[id,e.name]),site.id)+'</label>':'')+
      (site?.kind==='shop'?Object.entries(Q.adventure.shop).flatMap(([kind,config])=>{
        const current=site.choices.filter(c=>c.item===kind);
        const ids=Q.candidates(run.build,kind);
        return Array.from({length:config.count},(_,slot)=>'<label>'+({relic:'유물',potion:'포션',skill:'스킬'})[kind]+' '+(slot+1)+
          select('stock-'+kind+'-'+slot,[['','선택'],...ids.map(id=>[id,stockItem(kind,id).name])],current[slot]?.options[0])+'</label>');
      }).join(''):'')+'</div>'+
      '<div class="actions">'+button('resume','닫기')+button('debug-route','경로 선택 열기')+
      button('debug-jump','지정 스테이지 입장',true)+'</div>';
  }
  Object.assign(Q,{adventureUI:{routeList,summary,art,siteArt,siteScene,deal,settings,debugView}});
})(DQ);
