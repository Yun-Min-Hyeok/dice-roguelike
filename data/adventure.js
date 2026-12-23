(function (Q) {
  const connections={entry:['s1a','s1b','s1c'],s1a:['s2a','s2b'],s1b:['s2a','s2b','s2c'],
    s1c:['s2b','s2c'],s2a:['s3a'],s2b:['s3a'],s2c:['s3a'],s3a:['exit'],exit:[]};
  const layers=[['entry'],['s1a','s1b','s1c'],['s2a','s2b','s2c'],['s3a'],['exit']];
  function region(id,name,art,text,risk,monsters,events,stages) {
    const types=[['entry'],...stages,['exit']];
    const candidatesByType={...monsters,event:events,entry:[],exit:[]};
    const nodes=Object.fromEntries(layers.flatMap((layer,stageIndex)=>layer.map((nodeId,lane)=>{
      const nodeType=types[stageIndex][lane];
      return [nodeId,{nodeId,regionId:id,nodeType,stageIndex,next:[...connections[nodeId]],
        x:8+21*stageIndex,y:layer.length===1?50:18+32*lane,
        candidates:candidatesByType[nodeType] || [nodeType]}];
    })));
    return {id,name,art,text,risk,monsters,events,start:'entry',end:'exit',nodes};
  }
  Q.adventure = {
    regionCount:2,
    offerCount:3,
    regions:[
      region('forest','안개숲',0,'일반 전투와 휴식을 통한 체력 관리','안정적',
        {normal:['slime','goblin'],elite:['skeleton']},['fountain','altar'],
        [['normal','event','normal'],['rest','event','normal'],['normal']]),
      region('mine','폐광',1,'정예 전투와 보물을 통한 성장','높은 위험',
        {normal:['goblin'],elite:['skeleton']},['cache','altar'],
        [['elite','normal','event'],['treasure','elite','treasure'],['elite']]),
      region('road','옛 교역로',2,'골드를 활용한 유물·포션·스킬 구성','변동형',
        {normal:['goblin','slime'],elite:['skeleton']},['smith','herbalist','cache'],
        [['event','normal','shop'],['shop','event','rest'],['normal']])
    ],
    boss:{nodeId:'boss',nodeType:'boss',kind:'battle',enemy:'minotaur'},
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
  const stageNames={entry:'입구',normal:'일반 전투',elite:'정예 전투',shop:'상점',rest:'휴식',
    event:'랜덤 이벤트',treasure:'보물',exit:'출구',boss:'보스 전투'};
  Q.stageName = stage => stageNames[stage.nodeType || stage.kind];
  Q.motion = {stageFade:600, rest:560, monsterCombo:{hit:245,retreat:315}};
})(DQ);
