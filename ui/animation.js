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
      let ms=170, motion, fx;
      if (e.text) {
        banner.hidden=false;
        banner.textContent=e.text;
      }
      if (e.type==='windup') {
        motion='swing';
        ms=150;
        if (e.counter) {
          banner.textContent='반격!';
          banner.hidden=false;
        }
      } else if (e.type==='impact') {
        getComputedStyle(actor).animationName;
        actor.style.setProperty('--slash-angle',[0,-24,33,-44][(e.comboHit || 1)%4]+'deg');
        motion=e.lost?'hit':'parry';
        fx=e.lost?(e.strong?'heavy':'hit'):'block';
        if (e.strong && e.lost) actor.classList.add('heavy-hit');
        ms=e.strong?255:e.comboHit?200:225;
        const label=e.lost?(e.strong?'강타 ':'')+'−'+e.lost:'';
        this.pop(who,[label,e.absorbed?'방어 '+e.absorbed:''].filter(Boolean).join(' ') || '피해 0',e.lost?'attack':'block');
        if (e.healed) this.pop(e.who,'회복 +'+e.healed,'heal');
      } else if (e.type==='buff') {
        motion=e.healed?'mend':e.block?'parry':'focus-power';
        fx=e.healed?'heal':e.block?'block':e.charge?'charge':null;
        if (e.block||e.healed) this.pop(who,[e.healed?'회복 +'+e.healed:'',e.block?'방어 +'+e.block:''].filter(Boolean).join(' '),e.healed?'heal':'block');
        if (e.charge) this.pop(who,'힘 모으기','');
      } else if (e.type==='death') {
        motion='dead';
        ms=590;
      }
      if (motion) {
        actor.style.setProperty('--tempo',ms/this.speed+'ms');
        actor.classList.add(motion);
      }
      const sprites=[];
      const showFx=(node,id)=>{if(!node||!id)return;const img=document.createElement('img');img.className='combat-fx';img.src='assets/ui-v2/adventure/'+id+'.png';img.alt='';img.style.setProperty('--fx-time',ms/this.speed+'ms');node.append(img);sprites.push(img)};
      showFx(actor,fx);
      if(e.type==='impact'&&e.healed)showFx($('#'+e.who+' .actor'),'heal');
      if(e.type==='buff'&&e.weak)document.querySelectorAll('.fighter:not(#hero):not(.defeated) .actor').forEach(node=>showFx(node,'weak'));
      await this.wait(ms/this.speed);
      sprites.forEach(img=>img.remove());
      if (motion && motion!=='dead') actor.classList.remove(motion,'heavy-hit');
      if (this.active()) banner.hidden=true;
    }
  }
  Q.Animator=Animator;
})(DQ);
