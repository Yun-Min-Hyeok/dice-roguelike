(function (Q) {
  // 16 × 16 격자 아이콘
  const paths = {
    play:'M3 1h2v1h2v2h3v2h3v1h2v2h-2v1h-3v2H7v2H5v1H3z',
    pause:'M3 2h4v12H3zM9 2h4v12H9z',
    expand:'M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM13 9h2v6H9v-2h4z',
    shrink:'M5 1h2v6H1V5h4zM9 1h2v4h4v2H9zM1 9h6v6H5v-4H1zM9 9h6v2h-4v4H9z',
    back:'M1 7h2V5h2V3h2V1h2v5h6v4H9v5H7v-2H5v-2H3V9H1z',
    close:'M2 1h2v2h2v2h1v1h2V5h1V3h2V1h2v3h-1v2h-2v1h-1v2h1v1h2v2h1v3h-2v-2h-2v-2H9v-1H7v1H6v2H4v2H2v-3h1v-2h2V9h1V7H5V6H3V4H2z',
    book:'M1 2h5v1h1v1h2V3h1V2h5v11h-5v1H6v-1H1z M3 4v7h3v1h1V6H6V5H5V4zM9 6v6h1v-1h3V4h-2v1h-1v1z',
    log:'M2 1h12v14H2zM4 4v1h8V4zM4 7v1h8V7zM4 10v1h6v-1z',
    tools:'M9 1h3L9 4v2h2l3-3v4h-1v2H9l-6 6-2-2 6-6V3zM2 1h2l3 3-2 2-4-3zM9 11l2-2 4 4-2 2z',
    reset:'M6 1h5v1h2v2h1V2h2v6H9V6h3V5h-1V4H6v1H4v2H2V4h2V2h2zM0 8h7v2H4v1h1v1h5v-1h2V9h2v3h-2v2h-2v1H5v-1H3v-2H2v2H0z',
    heart:'M2 2h4v1h1v1h2V3h1V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z',
    sword:'M12 1h3v4L8 12l2 2-1 1-3-3-3 3-2-2 3-3-3-3 1-1 3 2z',
    spear:'M10 2l6-2-2 6-3 2-1-1-8 9-2-2 9-8-1-1z',
    claw:'M5 2h2L2 14H0zM9 1h2L6 15H4zM14 2h2l-5 12H9z',
    hammer:'M9 0l7 7-4 4-3-3-7 8-2-2 7-8-2-2z',
    monster:'M1 1h3v3h8V1h3v9h-2v3h-2v2H5v-2H3v-3H1zM4 6v2h3V6zM9 6v2h3V6zM6 10v2h4v-2z',
    coin:'M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2zM7 4H5v4h4v2H5v2h7V7H8V5h4V4z',
    fire:'M7 1h2v3h2v2h2v2h1v4h-2v2H4v-2H2V8h2V6h2V4h1zM8 7H7v2H6v3h4V9H8zM2 15h12v1H2z',
    question:'M4 1h8v2h2v4h-2v2H9v2H6V8h2V6h3V4H5v2H2V3h2zM6 13h3v3H6z',
    chest:'M2 2h12v2h1v10H1V4h1zM3 6v2h4v3h2V8h4V6z',
    door:'M2 1h12v14H2zM5 3v10h1V4h5V3zM8 8v2h2V8z',
    broken:'M1 2h7L5 9h3l-2 5-3-3V9H2zM10 2h5l-1 8-6 5 4-8H8z',
    shield:'M1 3h3V2h2V1h4v1h2v1h3v6h-1v2h-2v2h-2v2H6v-2H4v-2H2V9H1zM8 3v10h1v-2h2V9h2V5h-3V4H9V3z',
    counter:'M0 6l6-5v3h6v1h2v2h1v6h-3V9h-2V8H6v3z',
    wind:'M1 4h9V2H8v1H6V1h5v1h1v3h-1v1H1zM0 8h13V6h2v3h-1v1H0zM3 12h8v3H8v-1H3z',
    crown:'M0 3l5 4 3-6 3 6 5-4-2 9H2zM2 13h12v2H2z',
    die:'M2 1h12v1h1v12h-1v1H2v-1H1V2h1zM3 3v3h3V3zM10 3v3h3V3zM3 10v3h3v-3zM10 10v3h3v-3zM7 7v2h2V7z',
    locked:'M3 6V3h1V2h1V1h6v1h1v1h1v3h2v9H1V6zM5 6h6V4h-1V3H6v1H5zM7 9v4h2V9z',
    unlocked:'M3 7V3h1V2h1V1h6v1h1v1h1v2h-2V4h-1V3H6v1H5v3h10v8H1V7zM7 9v4h2V9z',
    seal:'M5 1h6v2h3v3h1v4h-1v3h-3v2H5v-2H2v-3H1V6h1V3h3zM7 4v3H4v2h3v3h2V9h3V7H9V4z',
    ring:'M6 1h4v1h2v3h-1v2h2v2h1v4h-2v2H4v-2H2V9h1V7h2V5H4V2h2zM6 8v2H5v2h6v-2h-1V8z',
    bastion:'M2 2h3v3h2V2h2v3h2V2h3v6h-2v4l2 1v2H2v-2l2-1V8H2zM7 8v5h2V8z',
    goldDie:'M2 1h12v1h1v12h-1v1H2v-1H1V2h1zM3 3v3h3V3zM10 3v3h3V3zM7 7v2h2V7zM3 10v3h3v-3zM10 10v3h3v-3z',
    necklace:'M1 1h2v3h2v2h6V4h2V1h2v5h-2v2h-2v2h1v3h-2v2H6v-2H4v-3h1V8H3V6H1zM7 10v2h2v-2z',
    charm:'M6 1h4v2h1v4h3v2h1v4h-3v1h-2v1H6v-1H4v-1H1V9h1V7h3V3h1zM7 4v3h2V4zM7 10v2h2v-2z',
    strap:'M2 2h6v2h3V2h3v4h-2v5h2v3h-4v-2H6v2H2v-4h2V6H2zM6 6v4h4V6z',
    medal:'M1 1h6v5h2V1h6v4l-4 4v4h-1v2H6v-2H5V9L1 5zM7 9v3h2V9z'
  };
  const hud=new Set(['heart','sword','shield','counter','weak','cancel','charge','heavy-attack','dual-attack','attack-defense']);
  const items=new Set([...Object.values(Q.potions),...Object.values(Q.relics)].map(item=>item.icon));
  const skillArtIds=new Set([...Q.skills,...Q.replacementSkills].map(skill=>skill.id));
  function pixelIcon(id,file) {
    return '<img class="icon '+id+'" src="assets/ui-v2/'+file+'.png" alt="" aria-hidden="true" draggable="false">';
  }
  function skillIcon(skill) {
    return skillArtIds.has(skill.id) ? pixelIcon('skill-art','skills/'+skill.id) : icon(skill.icon);
  }
  function icon(id) {
    if (['play','pause','expand','shrink','back','close','book','log','tools','reset','save','target'].includes(id)) return pixelIcon(id,'adventure/'+id);
    if (id==='locked') return pixelIcon(id,'lock');
    if (id==='coin') return pixelIcon(id,'items/gold');
    if (items.has(id)) return pixelIcon(id,'items/'+id);
    if (hud.has(id)) return pixelIcon(id,'hud/'+id);
    if (id.startsWith('potion')) {
      const marks={
        potionHealth:'M7 8h2v2h2v2H9v2H7v-2H5v-2h2z',
        potionShield:'M5 9h6v3l-3 2-3-2z',
        potionLuck:'M7 8h2v2h2v2H9v2H7v-2H5v-2h2zM7 10v2h2v-2z',
        potionChange:'M5 9h6v5H5zM6 10v1h1v-1zM9 12v1h1v-1z',
        potionPower:'M8 8h2l-1 3h2l-5 3 1-3H5z'
      };
      return '<svg aria-hidden="true" viewBox="0 0 16 16" class="icon '+id+'">'+
        '<path fill="#291e36" d="M5 0h6v1h1v3h-1v2h2v2h1v6h-1v1h-1v1H4v-1H3v-1H2V8h1V6h2V4H4V1h1z"/>'+
        '<path fill="#e4b77e" d="M5 1h6v2H5z"/><path fill="currentColor" d="M6 4h4v3h2v2h1v4h-1v2H4v-2H3V9h1V7h2z"/>'+
        '<path fill="#fff0d2" fill-rule="evenodd" d="'+marks[id]+'"/></svg>';
    }
    return '<svg aria-hidden="true" viewBox="0 0 16 16" class="icon '+id+'"><path fill="currentColor" fill-rule="evenodd" d="'+paths[id]+'"/></svg>';
  }
  function sprite(index) {
    if (index==='dummy') return '<div class="sprite dummy"></div>';
    return '<div class="sprite s'+index+'" style="background-position:'+index%3*50+'% '+Math.floor(index/3)*100+'%"></div>';
  }
  function die(n) {
    const locations = [[],[5],[3,7],[3,5,7],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
    return '<span class="face n'+n+'">'+locations[n].map(x => '<b style="grid-area:'+Math.ceil(x/3)+'/'+((x-1)%3+1)+'"></b>').join('')+'</span>';
  }
  Object.assign(Q, {icon,skillIcon,sprite,die});
})(DQ);
