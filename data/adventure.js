(function (Q) {
  const fight = enemy => ({kind:'battle',enemy,reward:enemy==='skeleton'?'relic':'skill'});
  const site = kind => ({kind});
  Q.adventure = {
    areas:[
      [
        {id:'forest',name:'안개숲',art:0,text:'안정적인 성장과 체력 관리',stages:[fight('slime'),site('rest'),fight('goblin')]},
        {id:'mine',name:'폐광',art:1,text:'높은 위험과 성장 보상',stages:[fight('skeleton'),site('treasure'),fight('slime')]},
        {id:'road',name:'옛 교역로',art:2,text:'골드를 활용한 빌드 구성',stages:[site('event'),site('shop'),fight('goblin')]}
      ],[
        {id:'rampart',name:'성벽',art:3,text:'보스 전투 준비',stages:[fight('goblin'),site('shop'),site('rest')]},
        {id:'ruins',name:'지하 유적',art:4,text:'추가 성장 기회',stages:[fight('skeleton'),site('event'),site('treasure')]},
        {id:'village',name:'버려진 마을',art:5,text:'안정적인 생존과 탐험',stages:[site('event'),fight('slime'),site('rest')]}
      ]
    ],
    boss:{kind:'battle',enemy:'minotaur'},
    gold:{start:30,skill:25,relic:45},
    shop:{relic:{count:1,price:60},potion:{count:2,price:25},skill:{count:2,price:45}},
    restRate:0.30,
    treasure:[
      {id:'gold', label:'골드 30 얻기', gold:30},
      {id:'potion', label:'무작위 포션 1개 받기', item:'potion'}
    ],
    events:{
      altar:{name:'잊혀진 제단',choices:[
        {id:'offering',label:'체력 10을 바치고 새 유물 1개 받기',hpCost:10,item:'relic'},
        {id:'prayer',label:'30 G를 바치고 체력 15 회복',price:30,heal:15}
      ]},
      cache:{name:'버려진 보물 상자',choices:[{id:'open',label:'상자를 열어 20 G 얻기',gold:20}]},
      smith:{name:'방랑하는 대장장이',choices:[{id:'lesson',label:'30 G를 내고 스킬 3종 중 1종 교체',price:30,item:'skill'}]},
      herbalist:{name:'수상한 약초상',choices:[
        {id:'tonic',label:'15 G에 무작위 포션 1개 받기',price:15,item:'potion'},
        {id:'salve',label:'20 G를 내고 체력 10 회복',price:20,heal:10}
      ]},
      fountain:{name:'치유의 샘',choices:[
        {id:'drink',label:'샘물을 마셔 체력 10 회복',heal:10},
        {id:'search',label:'샘 주변에서 15 G 찾기',gold:15}
      ]}
    }
  };
  Q.stageName = stage => stage.kind==='battle' ?
    (stage.enemy==='minotaur'?'보스 전투':stage.reward==='relic'?'정예 전투':'일반 전투') :
    ({shop:'상점',rest:'휴식',event:'랜덤 이벤트',treasure:'보물'})[stage.kind];
  Q.motion = {stageFade:600, rest:560, monsterCombo:{hit:245,retreat:315}};
})(DQ);
