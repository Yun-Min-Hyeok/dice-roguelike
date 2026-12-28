(function (Q) {
  function settingsKey() {
    const key='dice-quest-v03';
    if (!globalThis.document?.querySelector('meta[name="dq-build"][content="pages"]')) return key;
    return key+':'+new URL('.',globalThis.location.href).pathname;
  }
  function loadSettings() {
    const defaults={requiredTutorialV1:'battle',combatSpeed:1,travelSpeed:1};
    try {
      const saved=JSON.parse(globalThis.localStorage.getItem(settingsKey()));
      const settings={...defaults,...saved};
      // Earlier onboarding records do not grant access to the new flow.
      for (const legacy of ['tutorialCompleted','promptSeen','openingCleared','combatHints']) delete settings[legacy];
      if (!['battle','regions','complete'].includes(settings.requiredTutorialV1)) settings.requiredTutorialV1='battle';
      return settings;
    } catch { return defaults; }
  }
  function saveSettings(settings) {
    try { globalThis.localStorage.setItem(settingsKey(),JSON.stringify(settings)); } catch {}
  }
  function resetTutorialProgress(settings) {
    settings.requiredTutorialV1='battle';
    saveSettings(settings);
  }
  class Tutorial {
    constructor(random=Math.random) {
      this.phase='rollIntro';
      const script=[...Q.tutorial.openingDice.flat(),...Q.tutorial.rerollDice];
      const rng=()=>script.length ? (script.shift()-0.5)/Q.rules.sides : random();
      this.battle=new Q.Battle('dummy',rng,undefined,{enemy:Q.tutorial.enemy,training:true});
    }
    get skill() {return Q.tutorial.skills[this.phase];}
    get message() {return Q.tutorial.messages[this.phase];}
    get explaining() {return ['rollIntro','count'].includes(this.phase);}
    advanceExplanation() {
      if (!this.battle.ready || !this.explaining) return false;
      this.phase=this.phase==='rollIntro'?'strike':'roll';
      return true;
    }
    canSkill(id) {return this.phase==='free' || id===this.skill;}
    canToggle(index) {
      const locks=Q.tutorial.lock;
      if (this.phase==='free') return true;
      if (this.phase==='hold') return locks.includes(index) && !this.battle.dice.locked[index];
      return ['release','relock'].includes(this.phase) && index===locks[0];
    }
    toggle(index) {
      const b=this.battle;
      if (!b.ready || !this.canToggle(index)) return false;
      b.toggle(index);
      if (this.phase==='hold' && Q.tutorial.lock.every(i=>b.dice.locked[i])) this.phase='release';
      else if (this.phase==='release') this.phase='relock';
      else if (this.phase==='relock') this.phase='count';
      return true;
    }
    inspect(target) {
      if (!this.battle.ready || this.phase!==target) return false;
      if (target==='intent') this.phase='guard';
      else if (target==='handGuide') this.phase='finishHand';
      else return false;
      return true;
    }
    canRoll() {
      return this.battle.canRoll && ['roll','free'].includes(this.phase);
    }
    reroll() {
      if (!this.canRoll() || !this.battle.reroll()) return false;
      if (this.phase==='roll') this.phase='handGuide';
      return true;
    }
    afterSkill(id) {
      if (id!==this.skill) return;
      if (this.phase==='strike') this.phase='intent';
      else if (this.phase==='guard') this.phase='hold';
      else if (this.phase==='finishHand') {
        // Keep the free-practice attack preview that the fourth turn just revealed.
        this.battle.enemy.pattern=[this.battle.intent];
        this.battle.index=0;
        this.phase='free';
      }
    }
  }
  Object.assign(Q,{Tutorial,loadSettings,saveSettings,resetTutorialProgress});
})(DQ);
