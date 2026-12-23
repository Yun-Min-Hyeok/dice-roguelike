(function (Q) {
  // 높은 눈부터 탐색하면 같은 족보의 최댓값을 먼저 얻는다.
  function combinations(values) {
    const counts = Array(Q.rules.sides + 1).fill(0);
    values.forEach(v => counts[v]++);
    const faces = [...new Set(values)].sort((a,b) => b-a);
    const hands = {};
    const pairs = faces.filter(v => counts[v] >= 2);
    for (const [id, n] of [['pair',2], ['triple',3], ['four',4], ['yacht',5]]) {
      const face = faces.find(v => counts[v] >= n);
      if (face) hands[id] = Array(n).fill(face);
    }
    if (pairs.length >= 2) {
      hands.two = pairs.slice(0,2).reverse().flatMap(v => [v,v]);
      if (hands.triple) hands.full = [...values].sort((a,b) => a-b);
    }
    for (const [id, n] of [['small',4], ['large',5]]) {
      const start = faces.find(v => faces.includes(v+n-1) &&
        faces.indexOf(v) - faces.indexOf(v+n-1) === n-1);
      if (start) hands[id] = Array.from({length:n}, (_,i) => start+i);
    }
    return hands;
  }
  function matchingSlots(values, dice) {
    const remaining = [...dice];
    return values.flatMap((value, index) => {
      const match = remaining.indexOf(value);
      if (match === -1) return [];
      remaining.splice(match, 1);
      return [index];
    });
  }
  function preview(skill, hands, extra, values = []) {
    const dice = hands[skill.hand] || [];
    const average = dice.length ? dice.reduce((s,v) => s+v, 0) / dice.length : null;
    const enabled = (!skill.hand || !!dice.length) && !(skill.extra && extra);
    const factor = average === null ? 1 : 1 + (average-Q.rules.center)*Q.rules.slope;
    const result = { ...skill, base:skill, dice, slots:matchingSlots(values, dice), average, factor, enabled };
    for (const key of ['damage','block','heal','counter','nextBlock']) {
      if (skill[key]) result[key] = Math.round(skill[key]*factor + 1e-10);
    }
    return result;
  }
  Object.assign(Q, {combinations, preview});
})(DQ);
