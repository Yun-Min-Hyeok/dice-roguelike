(function (Q) {
  class StageFade {
    constructor(layer,lock) {
      this.layer=layer;
      this.lock=lock;
      this.assets=new Map();
      this.active=false;
    }
    load(path) {
      if (!this.assets.has(path)) {
        const image=new Image();
        image.src=path;
        this.assets.set(path,image.decode().catch(()=>{}));
      }
      return this.assets.get(path);
    }
    async animate(from,to,duration) {
      const animation=this.layer.animate([{opacity:from},{opacity:to}],{duration,fill:'forwards'});
      await animation.finished;
      this.layer.style.opacity=to;
      animation.cancel();
    }
    async change(duration,prepare) {
      if (this.active) return;
      this.active=true;
      this.lock();
      const half=duration/2;
      let scene;
      try {
        if (half) {
          this.layer.style.opacity='0';
          this.layer.hidden=false;
          await this.animate(0,1,half);
        }
        scene=prepare();
        if (half) {
          await Promise.all((scene?.images || []).map(path=>this.load(path)));
          await new Promise(resolve=>requestAnimationFrame(resolve));
          await this.animate(1,0,half);
        }
      } finally {
        this.layer.hidden=true;
        this.active=false;
        this.lock();
      }
      scene?.after?.();
    }
  }

  function placeGuide(arena,guide,targets,obstacles,gap) {
    const left=Math.min(...targets.map(rect=>rect.left));
    const right=Math.max(...targets.map(rect=>rect.right));
    const top=Math.min(...targets.map(rect=>rect.top));
    const bottom=Math.max(...targets.map(rect=>rect.bottom));
    const centerX=(left+right)/2, centerY=(top+bottom)/2;
    const {width,height}=guide;
    const xs=[centerX-width/2,left-width-gap,right+gap,(arena.left+arena.right-width)/2,
      ...obstacles.flatMap(rect=>[rect.left-width-gap,rect.right+gap])];
    const ys=[centerY-height/2,top-height-gap,bottom+gap,arena.bottom-height-gap,
      ...obstacles.flatMap(rect=>[rect.top-height-gap,rect.bottom+gap])];
    let nearest=null, distance=Infinity;
    for (const x of xs) for (const y of ys) {
      if (x<arena.left+gap || x+width>arena.right-gap ||
          y<arena.top+gap || y+height>arena.bottom-gap) continue;
      if (obstacles.some(rect=>x<rect.right+gap/2 && x+width>rect.left-gap/2 &&
          y<rect.bottom+gap/2 && y+height>rect.top-gap/2)) continue;
      const score=(x+width/2-centerX)**2+(y+height/2-centerY)**2;
      if (score<distance) {nearest={x,y};distance=score;}
    }
    return nearest || {x:(arena.left+arena.right-width)/2,y:arena.top+arena.height*.19};
  }

  class Spotlight {
    constructor(battle,canvas,guide) {
      this.battle=battle;
      this.canvas=canvas;
      this.guide=guide;
      this.targets=[];
      this.observer=new ResizeObserver(()=>this.draw());
      window.addEventListener('resize',()=>this.draw());
      document.addEventListener('fullscreenchange',()=>this.draw());
    }
    show(targets) {
      this.observer.disconnect();
      this.targets=targets;
      this.canvas.hidden=!targets.length;
      if (!targets.length) return;
      for (const element of [this.battle,this.guide,...targets]) this.observer.observe(element);
      this.draw();
    }
    draw() {
      const {battle,canvas,guide,targets}=this;
      if (!targets.length || guide.hidden || battle.hidden) return;
      const frame=battle.getBoundingClientRect();
      if (!frame.width || !frame.height) return;
      const rectangles=targets.map(element=>element.getBoundingClientRect());
      const pixel=devicePixelRatio || 1;
      const width=Math.round(frame.width*pixel), height=Math.round(frame.height*pixel);
      if (canvas.width!==width) canvas.width=width;
      if (canvas.height!==height) canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.setTransform(width/frame.width,0,0,height/frame.height,0,0);
      ctx.clearRect(0,0,frame.width,frame.height);
      ctx.fillStyle='rgba(0,0,0,0.6)';
      ctx.fillRect(0,0,frame.width,frame.height);
      const rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
      const gap=3*rem;
      const holes=rectangles.map(rect=>[rect.left-frame.left-gap,rect.top-frame.top-gap,
        rect.width+gap*2,rect.height+gap*2]);
      ctx.globalCompositeOperation='destination-out';
      ctx.fillStyle='#000';
      for (const hole of holes) ctx.fillRect(...hole);
      ctx.globalCompositeOperation='source-over';
      ctx.strokeStyle='#ffdf69';
      ctx.lineWidth=2.5*rem;
      for (const hole of holes) ctx.strokeRect(...hole);

      const arena=battle.querySelector('#arena').getBoundingClientRect();
      const obstacles=[...battle.querySelectorAll('nav,#turn,.actor,.status,.intent,#drawer'),
        ...battle.parentElement.querySelectorAll('#resource-hud .resource-group')]
        .map(element=>element.getBoundingClientRect()).filter(rect=>rect.width && rect.height);
      const {x,y}=placeGuide(arena,guide.getBoundingClientRect(),rectangles,obstacles.concat(rectangles),10*rem);
      guide.style.left=x-frame.left+'px';
      guide.style.top=y-frame.top+'px';
    }
  }
  Object.assign(Q,{StageFade,Spotlight});
})(DQ);
