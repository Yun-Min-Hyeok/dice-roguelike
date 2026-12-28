(function (Q) {
  const {icon,sprite}=Q;
  const {button,caption}=Q.panels;
  const {choice,skillCard,itemCard}=Q.expeditionUI;
  const art=region=>'assets/route-'+region.art+'.png';
  const kinds={normal:['sword','승리하면 스킬 교체와 포션 보상'],elite:['monster','승리하면 유물 보상'],
    shop:['coin','골드로 유물, 포션, 스킬 구매'],rest:['fire','최대 체력의 30% 회복'],
    event:['question','지역에 맞는 무작위 사건'],treasure:['chest','상자를 열고 보상 선택'],
    entry:['door','지역 탐험 시작'],exit:['door','지역 공략 완료']};
  const stockItem=(kind,id)=>kind==='relic'?Q.relics[id]:kind==='potion'?Q.potions[id]:Q.skillCatalog[id];
  const mapIcon=kind=>kind==='normal'?icon('sword'):'<img class="icon" alt="" src="assets/ui-v2/adventure/'+kind+'.png">';
  function mapGraph(region,run) {
    const nodes=Object.values(region.nodes);
    const current=run?.nodeId;
    const next=new Set(run?.nextNodes.map(node=>node.nodeId));
    const reachable=run?.reachableNodes;
    const completed=new Set(run?.regionVisit.stages.filter(stage=>stage.complete).map(stage=>stage.nodeId));
    if (current && current!==region.start) completed.add(region.start);
    const traversed=new Map(run?.regionVisit.stages.filter(stage=>stage.complete).map(stage=>[stage.nodeId,stage.fromNodeId]));
    const edges=nodes.flatMap(node=>node.next.map(id=>{
      const target=region.nodes[id];
      const state=node.nodeId===current?'next':traversed.get(id)===node.nodeId?'done':
        reachable && !reachable.has(node.nodeId)?'passed':'future';
      return '<line class="'+state+'" x1="'+node.x+'" y1="'+node.y+'" x2="'+target.x+'" y2="'+target.y+'"/>';
    })).join('');
    const buttons=nodes.map(node=>{
      const {nodeId,nodeType,x,y}=node;
      const [symbol,description]=kinds[nodeType];
      const label=Q.stageName(node);
      const state=nodeId===current?'current':next.has(nodeId)?'next':completed.has(nodeId)?'done':
        reachable && !reachable.has(nodeId)?'passed':'future';
      const status={current:'현재 위치',next:'이동 가능',done:'방문 완료',passed:'지나친 경로',future:'이후 단계'}[state];
      const enemies=region.monsters[nodeType]?.map(id=>Q.enemies[id].name).join(', ');
      const tip=description+(enemies?' · '+enemies:'');
      const badge=state==='current'?'<span class="map-warrior" aria-hidden="true">'+sprite(Q.warrior.sprite)+'</span>':
        state==='done'?'<span class="map-check" aria-hidden="true">'+mapIcon('done')+'</span>':'';
      const contents=mapIcon(nodeType)+'<span>'+label+'</span>'+badge+'<small class="map-tip">'+status+' · '+tip+'</small>';
      const attrs=' class="map-node '+state+' type-'+nodeType+'" style="--x:'+x+'%;--y:'+y+'%"';
      return run?'<button'+attrs+' data-act="map-move" data-id="'+nodeId+'" aria-disabled="'+(!next.has(nodeId))+
        '" aria-label="'+label+' · '+status+' · '+tip+'"'+(state==='current'?' aria-current="location"':'')+'>'+contents+'</button>':
        '<div'+attrs+'>'+mapIcon(nodeType)+'<span>'+label+'</span></div>';
    }).join('');
    return '<div class="map-graph"'+(run?'':' aria-label="지역 지도 미리보기"')+'><svg class="map-links" aria-hidden="true" '+
      'viewBox="0 0 100 100" preserveAspectRatio="none">'+edges+'</svg>'+buttons+'</div>';
  }
  function regionList(run,selected,tutorialStep=null) {
    const guided=tutorialStep!==null;
    const region=run.offers.find(item=>item.id===selected) || run.offers[0];
    const cards=run.offers.map(item=>'<button class="region-card" data-act="region-pick" data-id="'+item.id+
      '" aria-pressed="'+(selected===item.id)+'"'+(guided && tutorialStep<2?' disabled':'')+'><img src="'+art(item)+'" alt=""><span><strong>'+item.name+
      '</strong><small>'+item.text+'</small></span></button>').join('');
    const nodes=Object.values(region.nodes);
    const composition=Object.keys(kinds).slice(0,6).map(kind=>'<span>'+mapIcon(kind)+' '+Q.stageName({kind})+' '+
      nodes.filter(node=>node.nodeType===kind).length+'</span>').join('');
    const monsters=type=>nodes.some(node=>node.nodeType===type)?region.monsters[type].map(id=>Q.enemies[id].name).join(' · '):'없음';
    return header('지역 선택',run,guided)+'<div class="region-picker"><div class="region-options">'+cards+'</div>'+
      '<section class="region-detail region-'+region.id+'"><header><div><h3>'+region.name+' 지도 미리보기</h3><p>위험도 '+region.risk+
      ' · 일반 '+monsters('normal')+' · 정예 '+monsters('elite')+'</p></div>'+
      (selected && (!guided || tutorialStep===3)?button('region-enter','지역 입장',true):'<button class="pixel primary" data-act="region-enter" disabled>지역 입장</button>')+'</header>'+
      '<div class="map-composition">'+composition+'</div>'+mapGraph(region)+'</section></div>';
  }
  function mapScene(run) {
    const region=run.region;
    return '<div class="map-back" style="background-image:url('+art(region)+')"></div>'+header(region.name+' 지도',run)+
      '<section class="region-map region-'+region.id+'"><p>현재 위치에서 밝게 연결된 스테이지를 선택하세요.</p>'+mapGraph(region,run)+'</section>';
  }
  function header(title,run,guided=false) {
    return '<header class="explore-header"><div class="explore-heading"><h2>'+title+'</h2><span class="explore-hp" aria-label="현재 체력">'+
      icon('heart')+' '+run.hp+' / '+Q.warrior.hp+'</span></div>'+
      '<div class="explore-tools"><span class="region-progress">지역 '+(run.area+1)+' / '+run.regionCount+'</span>'+
      (guided?'':button('explore-build','유물·스킬')+button('home','메인 화면')+
      (Q.debug?button('explore-debug','테스트'):''))+'</div></header>';
  }
  function siteArt(run) {
    const site=run.site, region=run.region.id;
    const eventArt={altar:region==='mine'?'altarMine':'altarForest',cache:region==='mine'?'cacheMine':'cacheRoad',fountain:'fountain',herbalist:'herbalist',smith:'smith'};
    const image=site.kind==='event'?eventArt[site.id]:site.kind==='treasure'&&site.opened?'open':null;
    if(image) return 'assets/ui-v2/adventure/'+image+'.webp';
    return ({shop:'assets/shop.png',rest:'assets/campfire.png',treasure:'assets/treasure.png'})[run.site.kind] || art(run.region);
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
    return '<div class="site-back'+(path.endsWith('.webp')?' event-art':'')+'" style="background-image:'+(path.endsWith('.webp')?'linear-gradient(90deg,transparent 38%,#0a1224 84%),':'')+'url('+path+')"></div>'+
      (site.kind==='rest'?'<div class="camp-hero">'+sprite(Q.warrior.sprite)+'</div>':'')+
      header(run.region.name,run)+'<section class="site-board panel"><h2>'+site.name+'</h2>'+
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
      '<div class="actions">'+button('guide','족보 안내')+button('tutorial-test','튜토리얼 테스트')+button('resume','닫기',true)+'</div>';
  }
  function debugView(run,selection) {
    const region=run.regionPool.find(item=>item.id===selection.region) || run.regionPool[0];
    const boss=selection.area===run.regionCount;
    const select=(key,rows,current)=>'<select data-explore-edit="'+key+'">'+rows.map(([id,name])=>'<option value="'+id+'" '+
      (String(id)===String(current)?'selected':'')+'>'+name+'</option>').join('')+'</select>';
    const nodes=Object.values(region.nodes).filter(node=>!['entry','exit'].includes(node.nodeType));
    const errors=Q.validateRegion(region);
    const site=run.site;
    return caption('탐험 테스트')+'<div class="settings-list">'+
      '<label>골드<input data-explore-edit="gold" type="number" min="0" max="999999" value="'+run.gold+'"></label>'+
      '<label>지역 진행 횟수'+select('area',Array.from({length:run.regionCount+1},(_,i)=>[i,i===run.regionCount?'최종 보스':i+'회 완료']),selection.area)+'</label>'+
      (boss?'':'<label>지역'+select('region',run.regionPool.map(item=>[item.id,item.name]),region.id)+'</label>'+
        '<label>스테이지'+select('stage',nodes.map(node=>[node.nodeId,node.stageIndex+'단계 · '+Q.stageName(node)+' ('+node.nodeId+')']),selection.stage)+'</label>'+
        '<p>지도 검증 · '+(errors.join(', ') || '모든 노드가 입구와 출구에 연결됨')+'</p>')+
      '<label>화면 전환'+select('speed',[[1,'1배속'],[2,'2배속'],[4,'4배속'],[0,'생략']],selection.speed)+'</label>'+
      (site?.kind==='event'?'<label>이벤트 직접 지정'+select('event',Object.entries(Q.adventure.events).map(([id,e])=>[id,e.name]),site.id)+'</label>':'')+
      (site?.kind==='shop'?Object.entries(Q.adventure.shop).flatMap(([kind,config])=>{
        const current=site.choices.filter(c=>c.item===kind);
        const ids=Q.candidates(run.build,kind);
        return Array.from({length:config.count},(_,slot)=>'<label>'+({relic:'유물',potion:'포션',skill:'스킬'})[kind]+' '+(slot+1)+
          select('stock-'+kind+'-'+slot,[['','선택'],...ids.map(id=>[id,stockItem(kind,id).name])],current[slot]?.options[0])+'</label>');
      }).join(''):'')+'</div>'+
      '<div class="actions">'+button('resume','닫기')+button('tutorial-test','튜토리얼 초기화')+(boss?'':button('debug-regions','지역 선택')+button('debug-map','지역 지도')+
        button('debug-complete','지역 완료')+button('debug-path-reset','방문 상태 초기화'))+
      button('debug-jump','지정 스테이지 입장',true)+'</div>';
  }
  Object.assign(Q,{adventureUI:{regionList,mapScene,art,siteArt,siteScene,deal,settings,debugView}});
})(DQ);
