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
      this.enemy = unit(initial.enemy || Q.enemies[id]);
      this.training = !!initial.training;
      this.expedition = initial.expedition;
      this.effects = Q.status();
      this.build = Q.loadout(initial);
      this.firstRelicsApplied = new Set();
      this.dice = new Q.Dice(random);
      this.stats = {turns:0, extraTurns:0, dealt:0, taken:0, rerolls:0, healing:0};
      this.index = 0;
      this.log = [];
      this.phase = 'start';
      this.startTurn(false);
    }
    get elapsed() { return (this.ended ?? this.pausedAt ?? this.now()) - this.started; }
    get pausedDuration() {return this.started-this.created+(this.pausedAt===null ? 0 : this.now()-this.pausedAt);}
    get ready() { return this.phase === 'ready' && this.pausedAt === null; }
    get intent() { return Q.intentFor(this.enemy, this.index); }
    get hands() { return Q.combinations(this.dice.values); }
    get skills() {
      const hands = this.hands;
      return this.build.skills.map(id=>Q.boostPreview(Q.preview(Q.skillCatalog[id],hands,this.extra,this.dice.values),this));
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
      this.record('턴 시작', {intent:Q.describe(this.intent), remaining:this.left});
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
      if (this.hero.hp > 0 && this.enemy.hp > 0) return false;
      this.result = this.hero.hp === 0 ? '패배' : '승리';
      this.ended = this.now();
      this.phase = 'end';
      if (this.result==='승리') Q.victoryRelics(this);
      this.record(this.result, { ...this.stats });
      return true;
    }
    *strike(who, amount, pierce = false, counter = false, combo = null, healOnKill = 0) {
      const target = who === 'hero' ? 'enemy' : 'hero';
      if (!combo || combo.index === 0) yield { type:'windup', who, counter };
      const unit=this[target];
      // 훈련용 인형과 싸울 때만 마지막 체력 1을 남긴다.
      const safeAmount=this.training && who==='enemy' ? Math.min(amount,unit.block+unit.hp-1) : amount;
      const hit = Q.damage(unit,safeAmount,pierce);
      this.stats[who === 'hero' ? 'dealt' : 'taken'] += hit.lost;
      this.record(counter ? '반격' : '타격', {who, ...hit});
      const healed=healOnKill && this[target].hp===0 ? this.heal(healOnKill) : 0;
      if (healed) this.record('효과',{block:0,healed});
      this.checkResult();
      yield { type:'impact', who, target, counter, healed, ...hit,
        comboHit:combo ? combo.index + 1 : null,
        continueCombo:!!combo && combo.index + 1 < combo.hits && !this.result };
    }
    // 명령을 받을 때 즉시 잠근다. 각 이벤트를 소비하는 속도는 호출자가 정한다.
    use(id) {
      if (!this.ready) return null;
      const skill = this.skills.find(s => s.id === id);
      if (!skill?.enabled) return null;
      this.phase = 'acting';
      return this.resolve(skill);
    }
    *resolve(skill) {
      this.record('스킬', { skill:skill.name, skillId:skill.id, hand:skill.hand || null,
        dice:[...this.dice.values], used:skill.dice, remaining:this.left,
        factor:skill.factor, damage:skill.damage||0, hits:skill.hits||1, extraTurn:!!skill.extra, modifiers:skill.modifiers });
      this.effects.power=0;
      if (skill.damage) this.effects.nextAttack=0;
      yield { type:'skill', text:skill.name };
      Q.skillRelics(this,skill);
      if (skill.relicBlock) yield {type:'buff',who:'hero',block:skill.relicBlock};
      if (skill.breakBlock && this.enemy.block) {
        this.record('방어력 제거',{removed:this.enemy.block});
        this.enemy.block=0;
      }
      if (skill.damage) {
        for (let i=0; i<(skill.hits || 1); i++) {
          const combo = skill.hits > 1 ? {index:i, hits:skill.hits} : null;
          yield* this.strike('hero', skill.damage, !!skill.pierce, false, combo, skill.heal);
          if (this.result) return;
        }
      }
      const changes = Q.applySkill(this, skill);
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
      return { ...this.expedition, enemy:this.enemy.name, result:this.result || '진행 중',
        elapsedMs:Math.round(this.elapsed), stats:{...this.stats}, remainingHp:this.hero.hp,
        build:Q.loadout(this.build), balance:Q.summarizeBattle(this.log), events:this.log };
    }
  }
  Q.Battle = Battle;
})(DQ);
