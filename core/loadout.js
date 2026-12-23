(function (Q) {
  function loadout(base = {}) {
    return {skills:[...(base.skills ?? Q.skills.map(skill=>skill.id))],
      relics:[...(base.relics ?? [])], potions:[...(base.potions ?? [])]};
  }
  function skillSlots(build, id) {
    const skill=Q.skillCatalog[id];
    if (!skill?.hand || build.skills.includes(id)) return [];
    return build.skills.flatMap((old,index)=>Q.skillCatalog[old].hand === skill.hand ? [index] : []);
  }
  function replaceSkill(build, id, slot) {
    if (!skillSlots(build,id).includes(slot)) return null;
    const previous=build.skills[slot];
    build.skills[slot]=id;
    return {previous, skillId:id, slot};
  }
  function addRelic(build, id) {
    if (!Object.hasOwn(Q.relics,id) || build.relics.includes(id)) return false;
    build.relics.push(id);
    return true;
  }
  function addPotion(build, id, slot) {
    if (!Object.hasOwn(Q.potions,id)) return false;
    if (build.potions.length < Q.expedition.potionLimit) {
      build.potions.push(id);
      return true;
    }
    if (!Number.isInteger(slot) || !build.potions[slot]) return false;
    build.potions[slot]=id;
    return true;
  }
  Object.assign(Q, {loadout, skillSlots, replaceSkill, addRelic, addPotion});
})(DQ);
