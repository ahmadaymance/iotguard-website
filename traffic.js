// Share one motion preference across canvas, diagrams and demo timers.
window.siteMotion = new EventTarget();
(() => {
  const state=window.siteMotion;
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.querySelector('#siteMotion');
  function setPaused(value){
    state.matches=value;
    document.documentElement.classList.toggle('motion-off',value);
    toggle.textContent=value?'▶':'Ⅱ';
    toggle.title=value?'Play all animations':'Pause all animations';
    toggle.setAttribute('aria-label',toggle.title);
    state.dispatchEvent(new Event('change'));
  }
  state.toggle=()=>setPaused(!state.matches);
  toggle.onclick=state.toggle;
  system.onchange=()=>setPaused(system.matches);
  setPaused(system.matches && new URLSearchParams(location.search).get('motion')!=='on');
})();
// A projection of braided traffic streams. Each packet follows the same
// continuous curve as its strand, even while the camera and phase change.
(() => {
  const canvas = document.querySelector('#streams');
  const ctx = canvas.getContext('2d');
  const motion = document.querySelector('#motion');
  const chapter = document.querySelector('#chapter');
  const reduced = window.siteMotion;
  const labels = ['01 / Network traffic', '02 / Threat detection', '03 / Packet blocking'];
  let paused = reduced.matches, visible = false, frame, previous = 0;
  let time = 0, scene = 0, width, height, mobile;
  let pointer = 0, offset = 0;
  let elapsed=0, alertMix=0, blockMix=0;
  const {sin, cos, PI} = Math;

  // Seed the strands so pausing or resizing never scrambles the picture.
  let seed = 27;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const strands = Array.from({length: 245}, (_,i) => ({
    phase: random()*PI*2,
    radius: .28+random()*.72,
    speed: .045+random()*.095,
    start: random(),
    group: i%5,
    bright: random()
  }));
  const dust = Array.from({length:1100},()=>[random(),random(),random()]);

  function draw() {
    if (!width) return;
    const t = time*.52;
    const rise = mobile ? .22 : .52;
    const base = mobile ? .82 : .97;
    const scale = mobile ? .46 : 1;
    const middle = mobile ? .61 : .72;
    ctx.clearRect(0,0,width,height);
    const haze = ctx.createRadialGradient(width*middle,height*.54,0,width*middle,height*.54,width*.54);
    haze.addColorStop(0,'#103e68');
    haze.addColorStop(1,'#060d1b');
    ctx.fillStyle = haze;
    ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#b8f2ff';
    for(const [x,y,r] of dust) {
      ctx.globalAlpha = .45*r*r;
      ctx.fillRect(((x+time*.009*r)%1)*width,(y+.018*sin(x*23+t))*height,r*1.8,r*1.8);
    }

    const yAt = (x, strand) => {
      const {phase,radius,group} = strand;
      const u = (x-middle)*6;
      const curve = base-rise/(1+Math.exp(-u*2.6));
      const wave = .096*sin(8*x+t*.67+1.4)+.045*cos(12*x-t*.75)+offset*.035;
      const spread = .18+.13*cos(6*x+t*.62+.8);
      const twist = sin(phase+u*1.08+t*.55);
      const fold = .1*cos(phase*2+t*.48-u*.77);
      const lane = group===0 ? -.12*sin(5*x+t*.6) : 0;
      return height*(curve+scale*(wave+radius*(spread*twist+fold)+lane));
    };

    const steps = mobile ? 64 : 120;
    const count = mobile ? 150 : strands.length;
    for(let i=0;i<count;i++) {
      const strand = strands[i];
      const {start,speed,bright,group} = strand;
      const flagged = group===0;
      const signal = 'rgb('+Math.round(112+143*alertMix)+','+Math.round(222-109*alertMix)+','+Math.round(255-186*alertMix)+')';
      const stop = flagged ? 1-.24*blockMix : 1;
      ctx.strokeStyle = flagged ? signal : group===1 ? '#608fff' : '#70deff';
      ctx.lineWidth = bright>.94 ? 1.1 : .6;
      ctx.globalAlpha = .045+.28*bright**4;
      ctx.beginPath();
      for(let j=0;j<=steps;j++){
        const x = stop*j/steps;
        ctx.lineTo(x*width,yAt(x,strand));
      }
      ctx.stroke();
      if (flagged && blockMix>.1) {
        ctx.globalAlpha = blockMix*(.55+.4*sin(time*5+start));
        ctx.fillStyle='#ff7145';
        ctx.fillRect(stop*width-2,yAt(stop,strand)-2,4,4);
      }
      ctx.fillStyle = flagged ? signal : '#b8f2ff';
      // Short luminous dashes mark the moving packets.
      for(let k=0;k<6;k++){
        const x=(start+k*.167+time*speed)%1;
        if(x>stop) continue;
        const y=yAt(x,strand);
        const r=.6+bright*1.4;
        ctx.globalAlpha=.22+.7*bright;
        ctx.fillRect(x*width,y,r,r);
        if(k===0 && bright>.38) {
          ctx.beginPath();
          ctx.moveTo(x*width,y);
          ctx.lineTo((x-.009)*width,yAt(x-.009,strand));
          ctx.stroke();
          ctx.globalAlpha=.14;
          ctx.beginPath();
          ctx.arc(x*width,y,4,0,PI*2);
          ctx.fill();
        }
      }
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    const veil=mobile ? ctx.createLinearGradient(0,0,0,height) : ctx.createLinearGradient(0,0,width,0);
    veil.addColorStop(0,'#060d1bf5');
    veil.addColorStop(mobile ? .48 : .31,'#060d1bcf');
    veil.addColorStop(mobile ? .68 : .59,'#060d1b00');
    ctx.fillStyle=veil;
    ctx.fillRect(0,0,width,height);
  }

  function tick(now) {
    if(now-previous>=30){
      const dt=Math.min(64,now-previous)/1000;
      time+=dt;
      elapsed+=dt;
      if(elapsed>=8) select(1);
      const ease=1-Math.exp(-5*dt);
      alertMix+=((scene===0?0:1)-alertMix)*ease;
      blockMix+=((scene===2?1:0)-blockMix)*ease;
      chapter.style.setProperty('--progress',elapsed/8);
      previous=now;
      offset+=(pointer-offset)*.07;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    motion.classList.toggle('paused',paused);
    motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    if(visible && !paused && !document.hidden) frame=requestAnimationFrame(tick);
    else draw();
  }
  function select(delta) {
    scene=(scene+delta+labels.length)%labels.length;
    elapsed=0;
    if(paused){
      alertMix=scene===0?0:1;
      blockMix=scene===2?1:0;
    }
    chapter.style.setProperty('--progress',0);
    chapter.textContent=labels[scene];
    draw();
  }
  document.querySelector('#previous').onclick=()=>select(-1);
  document.querySelector('#next').onclick=()=>select(1);
  motion.onclick=reduced.toggle;
  reduced.addEventListener('change',()=>{paused=reduced.matches;refresh()});
  document.addEventListener('visibilitychange',refresh);
  canvas.parentElement.addEventListener('pointermove',event=>{
    pointer=event.clientY/innerHeight*2-1;
  });
  new ResizeObserver(()=>{
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    mobile=width<=800;
    const dpr=Math.min(1.75,devicePixelRatio);
    canvas.width=width*dpr;
    canvas.height=height*dpr;
    ctx.scale(dpr,dpr);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  }).observe(canvas);
})();
