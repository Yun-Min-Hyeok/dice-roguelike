(function (Q) {
  const unit = data => ({ ...data, max:data.hp, block:0 });
  class Battle {
    constructor(id, random = Math.random, now = () => performance.now(), initial = {}) {
      this.id = id;
      this.now = now;
      this.started = this.created = now();
      this.pausedAt = this.ended = null;
      this.hero = unit(Q.warrior);
      this.hero.hp = initial.hp ?? this.hero.max;
      this.random = random;
      this.enemies = (initial.enemies || [initial.enemy || Q.enemies[id]]).map((data,i)=>({
        ...unit(data), unitId:i===0?'enemy':'enemy-'+(i+1), actionIndex:0, effects:{weak:0,cancel:false}
      }));
      this.training = !!initial.training;
      this.expedition = initial.expedition;
      this.effects = Q.status();
      this.build = Q.loadout(initial);
      this.firstRelicsApplied = new Set();
      this.dice = new Q.Dice(random);
      this.stats = {turns:0, extraTurns:0, dealt:0, taken:0, rerolls:0, healing:0};
      this.log = [];
      this.phase = 'start';
      this.startTurn(false);
    }
    get elapsed() { return (this.ended ?? this.pausedAt ?? this.now()) - this.started; }
    get pausedDuration() {return this.started-this.created+(this.pausedAt===null ? 0 : this.now()-this.pausedAt);}
    get ready() { return this.phase === 'ready' && this.pausedAt === null; }
    get enemy() { return this.enemies[0]; }
    get index() { return this.enemy.actionIndex; }
    set index(value) { this.enemy.actionIndex=value; }
    get intent() { return this.intentOf(this.enemy); }
    intentOf(enemy) { return Q.intentFor(enemy,enemy.actionIndex); }
    get livingEnemies() { return this.enemies.filter(enemy=>enemy.hp>0); }
    entity(id) { return id==='hero' ? this.hero : this.enemies.find(enemy=>enemy.unitId===id); }
    targetPlan(skill) {
      const single=['single','debuff'].includes(skill.target);
      const ids=skill.target==='self' ? (this.hero.hp>0?['hero']:[]) : this.livingEnemies.map(enemy=>enemy.unitId);
      return {ids, manual:single && ids.length>1};
    }
    estimateDamage(skill,id) {
      const target={...this.entity(id)};
      if (skill.breakBlock) target.block=0;
      let lost=0;
      for (let i=0; i<(skill.hits || 1) && target.hp>0; i++)
        lost+=Q.damage(target,skill.damage || 0,!!skill.pierce).lost;
      return lost;
    }
    get hands() { return Q.combinations(this.dice.values); }
    get skills() {
      const hands = this.hands;
      return this.build.skills.map(id=>{
        const skill=Q.boostPreview(Q.preview(Q.skillCatalog[id],hands,this.extra,this.dice.values),this);
        return {...skill,enabled:skill.enabled && this.targetPlan(skill).ids.length>0};
      });
    }
    get canRoll() { return this.ready && this.left > 0 && this.dice.locked.includes(false); }
    canUsePotion(slot) { return this.ready && !this.potionUsed && Number.isInteger(slot) && !!this.build.potions[slot]; }
    usePotion(slot, change) { return Q.usePotion(this,slot,change); }
    heal(amount) {
      const healed=Q.recover(this.hero,amount);
      this.stats.healing+=healed;
      return healed;
    }
    pause(value) {
      if (this.result || (this.pausedAt !== null) === value) return;
      const time = this.now();
      if (!value) this.started += time - this.pausedAt;
      this.pausedAt = value ? time : null;
    }
    record(type, details = {}) {
      this.log.push({ ms:Math.round(this.elapsed), turn:this.stats.turns, extra:this.extra,
        type, heroHp:this.hero.hp, heroBlock:this.hero.block, enemyHp:this.enemy.hp,
        enemyBlock:this.enemy.block, ...details });
    }
    recordDice(type, details = {}) {
      this.record(type, { dice:[...this.dice.values], locked:[...this.dice.locked],
        remaining:this.left, rerolls:this.stats.rerolls, hands:Object.keys(this.hands).map(k => Q.hands[k]), ...details });
    }
    startTurn(extra) {
      this.extra = extra;
      this.effects.power=0;
      this.left = Q.rules.rerolls + this.effects.bonus;
      this.effects.bonus = 0;
      if (extra) this.stats.extraTurns++;
      else {
        this.stats.turns++;
        this.potionUsed=false;
        if (!this.effects.keepBlock) this.hero.block=0;
        this.hero.block+=this.effects.nextBlock;
        this.left+=this.effects.nextRolls;
        this.effects.keepBlock=false;
        this.effects.nextBlock=0;
        this.effects.nextRolls=0;
        if (this.stats.turns===1) Q.firstTurnRelics(this);
      }
      this.record('턴 시작', {intent:Q.describe(this.intent), remaining:this.left,
        intents:this.livingEnemies.map(enemy=>({id:enemy.unitId,action:Q.describeIntent(this.intentOf(enemy),enemy.effects)}))});
      this.dice.roll(true);
      this.recordDice('첫 굴림');
      this.phase = 'rolling';
    }
    settle() {
      if (this.phase === 'rolling') this.phase = 'ready';
    }
    toggle(i) { if (this.ready) this.dice.toggle(i); }
    reroll() {
      if (!this.canRoll) return false;
      const before = Object.keys(this.hands).map(k => Q.hands[k]);
      this.phase = 'rolling';
      this.left--;
      this.stats.rerolls++;
      this.dice.roll();
      const after = Object.keys(this.hands).map(k => Q.hands[k]);
      this.recordDice('다시 굴리기', { handChanges:{ before, after,
        gained:after.filter(hand => !before.includes(hand)), lost:before.filter(hand => !after.includes(hand)) } });
      return true;
    }
    checkResult() {
      if (this.result) return true;
      if (this.hero.hp > 0 && this.livingEnemies.length) return false;
      this.result = this.hero.hp === 0 ? '패배' : '승리';
      this.ended = this.now();
      this.phase = 'end';
      if (this.result==='승리') Q.victoryRelics(this);
      this.record(this.result, { ...this.stats });
      return true;
    }
    *strike(who, target, amount, {pierce=false,counter=false,combo=null,healOnKill=0,strong=false}={}) {
      const unit=this.entity(target);
      if (!unit?.hp) return;
      if (!combo || combo.index === 0) yield { type:'windup', who, counter };
      // 훈련용 인형과 싸울 때만 마지막 체력 1을 남긴다.
      const safeAmount=this.training && target==='hero' ? Math.min(amount,unit.block+unit.hp-1) : amount;
      const hit = Q.damage(unit,safeAmount,pierce);
      this.stats[who === 'hero' ? 'dealt' : 'taken'] += hit.lost;
      this.record(counter ? '반격' : '타격', {who,target, ...hit});
      const healed=healOnKill && unit.hp===0 && this.livingEnemies.length===0 ? this.heal(healOnKill) : 0;
      if (healed) this.record('효과',{block:0,healed});
      this.checkResult();
      yield { type:'impact', who, target, counter, healed, strong, ...hit,
        comboHit:combo ? combo.index + 1 : null };
    }
    // 명령을 받을 때 즉시 잠근다. 각 이벤트를 소비하는 속도는 호출자가 정한다.
    use(id,targetId) {
      if (!this.ready) return null;
      const skill = this.skills.find(s => s.id === id);
      if (!skill?.enabled) return null;
      const {ids,manual}=this.targetPlan(skill);
      if (manual && !ids.includes(targetId)) return null;
      if (targetId!==undefined && !ids.includes(targetId)) return null;
      const targets=skill.target==='all' ? ids : skill.target==='random' && ids.length>1 ?
        [ids[Math.floor(this.random()*ids.length)]] : [targetId ?? ids[0]];
      this.phase = 'acting';
      return this.resolve(skill,targets);
    }
    *resolve(skill,targets) {
      this.record('스킬', { skill:skill.name, skillId:skill.id, hand:skill.hand || null,
        dice:[...this.dice.values], used:skill.dice, remaining:this.left,
        factor:skill.factor, damage:skill.damage||0, hits:skill.hits||1, extraTurn:!!skill.extra, modifiers:skill.modifiers,targets });
      this.effects.power=0;
      if (skill.damage) this.effects.nextAttack=0;
      yield { type:'skill', text:skill.name };
      Q.skillRelics(this,skill);
      if (skill.relicBlock) yield {type:'buff',who:'hero',block:skill.relicBlock};
      for (const target of targets.filter(id=>id!=='hero')) {
        const enemy=this.entity(target);
        if (skill.breakBlock && enemy.block) {
          this.record('방어력 제거',{target,removed:enemy.block});
          enemy.block=0;
        }
        for (let i=0; skill.damage && enemy.hp>0 && i<(skill.hits || 1); i++) {
          const combo = skill.hits > 1 ? {index:i, hits:skill.hits} : null;
          yield* this.strike('hero',target,skill.damage,{pierce:!!skill.pierce,combo,healOnKill:skill.heal});
          if (this.result) return;
        }
      }
      const changes = Q.applySkill(this,skill,targets.filter(id=>id!=='hero').map(id=>this.entity(id)));
      this.record('효과', changes);
      if (Object.values(changes).some(Boolean))
        yield { type:'buff', who:'hero', ...changes };
      if (skill.extra) {
        this.startTurn(true);
        return;
      }
      yield* Q.act(this);
      if (!this.result) this.startTurn(false);
    }
    exportLog() {
      return { ...this.expedition, enemy:this.enemies.map(enemy=>enemy.name).join(', '), result:this.result || '진행 중',
        elapsedMs:Math.round(this.elapsed), stats:{...this.stats}, remainingHp:this.hero.hp,
        build:Q.loadout(this.build), balance:Q.summarizeBattle(this.log), events:this.log };
    }
  }
  Q.Battle = Battle;
})(DQ);
