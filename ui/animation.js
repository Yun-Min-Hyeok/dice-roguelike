(function (Q) {
  const $ = sel => document.querySelector(sel);
  // 각 전투 인스턴스가 가진 재생 루프만 갱신한다. 재시작한 이전 전투는 폐기한다.
  class Animator {
    constructor(active, paused, speed) {
      this.active = active;
      this.paused = paused;
      this.speed = speed;
    }
    async wait(ms) {
      let last=performance.now(), left=ms;
      while (this.active() && (this.paused() || left>0)) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const now=performance.now();
        if (!this.paused()) left -= Math.min(now-last,80);
        last=now;
      }
    }
    async roll() {
      if (!this.speed || !this.active()) return;
      const nodes = [...document.querySelectorAll('.die-button:not(.held)')];
      $('#dice').style.setProperty('--roll',390/this.speed+'ms');
      nodes.forEach(el=>el.classList.add('rolling'));
      await this.wait(400/this.speed);
      nodes.forEach(el=>el.classList.remove('rolling'));
    }
    pop(who,text,kind) {
      const el=document.createElement('b');
      el.textContent=text;
      el.className=kind;
      el.style.setProperty('--pop',850/this.speed+'ms');
      el.onanimationend=()=>el.remove();
      $('#'+who+' .numbers').append(el);
    }
    async event(e) {
      if (!this.active() || !this.speed) return;
      const banner=$('#banner');
      const who=e.target||e.who;
      const actor=who && $('#'+who+' .actor');
      let ms=360, motion, attacker;
      if (e.text) {
        banner.hidden=false;
        banner.textContent=e.text;
      }
      if (e.type==='windup') {
        motion='lunge';
        const other=$('#'+(who==='hero'?'enemy':'hero')+' .actor');
        const gap=Math.abs(actor.offsetLeft-other.offsetLeft);
        const distance=gap-(actor.offsetWidth+other.offsetWidth)*.345;
        actor.style.setProperty('--travel',distance+'px');
        ms=315;
        if (e.counter) {
          actor.classList.add('countering');
          banner.textContent='반격!';
          banner.hidden=false;
        }
      } else if (e.type==='impact') {
        attacker=$('#'+e.who+' .actor');
        if (!e.comboHit) attacker.classList.replace('lunge','retreat');
        if (e.comboHit) {
          // 다시 붙이기 전에 직전 타격의 애니메이션이 제거된 상태를 계산한다.
          if (e.comboHit>1) getComputedStyle(actor,'::after').animationName;
          actor.classList.add('combo-hit');
          actor.style.setProperty('--slash-angle', [0,-24,33,-44][e.comboHit]+'deg');
          ms=e.who==='enemy'?Q.motion.monsterCombo.hit:245;
        }
        motion=e.lost?'hit':'parry';
        this.pop(who,(e.lost?'−'+e.lost:'')+(e.absorbed?' 방어 '+e.absorbed:''),e.lost?'attack':'block');
        if (e.healed) this.pop(e.who,'회복 +'+e.healed,'heal');
      } else if (e.type==='buff') {
        motion='parry';
        if (e.block||e.healed) this.pop(who,(e.healed?'회복 +'+e.healed+' ':'')+'방어 +'+e.block,e.healed?'heal':'block');
        if (e.charge) this.pop(who,'힘 모으기','');
      } else if (e.type==='death') {
        motion='dead';
        ms=590;
      }
      if (motion) {
        actor.style.setProperty('--tempo',ms/this.speed+'ms');
        actor.classList.add(motion);
      }
      await this.wait(ms/this.speed);
      if (motion && motion!=='dead' && motion!=='lunge') actor.classList.remove(motion,'combo-hit');
      if (e.comboHit && !e.continueCombo && this.active()) {
        attacker.classList.replace('lunge','retreat');
        await this.wait((e.who==='enemy'?Q.motion.monsterCombo.retreat:315)/this.speed);
      }
      if (attacker && !e.continueCombo) attacker.classList.remove('retreat','countering');
      if (this.active()) banner.hidden=true;
    }
  }
  Q.Animator=Animator;
})(DQ);
